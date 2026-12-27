import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Camera,
  Download,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Link2,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  compressImageToDataUrl,
  extractImageDimensions,
  extractVideoMetadata,
  formatFileSize,
  formatVideoDuration,
  getMediaBlob,
  getYouTubeId,
  isSafeHttpOrLocalUrl,
  saveMediaBlob,
} from '../mediaDb';
import {MediaCategory, MediaItem, MediaType, SchoolProfile} from '../types';
import {formatDateId, getTodayIso, uid} from '../utils';
import {
  btnPrimaryClass,
  btnSecondaryClass,
  ConfirmDialog,
  EmptyState,
  Field,
  inputClass,
  Modal,
} from './ui';

interface GalleryViewProps {
  profile: SchoolProfile;
  items: MediaItem[];
  uploaderName: string;
  onSaveItem: (item: Omit<MediaItem, 'id'> & {id?: string}) => string;
  onDeleteItem: (id: string) => void;
  onUpdateProfile: (patch: Partial<SchoolProfile>) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

const CATEGORIES: MediaCategory[] = ['Kegiatan', 'Fasilitas', 'Prestasi', 'Akademik', 'Lainnya'];
const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB

function useResolvedMediaUrl(item: MediaItem | null): {url: string | null; blob: Blob | null; loading: boolean} {
  const [url, setUrl] = useState<string | null>(
    item && item.source === 'url' ? item.externalUrl ?? null : null,
  );
  const [blob, setBlob] = useState<Blob | null>(null);
  const [loading, setLoading] = useState(Boolean(item && item.source === 'local'));

  useEffect(() => {
    if (!item) {
      setUrl(null);
      setBlob(null);
      setLoading(false);
      return;
    }
    if (item.source === 'url') {
      setUrl(item.externalUrl ?? null);
      setBlob(null);
      setLoading(false);
      return;
    }
    let active = true;
    let createdObjectUrl: string | null = null;
    setLoading(true);
    getMediaBlob(item.id)
      .then((loaded) => {
        if (!active) return;
        if (loaded) {
          createdObjectUrl = URL.createObjectURL(loaded);
          setBlob(loaded);
          setUrl(createdObjectUrl);
        } else {
          setBlob(null);
          setUrl(null);
        }
      })
      .catch(() => {
        if (!active) return;
        setBlob(null);
        setUrl(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [item]);

  return {url, blob, loading};
}

function MediaCard({
  item,
  onOpen,
  onEdit,
  onDelete,
}: {
  item: MediaItem;
  onOpen: (item: MediaItem) => void;
  onEdit: (item: MediaItem) => void;
  onDelete: (item: MediaItem) => void;
}) {
  const {url, loading} = useResolvedMediaUrl(item);
  const ytId = item.type === 'video' && item.source === 'url' && item.externalUrl ? getYouTubeId(item.externalUrl) : null;
  const durationLabel = formatVideoDuration(item.duration);

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300">
      <button
        type="button"
        onClick={() => onOpen(item)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 text-left focus-visible:outline-2 focus-visible:outline-teal-700"
      >
        {loading ? (
          <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
            Memuat...
          </div>
        ) : item.type === 'image' ? (
          url ? (
            <img
              src={url}
              alt={item.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-slate-400">
              <ImageIcon className="h-6 w-6" />
              <span className="text-[11px]">Foto tidak tersedia</span>
            </div>
          )
        ) : ytId ? (
          <>
            <img
              src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
              alt={item.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-slate-900/25">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-slate-900">
                <Play className="ml-0.5 h-5 w-5 fill-current" />
              </span>
            </div>
          </>
        ) : url ? (
          <>
            <video
              src={url}
              muted
              playsInline
              preload="metadata"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-slate-900/25">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-slate-900">
                <Play className="ml-0.5 h-5 w-5 fill-current" />
              </span>
            </div>
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-slate-400">
            <Film className="h-6 w-6" />
            <span className="text-[11px]">Video tidak tersedia</span>
          </div>
        )}

        {item.type === 'video' && (
          <span className="absolute bottom-2 right-2 rounded bg-slate-900/80 px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-white">
            {durationLabel || (ytId ? 'YouTube' : 'Video')}
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col justify-between p-3.5">
        <div>
          <button
            type="button"
            onClick={() => onOpen(item)}
            className="line-clamp-1 text-left text-sm font-semibold text-slate-900 hover:text-teal-700"
          >
            {item.title}
          </button>
          <p className="mt-1 text-[11px] text-slate-500">
            {item.type === 'image' ? 'Foto' : 'Video'} · {item.category} ·{' '}
            <span className="font-mono tabular-nums">{formatDateId(item.date)}</span>
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
          <span className="font-mono text-[11px] tabular-nums text-slate-400">
            {item.source === 'url' ? (ytId ? 'Tautan YouTube' : 'Tautan') : formatFileSize(item.size)}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(item)}
              aria-label={`Edit ${item.title}`}
              className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(item)}
              aria-label={`Hapus ${item.title}`}
              className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

interface PendingFile {
  key: string;
  file: File;
  type: MediaType;
  previewUrl: string;
  title: string;
}

export function GalleryView({
  profile,
  items,
  uploaderName,
  onSaveItem,
  onDeleteItem,
  onUpdateProfile,
  onNotify,
}: GalleryViewProps) {
  const [filterType, setFilterType] = useState<'all' | MediaType>('all');
  const [filterCategory, setFilterCategory] = useState<'ALL' | MediaCategory>('ALL');
  const [search, setSearch] = useState('');
  const [dragOver, setDragOver] = useState(false);

  // Upload modal
  const [uploadOpen, setUploadOpen] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);
  const [uploadCategory, setUploadCategory] = useState<MediaCategory>('Kegiatan');
  const [uploadDate, setUploadDate] = useState(getTodayIso());
  const [uploadDesc, setUploadDesc] = useState('');
  const [savingUpload, setSavingUpload] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // External link modal
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkType, setLinkType] = useState<MediaType>('image');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [linkCategory, setLinkCategory] = useState<MediaCategory>('Kegiatan');
  const [linkDate, setLinkDate] = useState(getTodayIso());
  const [linkDesc, setLinkDesc] = useState('');

  // Edit modal
  const [editing, setEditing] = useState<MediaItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<MediaCategory>('Kegiatan');
  const [editDate, setEditDate] = useState('');
  const [editDesc, setEditDesc] = useState('');

  // Preview lightbox & delete
  const [viewing, setViewing] = useState<MediaItem | null>(null);
  const [deleting, setDeleting] = useState<MediaItem | null>(null);
  const [settingProfileImg, setSettingProfileImg] = useState(false);

  const viewingResolved = useResolvedMediaUrl(viewing);
  const viewingYtId =
    viewing && viewing.type === 'video' && viewing.source === 'url' && viewing.externalUrl
      ? getYouTubeId(viewing.externalUrl)
      : null;

  const pendingFilesRef = useRef<PendingFile[]>([]);
  pendingFilesRef.current = pendingFiles;
  useEffect(() => {
    return () => {
      pendingFilesRef.current.forEach((pf) => URL.revokeObjectURL(pf.previewUrl));
    };
  }, []);

  const stats = useMemo(() => {
    const photos = items.filter((i) => i.type === 'image').length;
    const videos = items.filter((i) => i.type === 'video').length;
    const totalBytes = items.reduce((sum, i) => sum + (i.source === 'local' ? i.size : 0), 0);
    return {photos, videos, totalBytes};
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((item) => {
        if (filterType !== 'all' && item.type !== filterType) return false;
        if (filterCategory !== 'ALL' && item.category !== filterCategory) return false;
        if (q) {
          const hay = `${item.title} ${item.description} ${item.category} ${item.uploader}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [items, filterType, filterCategory, search]);

  const queueFiles = (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;
    const accepted: PendingFile[] = [];
    let rejected = 0;

    incoming.forEach((file) => {
      const isImg = file.type.startsWith('image/');
      const isVid = file.type.startsWith('video/');
      if (!isImg && !isVid) {
        rejected++;
        return;
      }
      if (isImg && file.size > MAX_IMAGE_BYTES) {
        onNotify(`Foto "${file.name}" melebihi batas 15 MB.`, 'error');
        return;
      }
      if (isVid && file.size > MAX_VIDEO_BYTES) {
        onNotify(`Video "${file.name}" melebihi batas 100 MB.`, 'error');
        return;
      }
      const baseTitle = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
      accepted.push({
        key: uid('pf'),
        file,
        type: isImg ? 'image' : 'video',
        previewUrl: URL.createObjectURL(file),
        title: baseTitle || (isImg ? 'Foto Sekolah' : 'Video Sekolah'),
      });
    });

    if (rejected > 0) {
      onNotify(`${rejected} file dilewati karena bukan format foto atau video.`, 'error');
    }
    if (accepted.length > 0) {
      setPendingFiles((prev) => [...prev, ...accepted]);
      setUploadOpen(true);
    }
  };

  const removePending = (key: string) => {
    setPendingFiles((prev) => {
      const found = prev.find((p) => p.key === key);
      if (found) URL.revokeObjectURL(found.previewUrl);
      return prev.filter((p) => p.key !== key);
    });
  };

  const closeUploadModal = () => {
    pendingFiles.forEach((pf) => URL.revokeObjectURL(pf.previewUrl));
    setPendingFiles([]);
    setUploadDesc('');
    setUploadOpen(false);
  };

  const handleSaveUploads = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingFiles.length === 0) {
      onNotify('Pilih minimal satu foto atau video terlebih dahulu.', 'error');
      return;
    }
    setSavingUpload(true);
    try {
      let savedCount = 0;
      for (const pf of pendingFiles) {
        const id = uid('med');
        let width: number | undefined;
        let height: number | undefined;
        let duration: number | undefined;
        if (pf.type === 'image') {
          const dims = await extractImageDimensions(pf.file);
          width = dims.width || undefined;
          height = dims.height || undefined;
        } else {
          const meta = await extractVideoMetadata(pf.file);
          duration = meta.duration || undefined;
          width = meta.width || undefined;
          height = meta.height || undefined;
        }
        await saveMediaBlob(id, pf.file);
        onSaveItem({
          id,
          title: pf.title.trim() || pf.file.name,
          description: uploadDesc.trim(),
          category: uploadCategory,
          type: pf.type,
          mimeType: pf.file.type || (pf.type === 'image' ? 'image/jpeg' : 'video/mp4'),
          fileName: pf.file.name,
          size: pf.file.size,
          width,
          height,
          duration,
          date: uploadDate || getTodayIso(),
          uploader: uploaderName,
          source: 'local',
        });
        savedCount++;
      }
      onNotify(`${savedCount} file media berhasil ditambahkan ke galeri sekolah.`);
      closeUploadModal();
    } catch {
      onNotify('Gagal menyimpan file media ke perangkat. Periksa ruang penyimpanan browser.', 'error');
    } finally {
      setSavingUpload(false);
    }
  };

  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    const url = linkUrl.trim();
    if (!isSafeHttpOrLocalUrl(url)) {
      onNotify('Masukkan tautan URL yang valid (diawali https:// atau http://).', 'error');
      return;
    }
    if (!linkTitle.trim()) {
      onNotify('Judul foto atau video wajib diisi.', 'error');
      return;
    }
    onSaveItem({
      title: linkTitle.trim(),
      description: linkDesc.trim(),
      category: linkCategory,
      type: linkType,
      mimeType: linkType === 'image' ? 'image/url' : 'video/url',
      fileName: url,
      size: 0,
      date: linkDate || getTodayIso(),
      uploader: uploaderName,
      source: 'url',
      externalUrl: url,
    });
    setLinkUrl('');
    setLinkTitle('');
    setLinkDesc('');
    setLinkOpen(false);
    onNotify('Tautan media berhasil ditambahkan ke galeri.');
  };

  const openEditModal = (item: MediaItem) => {
    setEditing(item);
    setEditTitle(item.title);
    setEditCategory(item.category);
    setEditDate(item.date);
    setEditDesc(item.description);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editTitle.trim()) return;
    onSaveItem({
      ...editing,
      title: editTitle.trim(),
      category: editCategory,
      date: editDate || editing.date,
      description: editDesc.trim(),
    });
    if (viewing?.id === editing.id) {
      setViewing({
        ...editing,
        title: editTitle.trim(),
        category: editCategory,
        date: editDate || editing.date,
        description: editDesc.trim(),
      });
    }
    setEditing(null);
    onNotify('Informasi media berhasil diperbarui.');
  };

  const applyAsSchoolPhoto = async (target: 'logoUrl' | 'bannerUrl') => {
    if (!viewing || viewing.type !== 'image') return;
    setSettingProfileImg(true);
    try {
      let dataUrl = '';
      const maxW = target === 'logoUrl' ? 480 : 1280;
      const maxH = target === 'logoUrl' ? 480 : 720;

      if (viewing.source === 'local' && viewingResolved.blob) {
        dataUrl = await compressImageToDataUrl(viewingResolved.blob, maxW, maxH, 0.85);
      } else if (viewing.source === 'url' && viewing.externalUrl) {
        if (viewing.externalUrl.startsWith('/')) {
          const resp = await fetch(viewing.externalUrl);
          const fetchedBlob = await resp.blob();
          dataUrl = await compressImageToDataUrl(fetchedBlob, maxW, maxH, 0.85);
        } else {
          dataUrl = viewing.externalUrl;
        }
      }

      if (!dataUrl) {
        onNotify('Gambar belum siap digunakan.', 'error');
        return;
      }
      onUpdateProfile({[target]: dataUrl});
      onNotify(
        target === 'logoUrl'
          ? 'Foto berhasil dipasang sebagai Foto Profil / Logo Sekolah.'
          : 'Foto berhasil dipasang sebagai Foto Sampul Sekolah.',
      );
    } catch {
      onNotify('Gagal memproses gambar untuk profil sekolah.', 'error');
    } finally {
      setSettingProfileImg(false);
    }
  };

  const handleDownloadViewing = () => {
    if (!viewing || !viewingResolved.url) return;
    const link = document.createElement('a');
    link.href = viewingResolved.url;
    link.download = viewing.fileName || viewing.title;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Galeri Foto & Video</h1>
          <p className="mt-1 text-xs text-slate-500">
            Dokumentasi kegiatan, fasilitas, prestasi, dan video sekolah tersimpan langsung di perangkat
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={() => setLinkOpen(true)} className={btnSecondaryClass}>
            <Link2 className="h-3.5 w-3.5" />
            Tambah Tautan
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={btnPrimaryClass}
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Foto / Video
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            onChange={(e) => {
              if (e.target.files) queueFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
        </div>
      </div>

      {/* Compact stats row */}
      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-3">
        <div className="bg-white px-5 py-3.5">
          <p className="text-xs text-slate-500">Total Foto</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
            {stats.photos}
          </p>
        </div>
        <div className="bg-white px-5 py-3.5">
          <p className="text-xs text-slate-500">Total Video</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
            {stats.videos}
          </p>
        </div>
        <div className="bg-white px-5 py-3.5">
          <p className="text-xs text-slate-500">Penyimpanan Lokal</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
            {stats.totalBytes > 0 ? formatFileSize(stats.totalBytes) : '0 KB'}
          </p>
        </div>
      </div>

      {/* Drag and drop zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files) queueFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-between gap-4 rounded-xl border border-dashed px-6 py-5 transition-colors sm:flex-row ${
          dragOver ? 'border-teal-600 bg-teal-50/70' : 'border-slate-300 bg-white'
        }`}
      >
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <Plus className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-900">
              Tarik & lepas foto atau video ke sini untuk mengunggah
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Mendukung JPG, PNG, WebP (maks 15 MB) dan MP4, WebM, MOV (maks 100 MB). Bisa pilih banyak file sekaligus.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className={btnSecondaryClass}
        >
          Pilih File
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            {([
              {key: 'all', label: 'Semua'},
              {key: 'image', label: 'Foto'},
              {key: 'video', label: 'Video'},
            ] as const).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilterType(tab.key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  filterType === tab.key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value as 'ALL' | MediaCategory)}
            aria-label="Filter kategori media"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-teal-600 focus:outline-none"
          >
            <option value="ALL">Semua Kategori</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul atau keterangan..."
            className={`${inputClass} py-1.5 pl-8 text-xs`}
          />
        </div>
      </div>

      {/* Gallery Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          title="Belum ada foto atau video yang cocok"
          description="Unggah dokumentasi kegiatan, fasilitas, prestasi, atau video profil sekolah Anda."
          actionLabel="Upload Foto / Video"
          onAction={() => fileInputRef.current?.click()}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <MediaCard
              key={item.id}
              item={item}
              onOpen={setViewing}
              onEdit={openEditModal}
              onDelete={setDeleting}
            />
          ))}
        </div>
      )}

      {/* Upload Modal */}
      <Modal
        open={uploadOpen}
        onClose={closeUploadModal}
        title="Unggah Foto & Video"
        subtitle={`${pendingFiles.length} file siap disimpan ke galeri ${profile.name}`}
        maxWidthClass="max-w-2xl"
        footer={
          <>
            <button type="button" onClick={closeUploadModal} className={btnSecondaryClass}>
              Batal
            </button>
            <button
              type="submit"
              form="upload-media-form"
              disabled={savingUpload || pendingFiles.length === 0}
              className={btnPrimaryClass}
            >
              <Upload className="h-3.5 w-3.5" />
              {savingUpload ? 'Menyimpan...' : `Simpan ${pendingFiles.length} File`}
            </button>
          </>
        }
      >
        <form id="upload-media-form" onSubmit={handleSaveUploads} className="space-y-4">
          <div className="space-y-2.5">
            {pendingFiles.map((pf) => (
              <div
                key={pf.key}
                className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-2.5"
              >
                <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100">
                  {pf.type === 'image' ? (
                    <img src={pf.previewUrl} alt={pf.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-slate-900 text-white">
                      <Film className="h-5 w-5" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <input
                    type="text"
                    value={pf.title}
                    onChange={(e) =>
                      setPendingFiles((prev) =>
                        prev.map((row) => (row.key === pf.key ? {...row, title: e.target.value} : row)),
                      )
                    }
                    placeholder="Judul media"
                    className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                  <p className="font-mono text-[11px] tabular-nums text-slate-500">
                    {pf.type === 'image' ? 'Foto' : 'Video'} · {formatFileSize(pf.file.size)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removePending(pf.key)}
                  aria-label="Hapus dari daftar unggah"
                  className="rounded-md p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Kategori">
              <select
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value as MediaCategory)}
                className={inputClass}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Tanggal Dokumentasi">
              <input
                type="date"
                value={uploadDate}
                onChange={(e) => setUploadDate(e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Keterangan (opsional)">
            <textarea
              rows={2}
              value={uploadDesc}
              onChange={(e) => setUploadDesc(e.target.value)}
              placeholder="Catatan singkat tentang kegiatan atau lokasi dokumentasi..."
              className={inputClass}
            />
          </Field>
        </form>
      </Modal>

      {/* External Link Modal */}
      <Modal
        open={linkOpen}
        onClose={() => setLinkOpen(false)}
        title="Tambah Foto / Video via Tautan"
        subtitle="Masukkan URL gambar langsung, link video MP4, atau tautan YouTube"
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button type="button" onClick={() => setLinkOpen(false)} className={btnSecondaryClass}>
              Batal
            </button>
            <button type="submit" form="add-link-form" className={btnPrimaryClass}>
              Simpan Tautan
            </button>
          </>
        }
      >
        <form id="add-link-form" onSubmit={handleAddLink} className="space-y-4">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setLinkType('image')}
              className={`rounded-md py-1.5 text-xs font-medium ${
                linkType === 'image' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Foto (URL Gambar)
            </button>
            <button
              type="button"
              onClick={() => setLinkType('video')}
              className={`rounded-md py-1.5 text-xs font-medium ${
                linkType === 'video' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Video (YouTube / MP4)
            </button>
          </div>

          <Field label="Tautan URL" required>
            <input
              type="url"
              required
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder={
                linkType === 'image'
                  ? 'https://contoh.sch.id/foto-kegiatan.jpg'
                  : 'https://www.youtube.com/watch?v=...'
              }
              className={inputClass}
            />
          </Field>

          <Field label="Judul Media" required>
            <input
              type="text"
              required
              value={linkTitle}
              onChange={(e) => setLinkTitle(e.target.value)}
              placeholder="Contoh: Video Profil Sekolah 2026"
              className={inputClass}
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Kategori">
              <select
                value={linkCategory}
                onChange={(e) => setLinkCategory(e.target.value as MediaCategory)}
                className={inputClass}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Tanggal">
              <input
                type="date"
                value={linkDate}
                onChange={(e) => setLinkDate(e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Keterangan">
            <textarea
              rows={2}
              value={linkDesc}
              onChange={(e) => setLinkDesc(e.target.value)}
              className={inputClass}
            />
          </Field>
        </form>
      </Modal>

      {/* Edit Metadata Modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit Informasi Media"
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button type="button" onClick={() => setEditing(null)} className={btnSecondaryClass}>
              Batal
            </button>
            <button type="submit" form="edit-media-form" className={btnPrimaryClass}>
              Simpan Perubahan
            </button>
          </>
        }
      >
        <form id="edit-media-form" onSubmit={handleSaveEdit} className="space-y-4">
          <Field label="Judul Media" required>
            <input
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className={inputClass}
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Kategori">
              <select
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value as MediaCategory)}
                className={inputClass}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Tanggal">
              <input
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
          <Field label="Keterangan">
            <textarea
              rows={3}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className={inputClass}
            />
          </Field>
        </form>
      </Modal>

      {/* Lightbox Preview Modal */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.title ?? 'Pratinjau Media'}
        subtitle={
          viewing
            ? `${viewing.type === 'image' ? 'Foto' : 'Video'} · ${viewing.category} · ${formatDateId(viewing.date)} · oleh ${viewing.uploader}`
            : undefined
        }
        maxWidthClass="max-w-4xl"
        footer={
          viewing && (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {viewing.type === 'image' && (
                  <>
                    <button
                      type="button"
                      disabled={settingProfileImg}
                      onClick={() => void applyAsSchoolPhoto('logoUrl')}
                      className={btnSecondaryClass}
                    >
                      <Camera className="h-3.5 w-3.5" />
                      Jadikan Foto Profil
                    </button>
                    <button
                      type="button"
                      disabled={settingProfileImg}
                      onClick={() => void applyAsSchoolPhoto('bannerUrl')}
                      className={btnSecondaryClass}
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      Jadikan Sampul
                    </button>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2">
                {viewing.source === 'local' && viewingResolved.url && (
                  <button type="button" onClick={handleDownloadViewing} className={btnSecondaryClass}>
                    <Download className="h-3.5 w-3.5" />
                    Unduh
                  </button>
                )}
                {viewing.source === 'url' && viewing.externalUrl && isSafeHttpOrLocalUrl(viewing.externalUrl) && (
                  <a
                    href={viewing.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={btnSecondaryClass}
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Buka Tautan
                  </a>
                )}
                <button type="button" onClick={() => openEditModal(viewing)} className={btnSecondaryClass}>
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleting(viewing);
                    setViewing(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </button>
              </div>
            </div>
          )
        }
      >
        {viewing && (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
              {viewingResolved.loading ? (
                <div className="flex aspect-video items-center justify-center text-xs text-slate-300">
                  Memuat media...
                </div>
              ) : viewing.type === 'image' ? (
                viewingResolved.url ? (
                  <img
                    src={viewingResolved.url}
                    alt={viewing.title}
                    className="max-h-[60vh] w-full object-contain bg-slate-950"
                  />
                ) : (
                  <div className="flex aspect-video items-center justify-center text-xs text-slate-400">
                    Foto tidak ditemukan di perangkat ini.
                  </div>
                )
              ) : viewingYtId ? (
                <div className="aspect-video w-full">
                  <iframe
                    src={`https://www.youtube.com/embed/${viewingYtId}`}
                    title={viewing.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                </div>
              ) : viewingResolved.url ? (
                <video
                  src={viewingResolved.url}
                  controls
                  autoPlay
                  className="max-h-[60vh] w-full bg-black"
                />
              ) : (
                <div className="flex aspect-video items-center justify-center text-xs text-slate-400">
                  Video tidak ditemukan di perangkat ini.
                </div>
              )}
            </div>

            {viewing.description && (
              <p className="text-sm leading-relaxed text-slate-700">{viewing.description}</p>
            )}

            <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-slate-100 pt-3 font-mono text-[11px] tabular-nums text-slate-500">
              {viewing.source === 'local' && <span>Ukuran: {formatFileSize(viewing.size)}</span>}
              {viewing.width && viewing.height && (
                <span>
                  Resolusi: {viewing.width} × {viewing.height} px
                </span>
              )}
              {viewing.duration ? <span>Durasi: {formatVideoDuration(viewing.duration)}</span> : null}
              <span>File: {viewing.fileName}</span>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          onDeleteItem(deleting.id);
          onNotify(`"${deleting.title}" berhasil dihapus dari galeri.`);
          setDeleting(null);
        }}
        title="Hapus Media"
        description={`Apakah Anda yakin ingin menghapus "${deleting?.title ?? ''}" dari galeri sekolah? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Hapus Media"
      />
    </div>
  );
}
