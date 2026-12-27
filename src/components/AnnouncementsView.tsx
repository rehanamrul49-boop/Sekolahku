import React, {useMemo, useState} from 'react';
import {Pencil, Pin, Plus, Trash2} from 'lucide-react';
import {Announcement, SchoolDatabase} from '../types';
import {formatDateId, getTodayIso} from '../utils';
import {
  btnPrimaryClass,
  btnSecondaryClass,
  ConfirmDialog,
  EmptyState,
  Field,
  inputClass,
  Modal,
} from './ui';

interface AnnouncementsViewProps {
  db: SchoolDatabase;
  onSave: (ann: Omit<Announcement, 'id'> & {id?: string}) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

export function AnnouncementsView({
  db,
  onSave,
  onDelete,
  onTogglePin,
  onNotify,
}: AnnouncementsViewProps) {
  const [audienceFilter, setAudienceFilter] = useState<'ALL' | Announcement['audience']>('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<(Omit<Announcement, 'id'> & {id?: string}) | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);

  const items = useMemo(() => {
    return db.announcements
      .filter((a) => audienceFilter === 'ALL' || a.audience === audienceFilter)
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date));
  }, [db.announcements, audienceFilter]);

  const openCreate = () => {
    setEditing({
      title: '',
      category: 'Akademik',
      audience: 'Semua',
      date: getTodayIso(),
      eventDate: '',
      author: 'Kepala Sekolah',
      pinned: false,
      content: '',
    });
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim() || !editing.content.trim()) {
      onNotify('Judul dan isi pengumuman wajib diisi.', 'error');
      return;
    }
    onSave({...editing, title: editing.title.trim(), content: editing.content.trim()});
    setFormOpen(false);
    onNotify(editing.id ? 'Pengumuman diperbarui.' : 'Pengumuman berhasil diterbitkan.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Pengumuman & Agenda</h1>
          <p className="mt-1 text-xs text-slate-500">
            Informasi resmi, jadwal rapat, kalender ujian, dan pemberitahuan bagi warga sekolah
          </p>
        </div>
        <button type="button" onClick={openCreate} className={btnPrimaryClass}>
          <Plus className="h-3.5 w-3.5" />
          Buat Pengumuman
        </button>
      </div>

      <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
        {(['ALL', 'Semua', 'Guru & Staf', 'Siswa & Wali'] as const).map((aud) => (
          <button
            key={aud}
            type="button"
            onClick={() => setAudienceFilter(aud)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              audienceFilter === aud ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {aud === 'ALL' ? 'Semua Audiens' : aud}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="Belum ada pengumuman"
          description="Terbitkan pengumuman atau agenda akademik baru agar seluruh warga sekolah mendapatkan informasi terbaru."
          actionLabel="Buat Pengumuman"
          onAction={openCreate}
        />
      ) : (
        <div className="space-y-3">
          {items.map((ann) => (
            <article key={ann.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">
                    {ann.pinned && <span className="font-semibold text-teal-700">Disematkan · </span>}
                    {ann.category} · {ann.audience} · {formatDateId(ann.date)}
                    {ann.eventDate ? ` · Agenda ${formatDateId(ann.eventDate)}` : ''}
                  </p>
                  <h2 className="mt-1 text-base font-semibold text-slate-900">{ann.title}</h2>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onTogglePin(ann.id)}
                    title={ann.pinned ? 'Lepas sematan' : 'Sematkan'}
                    aria-label={ann.pinned ? 'Lepas sematan' : 'Sematkan'}
                    className={`rounded-md p-1.5 transition-colors ${
                      ann.pinned ? 'text-teal-700 hover:bg-teal-50' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                    }`}
                  >
                    <Pin className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing({...ann});
                      setFormOpen(true);
                    }}
                    aria-label="Ubah pengumuman"
                    className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(ann)}
                    aria-label="Hapus pengumuman"
                    className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{ann.content}</p>
              <p className="mt-3 text-xs text-slate-400">Diterbitkan oleh {ann.author}</p>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing?.id ? 'Ubah Pengumuman' : 'Buat Pengumuman Baru'}
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryClass}>
              Batal
            </button>
            <button type="submit" form="ann-form" className={btnPrimaryClass}>
              Simpan
            </button>
          </>
        }
      >
        {editing && (
          <form id="ann-form" onSubmit={handleSubmit} className="space-y-4">
            <Field label="Judul Pengumuman" required>
              <input
                type="text"
                value={editing.title}
                onChange={(e) => setEditing({...editing, title: e.target.value})}
                className={inputClass}
              />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Kategori">
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({...editing, category: e.target.value as Announcement['category']})}
                  className={inputClass}
                >
                  {['Akademik', 'Ujian', 'Libur', 'Rapat', 'Kegiatan', 'Keuangan'].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Target Audiens">
                <select
                  value={editing.audience}
                  onChange={(e) => setEditing({...editing, audience: e.target.value as Announcement['audience']})}
                  className={inputClass}
                >
                  {['Semua', 'Guru & Staf', 'Siswa & Wali'].map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Tanggal Terbit">
                <input
                  type="date"
                  value={editing.date}
                  onChange={(e) => setEditing({...editing, date: e.target.value})}
                  className={inputClass}
                />
              </Field>
              <Field label="Tanggal Agenda (Opsional)">
                <input
                  type="date"
                  value={editing.eventDate ?? ''}
                  onChange={(e) => setEditing({...editing, eventDate: e.target.value})}
                  className={inputClass}
                />
              </Field>
            </div>
            <Field label="Penerbit / Penulis">
              <input
                type="text"
                value={editing.author}
                onChange={(e) => setEditing({...editing, author: e.target.value})}
                className={inputClass}
              />
            </Field>
            <Field label="Isi Pengumuman" required>
              <textarea
                rows={4}
                value={editing.content}
                onChange={(e) => setEditing({...editing, content: e.target.value})}
                className={inputClass}
              />
            </Field>
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={editing.pinned}
                onChange={(e) => setEditing({...editing, pinned: e.target.checked})}
                className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              Sematkan di bagian teratas daftar pengumuman
            </label>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDelete(deleteTarget.id);
            onNotify('Pengumuman berhasil dihapus.');
          }
        }}
        title="Hapus Pengumuman"
        description={`Hapus pengumuman "${deleteTarget?.title ?? ''}"?`}
      />
    </div>
  );
}
