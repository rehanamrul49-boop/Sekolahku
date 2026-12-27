import React, {useMemo, useState} from 'react';
import {Download, Pencil, Plus, Search, Trash2} from 'lucide-react';
import {Gender, SchoolDatabase, StaffStatus, Teacher} from '../types';
import {exportToCsv} from '../utils';
import {
  btnPrimaryClass,
  btnSecondaryClass,
  ConfirmDialog,
  EmptyState,
  Field,
  inputClass,
  Modal,
} from './ui';

interface TeachersViewProps {
  db: SchoolDatabase;
  onSave: (teacher: Omit<Teacher, 'id'> & {id?: string}) => void;
  onDelete: (id: string) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

const emptyTeacher = (): Omit<Teacher, 'id'> => ({
  nip: '',
  nuptk: '',
  name: '',
  gender: 'L',
  role: 'Guru Mapel',
  subject: 'Matematika',
  employmentStatus: 'PNS',
  phone: '',
  email: '',
  education: 'S1 Pendidikan',
  joinYear: '2026',
  isActive: true,
});

export function TeachersView({db, onSave, onDelete, onNotify}: TeachersViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<(Omit<Teacher, 'id'> & {id?: string}) | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Teacher | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.teachers.filter((t) => {
      if (statusFilter !== 'ALL' && t.employmentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.nip.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.role.toLowerCase().includes(q)
      );
    });
  }, [db.teachers, search, statusFilter]);

  const openCreate = () => {
    setErrorMsg('');
    setEditing(emptyTeacher());
    setFormOpen(true);
  };

  const openEdit = (t: Teacher) => {
    setErrorMsg('');
    setEditing({...t});
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.name.trim() || !editing.nip.trim()) {
      setErrorMsg('Nama lengkap beserta gelar dan NIP wajib diisi.');
      return;
    }
    onSave({...editing, name: editing.name.trim(), nip: editing.nip.trim()});
    setFormOpen(false);
    onNotify(editing.id ? 'Data pendidik berhasil diperbarui.' : 'Guru / staf baru berhasil ditambahkan.');
  };

  const handleExport = () => {
    exportToCsv(
      'data-guru-staf.csv',
      ['NIP', 'NUPTK', 'Nama', 'L/P', 'Jabatan', 'Mata Pelajaran', 'Status', 'Pendidikan', 'Telepon', 'Email', 'Tahun Masuk'],
      filtered.map((t) => [
        t.nip,
        t.nuptk,
        t.name,
        t.gender,
        t.role,
        t.subject,
        t.employmentStatus,
        t.education,
        t.phone,
        t.email,
        t.joinYear,
      ]),
    );
    onNotify('Data guru & staf berhasil diekspor ke CSV.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Data Guru & Staf</h1>
          <p className="mt-1 text-xs text-slate-500">
            <span className="font-mono tabular-nums text-slate-700">{filtered.length}</span> pendidik dan tenaga kependidikan
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={handleExport} className={btnSecondaryClass}>
            <Download className="h-3.5 w-3.5" />
            Ekspor CSV
          </button>
          <button type="button" onClick={openCreate} className={btnPrimaryClass}>
            <Plus className="h-3.5 w-3.5" />
            Tambah Guru / Staf
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, NIP, mata pelajaran, atau jabatan..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-teal-600 focus:outline-none"
          aria-label="Filter status kepegawaian"
        >
          <option value="ALL">Semua Status Kepegawaian</option>
          {['PNS', 'PPPK', 'GTY', 'GTT', 'Honorer'].map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Belum ada data guru atau staf yang sesuai"
          description="Sesuaikan kata kunci pencarian atau tambahkan pendidik baru."
          actionLabel="Tambah Guru / Staf"
          onAction={openCreate}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">NIP / NUPTK</th>
                  <th className="px-5 py-3">Nama Pendidik</th>
                  <th className="px-5 py-3">Jabatan & Mapel</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Kontak</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((t) => (
                  <tr key={t.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs tabular-nums whitespace-nowrap">
                      <div className="text-slate-900">{t.nip}</div>
                      <div className="text-slate-400">{t.nuptk || '-'}</div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900">{t.name}</div>
                      <div className="text-xs text-slate-500">{t.education} · Masuk {t.joinYear}</div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="text-xs font-medium text-slate-800">{t.role}</div>
                      <div className="text-xs text-slate-500">{t.subject}</div>
                    </td>
                    <td className="px-5 py-3 text-xs whitespace-nowrap">
                      <span className="font-medium text-slate-800">{t.employmentStatus}</span>
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span className={t.isActive ? 'text-emerald-700' : 'text-slate-400'}>
                        {t.isActive ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs">
                      <div className="font-mono tabular-nums text-slate-700">{t.phone || '-'}</div>
                      <div className="text-slate-500 truncate max-w-[200px]">{t.email || '-'}</div>
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(t)}
                          aria-label={`Ubah ${t.name}`}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(t)}
                          aria-label={`Hapus ${t.name}`}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing?.id ? 'Ubah Data Guru / Staf' : 'Tambah Guru / Staf Baru'}
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryClass}>
              Batal
            </button>
            <button type="submit" form="teacher-form" className={btnPrimaryClass}>
              Simpan Data
            </button>
          </>
        }
      >
        {editing && (
          <form id="teacher-form" onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {errorMsg}
              </p>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Nama Lengkap & Gelar" required>
                <input
                  type="text"
                  value={editing.name}
                  onChange={(e) => setEditing({...editing, name: e.target.value})}
                  className={inputClass}
                  placeholder="Contoh: Budi Santoso, S.Pd."
                />
              </Field>
              <Field label="Jabatan / Tugas Tambahan" required>
                <input
                  type="text"
                  value={editing.role}
                  onChange={(e) => setEditing({...editing, role: e.target.value})}
                  className={inputClass}
                  placeholder="Guru Mapel / Wali Kelas / Kepala TU"
                />
              </Field>
              <Field label="NIP" required>
                <input
                  type="text"
                  value={editing.nip}
                  onChange={(e) => setEditing({...editing, nip: e.target.value})}
                  className={`${inputClass} font-mono`}
                />
              </Field>
              <Field label="NUPTK">
                <input
                  type="text"
                  value={editing.nuptk}
                  onChange={(e) => setEditing({...editing, nuptk: e.target.value})}
                  className={`${inputClass} font-mono`}
                />
              </Field>
              <Field label="Mata Pelajaran Utama">
                <input
                  type="text"
                  value={editing.subject}
                  onChange={(e) => setEditing({...editing, subject: e.target.value})}
                  className={inputClass}
                  list="subject-options"
                />
                <datalist id="subject-options">
                  {db.subjects.map((sub) => (
                    <option key={sub} value={sub} />
                  ))}
                  <option value="Administrasi Sekolah" />
                </datalist>
              </Field>
              <Field label="Status Kepegawaian">
                <select
                  value={editing.employmentStatus}
                  onChange={(e) => setEditing({...editing, employmentStatus: e.target.value as StaffStatus})}
                  className={inputClass}
                >
                  {['PNS', 'PPPK', 'GTY', 'GTT', 'Honorer'].map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Jenis Kelamin">
                <select
                  value={editing.gender}
                  onChange={(e) => setEditing({...editing, gender: e.target.value as Gender})}
                  className={inputClass}
                >
                  <option value="L">Laki-laki</option>
                  <option value="P">Perempuan</option>
                </select>
              </Field>
              <Field label="Pendidikan Terakhir">
                <input
                  type="text"
                  value={editing.education}
                  onChange={(e) => setEditing({...editing, education: e.target.value})}
                  className={inputClass}
                />
              </Field>
              <Field label="No. Telepon">
                <input
                  type="text"
                  value={editing.phone}
                  onChange={(e) => setEditing({...editing, phone: e.target.value})}
                  className={`${inputClass} font-mono`}
                />
              </Field>
              <Field label="Email Sekolah">
                <input
                  type="email"
                  value={editing.email}
                  onChange={(e) => setEditing({...editing, email: e.target.value})}
                  className={inputClass}
                />
              </Field>
              <Field label="Tahun Masuk">
                <input
                  type="text"
                  value={editing.joinYear}
                  onChange={(e) => setEditing({...editing, joinYear: e.target.value})}
                  className={`${inputClass} font-mono`}
                />
              </Field>
              <Field label="Status Aktif">
                <select
                  value={editing.isActive ? '1' : '0'}
                  onChange={(e) => setEditing({...editing, isActive: e.target.value === '1'})}
                  className={inputClass}
                >
                  <option value="1">Aktif Mengajar / Bekerja</option>
                  <option value="0">Nonaktif / Pensiun</option>
                </select>
              </Field>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDelete(deleteTarget.id);
            onNotify(`Data ${deleteTarget.name} berhasil dihapus.`);
          }
        }}
        title="Hapus Data Guru / Staf"
        description={`Hapus ${deleteTarget?.name ?? ''} dari daftar kepegawaian sekolah?`}
      />
    </div>
  );
}
