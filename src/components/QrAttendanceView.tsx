import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Download,
  Keyboard,
  Printer,
  Search,
  Upload,
} from 'lucide-react';
import {
  AttendanceStatus,
  SchoolDatabase,
  Student,
  Teacher,
  TeacherAttendanceRecord,
} from '../types';
import {
  buildStudentQrPayload,
  buildTeacherQrPayload,
  exportToCsv,
  formatDateId,
  getCurrentTimeHm,
  getTodayIso,
  parseQrPayload,
} from '../utils';
import {btnPrimaryClass, btnSecondaryClass, EmptyState} from './ui';

interface QrAttendanceViewProps {
  db: SchoolDatabase;
  onScanStudent: (student: Student, date: string, time: string) => void;
  onScanTeacher: (teacher: Teacher, date: string, time: string, mode: 'masuk' | 'pulang') => void;
  onSaveTeacherBatch: (records: Omit<TeacherAttendanceRecord, 'id'>[]) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

interface ScanFeedback {
  ok: boolean;
  kind?: 'SISWA' | 'GURU';
  name: string;
  meta: string;
  time: string;
  message: string;
}

interface CardEntity {
  id: string;
  kind: 'SISWA' | 'GURU';
  name: string;
  codeLabel: string;
  code: string;
  subtitle: string;
  payload: string;
}

function QrCardTile({
  entity,
  schoolName,
  onDownload,
}: {
  entity: CardEntity;
  schoolName: string;
  onDownload: (entity: CardEntity, dataUrl: string) => void;
}) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(entity.payload, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {dark: '#0f172a', light: '#ffffff'},
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [entity.payload]);

  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 break-inside-avoid">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-teal-700 truncate">{schoolName}</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900 truncate">{entity.name}</p>
          <p className="text-[11px] text-slate-500 truncate">{entity.subtitle}</p>
        </div>
        <span className="text-[11px] font-medium text-slate-500 shrink-0">
          {entity.kind === 'GURU' ? 'Guru' : 'Siswa'}
        </span>
      </div>

