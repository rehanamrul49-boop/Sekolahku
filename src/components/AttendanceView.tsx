import React, {useEffect, useMemo, useState} from 'react';
import {CheckCheck, Download, Save} from 'lucide-react';
import {AttendanceRecord, AttendanceStatus, SchoolDatabase} from '../types';
import {exportToCsv, formatDateId, getCurrentMonthIso, getTodayIso} from '../utils';
import {btnPrimaryClass, btnSecondaryClass, EmptyState} from './ui';

interface AttendanceViewProps {
  db: SchoolDatabase;
  onSaveBatch: (records: Omit<AttendanceRecord, 'id'>[]) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

const STATUS_OPTIONS: {value: AttendanceStatus; label: string; activeClass: string}[] = [
  {value: 'H', label: 'Hadir', activeClass: 'bg-emerald-700 text-white border-emerald-700'},
  {value: 'S', label: 'Sakit', activeClass: 'bg-amber-600 text-white border-amber-600'},
  {value: 'I', label: 'Izin', activeClass: 'bg-sky-700 text-white border-sky-700'},
  {value: 'A', label: 'Alpa', activeClass: 'bg-red-700 text-white border-red-700'},
];

export function AttendanceView({db, onSaveBatch, onNotify}: AttendanceViewProps) {
  const [tab, setTab] = useState<'harian' | 'rekap'>('harian');
  const [date, setDate] = useState(getTodayIso());
  const [month, setMonth] = useState(getCurrentMonthIso());
  const [classId, setClassId] = useState(db.classes[0]?.id ?? '');
  const [draft, setDraft] = useState<Record<string, {status: AttendanceStatus; note: string}>>({});

  const classStudents = useMemo(
    () => db.students.filter((s) => s.classId === classId && s.status === 'Aktif'),
    [db.students, classId],
  );

  useEffect(() => {
    const next: Record<string, {status: AttendanceStatus; note: string}> = {};
    classStudents.forEach((s) => {
      const existing = db.attendances.find((a) => a.date === date && a.studentId === s.id);
      next[s.id] = existing ? {status: existing.status, note: existing.note} : {status: 'H', note: ''};
    });
    setDraft(next);
  }, [date, classId, classStudents, db.attendances]);

  const dailySummary = useMemo(() => {
    let h = 0;
    let s = 0;
    let i = 0;
    let a = 0;
    classStudents.forEach((st) => {
      const val = draft[st.id]?.status ?? 'H';
      if (val === 'H') h++;
      else if (val === 'S') s++;
      else if (val === 'I') i++;
      else a++;
    });
    return {h, s, i, a, total: classStudents.length};
  }, [classStudents, draft]);

  const markAllPresent = () => {
    const next: Record<string, {status: AttendanceStatus; note: string}> = {};
    classStudents.forEach((s) => {
      next[s.id] = {status: 'H', note: ''};
    });
    setDraft(next);
  };

  const handleSave = () => {
    const records: Omit<AttendanceRecord, 'id'>[] = classStudents.map((s) => ({
      date,
      classId,
      studentId: s.id,
      status: draft[s.id]?.status ?? 'H',
      note: draft[s.id]?.note ?? '',
    }));
    onSaveBatch(records);
    onNotify(`Absensi ${formatDateId(date)} berhasil disimpan (${records.length} siswa).`);
  };

  const monthlyRecap = useMemo(() => {
    return classStudents.map((s) => {
      const recs = db.attendances.filter((a) => a.studentId === s.id && a.date.startsWith(month));
      const h = recs.filter((r) => r.status === 'H').length;
      const sk = recs.filter((r) => r.status === 'S').length;
      const iz = recs.filter((r) => r.status === 'I').length;
      const al = recs.filter((r) => r.status === 'A').length;
      const pct = recs.length > 0 ? Math.round((h / recs.length) * 100) : 0;
      return {student: s, h, s: sk, i: iz, a: al, total: recs.length, pct};
    });
  }, [classStudents, db.attendances, month]);

  const handleExportRecap = () => {
    const clsName = db.classes.find((c) => c.id === classId)?.name ?? 'kelas';
    exportToCsv(
      `rekap-absensi-${clsName}-${month}.csv`,
      ['NIS', 'Nama Siswa', 'Hadir', 'Sakit', 'Izin', 'Alpa', 'Total Hari', 'Persentase Hadir'],
      monthlyRecap.map((r) => [r.student.nis, r.student.name, r.h, r.s, r.i, r.a, r.total, `${r.pct}%`]),
    );
    onNotify('Rekap absensi bulanan berhasil diekspor ke CSV.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Absensi Siswa</h1>
          <p className="mt-1 text-xs text-slate-500">
            Pencatatan kehadiran harian (Hadir, Sakit, Izin, Alpa) dan rekapitulasi bulanan per kelas
          </p>
        </div>
        {tab === 'harian' ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={markAllPresent} className={btnSecondaryClass}>
              <CheckCheck className="h-3.5 w-3.5" />
              Semua Hadir
            </button>
            <button type="button" onClick={handleSave} className={btnPrimaryClass} disabled={classStudents.length === 0}>
              <Save className="h-3.5 w-3.5" />
              Simpan Absensi
            </button>
          </div>
        ) : (
          <button type="button" onClick={handleExportRecap} className={btnSecondaryClass}>
            <Download className="h-3.5 w-3.5" />
            Ekspor Rekap CSV
          </button>
        )}
      </div>

      {/* Controls bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setTab('harian')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'harian' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Input Harian
          </button>
          <button
            type="button"
            onClick={() => setTab('rekap')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'rekap' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Rekap Bulanan
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-teal-600 focus:outline-none"
            aria-label="Pilih kelas"
          >
            {db.classes.map((c) => (
              <option key={c.id} value={c.id}>
                Kelas {c.name}
              </option>
            ))}
          </select>

          {tab === 'harian' ? (
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
              aria-label="Tanggal absensi"
            />
          ) : (
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
              aria-label="Bulan rekap"
            />
          )}
        </div>
      </div>

      {classStudents.length === 0 ? (
        <EmptyState
          title="Belum ada siswa aktif di kelas ini"
          description="Pilih kelas lain atau tambahkan siswa terlebih dahulu di menu Data Siswa."
        />
      ) : tab === 'harian' ? (
        <>
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-5">
            <div className="bg-white px-5 py-3.5">
              <p className="text-[11px] text-slate-500">Total Siswa</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900">{dailySummary.total}</p>
            </div>
            <div className="bg-white px-5 py-3.5">
              <p className="text-[11px] text-slate-500">Hadir</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-700">{dailySummary.h}</p>
            </div>
            <div className="bg-white px-5 py-3.5">
              <p className="text-[11px] text-slate-500">Sakit</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-amber-700">{dailySummary.s}</p>
            </div>
            <div className="bg-white px-5 py-3.5">
              <p className="text-[11px] text-slate-500">Izin</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-sky-700">{dailySummary.i}</p>
            </div>
            <div className="bg-white px-5 py-3.5">
              <p className="text-[11px] text-slate-500">Alpa</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-red-700">{dailySummary.a}</p>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="px-5 py-3 w-28">NIS</th>
                    <th className="px-5 py-3">Nama Siswa</th>
                    <th className="px-5 py-3">Status Kehadiran</th>
                    <th className="px-5 py-3">Keterangan / Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classStudents.map((s) => {
                    const entry = draft[s.id] ?? {status: 'H' as AttendanceStatus, note: ''};
                    return (
                      <tr key={s.id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-600">{s.nis}</td>
                        <td className="px-5 py-3 font-medium text-slate-900 whitespace-nowrap">{s.name}</td>
                        <td className="px-5 py-3">
                          <div className="inline-flex items-center gap-1.5">
                            {STATUS_OPTIONS.map((opt) => (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    [s.id]: {...entry, status: opt.value},
                                  }))
                                }
                                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                                  entry.status === opt.value
                                    ? opt.activeClass
                                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <input
                            type="text"
                            value={entry.note}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                [s.id]: {...entry, note: e.target.value},
                              }))
                            }
                            placeholder="Opsional (mis. surat dokter)"
                            className="w-full min-w-[200px] rounded-md border border-slate-200 bg-slate-50/50 px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">NIS</th>
                  <th className="px-5 py-3">Nama Siswa</th>
                  <th className="px-5 py-3 text-right">Hadir</th>
                  <th className="px-5 py-3 text-right">Sakit</th>
                  <th className="px-5 py-3 text-right">Izin</th>
                  <th className="px-5 py-3 text-right">Alpa</th>
                  <th className="px-5 py-3 text-right">Total Hari</th>
                  <th className="px-5 py-3 text-right">Kehadiran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthlyRecap.map((r) => (
                  <tr key={r.student.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-600">{r.student.nis}</td>
                    <td className="px-5 py-3 font-medium text-slate-900">{r.student.name}</td>
                    <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-emerald-700">{r.h}</td>
                    <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-amber-700">{r.s}</td>
                    <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-sky-700">{r.i}</td>
                    <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-red-700">{r.a}</td>
                    <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-slate-600">{r.total}</td>
                    <td className="px-5 py-3 text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                      {r.total > 0 ? `${r.pct}%` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
