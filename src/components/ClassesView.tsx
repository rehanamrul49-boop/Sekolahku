import React, {useState} from 'react';
import {Pencil, Plus, Trash2} from 'lucide-react';
import {ClassRoom, SchoolDatabase} from '../types';
import {
  btnPrimaryClass,
  btnSecondaryClass,
  ConfirmDialog,
  EmptyState,
  Field,
  inputClass,
  Modal,
} from './ui';

interface ClassesViewProps {
  db: SchoolDatabase;
  onSave: (cls: Omit<ClassRoom, 'id'> & {id?: string}) => void;
  onDelete: (id: string) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

export function ClassesView({db, onSave, onDelete, onNotify}: ClassesViewProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<(Omit<ClassRoom, 'id'> & {id?: string}) | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClassRoom | null>(null);
  const [levelFilter, setLevelFilter] = useState<'ALL' | 'X' | 'XI' | 'XII'>('ALL');
  const [errorMsg, setErrorMsg] = useState('');

  const visibleClasses = db.classes.filter((c) => levelFilter === 'ALL' || c.level === levelFilter);

  const openCreate = () => {
    setErrorMsg('');
    setEditing({
      name: '',
      level: 'X',
      major: 'Umum (Fase E)',
      homeroomTeacherId: db.teachers[0]?.id ?? '',
      room: '',
      capacity: 32,
      academicYear: db.profile.academicYear,
    });
    setFormOpen(true);
  };

  const openEdit = (cls: ClassRoom) => {
    setErrorMsg('');
    setEditing({...cls});
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.name.trim() || !editing.room.trim()) {
      setErrorMsg('Nama kelas dan ruang kelas wajib diisi.');
      return;
    }
    onSave({...editing, name: editing.name.trim(), room: editing.room.trim()});
    setFormOpen(false);
    onNotify(editing.id ? 'Data kelas berhasil diperbarui.' : 'Kelas baru berhasil ditambahkan.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Kelas & Rombel</h1>
          <p className="mt-1 text-xs text-slate-500">
            Pengelolaan rombongan belajar, wali kelas, ruangan, dan daya tampung Tahun Ajaran {db.profile.academicYear}
          </p>
        </div>
        <button type="button" onClick={openCreate} className={btnPrimaryClass}>
          <Plus className="h-3.5 w-3.5" />
          Tambah Kelas
        </button>
      </div>

      <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
        {(['ALL', 'X', 'XI', 'XII'] as const).map((lvl) => (
          <button
            key={lvl}
            type="button"
            onClick={() => setLevelFilter(lvl)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              levelFilter === lvl ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {lvl === 'ALL' ? 'Semua Tingkat' : `Kelas ${lvl}`}
          </button>
        ))}
      </div>

      {visibleClasses.length === 0 ? (
        <EmptyState
          title="Belum ada data kelas"
          description="Tambahkan rombongan belajar baru untuk mulai mengelola siswa dan jadwal."
          actionLabel="Tambah Kelas"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleClasses.map((cls) => {
            const teacher = db.teachers.find((t) => t.id === cls.homeroomTeacherId);
            const activeCount = db.students.filter((s) => s.classId === cls.id && s.status === 'Aktif').length;
            const totalCount = db.students.filter((s) => s.classId === cls.id).length;
            const maleCount = db.students.filter((s) => s.classId === cls.id && s.gender === 'L').length;
            const femaleCount = totalCount - maleCount;
            const pct = cls.capacity > 0 ? Math.min(100, Math.round((activeCount / cls.capacity) * 100)) : 0;

            return (
              <div key={cls.id} className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        Tingkat {cls.level} · {cls.room}
                      </p>
                      <h2 className="mt-1 text-lg font-semibold text-slate-900">{cls.name}</h2>
                      <p className="text-xs text-slate-500">{cls.major}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(cls)}
                        aria-label={`Ubah kelas ${cls.name}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(cls)}
                        aria-label={`Hapus kelas ${cls.name}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-3.5 text-xs">
                    <p className="text-slate-400">Wali Kelas</p>
                    <p className="mt-0.5 font-medium text-slate-800">{teacher?.name ?? 'Belum ditetapkan'}</p>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-slate-500">
                      L: <span className="font-mono tabular-nums text-slate-700">{maleCount}</span> · P:{' '}
                      <span className="font-mono tabular-nums text-slate-700">{femaleCount}</span>
                    </span>
                    <span className="font-mono tabular-nums font-medium text-slate-900">
                      {activeCount} / {cls.capacity} kursi
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-teal-700"
                      style={{width: `${Math.max(pct, activeCount > 0 ? 6 : 0)}%`}}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing?.id ? 'Ubah Kelas / Rombel' : 'Tambah Kelas Baru'}
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryClass}>
              Batal
            </button>
            <button type="submit" form="class-form" className={btnPrimaryClass}>
              Simpan Kelas
            </button>
          </>
        }
      >
        {editing && (
          <form id="class-form" onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {errorMsg}
              </p>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Nama Kelas" required>
                <input
                  type="text"
                  value={editing.name}
                  onChange={(e) => setEditing({...editing, name: e.target.value})}
                  className={inputClass}
                  placeholder="Contoh: X-3 atau XI-IPA-2"
                />
              </Field>
              <Field label="Tingkat">
                <select
                  value={editing.level}
                  onChange={(e) => setEditing({...editing, level: e.target.value as 'X' | 'XI' | 'XII'})}
                  className={inputClass}
                >
                  <option value="X">Kelas X</option>
                  <option value="XI">Kelas XI</option>
                  <option value="XII">Kelas XII</option>
                </select>
              </Field>
              <Field label="Peminatan / Fase">
                <input
                  type="text"
                  value={editing.major}
                  onChange={(e) => setEditing({...editing, major: e.target.value})}
                  className={inputClass}
                  placeholder="Umum (Fase E) / MIPA / IPS"
                />
              </Field>
              <Field label="Ruang Kelas" required>
                <input
                  type="text"
                  value={editing.room}
                  onChange={(e) => setEditing({...editing, room: e.target.value})}
                  className={inputClass}
                  placeholder="R. 103"
                />
              </Field>
              <Field label="Kapasitas Kursi">
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={editing.capacity}
                  onChange={(e) => setEditing({...editing, capacity: Number(e.target.value) || 30})}
                  className={`${inputClass} font-mono`}
                />
              </Field>
              <Field label="Tahun Ajaran">
                <input
                  type="text"
                  value={editing.academicYear}
                  onChange={(e) => setEditing({...editing, academicYear: e.target.value})}
                  className={`${inputClass} font-mono`}
                />
              </Field>
            </div>
            <Field label="Wali Kelas">
              <select
                value={editing.homeroomTeacherId}
                onChange={(e) => setEditing({...editing, homeroomTeacherId: e.target.value})}
                className={inputClass}
              >
                <option value="">-- Pilih Wali Kelas --</option>
                {db.teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </Field>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            const hasStudents = db.students.some((s) => s.classId === deleteTarget.id);
            if (hasStudents) {
              onNotify('Kelas tidak dapat dihapus karena masih memiliki siswa terdaftar.', 'error');
              return;
            }
            onDelete(deleteTarget.id);
            onNotify(`Kelas ${deleteTarget.name} berhasil dihapus.`);
          }
        }}
        title="Hapus Kelas"
        description={`Apakah Anda yakin ingin menghapus kelas ${deleteTarget?.name ?? ''}? Pastikan tidak ada siswa aktif di dalamnya.`}
      />
    </div>
  );
}
