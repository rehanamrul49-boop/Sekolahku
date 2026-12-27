import React, {useMemo, useState} from 'react';
import {Download, FileCheck2, Pencil, Plus, Printer, Search, Trash2} from 'lucide-react';
import {LetterRecord, LetterStatus, LetterType, SchoolDatabase} from '../types';
import {exportToCsv, formatDateId, getTodayIso} from '../utils';
import {
  btnPrimaryClass,
  btnSecondaryClass,
  ConfirmDialog,
  EmptyState,
  Field,
  inputClass,
  Modal,
} from './ui';

interface LettersViewProps {
  db: SchoolDatabase;
  onSave: (letter: Omit<LetterRecord, 'id'> & {id?: string}) => void;
  onDelete: (id: string) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

export function LettersView({db, onSave, onDelete, onNotify}: LettersViewProps) {
  const [tab, setTab] = useState<'ALL' | LetterType>('ALL');
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<(Omit<LetterRecord, 'id'> & {id?: string}) | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LetterRecord | null>(null);

  // Student certificate generator
  const [certOpen, setCertOpen] = useState(false);
  const [certStudentId, setCertStudentId] = useState(db.students[0]?.id ?? '');
  const [certNumber, setCertNumber] = useState('052/SMA-NB/SK/XII/2026');
  const [certPurpose, setCertPurpose] = useState('Persyaratan administrasi beasiswa / perlombaan akademik');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.letters.filter((l) => {
      if (tab !== 'ALL' && l.type !== tab) return false;
      if (!q) return true;
      return (
        l.number.toLowerCase().includes(q) ||
        l.subject.toLowerCase().includes(q) ||
        l.correspondent.toLowerCase().includes(q)
      );
    });
  }, [db.letters, tab, search]);

  const openCreate = () => {
    setEditing({
      type: tab === 'ALL' ? 'Keluar' : tab,
      number: '',
      date: getTodayIso(),
      subject: '',
      correspondent: '',
      category: 'Dinas',
      status: tab === 'Masuk' ? 'Baru' : 'Terkirim',
      summary: '',
    });
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.number.trim() || !editing.subject.trim()) {
      onNotify('Nomor surat dan perihal wajib diisi.', 'error');
      return;
    }
    onSave(editing);
    setFormOpen(false);
    onNotify(editing.id ? 'Arsip surat diperbarui.' : 'Surat baru berhasil dicatat.');
  };

  const handleExport = () => {
    exportToCsv(
      'arsip-persuratan-sekolah.csv',
      ['Jenis', 'Nomor Surat', 'Tanggal', 'Perihal', 'Pengirim / Tujuan', 'Kategori', 'Status', 'Ringkasan'],
      filtered.map((l) => [l.type, l.number, l.date, l.subject, l.correspondent, l.category, l.status, l.summary]),
    );
    onNotify('Buku agenda persuratan diekspor ke CSV.');
  };

  const certStudent = db.students.find((s) => s.id === certStudentId) ?? db.students[0];
  const certClass = certStudent ? db.classes.find((c) => c.id === certStudent.classId) : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Persuratan & Arsip</h1>
          <p className="mt-1 text-xs text-slate-500">
            Agenda surat masuk, surat keluar, dan pembuatan surat keterangan siswa aktif siap cetak
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={handleExport} className={btnSecondaryClass}>
            <Download className="h-3.5 w-3.5" />
            Ekspor CSV
          </button>
          <button
            type="button"
            onClick={() => setCertOpen(true)}
            className={btnSecondaryClass}
            disabled={db.students.length === 0}
          >
            <FileCheck2 className="h-3.5 w-3.5" />
            Buat Surat Keterangan
          </button>
          <button type="button" onClick={openCreate} className={btnPrimaryClass}>
            <Plus className="h-3.5 w-3.5" />
            Catat Surat
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(['ALL', 'Masuk', 'Keluar'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === t ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t === 'ALL' ? 'Semua Surat' : `Surat ${t}`}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor, perihal, instansi..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Belum ada arsip surat"
          description="Catat surat masuk atau surat keluar untuk menjaga dokumentasi tata usaha sekolah tetap rapi."
          actionLabel="Catat Surat"
          onAction={openCreate}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Nomor & Jenis</th>
                  <th className="px-5 py-3">Perihal</th>
                  <th className="px-5 py-3">Pengirim / Tujuan</th>
                  <th className="px-5 py-3">Tanggal</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 whitespace-nowrap">
                      <div className="font-mono text-xs tabular-nums text-slate-900">{l.number}</div>
                      <div className="text-[11px] text-slate-500">
                        Surat {l.type} · {l.category}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900">{l.subject}</div>
                      {l.summary && <div className="mt-0.5 line-clamp-1 text-xs text-slate-500">{l.summary}</div>}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-700">{l.correspondent}</td>
                    <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                      {formatDateId(l.date)}
                    </td>
                    <td className="px-5 py-3 text-xs font-medium text-slate-700 whitespace-nowrap">{l.status}</td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing({...l});
                            setFormOpen(true);
                          }}
                          aria-label="Ubah surat"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(l)}
                          aria-label="Hapus surat"
                          className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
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

      {/* Letter CRUD modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing?.id ? 'Ubah Arsip Surat' : 'Catat Surat Baru'}
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryClass}>
              Batal
            </button>
            <button type="submit" form="letter-form" className={btnPrimaryClass}>
              Simpan
            </button>
          </>
        }
      >
        {editing && (
          <form id="letter-form" onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Jenis Surat">
                <select
                  value={editing.type}
                  onChange={(e) => setEditing({...editing, type: e.target.value as LetterType})}
                  className={inputClass}
                >
                  <option value="Masuk">Surat Masuk</option>
                  <option value="Keluar">Surat Keluar</option>
                </select>
              </Field>
              <Field label="Tanggal Surat">
                <input
                  type="date"
                  value={editing.date}
                  onChange={(e) => setEditing({...editing, date: e.target.value})}
                  className={inputClass}
                />
              </Field>
              <Field label="Nomor Surat" required>
                <input
                  type="text"
                  value={editing.number}
                  onChange={(e) => setEditing({...editing, number: e.target.value})}
                  className={`${inputClass} font-mono`}
                  placeholder="052/SMA-NB/TU/XII/2026"
                />
              </Field>
              <Field label="Kategori">
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({...editing, category: e.target.value as LetterRecord['category']})}
                  className={inputClass}
                >
                  {['Dinas', 'Wali Murid', 'Keterangan', 'Undangan', 'Keuangan', 'Lainnya'].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Perihal" required>
              <input
                type="text"
                value={editing.subject}
                onChange={(e) => setEditing({...editing, subject: e.target.value})}
                className={inputClass}
              />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label={editing.type === 'Masuk' ? 'Pengirim' : 'Tujuan'}>
                <input
                  type="text"
                  value={editing.correspondent}
                  onChange={(e) => setEditing({...editing, correspondent: e.target.value})}
                  className={inputClass}
                />
              </Field>
              <Field label="Status">
                <select
                  value={editing.status}
                  onChange={(e) => setEditing({...editing, status: e.target.value as LetterStatus})}
                  className={inputClass}
                >
                  {['Baru', 'Diproses', 'Didisposisi', 'Terkirim', 'Diarsipkan'].map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Ringkasan Isi">
              <textarea
                rows={3}
                value={editing.summary}
                onChange={(e) => setEditing({...editing, summary: e.target.value})}
                className={inputClass}
              />
            </Field>
          </form>
        )}
      </Modal>

      {/* Printable Active Student Certificate */}
      <Modal
        open={certOpen}
        onClose={() => setCertOpen(false)}
        title="Surat Keterangan Siswa Aktif"
        maxWidthClass="max-w-3xl"
        footer={
          <>
            <button type="button" onClick={() => setCertOpen(false)} className={btnSecondaryClass}>
              Tutup
            </button>
            <button
              type="button"
              onClick={() => {
                if (certStudent) {
                  onSave({
                    type: 'Keluar',
                    number: certNumber,
                    date: getTodayIso(),
                    subject: `Surat Keterangan Aktif — ${certStudent.name}`,
                    correspondent: certStudent.name,
                    category: 'Keterangan',
                    status: 'Terkirim',
                    summary: certPurpose,
                  });
                }
                window.print();
              }}
              className={btnPrimaryClass}
            >
              <Printer className="h-3.5 w-3.5" />
              Arsipkan & Cetak
            </button>
          </>
        }
      >
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3 no-print">
            <Field label="Pilih Siswa">
              <select
                value={certStudentId}
                onChange={(e) => setCertStudentId(e.target.value)}
                className={inputClass}
              >
                {db.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.nis})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Nomor Surat">
              <input
                type="text"
                value={certNumber}
                onChange={(e) => setCertNumber(e.target.value)}
                className={`${inputClass} font-mono text-xs`}
              />
            </Field>
            <Field label="Keperluan">
              <input
                type="text"
                value={certPurpose}
                onChange={(e) => setCertPurpose(e.target.value)}
                className={`${inputClass} text-xs`}
              />
            </Field>
          </div>

          {certStudent && (
            <div className="rounded-lg border border-slate-200 bg-white p-8 text-sm leading-relaxed text-slate-900 print-only-sheet">
              <div className="border-b-2 border-slate-900 pb-4 text-center">
                <h2 className="text-lg font-bold tracking-tight uppercase">{db.profile.name}</h2>
                <p className="text-xs text-slate-600">
                  {db.profile.address}, {db.profile.city}, {db.profile.province} {db.profile.postalCode}
                </p>
                <p className="text-xs text-slate-600">
                  Telp. {db.profile.phone} · Email: {db.profile.email} · NPSN: {db.profile.npsn}
                </p>
              </div>

              <div className="mt-6 text-center">
                <h3 className="text-sm font-bold underline underline-offset-4">
                  SURAT KETERANGAN AKTIF BELAJAR
                </h3>
                <p className="mt-1 font-mono text-xs text-slate-600">Nomor: {certNumber}</p>
              </div>

              <p className="mt-6 text-xs leading-relaxed">
                Yang bertanda tangan di bawah ini, Kepala {db.profile.name} {db.profile.city}, menerangkan dengan sesungguhnya bahwa:
              </p>

              <table className="mt-4 w-full text-xs">
                <tbody>
                  <tr>
                    <td className="w-44 py-1 text-slate-600">Nama Lengkap</td>
                    <td className="py-1 font-semibold">: {certStudent.name}</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-600">NIS / NISN</td>
                    <td className="py-1 font-mono tabular-nums">: {certStudent.nis} / {certStudent.nisn}</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-600">Tempat, Tanggal Lahir</td>
                    <td className="py-1">: {certStudent.birthPlace}, {formatDateId(certStudent.birthDate)}</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-600">Kelas / Rombel</td>
                    <td className="py-1 font-medium">: {certClass?.name ?? '-'} ({certClass?.major ?? '-'})</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-600">Nama Orang Tua / Wali</td>
                    <td className="py-1">: {certStudent.parentName}</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-600">Alamat</td>
                    <td className="py-1">: {certStudent.address}</td>
                  </tr>
                </tbody>
              </table>

              <p className="mt-5 text-xs leading-relaxed">
                Adalah benar peserta didik aktif pada {db.profile.name} Tahun Ajaran {db.profile.academicYear} Semester {db.profile.semester}. Surat keterangan ini diterbitkan untuk keperluan: <strong>{certPurpose}</strong>.
              </p>

              <p className="mt-4 text-xs leading-relaxed">
                Demikian surat keterangan ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.
              </p>

              <div className="mt-10 flex justify-end">
                <div className="w-60 text-xs">
                  <p>
                    {db.profile.city}, {formatDateId(getTodayIso())}
                  </p>
                  <p className="mt-1">Kepala Sekolah,</p>
                  <div className="h-16" />
                  <p className="font-bold underline underline-offset-4">{db.profile.principalName}</p>
                  <p className="font-mono text-[11px] text-slate-600">NIP. {db.profile.principalNip}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDelete(deleteTarget.id);
            onNotify('Arsip surat berhasil dihapus.');
          }
        }}
        title="Hapus Arsip Surat"
        description={`Hapus surat nomor ${deleteTarget?.number ?? ''} dari buku agenda persuratan?`}
      />
    </div>
  );
}
