import React, {useState} from 'react';
import {Eye, EyeOff, KeyRound, Pencil, Plus, Trash2} from 'lucide-react';
import {generateSalt, hashPasscode, verifyPasscode} from '../auth';
import {AppUser, UserRole} from '../types';
import {formatDateId} from '../utils';
import {btnPrimaryClass, btnSecondaryClass, ConfirmDialog, Field, inputClass, Modal} from './ui';

interface AccountsPanelProps {
  users: AppUser[];
  currentUser: AppUser | null;
  onSaveUser: (user: Omit<AppUser, 'id'> & {id?: string}) => void;
  onDeleteUser: (id: string) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

const ROLES: UserRole[] = ['Admin', 'Kepala Sekolah', 'Tata Usaha', 'Guru'];

export function AccountsPanel({
  users,
  currentUser,
  onSaveUser,
  onDeleteUser,
  onNotify,
}: AccountsPanelProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<UserRole>('Guru');
  const [isActive, setIsActive] = useState(true);
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [formError, setFormError] = useState('');

  // Change own password modal
  const [pwOpen, setPwOpen] = useState(false);
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [newPwConfirm, setNewPwConfirm] = useState('');
  const [pwError, setPwError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<AppUser | null>(null);

  const openCreate = () => {
    setEditingUser(null);
    setUsername('');
    setDisplayName('');
    setRole('Guru');
    setIsActive(true);
    setPasscode('');
    setConfirmPasscode('');
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (u: AppUser) => {
    setEditingUser(u);
    setUsername(u.username);
    setDisplayName(u.displayName);
    setRole(u.role);
    setIsActive(u.isActive);
    setPasscode('');
    setConfirmPasscode('');
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanUname = username.trim().toLowerCase().replace(/\s+/g, '');
    if (!cleanUname || cleanUname.length < 3) {
      setFormError('Username minimal 3 karakter tanpa spasi.');
      return;
    }
    if (!displayName.trim()) {
      setFormError('Nama tampilan wajib diisi.');
      return;
    }
    const duplicate = users.find(
      (u) => u.username.toLowerCase() === cleanUname && u.id !== editingUser?.id,
    );
    if (duplicate) {
      setFormError(`Username "${cleanUname}" sudah digunakan akun lain.`);
      return;
    }

    if (!editingUser) {
      if (passcode.length < 5) {
        setFormError('Kode sandi minimal 5 karakter.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setFormError('Konfirmasi kode sandi tidak cocok.');
        return;
      }
      const salt = generateSalt();
      onSaveUser({
        username: cleanUname,
        displayName: displayName.trim(),
        role,
        salt,
        passwordHash: hashPasscode(passcode, salt),
        isActive: true,
        createdAt: new Date().toISOString(),
      });
      setFormOpen(false);
      onNotify(`Akun "${cleanUname}" berhasil dibuat.`);
      return;
    }

    // Editing existing user
    let salt = editingUser.salt;
    let passwordHash = editingUser.passwordHash;
    if (passcode) {
      if (passcode.length < 5) {
        setFormError('Kode sandi baru minimal 5 karakter.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setFormError('Konfirmasi kode sandi baru tidak cocok.');
        return;
      }
      salt = generateSalt();
      passwordHash = hashPasscode(passcode, salt);
    }

    onSaveUser({
      ...editingUser,
      username: cleanUname,
      displayName: displayName.trim(),
      role,
      isActive,
      salt,
      passwordHash,
    });
    setFormOpen(false);
    onNotify(`Akun "${cleanUname}" berhasil diperbarui.`);
  };

  const handleChangeOwnPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    if (!currentUser) return;
    if (!verifyPasscode(currentUser, oldPw)) {
      setPwError('Kode sandi saat ini tidak sesuai.');
      return;
    }
    if (newPw.length < 5) {
      setPwError('Kode sandi baru minimal 5 karakter.');
      return;
    }
    if (newPw !== newPwConfirm) {
      setPwError('Konfirmasi kode sandi baru tidak cocok.');
      return;
    }
    const salt = generateSalt();
    onSaveUser({
      ...currentUser,
      salt,
      passwordHash: hashPasscode(newPw, salt),
    });
    setPwOpen(false);
    setOldPw('');
    setNewPw('');
    setNewPwConfirm('');
    onNotify('Kode sandi akun Anda berhasil diubah.');
  };

  const activeAdminCount = users.filter((u) => u.role === 'Admin' && u.isActive).length;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Akun & Kode Sandi Aplikasi</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Kelola username, peran pengguna, dan kode sandi masuk. Kode sandi disimpan terenkripsi hash SHA-256 lokal.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {currentUser && (
            <button
              type="button"
              onClick={() => {
                setOldPw('');
                setNewPw('');
                setNewPwConfirm('');
                setPwError('');
                setPwOpen(true);
              }}
              className={btnSecondaryClass}
            >
              <KeyRound className="h-3.5 w-3.5" />
              Ubah Kode Sandi Saya
            </button>
          )}
          <button type="button" onClick={openCreate} className={btnPrimaryClass}>
            <Plus className="h-3.5 w-3.5" />
            Tambah Akun
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 font-medium text-slate-500">
              <th className="px-4 py-2.5">Username</th>
              <th className="px-4 py-2.5">Nama Tampilan</th>
              <th className="px-4 py-2.5">Peran</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">Login Terakhir</th>
              <th className="px-4 py-2.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => {
              const isSelf = currentUser?.id === u.id;
              const isLastAdmin = u.role === 'Admin' && u.isActive && activeAdminCount <= 1;
              return (
                <tr key={u.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-mono font-medium text-slate-900 whitespace-nowrap">
                    {u.username}
                    {isSelf && <span className="ml-2 font-sans text-[11px] font-normal text-teal-700">(Anda)</span>}
                  </td>
                  <td className="px-4 py-3 text-slate-800">{u.displayName}</td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{u.role}</td>
                  <td className="px-4 py-3 font-medium whitespace-nowrap">
                    <span className={u.isActive ? 'text-emerald-700' : 'text-slate-400'}>
                      {u.isActive ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {u.lastLoginAt ? formatDateId(u.lastLoginAt.slice(0, 10)) : 'Belum pernah'}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(u)}
                        aria-label={`Ubah akun ${u.username}`}
                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isSelf || isLastAdmin}
                        onClick={() => setDeleteTarget(u)}
                        aria-label={`Hapus akun ${u.username}`}
                        title={
                          isSelf
                            ? 'Tidak dapat menghapus akun yang sedang digunakan'
                            : isLastAdmin
                              ? 'Minimal harus ada 1 Admin aktif'
                              : 'Hapus akun'
                        }
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700 disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-slate-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Account Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingUser ? `Ubah Akun (${editingUser.username})` : 'Tambah Akun Baru'}
        maxWidthClass="max-w-md"
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryClass}>
              Batal
            </button>
            <button type="submit" form="user-form" className={btnPrimaryClass}>
              Simpan Akun
            </button>
          </>
        }
      >
        <form id="user-form" onSubmit={handleSave} className="space-y-4">
          {formError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {formError}
            </p>
          )}
          <Field label="Username" required>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={`${inputClass} font-mono`}
              placeholder="contoh: operator1"
            />
          </Field>
          <Field label="Nama Tampilan" required>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className={inputClass}
              placeholder="Nama staf / guru"
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Peran">
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className={inputClass}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </Field>
            {editingUser && (
              <Field label="Status Akun">
                <select
                  value={isActive ? '1' : '0'}
                  onChange={(e) => setIsActive(e.target.value === '1')}
                  className={inputClass}
                >
                  <option value="1">Aktif</option>
                  <option value="0">Nonaktif</option>
                </select>
              </Field>
            )}
          </div>
          <Field label={editingUser ? 'Reset Kode Sandi Baru (opsional)' : 'Kode Sandi / Password'} required={!editingUser}>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className={`${inputClass} pr-10`}
                placeholder={editingUser ? 'Kosongkan bila tidak diubah' : 'Minimal 5 karakter'}
              />
              <button
                type="button"
                onClick={() => setShowPw((p) => !p)}
                aria-label={showPw ? 'Sembunyikan password' : 'Lihat password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>
          <Field label="Konfirmasi Kode Sandi / Password" required={!editingUser || !!passcode}>
            <input
              type={showPw ? 'text' : 'password'}
              value={confirmPasscode}
              onChange={(e) => setConfirmPasscode(e.target.value)}
              className={inputClass}
              placeholder="Ulangi kode sandi"
            />
          </Field>
        </form>
      </Modal>

      {/* Change Own Password Modal */}
      <Modal
        open={pwOpen}
        onClose={() => setPwOpen(false)}
        title="Ubah Kode Sandi Saya"
        subtitle={currentUser ? `Akun: ${currentUser.username} (${currentUser.role})` : ''}
        maxWidthClass="max-w-md"
        footer={
          <>
            <button type="button" onClick={() => setPwOpen(false)} className={btnSecondaryClass}>
              Batal
            </button>
            <button type="submit" form="pw-form" className={btnPrimaryClass}>
              Simpan Kode Sandi
            </button>
          </>
        }
      >
        <form id="pw-form" onSubmit={handleChangeOwnPassword} className="space-y-4">
          {pwError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {pwError}
            </p>
          )}
          <Field label="Kode Sandi Saat Ini" required>
            <input
              type="password"
              value={oldPw}
              onChange={(e) => setOldPw(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Kode Sandi Baru" required>
            <input
              type="password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              className={inputClass}
              placeholder="Minimal 5 karakter"
            />
          </Field>
          <Field label="Konfirmasi Kode Sandi Baru" required>
            <input
              type="password"
              value={newPwConfirm}
              onChange={(e) => setNewPwConfirm(e.target.value)}
              className={inputClass}
            />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteUser(deleteTarget.id);
            onNotify(`Akun "${deleteTarget.username}" berhasil dihapus.`);
          }
        }}
        title="Hapus Akun Pengguna"
        description={`Hapus akun "${deleteTarget?.username ?? ''}" (${deleteTarget?.displayName ?? ''}) dari daftar pengguna aplikasi?`}
      />
    </div>
  );
}
