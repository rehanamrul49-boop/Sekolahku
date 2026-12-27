import React, {useRef, useState} from 'react';
import {Camera, Download, Image as ImageIcon, RotateCcw, Save, Trash2, Upload} from 'lucide-react';
import {compressImageToDataUrl} from '../mediaDb';
import {AppUser, SchoolDatabase, SchoolProfile, SemesterType} from '../types';
import {downloadJson} from '../utils';
import {AccountsPanel} from './AccountsPanel';
import {btnPrimaryClass, btnSecondaryClass, ConfirmDialog, Field, inputClass} from './ui';

const DEFAULT_BANNER = '/src/assets/images/school_campus_banner_1798369759459.jpg';

interface SettingsViewProps {
  db: SchoolDatabase;
  currentUser: AppUser | null;
  onUpdateProfile: (patch: Partial<SchoolProfile>) => void;
  onSaveUser: (user: Omit<AppUser, 'id'> & {id?: string}) => void;
  onDeleteUser: (id: string) => void;
  onImportDb: (incoming: SchoolDatabase) => void;
  onResetSeed: () => void;
  onClearAll: () => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

export function SettingsView({
  db,
  currentUser,
  onUpdateProfile,
  onSaveUser,
  onDeleteUser,
  onImportDb,
  onResetSeed,
  onClearAll,
  onNotify,
}: SettingsViewProps) {
  const [form, setForm] = useState<SchoolProfile>({...db.profile});
  const [resetOpen, setResetOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      ...form,
      logoUrl: db.profile.logoUrl,
      bannerUrl: db.profile.bannerUrl,
    });
    onNotify('Profil sekolah dan parameter akademik berhasil disimpan.');
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Pilih file gambar (JPG, PNG, atau WebP) untuk foto profil sekolah.', 'error');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      onNotify('Ukuran foto terlalu besar (maksimal 15 MB).', 'error');
      return;
    }
    try {
      setUploadingLogo(true);
      const dataUrl = await compressImageToDataUrl(file, 480, 480, 0.86);
      setForm((prev) => ({...prev, logoUrl: dataUrl}));
      onUpdateProfile({logoUrl: dataUrl});
      onNotify('Foto profil / logo sekolah berhasil diperbarui.');
    } catch {
      onNotify('Gagal memproses foto profil sekolah.', 'error');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Pilih file gambar (JPG, PNG, atau WebP) untuk foto sampul sekolah.', 'error');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      onNotify('Ukuran foto terlalu besar (maksimal 15 MB).', 'error');
      return;
    }
    try {
      setUploadingBanner(true);
      const dataUrl = await compressImageToDataUrl(file, 1280, 720, 0.82);
      setForm((prev) => ({...prev, bannerUrl: dataUrl}));
      onUpdateProfile({bannerUrl: dataUrl});
      onNotify('Foto sampul / gedung sekolah berhasil diperbarui.');
    } catch {
      onNotify('Gagal memproses foto sampul sekolah.', 'error');
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleResetLogo = () => {
    setForm((prev) => ({...prev, logoUrl: undefined}));
    onUpdateProfile({logoUrl: undefined});
    onNotify('Foto profil / logo sekolah dikembalikan ke default.');
  };

  const handleResetBanner = () => {
    setForm((prev) => ({...prev, bannerUrl: undefined}));
    onUpdateProfile({bannerUrl: undefined});
    onNotify('Foto sampul sekolah dikembalikan ke foto bawaan.');
  };

  const handleBackup = () => {
    downloadJson(`backup-sisekolah-${db.profile.npsn}.json`, db);
    onNotify('File cadangan JSON berhasil diunduh.');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as SchoolDatabase;
        if (!parsed.profile || !Array.isArray(parsed.students)) {
          onNotify('Format file cadangan tidak valid.', 'error');
          return;
        }
        onImportDb(parsed);
        setForm({...parsed.profile});
        onNotify('Data berhasil dipulihkan dari file cadangan.');
      } catch {
        onNotify('Gagal membaca file JSON.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Pengaturan Sekolah</h1>
        <p className="mt-1 text-xs text-slate-500">
          Identitas institusi untuk kop surat, rapor, kwitansi, serta manajemen cadangan data lokal
        </p>
      </div>

      {/* School Profile Photo & Banner */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Foto Profil & Sampul Sekolah</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Ditampilkan pada halaman masuk, sidebar navigasi, dan beranda utama sekolah
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Logo / Avatar Sekolah */}
          <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 lg:col-span-5">
            <div className="flex items-center gap-4">
              {db.profile.logoUrl ? (
                <img
                  src={db.profile.logoUrl}
                  alt={`Logo ${db.profile.name}`}
                  className="h-20 w-20 shrink-0 rounded-xl border border-slate-200 bg-white object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white text-slate-400">
                  <Camera className="h-7 w-7" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900">Foto Profil / Logo Sekolah</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                  Rasio 1:1 (persegi). Format JPG, PNG, atau WebP. Otomatis dikompres agar ringan.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                disabled={uploadingLogo}
                className={btnPrimaryClass}
              >
                <Upload className="h-3.5 w-3.5" />
                {uploadingLogo ? 'Memproses...' : db.profile.logoUrl ? 'Ganti Foto Profil' : 'Unggah Foto Profil'}
              </button>
              {db.profile.logoUrl && (
                <button type="button" onClick={handleResetLogo} className={btnSecondaryClass}>
                  Hapus Foto
                </button>
              )}
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
              />
            </div>
          </div>

          {/* Foto Sampul / Gedung Sekolah */}
          <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 lg:col-span-7">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative h-24 w-full shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 sm:w-44">
                <img
                  src={db.profile.bannerUrl || DEFAULT_BANNER}
                  alt={`Sampul ${db.profile.name}`}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900">Foto Sampul / Gedung Sekolah</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                  Rekomendasi lanskap 16:9. Ditampilkan pada banner Beranda dan layar Login.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => bannerInputRef.current?.click()}
                disabled={uploadingBanner}
                className={btnPrimaryClass}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                {uploadingBanner ? 'Memproses...' : 'Unggah Foto Sampul'}
              </button>
              {db.profile.bannerUrl && (
                <button type="button" onClick={handleResetBanner} className={btnSecondaryClass}>
                  Kembalikan Bawaan
                </button>
              )}
              <input
                ref={bannerInputRef}
                type="file"
                accept="image/*"
                onChange={handleBannerUpload}
                className="hidden"
              />
            </div>
          </div>
        </div>
      </section>

      <form onSubmit={handleSave} className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Identitas Sekolah & Akademik</h2>
            <p className="text-xs text-slate-500">Otomatis digunakan pada dokumen cetak resmi</p>
          </div>
          <button type="submit" className={btnPrimaryClass}>
            <Save className="h-3.5 w-3.5" />
            Simpan Perubahan
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Nama Sekolah" required>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({...form, name: e.target.value})}
              className={inputClass}
            />
          </Field>
          <Field label="NPSN">
            <input
              type="text"
              value={form.npsn}
              onChange={(e) => setForm({...form, npsn: e.target.value})}
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field label="Akreditasi">
            <input
              type="text"
              value={form.accreditation}
              onChange={(e) => setForm({...form, accreditation: e.target.value})}
              className={inputClass}
            />
          </Field>
          <Field label="Kepala Sekolah">
            <input
              type="text"
              value={form.principalName}
              onChange={(e) => setForm({...form, principalName: e.target.value})}
              className={inputClass}
            />
          </Field>
          <Field label="NIP Kepala Sekolah">
            <input
              type="text"
              value={form.principalNip}
              onChange={(e) => setForm({...form, principalNip: e.target.value})}
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field label="Tahun Ajaran Aktif">
            <input
              type="text"
              value={form.academicYear}
              onChange={(e) => setForm({...form, academicYear: e.target.value})}
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field label="Semester Aktif">
            <select
              value={form.semester}
              onChange={(e) => setForm({...form, semester: e.target.value as SemesterType})}
              className={inputClass}
            >
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </Field>
          <Field label="Nominal SPP Default (Rp)">
            <input
              type="number"
              min={0}
              value={form.defaultSppAmount}
              onChange={(e) => setForm({...form, defaultSppAmount: Number(e.target.value) || 0})}
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field label="Nilai KKM Default">
            <input
              type="number"
              min={0}
              max={100}
              value={form.defaultKkm}
              onChange={(e) => setForm({...form, defaultKkm: Number(e.target.value) || 75})}
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field label="Telepon Sekolah">
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({...form, phone: e.target.value})}
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field label="Email Sekolah">
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({...form, email: e.target.value})}
              className={inputClass}
            />
          </Field>
          <Field label="Kota / Kabupaten">
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({...form, city: e.target.value})}
              className={inputClass}
            />
          </Field>
          <Field label="Provinsi">
            <input
              type="text"
              value={form.province}
              onChange={(e) => setForm({...form, province: e.target.value})}
              className={inputClass}
            />
          </Field>
          <Field label="Kode Pos">
            <input
              type="text"
              value={form.postalCode}
              onChange={(e) => setForm({...form, postalCode: e.target.value})}
              className={`${inputClass} font-mono`}
            />
          </Field>
          <div className="sm:col-span-2 lg:col-span-3">
            <Field label="Alamat Lengkap">
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({...form, address: e.target.value})}
                className={inputClass}
              />
            </Field>
          </div>
        </div>
      </form>

      {/* Account & Passcode Management */}
      <AccountsPanel
        users={db.users}
        currentUser={currentUser}
        onSaveUser={onSaveUser}
        onDeleteUser={onDeleteUser}
        onNotify={onNotify}
      />

      {/* Local Data Backup */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Cadangan & Pemulihan Data Lokal</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Seluruh data disimpan secara lokal di browser perangkat ini ({db.students.length} siswa, {db.teachers.length} guru/staf, {db.invoices.length} tagihan, {db.letters.length} surat). Ekspor secara berkala untuk menyimpan cadangan aman.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button type="button" onClick={handleBackup} className={btnSecondaryClass}>
            <Download className="h-3.5 w-3.5" />
            Unduh Cadangan JSON
          </button>

          <button type="button" onClick={() => fileRef.current?.click()} className={btnSecondaryClass}>
            <Upload className="h-3.5 w-3.5" />
            Pulihkan dari JSON
          </button>
          <input ref={fileRef} type="file" accept="application/json" onChange={handleImport} className="hidden" />

          <button type="button" onClick={() => setResetOpen(true)} className={btnSecondaryClass}>
            <RotateCcw className="h-3.5 w-3.5" />
            Muat Ulang Data Contoh
          </button>

          <button
            type="button"
            onClick={() => setClearOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Kosongkan Semua Data
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={() => {
          onResetSeed();
          onNotify('Data contoh SMA Nusantara Bakti telah dimuat ulang.');
        }}
        title="Muat Ulang Data Contoh"
        description="Seluruh perubahan saat ini akan diganti dengan data simulasi awal SMA Nusantara Bakti. Unduh cadangan JSON terlebih dahulu bila diperlukan."
        confirmLabel="Muat Ulang"
        danger={false}
      />

      <ConfirmDialog
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        onConfirm={() => {
          onClearAll();
          onNotify('Seluruh data telah dikosongkan.');
        }}
        title="Kosongkan Semua Data"
        description="Tindakan ini akan menghapus seluruh data siswa, guru, kelas, jadwal, absensi, nilai, keuangan, surat, dan pengumuman dari perangkat ini."
        confirmLabel="Kosongkan Data"
      />
    </div>
  );
}
