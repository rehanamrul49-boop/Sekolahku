import React, {useMemo, useState} from 'react';
import {Download, Eye, MessageSquare, Pencil, Plus, Printer, Search, Trash2} from 'lucide-react';
import {Gender, SchoolDatabase, Student, StudentStatus} from '../types';
import {
  computeFinalGrade,
  exportToCsv,
  formatDateId,
  formatRupiah,
  getPaymentStatusColor,
  getViolationStanding,
} from '../utils';
import {
  btnPrimaryClass,
  btnSecondaryClass,
  ConfirmDialog,
  EmptyState,
  Field,
  inputClass,
  Modal,
} from './ui';

interface StudentsViewProps {
  db: SchoolDatabase;
  onSave: (student: Omit<Student, 'id'> & {id?: string}) => void;
  onDelete: (id: string) => void;
  onOpenWa?: (studentId: string) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

const emptyStudent = (defaultClassId: string): Omit<Student, 'id'> => ({
  nis: '',
  nisn: '',
  name: '',
  gender: 'L',
  birthPlace: '',
  birthDate: '2010-01-01',
  religion: 'Islam',
  classId: defaultClassId,
  address: '',
  phone: '',
  parentName: '',
  parentPhone: '',
  parentJob: '',
  entryYear: '2026',
  status: 'Aktif',
});

export function StudentsView({db, onSave, onDelete, onOpenWa, onNotify}: StudentsViewProps) {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<(Omit<Student, 'id'> & {id?: string}) | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.students.filter((s) => {
      if (classFilter !== 'ALL' && s.classId !== classFilter) return false;
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q) ||
        s.parentName.toLowerCase().includes(q)
      );
    });
  }, [db.students, search, classFilter, statusFilter]);

  const getClassName = (classId: string) => db.classes.find((c) => c.id === classId)?.name ?? '-';

  const openCreate = () => {
    setErrorMsg('');
    setEditing(emptyStudent(db.classes[0]?.id ?? ''));
    setFormOpen(true);
  };

  const openEdit = (s: Student) => {
    setErrorMsg('');
    setEditing({...s});
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.name.trim() || !editing.nis.trim() || !editing.nisn.trim()) {
      setErrorMsg('Nama lengkap, NIS, dan NISN wajib diisi.');
      return;
    }
    onSave({
      ...editing,
      name: editing.name.trim(),
      nis: editing.nis.trim(),
      nisn: editing.nisn.trim(),
    });
    setFormOpen(false);
    onNotify(editing.id ? 'Data siswa berhasil diperbarui.' : 'Siswa baru berhasil ditambahkan.');
  };

  const handleExport = () => {
    exportToCsv(
      `data-siswa-${db.profile.academicYear.replace('/', '-')}.csv`,
      ['NIS', 'NISN', 'Nama Lengkap', 'L/P', 'Kelas', 'Tempat Lahir', 'Tanggal Lahir', 'Nama Wali', 'Telepon Wali', 'Alamat', 'Status'],
      filtered.map((s) => [
        s.nis,
        s.nisn,
        s.name,
        s.gender,
        getClassName(s.classId),
        s.birthPlace,
        s.birthDate,
        s.parentName,
        s.parentPhone,
        s.address,
        s.status,
      ]),
    );
    onNotify('Data siswa berhasil diekspor ke CSV.');
  };

  const detailStats = useMemo(() => {
    if (!selectedStudent) return null;
    const att = db.attendances.filter((a) => a.studentId === selectedStudent.id);
    const h = att.filter((a) => a.status === 'H').length;
    const s = att.filter((a) => a.status === 'S').length;
    const i = att.filter((a) => a.status === 'I').length;
    const a = att.filter((a) => a.status === 'A').length;

    const grs = db.grades.filter((g) => g.studentId === selectedStudent.id);
    const avg =
      grs.length > 0
        ? Math.round((grs.reduce((acc, g) => acc + computeFinalGrade(g), 0) / grs.length) * 10) / 10
        : 0;

    const invs = db.invoices.filter((inv) => inv.studentId === selectedStudent.id);
    const arrears = invs.reduce((acc, inv) => acc + Math.max(0, inv.amount - inv.paidAmount), 0);

    const viols = db.violations.filter((v) => v.studentId === selectedStudent.id);
    const violationPoints = viols.reduce((acc, v) => acc + v.points, 0);
    const violationStanding = getViolationStanding(violationPoints);
    return {
      h,
      s,
      i,
      a,
      avg,
      invs,
      arrears,
      gradesCount: grs.length,
      violationPoints,
      violationCount: viols.length,
      violationStanding,
    };
  }, [selectedStudent, db.attendances, db.grades, db.invoices, db.violations]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Data Siswa</h1>
          <p className="mt-1 text-xs text-slate-500">
            Menampilkan <span className="font-mono tabular-nums text-slate-700">{filtered.length}</span> dari{' '}
            <span className="font-mono tabular-nums text-slate-700">{db.students.length}</span> peserta didik terdaftar
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={handleExport} className={btnSecondaryClass}>
            <Download className="h-3.5 w-3.5" />
            Ekspor CSV
          </button>
          <button type="button" onClick={openCreate} className={btnPrimaryClass}>
            <Plus className="h-3.5 w-3.5" />
            Tambah Siswa
          </button>
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama siswa, NIS, NISN, atau nama wali..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-teal-600 focus:outline-none"
            aria-label="Filter kelas"
          >
            <option value="ALL">Semua Kelas</option>
            {db.classes.map((c) => (
              <option key={c.id} value={c.id}>
                Kelas {c.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-teal-600 focus:outline-none"
            aria-label="Filter status siswa"
          >
            <option value="ALL">Semua Status</option>
            <option value="Aktif">Aktif</option>
            <option value="Pindahan">Pindahan</option>
            <option value="Lulus">Lulus</option>
            <option value="Keluar">Keluar</option>
          </select>
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState
          title="Tidak ada data siswa yang sesuai"
          description="Ubah kata kunci pencarian atau filter kelas, atau tambahkan data siswa baru ke sistem sekolah."
          actionLabel="Tambah Siswa"
          onAction={openCreate}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">NIS / NISN</th>
                  <th className="px-5 py-3">Nama Siswa</th>
                  <th className="px-5 py-3">L/P</th>
                  <th className="px-5 py-3">Kelas</th>
                  <th className="px-5 py-3">Orang Tua / Wali</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((s) => (
                  <tr key={s.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                      <div className="text-slate-900">{s.nis}</div>
                      <div className="text-slate-400">{s.nisn}</div>
                    </td>
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => setSelectedStudent(s)}
                        className="font-medium text-slate-900 hover:text-teal-700 text-left"
                      >
                        {s.name}
                      </button>
                      <div className="text-xs text-slate-500">{s.birthPlace}, {formatDateId(s.birthDate)}</div>
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-700">{s.gender}</td>
                    <td className="px-5 py-3 text-xs font-medium text-slate-800 whitespace-nowrap">
                      {getClassName(s.classId)}
                    </td>
                    <td className="px-5 py-3">
                      <div className="text-xs text-slate-800">{s.parentName || '-'}</div>
                      <div className="font-mono text-[11px] tabular-nums text-slate-500">
                        {s.parentPhone || '-'}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-xs font-medium whitespace-nowrap">
                      <span
                        className={
                          s.status === 'Aktif'
                            ? 'text-emerald-700'
                            : s.status === 'Pindahan'
                              ? 'text-amber-700'
                              : 'text-slate-500'
                        }
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedStudent(s)}
                          title="Lihat detail"
                          aria-label={`Lihat detail ${s.name}`}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-teal-700"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          title="Ubah data"
                          aria-label={`Ubah data ${s.name}`}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(s)}
                          title="Hapus siswa"
                          aria-label={`Hapus ${s.name}`}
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

      {/* Add/Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing?.id ? 'Ubah Data Siswa' : 'Tambah Siswa Baru'}
        subtitle="Pastikan NIS dan NISN sesuai dokumen resmi Dapodik / buku induk."
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryClass}>
              Batal
            </button>
            <button type="submit" form="student-form" className={btnPrimaryClass}>
              Simpan Data
            </button>
          </>
        }
      >
        {editing && (
          <form id="student-form" onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {errorMsg}
              </p>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Nama Lengkap" required>
                <input
                  type="text"
                  value={editing.name}
                  onChange={(e) => setEditing({...editing, name: e.target.value})}
                  className={inputClass}
                  placeholder="Contoh: Aditya Ramadhan"
                />
              </Field>
              <Field label="Kelas / Rombel" required>
                <select
                  value={editing.classId}
                  onChange={(e) => setEditing({...editing, classId: e.target.value})}
                  className={inputClass}
                >
                  {db.classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.major})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="NIS (Nomor Induk Sekolah)" required>
                <input
                  type="text"
                  value={editing.nis}
                  onChange={(e) => setEditing({...editing, nis: e.target.value})}
                  className={`${inputClass} font-mono`}
                  placeholder="261019"
                />
              </Field>
              <Field label="NISN (10 Digit)" required>
                <input
                  type="text"
                  value={editing.nisn}
                  onChange={(e) => setEditing({...editing, nisn: e.target.value})}
                  className={`${inputClass} font-mono`}
                  placeholder="0094812099"
                />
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
              <Field label="Agama">
                <select
                  value={editing.religion}
                  onChange={(e) => setEditing({...editing, religion: e.target.value})}
                  className={inputClass}
                >
                  {['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu'].map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Tempat Lahir">
                <input
                  type="text"
                  value={editing.birthPlace}
                  onChange={(e) => setEditing({...editing, birthPlace: e.target.value})}
                  className={inputClass}
                />
              </Field>
              <Field label="Tanggal Lahir">
                <input
                  type="date"
                  value={editing.birthDate}
                  onChange={(e) => setEditing({...editing, birthDate: e.target.value})}
                  className={inputClass}
                />
              </Field>
              <Field label="Tahun Masuk">
                <input
                  type="text"
                  value={editing.entryYear}
                  onChange={(e) => setEditing({...editing, entryYear: e.target.value})}
                  className={`${inputClass} font-mono`}
                />
              </Field>
              <Field label="Status Siswa">
                <select
                  value={editing.status}
                  onChange={(e) => setEditing({...editing, status: e.target.value as StudentStatus})}
                  className={inputClass}
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Pindahan">Pindahan</option>
                  <option value="Lulus">Lulus</option>
                  <option value="Keluar">Keluar</option>
                </select>
              </Field>
              <Field label="Nomor Telepon Siswa">
                <input
                  type="text"
                  value={editing.phone}
                  onChange={(e) => setEditing({...editing, phone: e.target.value})}
                  className={`${inputClass} font-mono`}
                />
              </Field>
              <Field label="Nama Orang Tua / Wali">
                <input
                  type="text"
                  value={editing.parentName}
                  onChange={(e) => setEditing({...editing, parentName: e.target.value})}
                  className={inputClass}
                />
              </Field>
              <Field label="Telepon Orang Tua / Wali">
                <input
                  type="text"
                  value={editing.parentPhone}
                  onChange={(e) => setEditing({...editing, parentPhone: e.target.value})}
                  className={`${inputClass} font-mono`}
                />
              </Field>
              <Field label="Pekerjaan Orang Tua / Wali">
                <input
                  type="text"
                  value={editing.parentJob}
                  onChange={(e) => setEditing({...editing, parentJob: e.target.value})}
                  className={inputClass}
                />
              </Field>
            </div>
            <Field label="Alamat Tempat Tinggal">
              <textarea
                rows={2}
                value={editing.address}
                onChange={(e) => setEditing({...editing, address: e.target.value})}
                className={inputClass}
              />
            </Field>
          </form>
        )}
      </Modal>

      {/* Detail & Printable Biodata Modal */}
      <Modal
        open={!!selectedStudent}
        onClose={() => setSelectedStudent(null)}
        title="Profil & Ringkasan Akademik Siswa"
        maxWidthClass="max-w-2xl"
        footer={
          <>
            {onOpenWa && selectedStudent && (
              <button
                type="button"
                onClick={() => {
                  const id = selectedStudent.id;
                  setSelectedStudent(null);
                  onOpenWa(id);
                }}
                className={btnSecondaryClass}
              >
                <MessageSquare className="h-3.5 w-3.5 text-emerald-700" />
                Kirim WA Wali
              </button>
            )}
            <button type="button" onClick={() => window.print()} className={btnSecondaryClass}>
              <Printer className="h-3.5 w-3.5" />
              Cetak Biodata
            </button>
            <button
              type="button"
              onClick={() => {
                if (selectedStudent) {
                  setSelectedStudent(null);
                  openEdit(selectedStudent);
                }
              }}
              className={btnPrimaryClass}
            >
              Ubah Data
            </button>
          </>
        }
      >
        {selectedStudent && detailStats && (
          <div className="space-y-6 print-only-sheet">
            <div className="border-b border-slate-200 pb-4">
              <p className="text-xs font-medium text-teal-700">{db.profile.name} · Kartu Ringkasan Siswa</p>
              <h3 className="mt-1 text-xl font-semibold text-slate-900">{selectedStudent.name}</h3>
              <p className="mt-1 font-mono text-xs tabular-nums text-slate-500">
                NIS {selectedStudent.nis} · NISN {selectedStudent.nisn} · Kelas {getClassName(selectedStudent.classId)} · {selectedStudent.status}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 sm:grid-cols-4">
              <div className="bg-white p-3.5">
                <p className="text-[11px] text-slate-500">Rata-rata Nilai</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900">
                  {detailStats.gradesCount > 0 ? detailStats.avg : '-'}
                </p>
                <p className="text-[11px] text-slate-400">{detailStats.gradesCount} mapel</p>
              </div>
              <div className="bg-white p-3.5">
                <p className="text-[11px] text-slate-500">Rekap Absensi</p>
                <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900">
                  H:{detailStats.h} S:{detailStats.s} I:{detailStats.i} A:{detailStats.a}
                </p>
                <p className="text-[11px] text-slate-400">Tercatat di sistem</p>
              </div>
              <div className="bg-white p-3.5">
                <p className="text-[11px] text-slate-500">Skor Pelanggaran</p>
                <p className={`mt-1 font-mono text-lg font-semibold tabular-nums ${detailStats.violationStanding.textClass}`}>
                  {detailStats.violationPoints}
                </p>
                <p className="text-[11px] text-slate-400">
                  {detailStats.violationStanding.level} · {detailStats.violationCount} kasus
                </p>
              </div>
              <div className="bg-white p-3.5">
                <p className="text-[11px] text-slate-500">Tunggakan SPP</p>
                <p
                  className={`mt-1 font-mono text-base font-semibold tabular-nums ${
                    detailStats.arrears > 0 ? 'text-red-700' : 'text-emerald-700'
                  }`}
                >
                  {formatRupiah(detailStats.arrears)}
                </p>
                <p className="text-[11px] text-slate-400">
                  {detailStats.arrears === 0 ? 'Lunas' : 'Perlu penyelesaian'}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-slate-400">Tempat, Tanggal Lahir</dt>
                <dd className="mt-0.5 font-medium text-slate-800">
                  {selectedStudent.birthPlace}, {formatDateId(selectedStudent.birthDate)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Jenis Kelamin / Agama</dt>
                <dd className="mt-0.5 font-medium text-slate-800">
                  {selectedStudent.gender === 'L' ? 'Laki-laki' : 'Perempuan'} · {selectedStudent.religion}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Orang Tua / Wali</dt>
                <dd className="mt-0.5 font-medium text-slate-800">
                  {selectedStudent.parentName} ({selectedStudent.parentJob || '-'})
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Kontak Wali / Siswa</dt>
                <dd className="mt-0.5 font-mono tabular-nums font-medium text-slate-800">
                  {selectedStudent.parentPhone || '-'} / {selectedStudent.phone || '-'}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-400">Alamat</dt>
                <dd className="mt-0.5 font-medium text-slate-800">{selectedStudent.address || '-'}</dd>
              </div>
            </dl>

            {detailStats.invs.length > 0 && (
              <div>
                <h4 className="mb-2 text-xs font-semibold text-slate-900">Riwayat Tagihan Terakhir</h4>
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {detailStats.invs.slice(0, 4).map((inv) => (
                    <div key={inv.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                      <span className="text-slate-700">{inv.title}</span>
                      <span className={`font-mono tabular-nums font-medium ${getPaymentStatusColor(inv.status)}`}>
                        {formatRupiah(inv.paidAmount)} / {formatRupiah(inv.amount)} · {inv.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDelete(deleteTarget.id);
            onNotify(`Data siswa ${deleteTarget.name} berhasil dihapus.`);
          }
        }}
        title="Hapus Data Siswa"
        description={`Apakah Anda yakin ingin menghapus ${deleteTarget?.name ?? ''} beserta riwayat absensi, nilai, dan tagihan terkait? Tindakan ini tidak dapat dibatalkan.`}
      />
    </div>
  );
}
