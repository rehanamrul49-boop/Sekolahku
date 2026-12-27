import React, {useMemo, useState} from 'react';
import {Plus, Printer, Trash2} from 'lucide-react';
import {PERIOD_TIMES} from '../data/seed';
import {DayOfWeek, ScheduleSlot, SchoolDatabase} from '../types';
import {btnPrimaryClass, btnSecondaryClass, EmptyState, Field, inputClass, Modal} from './ui';

interface ScheduleViewProps {
  db: SchoolDatabase;
  onSave: (slot: Omit<ScheduleSlot, 'id'> & {id?: string}) => void;
  onDelete: (id: string) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

const DAYS: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8];

export function ScheduleView({db, onSave, onDelete, onNotify}: ScheduleViewProps) {
  const [viewMode, setViewMode] = useState<'kelas' | 'guru'>('kelas');
  const [selectedClassId, setSelectedClassId] = useState(db.classes[0]?.id ?? '');
  const [selectedTeacherId, setSelectedTeacherId] = useState(db.teachers[0]?.id ?? '');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<(Omit<ScheduleSlot, 'id'> & {id?: string}) | null>(null);
  const [conflictMsg, setConflictMsg] = useState('');

  const filteredSlots = useMemo(() => {
    if (viewMode === 'kelas') {
      return db.schedules.filter((s) => s.classId === selectedClassId);
    }
    return db.schedules.filter((s) => s.teacherId === selectedTeacherId);
  }, [db.schedules, viewMode, selectedClassId, selectedTeacherId]);

  const openCreate = (day: DayOfWeek = 'Senin', period = 1) => {
    setConflictMsg('');
    const pTime = PERIOD_TIMES[period] ?? {start: '07:00', end: '07:45'};
    const cls = db.classes.find((c) => c.id === selectedClassId) ?? db.classes[0];
    setEditing({
      classId: viewMode === 'kelas' ? selectedClassId : cls?.id ?? '',
      day,
      period,
      startTime: pTime.start,
      endTime: pTime.end,
      subject: db.subjects[0] ?? 'Matematika',
      teacherId: viewMode === 'guru' ? selectedTeacherId : db.teachers[0]?.id ?? '',
      room: cls?.room ?? 'R. 101',
    });
    setFormOpen(true);
  };

  const openEdit = (slot: ScheduleSlot) => {
    setConflictMsg('');
    setEditing({...slot});
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const conflictClass = db.schedules.find(
      (s) => s.id !== editing.id && s.day === editing.day && s.period === editing.period && s.classId === editing.classId,
    );
    if (conflictClass) {
      setConflictMsg(`Jadwal bentrok: kelas ini sudah ada mata pelajaran ${conflictClass.subject} di jam tersebut.`);
      return;
    }
    const conflictTeacher = db.schedules.find(
      (s) => s.id !== editing.id && s.day === editing.day && s.period === editing.period && s.teacherId === editing.teacherId,
    );
    if (conflictTeacher) {
      const otherCls = db.classes.find((c) => c.id === conflictTeacher.classId)?.name ?? 'kelas lain';
      setConflictMsg(`Jadwal bentrok: guru sudah mengajar ${conflictTeacher.subject} di ${otherCls} pada jam yang sama.`);
      return;
    }
    onSave(editing);
    setFormOpen(false);
    onNotify(editing.id ? 'Jadwal pelajaran diperbarui.' : 'Sesi jadwal baru ditambahkan.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end no-print">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Jadwal Pelajaran</h1>
          <p className="mt-1 text-xs text-slate-500">
            Susun jadwal mingguan per kelas atau per guru dengan deteksi bentrok otomatis
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={() => window.print()} className={btnSecondaryClass}>
            <Printer className="h-3.5 w-3.5" />
            Cetak Jadwal
          </button>
          <button type="button" onClick={() => openCreate()} className={btnPrimaryClass}>
            <Plus className="h-3.5 w-3.5" />
            Tambah Sesi
          </button>
        </div>
      </div>

      {/* Mode and selector */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between no-print">
        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setViewMode('kelas')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              viewMode === 'kelas' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Berdasarkan Kelas
          </button>
          <button
            type="button"
            onClick={() => setViewMode('guru')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              viewMode === 'guru' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Berdasarkan Guru
          </button>
        </div>

        {viewMode === 'kelas' ? (
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-teal-600 focus:outline-none"
            aria-label="Pilih kelas"
          >
            {db.classes.map((c) => (
              <option key={c.id} value={c.id}>
                Kelas {c.name} — {c.room}
              </option>
            ))}
          </select>
        ) : (
          <select
            value={selectedTeacherId}
            onChange={(e) => setSelectedTeacherId(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-teal-600 focus:outline-none"
            aria-label="Pilih guru"
          >
            {db.teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {db.classes.length === 0 ? (
        <EmptyState
          title="Belum ada data kelas"
          description="Tambahkan kelas terlebih dahulu sebelum menyusun jadwal pelajaran."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white print-only-sheet">
          <div className="hidden border-b border-slate-200 px-5 py-4 print:block">
            <p className="text-xs font-medium text-teal-700">{db.profile.name}</p>
            <h2 className="text-lg font-semibold text-slate-900">
              Jadwal Pelajaran{' '}
              {viewMode === 'kelas'
                ? `Kelas ${db.classes.find((c) => c.id === selectedClassId)?.name ?? ''}`
                : db.teachers.find((t) => t.id === selectedTeacherId)?.name ?? ''}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="w-28 px-4 py-3">Jam</th>
                  {DAYS.map((d) => (
                    <th key={d} className="border-l border-slate-200 px-3 py-3">
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {PERIODS.map((period) => {
                  const pt = PERIOD_TIMES[period];
                  return (
                    <tr key={period}>
                      <td className="px-4 py-3 align-top">
                        <div className="text-xs font-semibold text-slate-900">Jam {period}</div>
                        <div className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500">
                          {pt.start}–{pt.end}
                        </div>
                      </td>
                      {DAYS.map((day) => {
                        const slot = filteredSlots.find((s) => s.day === day && s.period === period);
                        if (!slot) {
                          return (
                            <td
                              key={day}
                              className="border-l border-slate-100 p-2 align-top transition-colors hover:bg-slate-50/80"
                            >
                              <button
                                type="button"
                                onClick={() => openCreate(day, period)}
                                className="flex h-14 w-full items-center justify-center rounded-md text-xs text-transparent transition-colors hover:border hover:border-dashed hover:border-slate-300 hover:text-slate-500 no-print"
                                aria-label={`Tambah jadwal ${day} jam ${period}`}
                              >
                                + Tambah
                              </button>
                            </td>
                          );
                        }
                        const teacher = db.teachers.find((t) => t.id === slot.teacherId);
                        const cls = db.classes.find((c) => c.id === slot.classId);
                        return (
                          <td key={day} className="border-l border-slate-100 p-2 align-top">
                            <button
                              type="button"
                              onClick={() => openEdit(slot)}
                              className="w-full rounded-lg border border-teal-200/70 bg-teal-50/50 p-2.5 text-left transition-colors hover:border-teal-400 hover:bg-teal-50"
                            >
                              <div className="text-xs font-semibold text-slate-900 truncate">{slot.subject}</div>
                              <div className="mt-0.5 text-[11px] text-slate-600 truncate">
                                {viewMode === 'kelas' ? teacher?.name ?? '-' : `Kelas ${cls?.name ?? '-'}`}
                              </div>
                              <div className="mt-0.5 font-mono text-[10px] text-slate-500">{slot.room}</div>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing?.id ? 'Ubah Sesi Jadwal' : 'Tambah Sesi Jadwal'}
        maxWidthClass="max-w-lg"
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <div>
              {editing?.id && (
                <button
                  type="button"
                  onClick={() => {
                    onDelete(editing.id!);
                    setFormOpen(false);
                    onNotify('Sesi jadwal dihapus.');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus Sesi
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryClass}>
                Batal
              </button>
              <button type="submit" form="schedule-form" className={btnPrimaryClass}>
                Simpan
              </button>
            </div>
          </div>
        }
      >
        {editing && (
          <form id="schedule-form" onSubmit={handleSubmit} className="space-y-4">
            {conflictMsg && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {conflictMsg}
              </p>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Hari" required>
                <select
                  value={editing.day}
                  onChange={(e) => setEditing({...editing, day: e.target.value as DayOfWeek})}
                  className={inputClass}
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Jam Pelajaran Ke-" required>
                <select
                  value={editing.period}
                  onChange={(e) => {
                    const p = Number(e.target.value);
                    const pt = PERIOD_TIMES[p] ?? {start: '07:00', end: '07:45'};
                    setEditing({...editing, period: p, startTime: pt.start, endTime: pt.end});
                  }}
                  className={inputClass}
                >
                  {PERIODS.map((p) => (
                    <option key={p} value={p}>
                      Jam {p} ({PERIOD_TIMES[p].start}–{PERIOD_TIMES[p].end})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Kelas" required>
                <select
                  value={editing.classId}
                  onChange={(e) => {
                    const c = db.classes.find((x) => x.id === e.target.value);
                    setEditing({...editing, classId: e.target.value, room: c?.room ?? editing.room});
                  }}
                  className={inputClass}
                >
                  {db.classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      Kelas {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Ruangan">
                <input
                  type="text"
                  value={editing.room}
                  onChange={(e) => setEditing({...editing, room: e.target.value})}
                  className={inputClass}
                />
              </Field>
            </div>
            <Field label="Mata Pelajaran" required>
              <select
                value={editing.subject}
                onChange={(e) => setEditing({...editing, subject: e.target.value})}
                className={inputClass}
              >
                {db.subjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Guru Pengampu" required>
              <select
                value={editing.teacherId}
                onChange={(e) => setEditing({...editing, teacherId: e.target.value})}
                className={inputClass}
              >
                {db.teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.subject})
                  </option>
                ))}
              </select>
            </Field>
          </form>
        )}
      </Modal>
    </div>
  );
}