      <div className="my-4 flex items-center justify-center rounded-lg border border-slate-100 bg-white p-3">
        {dataUrl ? (
          <img
            src={dataUrl}
            alt={`Kode QR ${entity.name}`}
            className="h-36 w-36 object-contain"
          />
        ) : (
          <div className="flex h-36 w-36 items-center justify-center text-xs text-slate-400">
            Membuat QR...
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <div className="min-w-0">
          <p className="text-[10px] text-slate-400">{entity.codeLabel}</p>
          <p className="font-mono text-xs tabular-nums text-slate-800 truncate">{entity.code}</p>
        </div>
        <button
          type="button"
          disabled={!dataUrl}
          onClick={() => onDownload(entity, dataUrl)}
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 no-print whitespace-nowrap shrink-0"
        >
          <Download className="h-3 w-3" />
          PNG
        </button>
      </div>
    </div>
  );
}

export function QrAttendanceView({
  db,
  onScanStudent,
  onScanTeacher,
  onSaveTeacherBatch,
  onNotify,
}: QrAttendanceViewProps) {
  const [tab, setTab] = useState<'scan' | 'kartu' | 'rekap-guru'>('scan');
  const [scanDate, setScanDate] = useState(getTodayIso());
  const [scanMode, setScanMode] = useState<'masuk' | 'pulang'>('masuk');
  const [manualCode, setManualCode] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [feedback, setFeedback] = useState<ScanFeedback | null>(null);

  // Cards tab state
  const [cardTarget, setCardTarget] = useState<'SISWA' | 'GURU'>('SISWA');
  const [cardClassFilter, setCardClassFilter] = useState<string>('ALL');
  const [cardSearch, setCardSearch] = useState('');

  // Teacher recap state
  const [teacherDate, setTeacherDate] = useState(getTodayIso());
  const [teacherDraft, setTeacherDraft] = useState<
    Record<string, {status: AttendanceStatus; checkInTime: string; checkOutTime: string; note: string}>
  >({});

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScanRef = useRef<{payload: string; at: number}>({payload: '', at: 0});
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const getClassName = useCallback(
    (classId: string) => db.classes.find((c) => c.id === classId)?.name ?? '-',
    [db.classes],
  );

  const processQrString = useCallback(
    (raw: string) => {
      const cleaned = raw.trim();
      if (!cleaned) return;

      const parsed = parseQrPayload(cleaned);
      const time = getCurrentTimeHm();

      if (parsed.kind === 'SISWA' || parsed.kind === 'UNKNOWN') {
        const student = db.students.find(
          (s) =>
            (parsed.id && s.id === parsed.id) ||
            s.nis.toLowerCase() === parsed.code.toLowerCase() ||
            s.nisn.toLowerCase() === parsed.code.toLowerCase() ||
            s.id.toLowerCase() === parsed.code.toLowerCase(),
        );
        if (student) {
          onScanStudent(student, scanDate, time);
          const msg = `${student.name} tercatat Hadir (${time})`;
          setFeedback({
            ok: true,
            kind: 'SISWA',
            name: student.name,
            meta: `Siswa · NIS ${student.nis} · Kelas ${getClassName(student.classId)}`,
            time,
            message: `Absensi siswa berhasil dicatat pada pukul ${time}`,
          });
          onNotify(msg);
          return;
        }
      }

      if (parsed.kind === 'GURU' || parsed.kind === 'UNKNOWN') {
        const teacher = db.teachers.find(
          (t) =>
            (parsed.id && t.id === parsed.id) ||
            t.nip.toLowerCase() === parsed.code.toLowerCase() ||
            t.id.toLowerCase() === parsed.code.toLowerCase(),
        );
        if (teacher) {
          onScanTeacher(teacher, scanDate, time, scanMode);
          const modeLabel = scanMode === 'masuk' ? 'Masuk' : 'Pulang';
          const msg = `${teacher.name} tercatat ${modeLabel} (${time})`;
          setFeedback({
            ok: true,
            kind: 'GURU',
            name: teacher.name,
            meta: `Guru/Staf · ${teacher.role} · NIP ${teacher.nip}`,
            time,
            message: `Absensi ${modeLabel.toLowerCase()} berhasil dicatat pada pukul ${time}`,
          });
          onNotify(msg);
          return;
        }
      }

      setFeedback({
        ok: false,
        name: 'Kode tidak dikenali',
        meta: cleaned,
        time,
        message: 'Pastikan kode QR berasal dari kartu SiSekolah atau masukkan NIS/NIP yang terdaftar.',
      });
      onNotify('Kode QR atau NIS/NIP tidak ditemukan.', 'error');
    },
    [db.students, db.teachers, getClassName, onNotify, onScanStudent, onScanTeacher, scanDate, scanMode],
  );

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Browser atau perangkat ini tidak mendukung akses kamera langsung. Gunakan unggah gambar QR atau input kode NIS/NIP di samping.',
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {facingMode: 'environment'},
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });

      const scanLoop = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
              inversionAttempts: 'dontInvert',
            });
            if (decoded && decoded.data) {
              const now = Date.now();
              if (
                decoded.data !== lastScanRef.current.payload ||
                now - lastScanRef.current.at > 2500
              ) {
                lastScanRef.current = {payload: decoded.data, at: now};
                processQrString(decoded.data);
              }
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanLoop);
      };
      rafRef.current = requestAnimationFrame(scanLoop);
    } catch {
      setCameraError(
        'Akses kamera ditolak atau tidak tersedia. Pastikan izin kamera aktif, atau gunakan unggah gambar QR / input kode manual.',
      );
      stopCamera();
    }
  }, [processQrString, stopCamera]);

  useEffect(() => {
    if (tab !== 'scan') {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [tab, stopCamera]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);
        if (code && code.data) {
          processQrString(code.data);
        } else {
          setFeedback({
            ok: false,
            name: 'QR tidak terbaca',
            meta: file.name,
            time: getCurrentTimeHm(),
            message: 'Gambar tidak mengandung kode QR yang jelas. Coba gunakan gambar kartu QR PNG yang diunduh dari tab Kartu QR.',
          });
          onNotify('Kode QR tidak ditemukan pada gambar.', 'error');
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    processQrString(manualCode);
    setManualCode('');
  };

  // Today's scan activity log
  const dailyLog = useMemo(() => {
    const studentLogs = db.attendances
      .filter((a) => a.date === scanDate && a.method === 'QR')
      .map((a) => {
        const st = db.students.find((s) => s.id === a.studentId);
        return {
          id: a.id,
          kind: 'SISWA' as const,
          name: st?.name ?? 'Siswa',
          code: st?.nis ?? '-',
          unit: `Kelas ${getClassName(a.classId)}`,
          time: a.checkInTime ?? '-',
          detail: a.note || 'Hadir via QR',
        };
      });

    const teacherLogs = db.teacherAttendances
      .filter((a) => a.date === scanDate && a.method === 'QR')
      .map((a) => {
        const t = db.teachers.find((x) => x.id === a.teacherId);
        return {
          id: a.id,
          kind: 'GURU' as const,
          name: t?.name ?? 'Guru',
          code: t?.nip ?? '-',
          unit: t?.role ?? '-',
          time: a.checkOutTime ?? a.checkInTime ?? '-',
          detail: a.checkOutTime
            ? `Masuk ${a.checkInTime ?? '-'} · Pulang ${a.checkOutTime}`
            : `Masuk ${a.checkInTime ?? '-'}`,
        };
      });

    return [...teacherLogs, ...studentLogs].sort((a, b) => b.time.localeCompare(a.time));
  }, [db.attendances, db.teacherAttendances, db.students, db.teachers, getClassName, scanDate]);

  // Cards list
  const cardEntities = useMemo<CardEntity[]>(() => {
    const q = cardSearch.trim().toLowerCase();
    if (cardTarget === 'SISWA') {
      return db.students
        .filter((s) => s.status === 'Aktif' || s.status === 'Pindahan')
        .filter((s) => {
          if (cardClassFilter !== 'ALL' && s.classId !== cardClassFilter) return false;
          if (!q) return true;
          return s.name.toLowerCase().includes(q) || s.nis.toLowerCase().includes(q);
        })
        .map((s) => ({
          id: s.id,
          kind: 'SISWA',
          name: s.name,
          codeLabel: 'NIS / NISN',
          code: `${s.nis} · ${s.nisn}`,
          subtitle: `Kelas ${getClassName(s.classId)}`,
          payload: buildStudentQrPayload(s),
        }));
    }

    return db.teachers
      .filter((t) => t.isActive)
      .filter((t) => {
        if (!q) return true;
        return t.name.toLowerCase().includes(q) || t.nip.toLowerCase().includes(q);
      })
      .map((t) => ({
        id: t.id,
        kind: 'GURU',
        name: t.name,
        codeLabel: 'NIP',
        code: t.nip,
        subtitle: `${t.role} · ${t.subject}`,
        payload: buildTeacherQrPayload(t),
      }));
  }, [cardTarget, cardClassFilter, cardSearch, db.students, db.teachers, getClassName]);

  const handleDownloadCard = (entity: CardEntity, dataUrl: string) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    const safeName = entity.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `qr-${entity.kind.toLowerCase()}-${safeName}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onNotify(`Gambar QR ${entity.name} diunduh.`);
  };

  // Teacher recap draft sync
  useEffect(() => {
    const next: Record<
      string,
      {status: AttendanceStatus; checkInTime: string; checkOutTime: string; note: string}
    > = {};
    db.teachers.forEach((t) => {
      const existing = db.teacherAttendances.find((a) => a.date === teacherDate && a.teacherId === t.id);
      next[t.id] = existing
        ? {
            status: existing.status,
            checkInTime: existing.checkInTime ?? '',
            checkOutTime: existing.checkOutTime ?? '',
            note: existing.note,
          }
        : {status: 'H', checkInTime: '', checkOutTime: '', note: ''};
    });
    setTeacherDraft(next);
  }, [teacherDate, db.teachers, db.teacherAttendances]);

  const handleSaveTeacherRecap = () => {
    const records: Omit<TeacherAttendanceRecord, 'id'>[] = db.teachers.map((t) => {
      const d = teacherDraft[t.id] ?? {status: 'H' as AttendanceStatus, checkInTime: '', checkOutTime: '', note: ''};
      const existing = db.teacherAttendances.find((a) => a.date === teacherDate && a.teacherId === t.id);
      return {
        date: teacherDate,
        teacherId: t.id,
        status: d.status,
        checkInTime: d.checkInTime || undefined,
        checkOutTime: d.checkOutTime || undefined,
        method: existing?.method ?? 'Manual',
        note: d.note,
      };
    });
    onSaveTeacherBatch(records);
    onNotify(`Absensi guru tanggal ${formatDateId(teacherDate)} berhasil disimpan.`);
  };

  const handleExportTeacherCsv = () => {
    exportToCsv(
      `absensi-guru-${teacherDate}.csv`,
      ['NIP', 'Nama Guru / Staf', 'Jabatan', 'Tanggal', 'Status', 'Jam Masuk', 'Jam Pulang', 'Metode', 'Catatan'],
      db.teachers.map((t) => {
        const rec = db.teacherAttendances.find((a) => a.date === teacherDate && a.teacherId === t.id);
        return [
          t.nip,
          t.name,
          t.role,
          teacherDate,
          rec?.status ?? '-',
          rec?.checkInTime ?? '-',
          rec?.checkOutTime ?? '-',
          rec?.method ?? 'Manual',
          rec?.note ?? '',
        ];
      }),
    );
    onNotify('Rekap absensi guru berhasil diekspor ke CSV.');
  };

  const summary = useMemo(() => {
    const qrStudents = db.attendances.filter((a) => a.date === scanDate && a.method === 'QR').length;
    const qrTeachers = db.teacherAttendances.filter((a) => a.date === scanDate && a.method === 'QR').length;
    const totalTeachersPresent = db.teacherAttendances.filter(
      (a) => a.date === scanDate && a.status === 'H',
    ).length;
    return {qrStudents, qrTeachers, totalTeachersPresent};
  }, [db.attendances, db.teacherAttendances, scanDate]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end no-print">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">QR Absensi Guru & Siswa</h1>
          <p className="mt-1 text-xs text-slate-500">
            Pemindai kamera langsung, input scanner/gambar QR, cetak kartu QR massal, dan rekap kehadiran guru
          </p>
        </div>
        {tab === 'kartu' && (
          <button type="button" onClick={() => window.print()} className={btnPrimaryClass}>
            <Printer className="h-3.5 w-3.5" />
            Cetak Kartu QR
          </button>
        )}
        {tab === 'rekap-guru' && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={handleExportTeacherCsv} className={btnSecondaryClass}>
              <Download className="h-3.5 w-3.5" />
              Ekspor CSV
            </button>
            <button type="button" onClick={handleSaveTeacherRecap} className={btnPrimaryClass}>
              Simpan Absensi Guru
            </button>
          </div>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-3 no-print">
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500">Siswa Scan QR ({formatDateId(scanDate)})</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {summary.qrStudents}
          </p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500">Guru & Staf Scan QR ({formatDateId(scanDate)})</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-teal-700">
            {summary.qrTeachers}
          </p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500">Total Guru Hadir Hari Ini</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-emerald-700">
            {summary.totalTeachersPresent} / {db.teachers.filter((t) => t.isActive).length}
          </p>
        </div>
      </div>

      {/* Tab switcher */}
      <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 no-print">
        {(
          [
            {key: 'scan', label: 'Pindai QR'},
            {key: 'kartu', label: 'Kartu QR Guru & Siswa'},
            {key: 'rekap-guru', label: 'Rekap Absensi Guru'},
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              tab === item.key ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: SCANNER */}
      {tab === 'scan' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Camera Viewport */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Pemindai Kamera Langsung</h2>
                  <p className="text-xs text-slate-500">Arahkan kartu QR siswa atau guru ke depan kamera</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setScanMode('masuk')}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                        scanMode === 'masuk' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      Masuk
                    </button>
                    <button
                      type="button"
                      onClick={() => setScanMode('pulang')}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                        scanMode === 'pulang' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      Pulang
                    </button>
                  </div>
                  <input
                    type="date"
                    value={scanDate}
                    onChange={(e) => setScanDate(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-800"
                    aria-label="Tanggal pindai"
                  />
                </div>
              </div>

              <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  className={`h-full w-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
                />
                <canvas ref={canvasRef} className="hidden" />

                {cameraActive ? (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="h-44 w-44 rounded-xl border-2 border-teal-400/90 shadow-[0_0_0_9999px_rgba(15,23,42,0.35)]" />
                  </div>
                ) : (
                  <div className="px-6 text-center text-slate-300">
                    <Camera className="mx-auto h-9 w-9 text-slate-500" />
                    <p className="mt-2.5 text-sm font-medium text-white">Kamera belum diaktifkan</p>
                    <p className="mt-1 max-w-sm text-xs text-slate-400">
                      Klik tombol di bawah untuk memulai pemindaian QR, atau gunakan unggah gambar QR dan input kode manual.
                    </p>
                  </div>
                )}
              </div>

              {cameraError && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                  {cameraError}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                {cameraActive ? (
                  <button type="button" onClick={stopCamera} className={btnSecondaryClass}>
                    <CameraOff className="h-3.5 w-3.5" />
                    Matikan Kamera
                  </button>
                ) : (
                  <button type="button" onClick={startCamera} className={btnPrimaryClass}>
                    <Camera className="h-3.5 w-3.5" />
                    Aktifkan Kamera QR
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={btnSecondaryClass}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Unggah Gambar QR
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </div>
            </div>

            {/* Manual/USB Scanner & Instant Feedback */}
            <div className="space-y-5 lg:col-span-5">
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Keyboard className="h-4 w-4 text-teal-700" />
                  <h2 className="text-sm font-semibold text-slate-900">Input Manual / Scanner USB</h2>
                </div>
                <p className="text-xs text-slate-500">
                  Masukkan NIS siswa, NIP guru, atau tempel kode QR (`SISEKOLAH:...`) lalu tekan Enter.
                </p>
                <form onSubmit={handleManualSubmit} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value)}
                    placeholder="Contoh: 261001 atau NIP guru"
                    className="flex-1 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                  <button type="submit" className={btnPrimaryClass}>
                    Catat
                  </button>
                </form>

                {feedback && (
                  <div
                    className={`mt-3 rounded-lg border p-3.5 ${
                      feedback.ok
                        ? 'border-emerald-200 bg-emerald-50/70'
                        : 'border-red-200 bg-red-50/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 ${
                            feedback.ok ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        />
                        <p className="text-xs font-semibold text-slate-900">{feedback.name}</p>
                      </div>
                      <span className="font-mono text-[11px] tabular-nums text-slate-600">
                        {feedback.time}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600">{feedback.meta}</p>
                    <p
                      className={`mt-1 text-xs font-medium ${
                        feedback.ok ? 'text-emerald-800' : 'text-red-800'
                      }`}
                    >
                      {feedback.message}
                    </p>
                  </div>
                )}
              </div>

              {/* Quick sample buttons for easy testing */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <h3 className="text-xs font-semibold text-slate-900">Pintasan Simulasi Absen Cepat</h3>
                <p className="text-[11px] text-slate-500">
                  Klik untuk langsung mencoba alur pencatatan QR tanpa kamera:
                </p>
                <div className="flex flex-wrap gap-2">
                  {db.students.slice(0, 2).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => processQrString(buildStudentQrPayload(s))}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:border-teal-600 hover:text-teal-700"
                    >
                      Siswa: {s.name.split(' ')[0]} ({s.nis})
                    </button>
                  ))}
                  {db.teachers.slice(0, 2).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => processQrString(buildTeacherQrPayload(t))}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:border-teal-600 hover:text-teal-700"
                    >
                      Guru: {t.name.split(',')[0].split(' ').slice(0, 2).join(' ')}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Scan Log Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900">
                Riwayat Pindai QR — {formatDateId(scanDate)}
              </h2>
              <p className="text-xs text-slate-500">
                Menampilkan <span className="font-mono tabular-nums">{dailyLog.length}</span> pencatatan QR hari ini
              </p>
            </div>
            {dailyLog.length === 0 ? (
              <p className="px-5 py-10 text-center text-xs text-slate-500">
                Belum ada aktivitas pindai QR pada tanggal ini.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                      <th className="px-5 py-2.5 w-24">Waktu</th>
                      <th className="px-5 py-2.5">Nama</th>
                      <th className="px-5 py-2.5">Peran</th>
                      <th className="px-5 py-2.5">Unit / Kelas</th>
                      <th className="px-5 py-2.5">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dailyLog.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-2.5 font-mono text-xs tabular-nums text-slate-700">
                          {row.time}
                        </td>
                        <td className="px-5 py-2.5">
                          <div className="text-xs font-semibold text-slate-900">{row.name}</div>
                          <div className="font-mono text-[11px] tabular-nums text-slate-400">{row.code}</div>
                        </td>
                        <td className="px-5 py-2.5 text-xs font-medium">
                          <span className={row.kind === 'GURU' ? 'text-teal-700' : 'text-slate-700'}>
                            {row.kind === 'GURU' ? 'Guru & Staf' : 'Siswa'}
                          </span>
                        </td>
                        <td className="px-5 py-2.5 text-xs text-slate-600">{row.unit}</td>
                        <td className="px-5 py-2.5 text-xs text-slate-600">{row.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PRINTABLE QR CARDS */}
      {tab === 'kartu' && (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between no-print">
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setCardTarget('SISWA')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  cardTarget === 'SISWA' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Kartu Siswa ({db.students.filter((s) => s.status === 'Aktif' || s.status === 'Pindahan').length})
              </button>
              <button
                type="button"
                onClick={() => setCardTarget('GURU')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  cardTarget === 'GURU' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Kartu Guru & Staf ({db.teachers.filter((t) => t.isActive).length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {cardTarget === 'SISWA' && (
                <select
                  value={cardClassFilter}
                  onChange={(e) => setCardClassFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                  aria-label="Filter kelas kartu QR"
                >
                  <option value="ALL">Semua Kelas</option>
                  {db.classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      Kelas {c.name}
                    </option>
                  ))}
                </select>
              )}
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={cardSearch}
                  onChange={(e) => setCardSearch(e.target.value)}
                  placeholder="Cari nama / NIS / NIP..."
                  className="w-52 rounded-lg border border-slate-200 bg-slate-50/60 py-1.5 pl-9 pr-3 text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {cardEntities.length === 0 ? (
            <EmptyState
              title="Tidak ada kartu QR yang sesuai"
              description="Ubah pencarian atau filter kelas untuk menampilkan kartu QR."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 print-only-sheet print:grid-cols-3">
              {cardEntities.map((entity) => (
                <QrCardTile
                  key={entity.id}
                  entity={entity}
                  schoolName={db.profile.name}
                  onDownload={handleDownloadCard}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: TEACHER ATTENDANCE RECAP */}
      {tab === 'rekap-guru' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-600">
              Ubah status atau jam hadir guru/staf secara manual bila diperlukan, lalu klik{' '}
              <span className="font-semibold text-slate-900">Simpan Absensi Guru</span>.
            </p>
            <input
              type="date"
              value={teacherDate}
              onChange={(e) => setTeacherDate(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-800"
              aria-label="Tanggal rekap guru"
            />
          </div>

          {db.teachers.length === 0 ? (
            <EmptyState
              title="Belum ada data guru & staf"
              description="Tambahkan data guru dan staf terlebih dahulu untuk mencatat absensi."
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                      <th className="px-5 py-3">Guru / Staf</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-4 py-3">Jam Masuk</th>
                      <th className="px-4 py-3">Jam Pulang</th>
                      <th className="px-4 py-3">Metode</th>
                      <th className="px-5 py-3">Catatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {db.teachers.map((t) => {
                      const entry = teacherDraft[t.id] ?? {
                        status: 'H' as AttendanceStatus,
                        checkInTime: '',
                        checkOutTime: '',
                        note: '',
                      };
                      const saved = db.teacherAttendances.find(
                        (a) => a.date === teacherDate && a.teacherId === t.id,
                      );
                      return (
                        <tr key={t.id} className="hover:bg-slate-50/60">
                          <td className="px-5 py-3">
                            <div className="font-medium text-slate-900">{t.name}</div>
                            <div className="text-[11px] text-slate-500">
                              {t.role} · <span className="font-mono tabular-nums">{t.nip}</span>
                            </div>
                          </td>
                          <td className="px-5 py-3">
                            <select
                              value={entry.status}
                              onChange={(e) =>
                                setTeacherDraft((prev) => ({
                                  ...prev,
                                  [t.id]: {...entry, status: e.target.value as AttendanceStatus},
                                }))
                              }
                              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800"
                              aria-label={`Status kehadiran ${t.name}`}
                            >
                              <option value="H">Hadir</option>
                              <option value="S">Sakit</option>
                              <option value="I">Izin</option>
                              <option value="A">Alpa</option>
                            </select>
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="time"
                              value={entry.checkInTime}
                              onChange={(e) =>
                                setTeacherDraft((prev) => ({
                                  ...prev,
                                  [t.id]: {...entry, checkInTime: e.target.value},
                                }))
                              }
                              className="rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-xs tabular-nums text-slate-800"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="time"
                              value={entry.checkOutTime}
                              onChange={(e) =>
                                setTeacherDraft((prev) => ({
                                  ...prev,
                                  [t.id]: {...entry, checkOutTime: e.target.value},
                                }))
                              }
                              className="rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-xs tabular-nums text-slate-800"
                            />
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {saved?.method ?? 'Manual'}
                          </td>
                          <td className="px-5 py-3">
                            <input
                              type="text"
                              value={entry.note}
                              onChange={(e) =>
                                setTeacherDraft((prev) => ({
                                  ...prev,
                                  [t.id]: {...entry, note: e.target.value},
                                }))
                              }
                              placeholder="Opsional..."
                              className="w-full min-w-[160px] rounded-md border border-slate-200 bg-slate-50/50 px-2.5 py-1 text-xs text-slate-800 focus:border-teal-600 focus:bg-white focus:outline-none"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
