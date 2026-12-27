import React, {useEffect, useState} from 'react';
import {Eye, EyeOff, Lock, User, UserPlus} from 'lucide-react';
import {generateSalt, hashPasscode, verifyPasscode} from '../auth';
import {AppUser, SchoolProfile, UserRole} from '../types';
import {btnPrimaryClass} from './ui';

interface LoginViewProps {
  profile: SchoolProfile;
  users: AppUser[];
  onLoginSuccess: (user: AppUser, remember: boolean) => void;
  onRegisterUser: (user: Omit<AppUser, 'id'>) => void;
}

const CAMPUS_IMAGE = '/src/assets/images/school_campus_banner_1798369759459.jpg';
const REGISTER_ROLES: UserRole[] = ['Guru', 'Tata Usaha', 'Kepala Sekolah', 'Admin'];

export function LoginView({profile, users, onLoginSuccess, onRegisterUser}: LoginViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login state
  const [username, setUsername] = useState('');
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [remember, setRemember] = useState(true);

  // Register state
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('Guru');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [imgError, setImgError] = useState(false);
  useEffect(() => {
    setImgError(false);
  }, [profile.bannerUrl]);

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setError('');
    setSuccessMsg('');
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const uname = username.trim().toLowerCase();
    if (!uname || !passcode) {
      setError('Masukkan username dan kode sandi terlebih dahulu.');
      return;
    }

    const matched = users.find((u) => u.username.toLowerCase() === uname);
    if (!matched || !verifyPasscode(matched, passcode)) {
      setError('Username atau kode sandi tidak sesuai.');
      return;
    }

    if (!matched.isActive) {
      setError('Akun ini sedang dinonaktifkan. Hubungi Administrator sekolah.');
      return;
    }

    onLoginSuccess(matched, remember);
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const cleanUname = regUsername.trim().toLowerCase().replace(/\s+/g, '');
    if (!regName.trim()) {
      setError('Nama lengkap wajib diisi.');
      return;
    }
    if (!cleanUname || cleanUname.length < 3) {
      setError('Username minimal 3 karakter tanpa spasi.');
      return;
    }
    if (users.some((u) => u.username.toLowerCase() === cleanUname)) {
      setError(`Username "${cleanUname}" sudah digunakan. Silakan pilih username lain.`);
      return;
    }
    if (regPassword.length < 5) {
      setError('Password / kode sandi minimal 5 karakter.');
      return;
    }
    if (regPassword !== regConfirm) {
      setError('Konfirmasi password tidak cocok.');
      return;
    }

    const salt = generateSalt();
    onRegisterUser({
      username: cleanUname,
      displayName: regName.trim(),
      role: regRole,
      salt,
      passwordHash: hashPasscode(regPassword, salt),
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    setUsername(cleanUname);
    setPasscode('');
    setRegName('');
    setRegUsername('');
    setRegPassword('');
    setRegConfirm('');
    setMode('login');
    setSuccessMsg(`Akun "${cleanUname}" berhasil dibuat. Silakan masuk dengan password Anda.`);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 sm:p-6">
      <div className="grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white lg:grid-cols-12">
        {/* Left institutional visual panel */}
        <div className="relative hidden min-h-[560px] flex-col justify-between bg-slate-900 p-8 text-white lg:col-span-6 lg:flex">
          {!imgError && (
            <img
              src={profile.bannerUrl || CAMPUS_IMAGE}
              alt={`Kampus ${profile.name}`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/55 to-slate-900/40" />

          <div className="relative z-10 flex items-center gap-3">
            {profile.logoUrl && (
              <img
                src={profile.logoUrl}
                alt={`Logo ${profile.name}`}
                className="h-11 w-11 shrink-0 rounded-xl border border-white/25 bg-white object-cover"
              />
            )}
            <div>
              <p className="text-lg font-bold tracking-tight text-white">SiSekolah</p>
              <p className="mt-0.5 text-xs text-slate-200/90">Sistem Administrasi Sekolah Terpadu</p>
            </div>
          </div>

          <div className="relative z-10 space-y-3">
            <p className="text-xs font-medium text-teal-300">
              Tahun Ajaran {profile.academicYear} · Semester {profile.semester}
            </p>
            <h1 className="text-2xl font-semibold leading-snug tracking-tight text-white [text-wrap:balance]">
              {profile.name}
            </h1>
            <p className="text-xs leading-relaxed text-slate-200/90">
              Akses pengelolaan data siswa, guru, kelas, jadwal, absensi QR, nilai rapor, skor pelanggaran, keuangan SPP, persuratan, galeri foto & video, dan laporan WhatsApp wali murid.
            </p>
            <p className="pt-2 font-mono text-[11px] tabular-nums text-slate-300">
              NPSN {profile.npsn} · Akreditasi {profile.accreditation} · {profile.city}
            </p>
          </div>
        </div>

        {/* Right auth form panel */}
        <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-6">
          <div className="mx-auto w-full max-w-sm">
            <div className="mb-6 flex items-center gap-3 lg:hidden">
              {profile.logoUrl && (
                <img
                  src={profile.logoUrl}
                  alt={`Logo ${profile.name}`}
                  className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
                />
              )}
              <div>
                <p className="text-base font-bold tracking-tight text-slate-900">SiSekolah</p>
                <p className="text-xs text-slate-500">{profile.name}</p>
              </div>
            </div>

            {/* Clean segmented switcher */}
            <div className="mb-6 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  mode === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  mode === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Buat Akun Baru
              </button>
            </div>

            {mode === 'login' ? (
              <>
                <div>
                  <h2 className="text-xl font-semibold tracking-tight text-slate-900">Masuk ke Aplikasi</h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                    Gunakan username dan kode sandi akun sekolah Anda untuk membuka ruang kerja administrasi.
                  </p>
                </div>

                <form onSubmit={handleLogin} className="mt-6 space-y-4">
                  {error && (
                    <p
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
                    >
                      {error}
                    </p>
                  )}
                  {successMsg && (
                    <p
                      role="status"
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800"
                    >
                      {successMsg}
                    </p>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="login-username" className="text-xs font-medium text-slate-700">
                      Username
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="login-username"
                        type="text"
                        autoComplete="username"
                        autoFocus
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Contoh: admin"
                        className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="login-passcode" className="text-xs font-medium text-slate-700">
                      Kode Sandi / Password
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="login-passcode"
                        type={showPasscode ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={passcode}
                        onChange={(e) => setPasscode(e.target.value)}
                        placeholder="Masukkan kode sandi"
                        className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasscode((prev) => !prev)}
                        aria-label={showPasscode ? 'Sembunyikan kode sandi' : 'Lihat kode sandi'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                      >
                        {showPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 pt-1 text-xs text-slate-600 select-none">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                    />
                    Ingat saya di perangkat ini
                  </label>

                  <button type="submit" className={`${btnPrimaryClass} w-full py-2.5 text-sm`}>
                    Masuk
                  </button>
                </form>

                <div className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500">
                  <p className="font-medium text-slate-700">Akun bawaan awal:</p>
                  <div className="mt-1.5 space-y-1 font-mono text-[11px] tabular-nums text-slate-600">
                    <p>Admin: <span className="text-slate-900">admin</span> / <span className="text-slate-900">admin123</span></p>
                    <p>Kepsek: <span className="text-slate-900">kepsek</span> / <span className="text-slate-900">kepsek123</span></p>
                    <p>TU: <span className="text-slate-900">tu</span> / <span className="text-slate-900">tu12345</span> · Guru: <span className="text-slate-900">guru</span> / <span className="text-slate-900">guru123</span></p>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <h2 className="text-xl font-semibold tracking-tight text-slate-900">Tambah Akun Baru</h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                    Buat username dan password baru untuk masuk ke aplikasi administrasi sekolah.
                  </p>
                </div>

                <form onSubmit={handleRegister} className="mt-6 space-y-3.5">
                  {error && (
                    <p
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
                    >
                      {error}
                    </p>
                  )}

                  <div className="space-y-1">
                    <label htmlFor="reg-name" className="text-xs font-medium text-slate-700">
                      Nama Lengkap
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Contoh: Siti Rahmawati, S.Pd."
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label htmlFor="reg-username" className="text-xs font-medium text-slate-700">
                        Username
                      </label>
                      <input
                        id="reg-username"
                        type="text"
                        value={regUsername}
                        onChange={(e) => setRegUsername(e.target.value)}
                        placeholder="contoh: siti26"
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="reg-role" className="text-xs font-medium text-slate-700">
                        Peran
                      </label>
                      <select
                        id="reg-role"
                        value={regRole}
                        onChange={(e) => setRegRole(e.target.value as UserRole)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                      >
                        {REGISTER_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="reg-password" className="text-xs font-medium text-slate-700">
                      Password / Kode Sandi
                    </label>
                    <div className="relative">
                      <input
                        id="reg-password"
                        type={showRegPassword ? 'text' : 'password'}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Minimal 5 karakter"
                        className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword((prev) => !prev)}
                        aria-label={showRegPassword ? 'Sembunyikan password' : 'Lihat password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                      >
                        {showRegPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="reg-confirm" className="text-xs font-medium text-slate-700">
                      Konfirmasi Password
                    </label>
                    <input
                      id="reg-confirm"
                      type={showRegPassword ? 'text' : 'password'}
                      value={regConfirm}
                      onChange={(e) => setRegConfirm(e.target.value)}
                      placeholder="Ulangi password"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                    />
                  </div>

                  <button type="submit" className={`${btnPrimaryClass} w-full py-2.5 text-sm mt-2`}>
                    <UserPlus className="h-4 w-4" />
                    Buat Akun & Lanjut Masuk
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
