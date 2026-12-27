import React, {useMemo, useState} from 'react';
import {Download, MessageSquare, Plus, Printer, Receipt, Search, Trash2} from 'lucide-react';
import {FeeInvoice, PaymentMethod, SchoolDatabase} from '../types';
import {
  exportToCsv,
  formatDateId,
  formatMonthId,
  formatRupiah,
  getCurrentMonthIso,
  getPaymentStatusColor,
  getTodayIso,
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

interface FinanceViewProps {
  db: SchoolDatabase;
  onCreateInvoice: (invoice: Omit<FeeInvoice, 'id' | 'paidAmount' | 'status' | 'transactions'>) => void;
  onGenerateSpp: (month: string, amount: number, classId: string | 'ALL') => number;
  onRecordPayment: (invoiceId: string, amount: number, method: PaymentMethod, date: string, note: string) => void;
  onDeleteInvoice: (id: string) => void;
  onOpenWa?: (studentId: string) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

export function FinanceView({
  db,
  onCreateInvoice,
  onGenerateSpp,
  onRecordPayment,
  onDeleteInvoice,
  onOpenWa,
  onNotify,
}: FinanceViewProps) {
  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState<string>(getCurrentMonthIso());
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [classFilter, setClassFilter] = useState<string>('ALL');

  const [payModal, setPayModal] = useState<FeeInvoice | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Transfer Bank');
  const [payDate, setPayDate] = useState(getTodayIso());
  const [payNote, setPayNote] = useState('');

  const [batchOpen, setBatchOpen] = useState(false);
  const [batchMonth, setBatchMonth] = useState(getCurrentMonthIso());
  const [batchAmount, setBatchAmount] = useState(String(db.profile.defaultSppAmount));
  const [batchClassId, setBatchClassId] = useState<string>('ALL');

  const [newInvOpen, setNewInvOpen] = useState(false);
  const [newInvStudentId, setNewInvStudentId] = useState(db.students[0]?.id ?? '');
  const [newInvCategory, setNewInvCategory] = useState<FeeInvoice['category']>('Buku & Modul');
  const [newInvTitle, setNewInvTitle] = useState('');
  const [newInvAmount, setNewInvAmount] = useState('250000');
  const [newInvDueDate, setNewInvDueDate] = useState(getTodayIso());

  const [receiptInvoice, setReceiptInvoice] = useState<FeeInvoice | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FeeInvoice | null>(null);

  const availableMonths = useMemo(() => {
    const set = new Set(db.invoices.map((i) => i.month));
    set.add(getCurrentMonthIso());
    return Array.from(set).sort().reverse();
  }, [db.invoices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.invoices.filter((inv) => {
      if (monthFilter !== 'ALL' && inv.month !== monthFilter) return false;
      if (statusFilter !== 'ALL' && inv.status !== statusFilter) return false;
      if (classFilter !== 'ALL' && inv.classId !== classFilter) return false;
      if (!q) return true;
      const st = db.students.find((s) => s.id === inv.studentId);
      return (
        inv.title.toLowerCase().includes(q) ||
        (st?.name.toLowerCase().includes(q) ?? false) ||
        (st?.nis.toLowerCase().includes(q) ?? false)
      );
    });
  }, [db.invoices, db.students, search, monthFilter, statusFilter, classFilter]);

  const summary = useMemo(() => {
    const billed = filtered.reduce((acc, i) => acc + i.amount, 0);
    const paid = filtered.reduce((acc, i) => acc + i.paidAmount, 0);
    const unpaid = Math.max(0, billed - paid);
    const lunasCount = filtered.filter((i) => i.status === 'Lunas').length;
    return {billed, paid, unpaid, lunasCount};
  }, [filtered]);

  const openPay = (inv: FeeInvoice) => {
    setPayModal(inv);
    setPayAmount(String(Math.max(0, inv.amount - inv.paidAmount)));
    setPayMethod('Transfer Bank');
    setPayDate(getTodayIso());
    setPayNote('');
  };

  const handlePaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModal) return;
    const amt = Number(payAmount) || 0;
    if (amt <= 0) {
      onNotify('Nominal pembayaran harus lebih dari 0.', 'error');
      return;
    }
    onRecordPayment(payModal.id, amt, payMethod, payDate, payNote.trim() || 'Pembayaran tagihan sekolah');
    setPayModal(null);
    onNotify(`Pembayaran sebesar ${formatRupiah(amt)} berhasil dicatat.`);
  };

  const handleBatchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(batchAmount) || db.profile.defaultSppAmount;
    const count = onGenerateSpp(batchMonth, amt, batchClassId);
    setBatchOpen(false);
    setMonthFilter(batchMonth);
    if (count > 0) {
      onNotify(`${count} tagihan SPP bulan ${formatMonthId(batchMonth)} berhasil diterbitkan.`);
    } else {
      onNotify('Seluruh siswa aktif pada pilihan tersebut sudah memiliki tagihan bulan ini.');
    }
  };

  const handleCreateCustomInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const st = db.students.find((s) => s.id === newInvStudentId);
    if (!st || !newInvTitle.trim()) {
      onNotify('Pilih siswa dan isi nama tagihan.', 'error');
      return;
    }
    onCreateInvoice({
      studentId: st.id,
      classId: st.classId,
      category: newInvCategory,
      title: newInvTitle.trim(),
      month: newInvDueDate.slice(0, 7),
      dueDate: newInvDueDate,
      amount: Math.max(0, Number(newInvAmount) || 0),
    });
    setNewInvOpen(false);
    setNewInvTitle('');
    onNotify('Tagihan baru berhasil dibuat.');
  };

  const handleExport = () => {
    exportToCsv(
      `keuangan-spp-${monthFilter}.csv`,
      ['NIS', 'Nama Siswa', 'Kelas', 'Kategori', 'Tagihan', 'Bulan', 'Nominal', 'Terbayar', 'Sisa', 'Status'],
      filtered.map((inv) => {
        const st = db.students.find((s) => s.id === inv.studentId);
        const cls = db.classes.find((c) => c.id === inv.classId);
        return [
          st?.nis ?? '-',
          st?.name ?? '-',
          cls?.name ?? '-',
          inv.category,
          inv.title,
          inv.month,
          inv.amount,
          inv.paidAmount,
          Math.max(0, inv.amount - inv.paidAmount),
          inv.status,
        ];
      }),
    );
    onNotify('Laporan keuangan berhasil diekspor ke CSV.');
  };

  const receiptStudent = receiptInvoice
    ? db.students.find((s) => s.id === receiptInvoice.studentId)
    : null;
  const receiptClass = receiptInvoice
    ? db.classes.find((c) => c.id === receiptInvoice.classId)
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Keuangan & SPP</h1>
          <p className="mt-1 text-xs text-slate-500">
            Kelola tagihan SPP bulanan, biaya sekolah, pencatatan cicilan, dan cetak kwitansi resmi
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={handleExport} className={btnSecondaryClass}>
            <Download className="h-3.5 w-3.5" />
            Ekspor CSV
          </button>
          <button type="button" onClick={() => setBatchOpen(true)} className={btnSecondaryClass}>
            Terbitkan SPP Massal
          </button>
          <button type="button" onClick={() => setNewInvOpen(true)} className={btnPrimaryClass}>
            <Plus className="h-3.5 w-3.5" />
            Tagihan Baru
          </button>
        </div>
      </div>

      {/* KPI summary */}
      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500">Total Tagihan (Filter)</p>
          <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-slate-900">
            {formatRupiah(summary.billed)}
          </p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500">Total Diterima</p>
          <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-emerald-700">
            {formatRupiah(summary.paid)}
          </p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500">Sisa Tunggakan</p>
          <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-red-700">
            {formatRupiah(summary.unpaid)}
          </p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500">Status Lunas</p>
          <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-slate-900">
            {summary.lunasCount} / {filtered.length}
          </p>
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama siswa, NIS, atau keterangan tagihan..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-teal-600 focus:outline-none"
            aria-label="Filter bulan"
          >
            <option value="ALL">Semua Bulan</option>
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {formatMonthId(m)}
              </option>
            ))}
          </select>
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
            aria-label="Filter status pembayaran"
          >
            <option value="ALL">Semua Status</option>
            <option value="Lunas">Lunas</option>
            <option value="Sebagian">Sebagian</option>
            <option value="Belum Bayar">Belum Bayar</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Tidak ada tagihan yang sesuai"
          description="Ubah filter bulan atau status, atau terbitkan tagihan SPP bulanan untuk siswa aktif."
          actionLabel="Terbitkan SPP Massal"
          onAction={() => setBatchOpen(true)}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Siswa & Kelas</th>
                  <th className="px-5 py-3">Tagihan</th>
                  <th className="px-5 py-3 text-right">Nominal</th>
                  <th className="px-5 py-3 text-right">Terbayar</th>
                  <th className="px-5 py-3 text-right">Sisa</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((inv) => {
                  const st = db.students.find((s) => s.id === inv.studentId);
                  const cls = db.classes.find((c) => c.id === inv.classId);
                  const remaining = Math.max(0, inv.amount - inv.paidAmount);
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <div className="font-medium text-slate-900">{st?.name ?? 'Siswa terhapus'}</div>
                        <div className="font-mono text-[11px] tabular-nums text-slate-500">
                          {st?.nis ?? '-'} · {cls?.name ?? '-'}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-xs font-medium text-slate-800">{inv.title}</div>
                        <div className="text-[11px] text-slate-500">
                          {inv.category} · Jatuh tempo {formatDateId(inv.dueDate)}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-slate-800 whitespace-nowrap">
                        {formatRupiah(inv.amount)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-emerald-700 whitespace-nowrap">
                        {formatRupiah(inv.paidAmount)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                        {formatRupiah(remaining)}
                      </td>
                      <td className="px-5 py-3 text-xs font-medium whitespace-nowrap">
                        <span className={getPaymentStatusColor(inv.status)}>{inv.status}</span>
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {remaining > 0 && (
                            <button
                              type="button"
                              onClick={() => openPay(inv)}
                              className="rounded-md border border-teal-600 bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100"
                            >
                              Bayar
                            </button>
                          )}
                          {remaining > 0 && onOpenWa && st && (
                            <button
                              type="button"
                              onClick={() => onOpenWa(st.id)}
                              title="Kirim pengingat tagihan ke WhatsApp wali"
                              aria-label="Kirim pengingat WhatsApp"
                              className="rounded-md p-1.5 text-emerald-700 hover:bg-emerald-50"
                            >
                              <MessageSquare className="h-4 w-4" />
                            </button>
                          )}
                          {inv.transactions.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setReceiptInvoice(inv)}
                              title="Cetak kwitansi"
                              aria-label="Cetak kwitansi"
                              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Receipt className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(inv)}
                            title="Hapus tagihan"
                            aria-label="Hapus tagihan"
                            className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      <Modal
        open={!!payModal}
        onClose={() => setPayModal(null)}
        title="Catat Pembayaran Tagihan"
        subtitle={payModal ? `${payModal.title} · Sisa ${formatRupiah(payModal.amount - payModal.paidAmount)}` : ''}
        maxWidthClass="max-w-md"
        footer={
          <>
            <button type="button" onClick={() => setPayModal(null)} className={btnSecondaryClass}>
              Batal
            </button>
            <button type="submit" form="pay-form" className={btnPrimaryClass}>
              Simpan Pembayaran
            </button>
          </>
        }
      >
        <form id="pay-form" onSubmit={handlePaySubmit} className="space-y-4">
          <Field label="Nominal Pembayaran (Rp)" required>
            <input
              type="number"
              min={1000}
              max={payModal ? payModal.amount - payModal.paidAmount : undefined}
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field label="Metode Pembayaran">
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
              className={inputClass}
            >
              {['Transfer Bank', 'Tunai', 'QRIS', 'Virtual Account'].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Tanggal Bayar">
            <input
              type="date"
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Catatan">
            <input
              type="text"
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              className={inputClass}
              placeholder="Misal: Diterima oleh staf TU"
            />
          </Field>
        </form>
      </Modal>

      {/* Batch Generate SPP Modal */}
      <Modal
        open={batchOpen}
        onClose={() => setBatchOpen(false)}
        title="Terbitkan Tagihan SPP Massal"
        subtitle="Siswa yang sudah memiliki tagihan SPP di bulan tersebut akan dilewati otomatis."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button type="button" onClick={() => setBatchOpen(false)} className={btnSecondaryClass}>
              Batal
            </button>
            <button type="submit" form="batch-spp-form" className={btnPrimaryClass}>
              Terbitkan Tagihan
            </button>
          </>
        }
      >
        <form id="batch-spp-form" onSubmit={handleBatchSubmit} className="space-y-4">
          <Field label="Bulan Tagihan" required>
            <input
              type="month"
              value={batchMonth}
              onChange={(e) => setBatchMonth(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Nominal SPP per Siswa (Rp)" required>
            <input
              type="number"
              min={10000}
              value={batchAmount}
              onChange={(e) => setBatchAmount(e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field label="Target Kelas">
            <select
              value={batchClassId}
              onChange={(e) => setBatchClassId(e.target.value)}
              className={inputClass}
            >
              <option value="ALL">Seluruh Siswa Aktif</option>
              {db.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Hanya Kelas {c.name}
                </option>
              ))}
            </select>
          </Field>
        </form>
      </Modal>

      {/* Custom Invoice Modal */}
      <Modal
        open={newInvOpen}
        onClose={() => setNewInvOpen(false)}
        title="Buat Tagihan Baru"
        maxWidthClass="max-w-md"
        footer={
          <>
            <button type="button" onClick={() => setNewInvOpen(false)} className={btnSecondaryClass}>
              Batal
            </button>
            <button type="submit" form="custom-inv-form" className={btnPrimaryClass}>
              Buat Tagihan
            </button>
          </>
        }
      >
        <form id="custom-inv-form" onSubmit={handleCreateCustomInvoice} className="space-y-4">
          <Field label="Pilih Siswa" required>
            <select
              value={newInvStudentId}
              onChange={(e) => setNewInvStudentId(e.target.value)}
              className={inputClass}
            >
              {db.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.nis})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Kategori">
            <select
              value={newInvCategory}
              onChange={(e) => setNewInvCategory(e.target.value as FeeInvoice['category'])}
              className={inputClass}
            >
              {['SPP', 'Daftar Ulang', 'Buku & Modul', 'Seragam', 'Kegiatan'].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Nama Tagihan" required>
            <input
              type="text"
              value={newInvTitle}
              onChange={(e) => setNewInvTitle(e.target.value)}
              className={inputClass}
              placeholder="Contoh: Paket Buku Semester Genap"
            />
          </Field>
          <Field label="Nominal (Rp)" required>
            <input
              type="number"
              min={1000}
              value={newInvAmount}
              onChange={(e) => setNewInvAmount(e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field label="Jatuh Tempo">
            <input
              type="date"
              value={newInvDueDate}
              onChange={(e) => setNewInvDueDate(e.target.value)}
              className={inputClass}
            />
          </Field>
        </form>
      </Modal>

      {/* Printable Receipt Modal */}
      <Modal
        open={!!receiptInvoice}
        onClose={() => setReceiptInvoice(null)}
        title="Kwitansi Pembayaran Resmi"
        maxWidthClass="max-w-xl"
        footer={
          <>
            <button type="button" onClick={() => setReceiptInvoice(null)} className={btnSecondaryClass}>
              Tutup
            </button>
            <button type="button" onClick={() => window.print()} className={btnPrimaryClass}>
              <Printer className="h-3.5 w-3.5" />
              Cetak Kwitansi
            </button>
          </>
        }
      >
        {receiptInvoice && (
          <div className="space-y-5 text-xs text-slate-900 print-only-sheet">
            <div className="border-b-2 border-slate-900 pb-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold">{db.profile.name}</h2>
                  <p className="text-slate-600">{db.profile.address}, {db.profile.city}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">BUKTI PEMBAYARAN</p>
                  <p className="font-mono tabular-nums text-slate-500">
                    {receiptInvoice.transactions[receiptInvoice.transactions.length - 1]?.receiptNo}
                  </p>
                </div>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-y-2">
              <div>
                <dt className="text-slate-500">Telah Diterima Dari</dt>
                <dd className="font-semibold">{receiptStudent?.name ?? '-'}</dd>
              </div>
              <div>
                <dt className="text-slate-500">NIS / Kelas</dt>
                <dd className="font-mono tabular-nums font-medium">
                  {receiptStudent?.nis ?? '-'} / {receiptClass?.name ?? '-'}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500">Untuk Pembayaran</dt>
                <dd className="font-medium">
                  {receiptInvoice.title} ({receiptInvoice.category})
                </dd>
              </div>
            </dl>

            <div className="overflow-hidden rounded-lg border border-slate-300">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-slate-300 bg-slate-50">
                    <th className="px-3 py-2 text-left">Tanggal</th>
                    <th className="px-3 py-2 text-left">No. Kwitansi</th>
                    <th className="px-3 py-2 text-left">Metode</th>
                    <th className="px-3 py-2 text-right">Jumlah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {receiptInvoice.transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="px-3 py-2 font-mono tabular-nums">{formatDateId(tx.date)}</td>
                      <td className="px-3 py-2 font-mono tabular-nums">{tx.receiptNo}</td>
                      <td className="px-3 py-2">{tx.method}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums font-medium">
                        {formatRupiah(tx.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-end justify-between border-t border-slate-200 pt-4">
              <div>
                <p className="text-slate-500">Total Tagihan: {formatRupiah(receiptInvoice.amount)}</p>
                <p className="font-semibold text-emerald-700">
                  Total Terbayar: {formatRupiah(receiptInvoice.paidAmount)} ({receiptInvoice.status})
                </p>
              </div>
              <div className="text-center">
                <p className="text-slate-500">{db.profile.city}, {formatDateId(getTodayIso())}</p>
                <div className="h-10" />
                <p className="font-semibold">Bagian Tata Usaha</p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteInvoice(deleteTarget.id);
            onNotify('Tagihan berhasil dihapus.');
          }
        }}
        title="Hapus Tagihan"
        description={`Hapus tagihan "${deleteTarget?.title ?? ''}" beserta catatan pembayarannya?`}
      />
    </div>
  );
}
