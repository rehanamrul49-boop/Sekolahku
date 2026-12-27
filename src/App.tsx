/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useCallback, useState} from 'react';
import {
  BookOpen,
  CalendarCheck,
  CalendarDays,
  GraduationCap,
  Images,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  MessageSquare,
  QrCode,
  School,
  Settings,
  ShieldAlert,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {AccountsPanel} from './components/AccountsPanel';
import {AnnouncementsView} from './components/AnnouncementsView';
import {AttendanceView} from './components/AttendanceView';
import {ClassesView} from './components/ClassesView';
import {DashboardView} from './components/DashboardView';
import {FinanceView} from './components/FinanceView';
import {GalleryView} from './components/GalleryView';
import {GradesView} from './components/GradesView';
import {LettersView} from './components/LettersView';
import {LoginView} from './components/LoginView';
import {QrAttendanceView} from './components/QrAttendanceView';
import {ScheduleView} from './components/ScheduleView';
import {SettingsView} from './components/SettingsView';
import {StudentsView} from './components/StudentsView';
import {TeachersView} from './components/TeachersView';
import {ViolationsView} from './components/ViolationsView';
import {WhatsappReportView} from './components/WhatsappReportView';
import {Toast, ToastMessage} from './components/ui';
import {useSchoolStore} from './hooks/useSchoolStore';
import {ModuleKey, WaReportTemplate} from './types';

const ADMIN_AVATAR = '/src/assets/images/avatar_kepala_sekolah_1798369762786.jpg';

interface NavGroup {
  label: string;
  items: {key: ModuleKey; label: string; icon: React.ComponentType<{className?: string}>}[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Ringkasan',
    items: [{key: 'beranda', label: 'Beranda', icon: LayoutDashboard}],
  },
  {
    label: 'Master Data',
    items: [
      {key: 'siswa', label: 'Data Siswa', icon: GraduationCap},
      {key: 'guru', label: 'Guru & Staf', icon: Users},
      {key: 'kelas', label: 'Kelas & Rombel', icon: School},
    ],
  },
  {
    label: 'Akademik',
    items: [
      {key: 'jadwal', label: 'Jadwal Pelajaran', icon: CalendarDays},
      {key: 'absensi', label: 'Absensi Siswa', icon: CalendarCheck},
      {key: 'qr-absensi', label: 'QR Absensi', icon: QrCode},
      {key: 'nilai', label: 'Nilai & Rapor', icon: BookOpen},
      {key: 'pelanggaran', label: 'Skor Pelanggaran', icon: ShieldAlert},
    ],
  },
  {
    label: 'Administrasi',
    items: [
      {key: 'keuangan', label: 'Keuangan & SPP', icon: Wallet},
      {key: 'persuratan', label: 'Persuratan', icon: Mail},
      {key: 'laporan-wa', label: 'Laporan WhatsApp', icon: MessageSquare},
      {key: 'pengumuman', label: 'Pengumuman', icon: Megaphone},
      {key: 'galeri', label: 'Galeri Foto & Video', icon: Images},
      {key: 'akun', label: 'Akun & Password', icon: KeyRound},
      {key: 'pengaturan', label: 'Pengaturan', icon: Settings},
    ],
  },
];

const MODULE_LABELS: Record<ModuleKey, string> = {
  beranda: 'Beranda',
  siswa: 'Data Siswa',
  guru: 'Guru & Staf',
  kelas: 'Kelas & Rombel',
  jadwal: 'Jadwal Pelajaran',
  absensi: 'Absensi Siswa',
  'qr-absensi': 'QR Absensi Guru & Siswa',
  nilai: 'Nilai & Rapor',
  pelanggaran: 'Skor Pelanggaran',
  keuangan: 'Keuangan & SPP',
  persuratan: 'Persuratan',
  'laporan-wa': 'Laporan WhatsApp Wali Murid',
  pengumuman: 'Pengumuman & Agenda',
  galeri: 'Galeri Foto & Video',
  akun: 'Akun & Password',
  pengaturan: 'Pengaturan Sekolah',
};

const SESSION_STORAGE_KEY = 'sisekolah_session_user_id';

function loadSessionUserId(): string | null {
  try {
    return (
      window.localStorage.getItem(SESSION_STORAGE_KEY) ??
      window.sessionStorage.getItem(SESSION_STORAGE_KEY)
    );
  } catch {
    return null;
  }
}

export default function App() {
  const store = useSchoolStore();
  const [sessionUserId, setSessionUserId] = useState<string | null>(loadSessionUserId);
  const [active, setActive] = useState<ModuleKey>('beranda');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [waTarget, setWaTarget] = useState<{studentId: string; template: WaReportTemplate} | null>(null);

  const currentUser = sessionUserId
    ? store.db.users.find((u) => u.id === sessionUserId && u.isActive) ?? null
    : null;

  const handleLoginSuccess = useCallback(
    (user: {id: string; displayName: string}, remember: boolean) => {
      try {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
        window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
        if (remember) {
          window.localStorage.setItem(SESSION_STORAGE_KEY, user.id);
        } else {
          window.sessionStorage.setItem(SESSION_STORAGE_KEY, user.id);
        }
      } catch {
        // Ignore storage errors
      }
      setSessionUserId(user.id);
      store.recordUserLogin(user.id);
      setActive('beranda');
      setToast({id: Date.now(), type: 'success', text: `Selamat datang, ${user.displayName}.`});
    },
    [store],
  );

  const handleLogout = useCallback(() => {
    try {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setSessionUserId(null);
    setSidebarOpen(false);
    setToast({id: Date.now(), type: 'success', text: 'Anda telah keluar dari aplikasi.'});
  }, []);

  const notify = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    setToast({id: Date.now(), type, text});
  }, []);

  const handleNavigate = useCallback((module: ModuleKey) => {
    setActive(module);
    setSidebarOpen(false);
  }, []);

  const openWaForStudent = useCallback((studentId: string, template: WaReportTemplate) => {
    setWaTarget({studentId, template});
    setActive('laporan-wa');
    setSidebarOpen(false);
  }, []);

  const renderModule = () => {
    switch (active) {
      case 'beranda':
        return <DashboardView db={store.db} onNavigate={handleNavigate} />;
      case 'siswa':
        return (
          <StudentsView
            db={store.db}
            onSave={store.saveStudent}
            onDelete={store.deleteStudent}
            onOpenWa={(studentId) => openWaForStudent(studentId, 'terpadu')}
            onNotify={notify}
          />
        );
      case 'guru':
        return (
          <TeachersView
            db={store.db}
            onSave={store.saveTeacher}
            onDelete={store.deleteTeacher}
            onNotify={notify}
          />
        );
      case 'kelas':
        return (
          <ClassesView
            db={store.db}
            onSave={store.saveClass}
            onDelete={store.deleteClass}
            onNotify={notify}
          />
        );
      case 'jadwal':
        return (
          <ScheduleView
            db={store.db}
            onSave={store.saveSchedule}
            onDelete={store.deleteSchedule}
            onNotify={notify}
          />
        );
      case 'absensi':
        return (
          <AttendanceView
            db={store.db}
            onSaveBatch={store.saveAttendanceBatch}
            onNotify={notify}
          />
        );
      case 'qr-absensi':
        return (
          <QrAttendanceView
            db={store.db}
            onScanStudent={store.recordStudentQrAttendance}
            onScanTeacher={store.recordTeacherQrAttendance}
            onSaveTeacherBatch={store.saveTeacherAttendanceBatch}
            onNotify={notify}
          />
        );
      case 'nilai':
        return (
          <GradesView
            db={store.db}
            onUpsertGrade={store.upsertGrade}
            onNotify={notify}
          />
        );
      case 'pelanggaran':
        return (
          <ViolationsView
            db={store.db}
            onSaveViolation={store.saveViolation}
            onDeleteViolation={store.deleteViolation}
            onSaveRule={store.saveViolationRule}
            onDeleteRule={store.deleteViolationRule}
            onOpenWa={(studentId) => openWaForStudent(studentId, 'pelanggaran')}
            onNotify={notify}
          />
        );
      case 'keuangan':
        return (
          <FinanceView
            db={store.db}
            onCreateInvoice={store.createInvoice}
            onGenerateSpp={store.generateMonthlySpp}
            onRecordPayment={store.recordPayment}
            onDeleteInvoice={store.deleteInvoice}
            onOpenWa={(studentId) => openWaForStudent(studentId, 'spp')}
            onNotify={notify}
          />
        );
      case 'laporan-wa':
        return (
          <WhatsappReportView
            db={store.db}
            initialStudentId={waTarget?.studentId}
            initialTemplate={waTarget?.template}
            onSaveStudent={store.saveStudent}
            onLogReport={store.logWaReport}
            onDeleteLog={store.deleteWaLog}
            onNotify={notify}
          />
        );
      case 'persuratan':
        return (
          <LettersView
            db={store.db}
            onSave={store.saveLetter}
            onDelete={store.deleteLetter}
            onNotify={notify}
          />
        );
      case 'pengumuman':
        return (
          <AnnouncementsView
            db={store.db}
            onSave={store.saveAnnouncement}
            onDelete={store.deleteAnnouncement}
            onTogglePin={store.togglePinAnnouncement}
            onNotify={notify}
          />
        );
      case 'galeri':
        return (
          <GalleryView
            profile={store.db.profile}
            items={store.db.mediaItems}
            uploaderName={currentUser?.displayName ?? store.db.profile.principalName}
            onSaveItem={store.saveMediaItem}
            onDeleteItem={store.deleteMediaItem}
            onUpdateProfile={store.updateProfile}
            onNotify={notify}
          />
        );
      case 'akun':
        return (
          <div className="space-y-6">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">Akun & Password</h1>
              <p className="mt-1 text-xs text-slate-500">
                Tambah akun baru, atur peran, reset password staf, atau ubah kode sandi masuk Anda
              </p>
            </div>
            <AccountsPanel
              users={store.db.users}
              currentUser={currentUser}
              onSaveUser={store.saveUser}
              onDeleteUser={store.deleteUser}
              onNotify={notify}
            />
          </div>
        );
      case 'pengaturan':
        return (
          <SettingsView
            db={store.db}
            currentUser={currentUser}
            onUpdateProfile={store.updateProfile}
            onSaveUser={store.saveUser}
            onDeleteUser={store.deleteUser}
            onImportDb={store.importDatabase}
            onResetSeed={store.resetToSeed}
            onClearAll={store.clearAllData}
            onNotify={notify}
          />
        );
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
        <button
          type="button"
          onClick={() => handleNavigate('beranda')}
          className="flex min-w-0 items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-teal-700"
        >
          {store.db.profile.logoUrl && (
            <img
              src={store.db.profile.logoUrl}
              alt={store.db.profile.name}
              className="h-8 w-8 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
            />
          )}
          <span className="truncate text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            SiSekolah
          </span>
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Tutup menu navigasi"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Menu utama">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 pb-1.5 text-[11px] font-medium text-slate-400">{group.label}</p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = active === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleNavigate(item.key)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-teal-50 text-teal-800'
                        : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-teal-700' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-200 p-4 space-y-2.5">
        <button
          type="button"
          onClick={() => handleNavigate('pengaturan')}
          className="flex w-full items-center gap-3 rounded-lg p-1.5 text-left transition-colors hover:bg-slate-50"
        >
          {!avatarError ? (
            <img
              src={ADMIN_AVATAR}
              alt={currentUser?.displayName ?? store.db.profile.principalName}
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="h-9 w-9 shrink-0 rounded-full border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-semibold text-white">
              {(currentUser?.displayName ?? store.db.profile.principalName).slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-slate-900">
              {currentUser?.displayName ?? store.db.profile.principalName}
            </p>
            <p className="truncate text-[11px] text-slate-500">
              {currentUser ? `${currentUser.role} · @${currentUser.username}` : store.db.profile.name}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
        >
          <LogOut className="h-3.5 w-3.5" />
          Keluar
        </button>
      </div>
    </div>
  );

  if (!currentUser) {
    return (
      <>
        <LoginView
          profile={store.db.profile}
          users={store.db.users}
          onLoginSuccess={handleLoginSuccess}
          onRegisterUser={(user) => store.saveUser(user)}
        />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:fixed lg:inset-y-0 lg:left-0 lg:block no-print">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden no-print" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 h-full w-64 max-w-[80vw]">{sidebarContent}</div>
        </div>
      )}

      {/* Main workspace */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8 no-print">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-slate-400 sm:inline truncate">{store.db.profile.name}</span>
              <span className="hidden text-slate-300 sm:inline" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate">{MODULE_LABELS[active]}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden font-mono text-xs tabular-nums text-slate-500 md:inline whitespace-nowrap">
              TA {store.db.profile.academicYear} · {store.db.profile.semester}
            </span>
            <button
              type="button"
              onClick={() => handleNavigate('pengaturan')}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Cadangkan Data
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {renderModule()}
        </main>
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
