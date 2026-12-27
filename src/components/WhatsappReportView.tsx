import React, {useEffect, useMemo, useState} from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  MessageSquare,
  RotateCcw,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import {SchoolDatabase, Student, WaReportLog, WaReportTemplate} from '../types';
import {
  buildWaLink,
  buildWaReportMessage,
  formatDateId,
  formatRupiah,
  getCurrentTimeHm,
  getTodayIso,
  getViolationStanding,
  getWaTemplateLabel,
  normalizeWaPhone,
} from '../utils';
import {btnPrimaryClass, btnSecondaryClass, EmptyState} from './ui';

interface WhatsappReportViewProps {
  db: SchoolDatabase;
  initialStudentId?: string | null;
  initialTemplate?: WaReportTemplate | null;
  onSaveStudent: (student: Omit<Student, 'id'> & {id?: string}) => void;
  onLogReport: (entry: Omit<WaReportLog, 'id'>) => void;
  onDeleteLog: (id: string) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

const TEMPLATES: {key: WaReportTemplate; label: string}[] = [
  {key: 'terpadu', label: 'Laporan Terpadu'},
  {key: 'absensi', label: 'Absensi Harian'},
  {key: 'pelanggaran', label: 'Skor Pelanggaran'},
  {key: 'spp', label: 'Tagihan SPP'},
  {key: 'nilai', label: 'Nilai Akademik'},
];

export function WhatsappReportView({
  db,
  initialStudentId,
  initialTemplate,
  onSaveStudent,
  onLogReport,
  onDeleteLog,
  onNotify,
}: WhatsappReportViewProps) {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [quickFilter, setQuickFilter] = useState<'ALL' | 'SPP' | 'SP' | 'ABSEN'>('ALL');
  const [reportDate, setReportDate] = useState(getTodayIso());

  const [selectedId, setSelectedId] = useState<string>(
    initialStudentId || db.students[0]?.id || '',
  );
  const [template, setTemplate] = useState<WaReportTemplate>(initialTemplate || 'terpadu');
  const [phoneInput, setPhoneInput] = useState('');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialStudentId && db.students.some((s) => s.id === initialStudentId)) {
      setSelectedId(initialStudentId);
    }
  }, [initialStudentId, db.students]);

  useEffect(() => {
    if (initialTemplate) {
      setTemplate(initialTemplate);
    }
  }, [initialTemplate]);

  const getClassName = (classId: string) => db.classes.find((c) => c.id === classId)?.name ?? '-';

  const enrichedStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.students
      .filter((s) => s.status === 'Aktif' || s.status === 'Pindahan')
      .map((s) => {
        const arrears = db.invoices
          .filter((i) => i.studentId === s.id && i.status !== 'Lunas')
          .reduce((acc, i) => acc + Math.max(0, i.amount - i.paidAmount), 0);
        const points = db.violations
          .filter((v) => v.studentId === s.id)
          .reduce((acc, v) => acc + v.points, 0);
        const att = db.attendances.find((a) => a.studentId === s.id && a.date === reportDate);
        const isAbsent = att ? att.status !== 'H' : false;
        return {student: s, arrears, points, standing: getViolationStanding(points), att, isAbsent};
      })
      .filter((row) => {
        if (classFilter !== 'ALL' && row.student.classId !== classFilter) return false;
        if (quickFilter === 'SPP' && row.arrears <= 0) return false;
        if (quickFilter === 'SP' && row.points < 25) return false;
        if (quickFilter === 'ABSEN' && !row.isAbsent) return false;
        if (!q) return true;
        return (
          row.student.name.toLowerCase().includes(q) ||
          row.student.nis.toLowerCase().includes(q) ||
          row.student.parentName.toLowerCase().includes(q)
        );
      });
  }, [db.students, db.invoices, db.violations, db.attendances, search, classFilter, quickFilter, reportDate]);

  const selectedStudent = useMemo(
    () => db.students.find((s) => s.id === selectedId) ?? enrichedStudents[0]?.student ?? null,
    [db.students, selectedId, enrichedStudents],
  );

  // Sync phone & generated template when student/template/date changes
  useEffect(() => {
    if (!selectedStudent) return;
    setPhoneInput(selectedStudent.parentPhone || selectedStudent.phone || '');
    setMessage(buildWaReportMessage(db, selectedStudent, template, reportDate));
  }, [selectedStudent?.id, template, reportDate, db.updatedAt]);

  const normalizedPhone = normalizeWaPhone(phoneInput);
  const waUrl = buildWaLink(phoneInput, message);

  const handleResetTemplate = () => {
    if (!selectedStudent) return;
    setMessage(buildWaReportMessage(db, selectedStudent, template, reportDate));
    onNotify('Pesan dikembalikan ke template otomatis terbaru.');
  };

  const handleSavePhone = () => {
    if (!selectedStudent) return;
    onSaveStudent({...selectedStudent, parentPhone: phoneInput.trim()});
    onNotify(`Nomor WhatsApp wali ${selectedStudent.name} berhasil disimpan.`);
  };

  const recordLog = () => {
    if (!selectedStudent) return;
    onLogReport({
      studentId: selectedStudent.id,
      parentName: selectedStudent.parentName || 'Orang Tua / Wali',
      phone: normalizedPhone || phoneInput.trim() || '-',
      template,
      date: getTodayIso(),
      time: getCurrentTimeHm(),
      messagePreview: message.replace(/\*/g, '').slice(0, 140),
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      recordLog();
      onNotify('Pesan laporan disalin ke clipboard.');
    } catch {
      onNotify('Gagal menyalin pesan. Blok teks lalu salin manual.', 'error');
    }
  };

  // Safe React rendering of WhatsApp *bold* lines without dangerouslySetInnerHTML
  const renderWaFormattedLines = (text: string) => {
    return text.split('\n').map((line, lineIdx) => {
      const segments = line.split(/(\*[^*]+\*)/g);
      return (
        <p key={lineIdx} className={line === '' ? 'h-2.5' : 'leading-relaxed'}>
          {segments.map((seg, i) => {
            if (seg.startsWith('*') && seg.endsWith('*') && seg.length > 2) {
              return (
                <strong key={i} className="font-semibold text-slate-900">
                  {seg.slice(1, -1)}
                </strong>
              );
            }
            return <React.Fragment key={i}>{seg}</React.Fragment>;
          })}
        </p>
      );
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Laporan WhatsApp Wali Murid</h1>
          <p className="mt-1 text-xs text-slate-500">
            Susun laporan otomatis dari data absensi, nilai, skor pelanggaran, dan tagihan SPP lalu kirim langsung ke WhatsApp wali
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>Tanggal laporan:</span>
          <input
            type="date"
            value={reportDate}
            onChange={(e) => setReportDate(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-800"
            aria-label="Tanggal acuan laporan"
          />
        </div>
      </div>

      {db.students.length === 0 ? (
        <EmptyState
          title="Belum ada data siswa"
          description="Tambahkan data siswa beserta nomor WhatsApp orang tua/wali terlebih dahulu di menu Data Siswa."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left Student Picker */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-5 xl:col-span-4">
            <div className="space-y-3 border-b border-slate-200 p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari siswa, NIS, atau nama wali..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/60 py-1.5 pl-9 pr-3 text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700"
                  aria-label="Filter kelas"
                >
                  <option value="ALL">Semua Kelas</option>
                  {db.classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={quickFilter}
                  onChange={(e) => setQuickFilter(e.target.value as 'ALL' | 'SPP' | 'SP' | 'ABSEN')}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700"
                  aria-label="Filter prioritas"
                >
                  <option value="ALL">Semua Siswa</option>
                  <option value="SPP">Ada Tunggakan SPP</option>
                  <option value="SP">Skor SP 1–3 (≥ 25)</option>
                  <option value="ABSEN">Tidak Hadir ({formatDateId(reportDate)})</option>
                </select>
              </div>
            </div>

            <div className="max-h-[540px] divide-y divide-slate-100 overflow-y-auto">
              {enrichedStudents.length === 0 ? (
                <p className="px-4 py-10 text-center text-xs text-slate-500">
                  Tidak ada siswa yang sesuai filter.
                </p>
              ) : (
                enrichedStudents.map((row) => {
                  const active = selectedStudent?.id === row.student.id;
                  return (
                    <button
                      key={row.student.id}
                      type="button"
                      onClick={() => setSelectedId(row.student.id)}
                      className={`flex w-full items-start justify-between gap-3 px-4 py-3 text-left transition-colors ${
                        active ? 'bg-teal-50/80' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className={`text-xs font-semibold truncate ${active ? 'text-teal-900' : 'text-slate-900'}`}>
                          {row.student.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 truncate">
                          {getClassName(row.student.classId)} · Wali: {row.student.parentName || '-'}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500">
                          <span className={row.points >= 25 ? 'font-medium text-amber-700' : ''}>
                            Poin: {row.points}
                          </span>
                          <span className="mx-1.5 text-slate-300">·</span>
                          <span className={row.arrears > 0 ? 'font-medium text-red-700' : 'text-emerald-700'}>
                            {row.arrears > 0 ? formatRupiah(row.arrears) : 'SPP Lunas'}
                          </span>
                        </p>
                      </div>
                      <span className="font-mono text-[10px] tabular-nums text-slate-400 shrink-0">
                        {row.student.nis}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Composer & Preview */}
          <div className="space-y-5 lg:col-span-7 xl:col-span-8">
            {selectedStudent && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-5">
                {/* Recipient header */}
                <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-end">
                  <div>
                    <p className="text-[11px] text-slate-400">Tujuan Orang Tua / Wali Siswa</p>
                    <h2 className="text-base font-semibold text-slate-900">
                      {selectedStudent.parentName || 'Orang Tua / Wali'}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        (Wali dari {selectedStudent.name} · {getClassName(selectedStudent.classId)})
                      </span>
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className="w-44 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                      aria-label="Nomor WhatsApp wali murid"
                    />
                    {phoneInput.trim() !== (selectedStudent.parentPhone || '') && (
                      <button
                        type="button"
                        onClick={handleSavePhone}
                        className={btnSecondaryClass}
                        title="Simpan nomor ke biodata siswa"
                      >
                        <Save className="h-3.5 w-3.5" />
                        Simpan
                      </button>
                    )}
                  </div>
                </div>

                {/* Template selector */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
                    {TEMPLATES.map((t) => (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => setTemplate(t.key)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          template === t.key ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleResetTemplate}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-teal-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Template
                  </button>
                </div>

                {/* Editor + Live WA Preview split */}
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="wa-message-editor" className="text-xs font-medium text-slate-700">
                      Edit Isi Pesan
                    </label>
                    <textarea
                      id="wa-message-editor"
                      rows={12}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs leading-relaxed text-slate-800 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-slate-700">Pratinjau Pesan WhatsApp</p>
                    <div className="h-[268px] overflow-y-auto rounded-lg border border-slate-200 bg-slate-100 p-4">
                      <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/90 p-3.5 text-xs text-slate-800 shadow-xs">
                        {renderWaFormattedLines(message)}
                        <p className="mt-2 text-right font-mono text-[10px] text-slate-400">
                          {getCurrentTimeHm()}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <p className="font-mono text-[11px] text-slate-500">
                    {normalizedPhone
                      ? `Format tujuan: +${normalizedPhone}`
                      : 'Masukkan nomor WhatsApp valid (contoh: 0812xxxxxxxx)'}
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button type="button" onClick={handleCopy} className={btnSecondaryClass}>
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? 'Tersalin' : 'Salin Pesan'}
                    </button>
                    {waUrl ? (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          recordLog();
                          onNotify(`Membuka WhatsApp untuk wali ${selectedStudent.name}.`);
                        }}
                        className={btnPrimaryClass}
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Kirim via WhatsApp
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <button type="button" disabled className={`${btnPrimaryClass} opacity-50`}>
                        <MessageSquare className="h-3.5 w-3.5" />
                        Kirim via WhatsApp
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Sent Log History */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-5 py-3.5">
                <h2 className="text-sm font-semibold text-slate-900">Riwayat Pengiriman Laporan</h2>
                <p className="text-xs text-slate-500">
                  Catatan laporan yang disalin atau dikirim ke WhatsApp wali murid ({db.waLogs.length} riwayat)
                </p>
              </div>
              {db.waLogs.length === 0 ? (
                <p className="px-5 py-8 text-center text-xs text-slate-500">
                  Belum ada riwayat pengiriman laporan WhatsApp.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 font-medium text-slate-500">
                        <th className="px-5 py-2.5">Waktu</th>
                        <th className="px-5 py-2.5">Siswa & Wali</th>
                        <th className="px-5 py-2.5">Nomor WA</th>
                        <th className="px-5 py-2.5">Jenis Laporan</th>
                        <th className="px-5 py-2.5 text-right">Hapus</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {db.waLogs.slice(0, 15).map((log) => {
                        const st = db.students.find((s) => s.id === log.studentId);
                        return (
                          <tr key={log.id} className="hover:bg-slate-50/60">
                            <td className="px-5 py-2.5 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                              {formatDateId(log.date)} · {log.time}
                            </td>
                            <td className="px-5 py-2.5">
                              <span className="font-medium text-slate-900">{st?.name ?? 'Siswa'}</span>
                              <span className="ml-1.5 text-slate-500">({log.parentName})</span>
                            </td>
                            <td className="px-5 py-2.5 font-mono tabular-nums text-slate-600">
                              +{log.phone}
                            </td>
                            <td className="px-5 py-2.5 text-slate-700 whitespace-nowrap">
                              {getWaTemplateLabel(log.template)}
                            </td>
                            <td className="px-5 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => onDeleteLog(log.id)}
                                aria-label="Hapus riwayat"
                                className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
