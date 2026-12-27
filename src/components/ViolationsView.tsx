import React, {useMemo, useState} from 'react';
import {Download, FileText, MessageSquare, Pencil, Plus, Printer, Search, Trash2} from 'lucide-react';
import {
  SchoolDatabase,
  Student,
  ViolationCategory,
  ViolationRecord,
  ViolationRule,
  ViolationSeverity,
  ViolationStatus,
} from '../types';
import {
  exportToCsv,
  formatDateId,
  getSeverityTextClass,
  getTodayIso,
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

interface ViolationsViewProps {
  db: SchoolDatabase;
  onSaveViolation: (record: Omit<ViolationRecord, 'id'> & {id?: string}) => void;
  onDeleteViolation: (id: string) => void;
  onSaveRule: (rule: Omit<ViolationRule, 'id'> & {id?: string}) => void;
  onDeleteRule: (id: string) => void;
  onOpenWa?: (studentId: string) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

const CATEGORIES: ViolationCategory[] = ['Kedisiplinan', 'Kerapian', 'Akademik', 'Sikap', 'Fasilitas'];
const SEVERITIES: ViolationSeverity[] = ['Ringan', 'Sedang', 'Berat'];
const STATUSES: ViolationStatus[] = ['Dicatat', 'Ditindaklanjuti', 'Selesai'];

export function ViolationsView({
  db,
  onSaveViolation,
  onDeleteViolation,
  onSaveRule,
  onDeleteRule,
  onOpenWa,
  onNotify,
}: ViolationsViewProps) {
  const [tab, setTab] = useState<'catatan' | 'rekap' | 'aturan'>('catatan');
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [standingFilter, setStandingFilter] = useState<string>('ALL');

  // Violation CRUD
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<(Omit<ViolationRecord, 'id'> & {id?: string}) | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ViolationRecord | null>(null);

  // Rule CRUD
  const [ruleFormOpen, setRuleFormOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<(Omit<ViolationRule, 'id'> & {id?: string}) | null>(null);
  const [deleteRuleTarget, setDeleteRuleTarget] = useState<ViolationRule | null>(null);

  // Printable summary modal
  const [reportStudent, setReportStudent] = useState<Student | null>(null);

  const getStudent = (id: string) => db.students.find((s) => s.id === id);
  const getClassName = (classId: string) => db.classes.find((c) => c.id === classId)?.name ?? '-';

  const kpis = useMemo(() => {
    const totalCases = db.violations.length;
    const totalPoints = db.violations.reduce((acc, v) => acc + v.points, 0);
    const pendingCases = db.violations.filter((v) => v.status !== 'Selesai').length;
    const scoreByStudent = new Map<string, number>();
    db.violations.forEach((v) => {
      scoreByStudent.set(v.studentId, (scoreByStudent.get(v.studentId) ?? 0) + v.points);
    });
    const spStudents = Array.from(scoreByStudent.values()).filter((pts) => pts >= 25).length;
    return {totalCases, totalPoints, pendingCases, spStudents};
  }, [db.violations]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...db.violations]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((v) => {
        if (classFilter !== 'ALL' && v.classId !== classFilter) return false;
        if (severityFilter !== 'ALL' && v.severity !== severityFilter) return false;
        if (statusFilter !== 'ALL' && v.status !== statusFilter) return false;
        if (!q) return true;
        const st = getStudent(v.studentId);
        return (
          v.title.toLowerCase().includes(q) ||
          v.reporter.toLowerCase().includes(q) ||
          v.actionTaken.toLowerCase().includes(q) ||
          (st?.name.toLowerCase().includes(q) ?? false) ||
          (st?.nis.toLowerCase().includes(q) ?? false)
        );
      });
  }, [db.violations, db.students, search, classFilter, severityFilter, statusFilter]);

  const studentRecap = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.students
      .filter((s) => s.status === 'Aktif' || s.status === 'Pindahan')
      .filter((s) => {
        if (classFilter !== 'ALL' && s.classId !== classFilter) return false;
        if (!q) return true;
        return s.name.toLowerCase().includes(q) || s.nis.toLowerCase().includes(q);
      })
      .map((s) => {
        const recs = db.violations.filter((v) => v.studentId === s.id);
        const totalPoints = recs.reduce((acc, v) => acc + v.points, 0);
        const ringan = recs.filter((v) => v.severity === 'Ringan').length;
        const sedang = recs.filter((v) => v.severity === 'Sedang').length;
        const berat = recs.filter((v) => v.severity === 'Berat').length;
        const standing = getViolationStanding(totalPoints);
        return {student: s, totalPoints, totalCases: recs.length, ringan, sedang, berat, standing};
      })
      .filter((row) => {
        if (standingFilter === 'ALL') return true;
        if (standingFilter === 'SP') return row.totalPoints >= 25;
        if (standingFilter === 'HAS_CASE') return row.totalCases > 0;
        return row.standing.level === standingFilter;
      })
      .sort((a, b) => b.totalPoints - a.totalPoints || a.student.name.localeCompare(b.student.name));
  }, [db.students, db.violations, classFilter, search, standingFilter]);

  const filteredRules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.violationRules.filter((r) => {
      if (severityFilter !== 'ALL' && r.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        r.code.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
      );
    });
  }, [db.violationRules, search, severityFilter]);

  const openCreateViolation = (preselectedStudent?: Student) => {
    const student = preselectedStudent ?? db.students[0];
    const defaultRule = db.violationRules[0];
    setEditing({
      studentId: student?.id ?? '',
      classId: student?.classId ?? '',
      date: getTodayIso(),
      ruleId: defaultRule?.id ?? '',
      title: defaultRule?.title ?? '',
      category: defaultRule?.category ?? 'Kedisiplinan',
      severity: defaultRule?.severity ?? 'Ringan',
      points: defaultRule?.points ?? 5,
      reporter: db.teachers[0]?.name ?? 'Guru Piket',
      actionTaken: defaultRule?.sanction ?? '',
      status: 'Dicatat',
      note: '',
    });
    setFormOpen(true);
  };

  const applyRule = (ruleId: string) => {
    if (!editing) return;
    const rule = db.violationRules.find((r) => r.id === ruleId);
    if (!rule) {
      setEditing({...editing, ruleId: ''});
      return;
    }
    setEditing({
      ...editing,
      ruleId: rule.id,
      title: rule.title,
      category: rule.category,
      severity: rule.severity,
      points: rule.points,
      actionTaken: editing.actionTaken ? editing.actionTaken : rule.sanction,
    });
  };

  const handleSaveViolation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.studentId || !editing.title.trim()) {
      onNotify('Siswa dan jenis pelanggaran wajib diisi.', 'error');
      return;
    }
    const st = getStudent(editing.studentId);
    onSaveViolation({
      ...editing,
      classId: st?.classId ?? editing.classId,
      title: editing.title.trim(),
      points: Math.max(1, Number(editing.points) || 1),
    });
    setFormOpen(false);
    onNotify(editing.id ? 'Catatan pelanggaran diperbarui.' : 'Pelanggaran baru berhasil dicatat.');
  };

  const handleQuickStatus = (record: ViolationRecord, nextStatus: ViolationStatus) => {
    onSaveViolation({...record, status: nextStatus});
    onNotify(`Status diperbarui menjadi ${nextStatus}.`);
  };

  const openCreateRule = () => {
    setEditingRule({
      code: '',
      title: '',
      category: 'Kedisiplinan',
      severity: 'Ringan',
      points: 5,
      sanction: '',
    });
    setRuleFormOpen(true);
  };

  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRule || !editingRule.code.trim() || !editingRule.title.trim()) {
      onNotify('Kode dan deskripsi aturan wajib diisi.', 'error');
      return;
    }
    onSaveRule({
      ...editingRule,
      code: editingRule.code.trim().toUpperCase(),
      title: editingRule.title.trim(),
      points: Math.max(1, Number(editingRule.points) || 1),
    });
    setRuleFormOpen(false);
    onNotify(editingRule.id ? 'Aturan tata tertib diperbarui.' : 'Aturan tata tertib ditambahkan.');
  };

  const handleExport = () => {
    if (tab === 'rekap') {
      exportToCsv(
        'rekap-skor-pelanggaran-siswa.csv',
        ['NIS', 'Nama Siswa', 'Kelas', 'Jumlah Kasus', 'Ringan', 'Sedang', 'Berat', 'Total Poin', 'Status Pembinaan'],
        studentRecap.map((r) => [
          r.student.nis,
          r.student.name,
          getClassName(r.student.classId),
          r.totalCases,
          r.ringan,
          r.sedang,
          r.berat,
          r.totalPoints,
          r.standing.level,
        ]),
      );
      onNotify('Rekap skor pelanggaran siswa diekspor ke CSV.');
      return;
    }
    exportToCsv(
      'catatan-pelanggaran-siswa.csv',
      ['Tanggal', 'NIS', 'Nama Siswa', 'Kelas', 'Pelanggaran', 'Kategori', 'Tingkat', 'Poin', 'Pelapor', 'Tindak Lanjut', 'Status'],
      filteredRecords.map((v) => {
        const st = getStudent(v.studentId);
        return [
          v.date,
          st?.nis ?? '-',
          st?.name ?? '-',
          getClassName(v.classId),
          v.title,
          v.category,
          v.severity,
          v.points,
          v.reporter,
          v.actionTaken,
          v.status,
        ];
      }),
    );
    onNotify('Daftar catatan pelanggaran diekspor ke CSV.');
  };

  const reportData = useMemo(() => {
    if (!reportStudent) return null;
    const records = db.violations
      .filter((v) => v.studentId === reportStudent.id)
      .sort((a, b) => a.date.localeCompare(b.date));
    const totalPoints = records.reduce((acc, v) => acc + v.points, 0);
    const standing = getViolationStanding(totalPoints);
    const cls = db.classes.find((c) => c.id === reportStudent.classId);
    const homeroom = db.teachers.find((t) => t.id === cls?.homeroomTeacherId);
    return {records, totalPoints, standing, cls, homeroom};
  }, [reportStudent, db.violations, db.classes, db.teachers]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end no-print">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Skor Pelanggaran</h1>
          <p className="mt-1 text-xs text-slate-500">
            Catatan tata tertib, akumulasi poin pelanggaran siswa, ambang surat peringatan (SP 1–3), dan tindak lanjut BK
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {tab !== 'aturan' && (
            <button type="button" onClick={handleExport} className={btnSecondaryClass}>
              <Download className="h-3.5 w-3.5" />
              Ekspor CSV
            </button>
          )}
          {tab === 'aturan' ? (
            <button type="button" onClick={openCreateRule} className={btnPrimaryClass}>
              <Plus className="h-3.5 w-3.5" />
              Tambah Aturan
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openCreateViolation()}
              className={btnPrimaryClass}
              disabled={db.students.length === 0}
            >
              <Plus className="h-3.5 w-3.5" />
              Catat Pelanggaran
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-4 no-print">
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500">Total Kasus Tercatat</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {kpis.totalCases}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">Sepanjang tahun ajaran aktif</p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500">Akumulasi Poin</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {kpis.totalPoints}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">Total bobot pelanggaran</p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500">Siswa Status SP 1–3</p>
          <p
            className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
              kpis.spStudents > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {kpis.spStudents}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">Akumulasi 25 poin atau lebih</p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500">Menunggu Tindak Lanjut</p>
          <p
            className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
              kpis.pendingCases > 0 ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {kpis.pendingCases}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">Status dicatat atau diproses</p>
        </div>
      </div>

      {/* Tabs & Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between no-print">
        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(
            [
              {key: 'catatan', label: 'Catatan Pelanggaran'},
              {key: 'rekap', label: 'Rekap Skor Siswa'},
              {key: 'aturan', label: 'Master Aturan & Poin'},
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === item.key ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tab === 'aturan' ? 'Cari kode atau aturan...' : 'Cari nama siswa / NIS...'}
              className="w-full rounded-lg border border-slate-200 bg-slate-50/60 py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          {tab !== 'aturan' && (
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-teal-600 focus:outline-none"
              aria-label="Filter kelas"
            >
              <option value="ALL">Semua Kelas</option>
              {db.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Kelas {c.name}
                </option>
              ))}
            </select>
          )}

          {tab !== 'rekap' && (
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-teal-600 focus:outline-none"
              aria-label="Filter tingkat pelanggaran"
            >
              <option value="ALL">Semua Tingkat</option>
              {SEVERITIES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          )}

          {tab === 'catatan' && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-teal-600 focus:outline-none"
              aria-label="Filter status tindak lanjut"
            >
              <option value="ALL">Semua Status</option>
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          )}

          {tab === 'rekap' && (
            <select
              value={standingFilter}
              onChange={(e) => setStandingFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-teal-600 focus:outline-none"
              aria-label="Filter status pembinaan"
            >
              <option value="ALL">Semua Siswa</option>
              <option value="HAS_CASE">Memiliki Catatan</option>
              <option value="SP">Status SP 1–3 (≥ 25 poin)</option>
              <option value="Aman">Aman (0 poin)</option>
            </select>
          )}
        </div>
      </div>

      {/* Tab Content */}
      {tab === 'catatan' && (
        filteredRecords.length === 0 ? (
          <EmptyState
            title="Tidak ada catatan pelanggaran"
            description="Ubah filter pencarian atau catat pelanggaran baru untuk memantau kedisiplinan siswa."
            actionLabel="Catat Pelanggaran"
            onAction={() => openCreateViolation()}
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="px-5 py-3">Tanggal</th>
                    <th className="px-5 py-3">Siswa & Kelas</th>
                    <th className="px-5 py-3">Pelanggaran & Tindak Lanjut</th>
                    <th className="px-5 py-3">Tingkat</th>
                    <th className="px-5 py-3 text-right">Poin</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.map((v) => {
                    const st = getStudent(v.studentId);
                    return (
                      <tr key={v.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                          {formatDateId(v.date)}
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap">
                          <div className="font-medium text-slate-900">{st?.name ?? 'Siswa terhapus'}</div>
                          <div className="font-mono text-[11px] tabular-nums text-slate-500">
                            {st?.nis ?? '-'} · {getClassName(v.classId)}
                          </div>
                        </td>
                        <td className="px-5 py-3 max-w-sm">
                          <div className="text-xs font-medium text-slate-900">{v.title}</div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {v.category} · Pelapor: {v.reporter}
                          </div>
                          {v.actionTaken && (
                            <div className="mt-0.5 text-[11px] text-slate-600">
                              Tindak lanjut: {v.actionTaken}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-3 text-xs font-medium whitespace-nowrap">
                          <span className={getSeverityTextClass(v.severity)}>{v.severity}</span>
                        </td>
                        <td className="px-5 py-3 text-right font-mono text-sm font-semibold tabular-nums text-red-700 whitespace-nowrap">
                          +{v.points}
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap">
                          <select
                            value={v.status}
                            onChange={(e) => handleQuickStatus(v, e.target.value as ViolationStatus)}
                            aria-label={`Status pelanggaran ${st?.name ?? ''}`}
                            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-teal-600 focus:outline-none"
                          >
                            {STATUSES.map((stOpt) => (
                              <option key={stOpt} value={stOpt}>
                                {stOpt}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditing({...v});
                                setFormOpen(true);
                              }}
                              aria-label="Ubah catatan"
                              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(v)}
                              aria-label="Hapus catatan"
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
        )
      )}

      {tab === 'rekap' && (
        <>
          <div className="rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-xs text-slate-600">
            Ambang pembinaan otomatis:{' '}
            <span className="font-mono font-medium text-emerald-700">0 poin</span> Aman
            <span className="mx-2 text-slate-300">·</span>
            <span className="font-mono font-medium text-teal-700">1–24 poin</span> Pembinaan Wali Kelas
            <span className="mx-2 text-slate-300">·</span>
            <span className="font-mono font-medium text-amber-700">25–49 poin</span> SP 1
            <span className="mx-2 text-slate-300">·</span>
            <span className="font-mono font-medium text-orange-700">50–74 poin</span> SP 2
            <span className="mx-2 text-slate-300">·</span>
            <span className="font-mono font-medium text-red-700">≥ 75 poin</span> SP 3
          </div>

          {studentRecap.length === 0 ? (
            <EmptyState
              title="Tidak ada siswa yang sesuai filter"
              description="Ubah filter kelas atau status pembinaan untuk melihat rekap skor siswa."
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                      <th className="px-5 py-3">NIS</th>
                      <th className="px-5 py-3">Nama Siswa</th>
                      <th className="px-5 py-3">Kelas</th>
                      <th className="px-5 py-3 text-right">Kasus (R/S/B)</th>
                      <th className="px-5 py-3 w-44">Total Poin</th>
                      <th className="px-5 py-3">Status Pembinaan</th>
                      <th className="px-5 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {studentRecap.map((row) => (
                      <tr key={row.student.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-600">
                          {row.student.nis}
                        </td>
                        <td className="px-5 py-3 font-medium text-slate-900 whitespace-nowrap">
                          {row.student.name}
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-700 whitespace-nowrap">
                          {getClassName(row.student.classId)}
                        </td>
                        <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                          {row.totalCases} ({row.ringan}/{row.sedang}/{row.berat})
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <span className="w-8 text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                              {row.totalPoints}
                            </span>
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full ${
                                  row.totalPoints >= 75
                                    ? 'bg-red-700'
                                    : row.totalPoints >= 50
                                      ? 'bg-orange-600'
                                      : row.totalPoints >= 25
                                        ? 'bg-amber-600'
                                        : row.totalPoints > 0
                                          ? 'bg-teal-600'
                                          : 'bg-emerald-600'
                                }`}
                                style={{width: `${Math.min(100, (row.totalPoints / 100) * 100)}%`}}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-xs whitespace-nowrap">
                          <span className={`font-semibold ${row.standing.textClass}`}>
                            {row.standing.level}
                          </span>
                          <span className="ml-2 text-slate-400 hidden xl:inline">
                            {row.standing.action}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openCreateViolation(row.student)}
                              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-teal-600 hover:text-teal-700"
                            >
                              + Catat
                            </button>
                            <button
                              type="button"
                              onClick={() => setReportStudent(row.student)}
                              title="Cetak laporan riwayat poin"
                              aria-label={`Cetak laporan poin ${row.student.name}`}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-slate-400 hover:text-slate-900"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Laporan
                            </button>
                            {onOpenWa && (
                              <button
                                type="button"
                                onClick={() => onOpenWa(row.student.id)}
                                title="Kirim laporan skor ke WhatsApp wali"
                                aria-label={`Kirim WhatsApp poin ${row.student.name}`}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-emerald-700 hover:border-emerald-400 hover:bg-emerald-50"
                              >
                                <MessageSquare className="h-3.5 w-3.5" />
                                WA
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {tab === 'aturan' && (
        filteredRules.length === 0 ? (
          <EmptyState
            title="Belum ada aturan pelanggaran"
            description="Tambahkan kode aturan tata tertib beserta bobot poin dan sanksi standarnya."
            actionLabel="Tambah Aturan"
            onAction={openCreateRule}
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="px-5 py-3 w-24">Kode</th>
                    <th className="px-5 py-3">Jenis Pelanggaran</th>
                    <th className="px-5 py-3">Kategori</th>
                    <th className="px-5 py-3">Tingkat</th>
                    <th className="px-5 py-3 text-right">Bobot Poin</th>
                    <th className="px-5 py-3">Sanksi Standar</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRules.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                        {r.code}
                      </td>
                      <td className="px-5 py-3 font-medium text-slate-900">{r.title}</td>
                      <td className="px-5 py-3 text-xs text-slate-600 whitespace-nowrap">{r.category}</td>
                      <td className="px-5 py-3 text-xs font-medium whitespace-nowrap">
                        <span className={getSeverityTextClass(r.severity)}>{r.severity}</span>
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs font-semibold tabular-nums text-red-700 whitespace-nowrap">
                        +{r.points}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600">{r.sanction || '-'}</td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRule({...r});
                              setRuleFormOpen(true);
                            }}
                            aria-label={`Ubah aturan ${r.code}`}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteRuleTarget(r)}
                            aria-label={`Hapus aturan ${r.code}`}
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
        )
      )}

      {/* Add/Edit Violation Record Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing?.id ? 'Ubah Catatan Pelanggaran' : 'Catat Pelanggaran Siswa'}
        subtitle="Pilih aturan tata tertib untuk mengisi bobot poin dan sanksi standar secara otomatis."
        maxWidthClass="max-w-xl"
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryClass}>
              Batal
            </button>
            <button type="submit" form="violation-form" className={btnPrimaryClass}>
              Simpan Catatan
            </button>
          </>
        }
      >
        {editing && (
          <form id="violation-form" onSubmit={handleSaveViolation} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Siswa" required>
                <select
                  value={editing.studentId}
                  onChange={(e) => {
                    const st = getStudent(e.target.value);
                    setEditing({...editing, studentId: e.target.value, classId: st?.classId ?? ''});
                  }}
                  className={inputClass}
                >
                  {db.students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({getClassName(s.classId)})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Tanggal Kejadian" required>
                <input
                  type="date"
                  value={editing.date}
                  onChange={(e) => setEditing({...editing, date: e.target.value})}
                  className={inputClass}
                />
              </Field>
            </div>

            <Field label="Pilih dari Daftar Aturan (Tata Tertib)">
              <select
                value={editing.ruleId}
                onChange={(e) => applyRule(e.target.value)}
                className={inputClass}
              >
                <option value="">-- Input Manual --</option>
                {db.violationRules.map((r) => (
                  <option key={r.id} value={r.id}>
                    [{r.code}] {r.title} (+{r.points} poin · {r.severity})
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Deskripsi Pelanggaran" required>
              <input
                type="text"
                value={editing.title}
                onChange={(e) => setEditing({...editing, title: e.target.value})}
                className={inputClass}
                placeholder="Contoh: Terlambat hadir ke sekolah (> 10 menit)"
              />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Kategori">
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({...editing, category: e.target.value as ViolationCategory})}
                  className={inputClass}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Tingkat">
                <select
                  value={editing.severity}
                  onChange={(e) => setEditing({...editing, severity: e.target.value as ViolationSeverity})}
                  className={inputClass}
                >
                  {SEVERITIES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Bobot Poin" required>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={editing.points}
                  onChange={(e) => setEditing({...editing, points: Number(e.target.value) || 1})}
                  className={`${inputClass} font-mono`}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Guru Pelapor">
                <input
                  type="text"
                  value={editing.reporter}
                  onChange={(e) => setEditing({...editing, reporter: e.target.value})}
                  className={inputClass}
                  list="teacher-reporter-list"
                />
                <datalist id="teacher-reporter-list">
                  {db.teachers.map((t) => (
                    <option key={t.id} value={t.name} />
                  ))}
                </datalist>
              </Field>
              <Field label="Status Tindak Lanjut">
                <select
                  value={editing.status}
                  onChange={(e) => setEditing({...editing, status: e.target.value as ViolationStatus})}
                  className={inputClass}
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label="Tindak Lanjut / Sanksi">
              <input
                type="text"
                value={editing.actionTaken}
                onChange={(e) => setEditing({...editing, actionTaken: e.target.value})}
                className={inputClass}
                placeholder="Teguran lisan, pemanggilan orang tua, dll."
              />
            </Field>

            <Field label="Catatan Kronologi (Opsional)">
              <textarea
                rows={2}
                value={editing.note}
                onChange={(e) => setEditing({...editing, note: e.target.value})}
                className={inputClass}
              />
            </Field>
          </form>
        )}
      </Modal>

      {/* Add/Edit Violation Rule Modal */}
      <Modal
        open={ruleFormOpen}
        onClose={() => setRuleFormOpen(false)}
        title={editingRule?.id ? 'Ubah Aturan Tata Tertib' : 'Tambah Aturan Tata Tertib'}
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button type="button" onClick={() => setRuleFormOpen(false)} className={btnSecondaryClass}>
              Batal
            </button>
            <button type="submit" form="rule-form" className={btnPrimaryClass}>
              Simpan Aturan
            </button>
          </>
        }
      >
        {editingRule && (
          <form id="rule-form" onSubmit={handleSaveRule} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Kode Aturan" required>
                <input
                  type="text"
                  value={editingRule.code}
                  onChange={(e) => setEditingRule({...editingRule, code: e.target.value})}
                  className={`${inputClass} font-mono uppercase`}
                  placeholder="Contoh: DIS-05"
                />
              </Field>
              <Field label="Kategori">
                <select
                  value={editingRule.category}
                  onChange={(e) => setEditingRule({...editingRule, category: e.target.value as ViolationCategory})}
                  className={inputClass}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Nama / Deskripsi Pelanggaran" required>
              <input
                type="text"
                value={editingRule.title}
                onChange={(e) => setEditingRule({...editingRule, title: e.target.value})}
                className={inputClass}
              />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Tingkat">
                <select
                  value={editingRule.severity}
                  onChange={(e) => setEditingRule({...editingRule, severity: e.target.value as ViolationSeverity})}
                  className={inputClass}
                >
                  {SEVERITIES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Bobot Poin" required>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={editingRule.points}
                  onChange={(e) => setEditingRule({...editingRule, points: Number(e.target.value) || 1})}
                  className={`${inputClass} font-mono`}
                />
              </Field>
            </div>
            <Field label="Sanksi / Tindak Lanjut Standar">
              <input
                type="text"
                value={editingRule.sanction}
                onChange={(e) => setEditingRule({...editingRule, sanction: e.target.value})}
                className={inputClass}
              />
            </Field>
          </form>
        )}
      </Modal>

      {/* Printable Violation History Report */}
      <Modal
        open={!!reportStudent}
        onClose={() => setReportStudent(null)}
        title="Laporan Akumulasi Poin Pelanggaran"
        maxWidthClass="max-w-3xl"
        footer={
          <>
            <button type="button" onClick={() => setReportStudent(null)} className={btnSecondaryClass}>
              Tutup
            </button>
            <button type="button" onClick={() => window.print()} className={btnPrimaryClass}>
              <Printer className="h-3.5 w-3.5" />
              Cetak Laporan
            </button>
          </>
        }
      >
        {reportStudent && reportData && (
          <div className="space-y-6 text-slate-900 print-only-sheet">
            <div className="border-b-2 border-slate-900 pb-4 text-center">
              <h2 className="text-lg font-bold tracking-tight uppercase">{db.profile.name}</h2>
              <p className="text-xs text-slate-600">
                {db.profile.address}, {db.profile.city} {db.profile.postalCode} · Telp {db.profile.phone}
              </p>
              <p className="mt-2 text-xs font-semibold text-slate-800">
                LAPORAN CATATAN TATA TERTIB & SKOR PELANGGARAN SISWA
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-x-8 gap-y-2 text-xs">
              <div className="flex justify-between border-b border-slate-100 pb-1">
                <dt className="text-slate-500">Nama Peserta Didik</dt>
                <dd className="font-semibold">{reportStudent.name}</dd>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-1">
                <dt className="text-slate-500">Kelas / Rombel</dt>
                <dd className="font-semibold">{reportData.cls?.name ?? '-'}</dd>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-1">
                <dt className="text-slate-500">NIS / NISN</dt>
                <dd className="font-mono tabular-nums">
                  {reportStudent.nis} / {reportStudent.nisn}
                </dd>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-1">
                <dt className="text-slate-500">Status Pembinaan</dt>
                <dd className={`font-semibold ${reportData.standing.textClass}`}>
                  {reportData.standing.level} ({reportData.totalPoints} poin)
                </dd>
              </div>
            </dl>

            <table className="w-full border-collapse border border-slate-300 text-xs">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-3 py-2 text-left">Tanggal</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Pelanggaran</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Tingkat</th>
                  <th className="border border-slate-300 px-3 py-2 text-right">Poin</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Tindak Lanjut</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {reportData.records.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="border border-slate-300 px-3 py-6 text-center text-slate-500">
                      Siswa ini tidak memiliki catatan pelanggaran.
                    </td>
                  </tr>
                ) : (
                  reportData.records.map((r) => (
                    <tr key={r.id}>
                      <td className="border border-slate-300 px-3 py-2 font-mono tabular-nums whitespace-nowrap">
                        {formatDateId(r.date)}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 font-medium">{r.title}</td>
                      <td className="border border-slate-300 px-3 py-2">{r.severity}</td>
                      <td className="border border-slate-300 px-3 py-2 text-right font-mono tabular-nums font-semibold">
                        +{r.points}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-slate-600">{r.actionTaken || '-'}</td>
                      <td className="border border-slate-300 px-3 py-2">{r.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 font-semibold">
                  <td colSpan={3} className="border border-slate-300 px-3 py-2 text-right">
                    Total Akumulasi Poin
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-right font-mono tabular-nums">
                    {reportData.totalPoints}
                  </td>
                  <td colSpan={2} className="border border-slate-300 px-3 py-2">
                    {reportData.standing.action}
                  </td>
                </tr>
              </tfoot>
            </table>

            <div className="grid grid-cols-3 gap-6 pt-8 text-center text-xs">
              <div>
                <p className="text-slate-600">Orang Tua / Wali</p>
                <div className="h-14" />
                <p className="font-semibold underline underline-offset-4">
                  {reportStudent.parentName || '................'}
                </p>
              </div>
              <div>
                <p className="text-slate-600">Wali Kelas</p>
                <div className="h-14" />
                <p className="font-semibold underline underline-offset-4">
                  {reportData.homeroom?.name ?? '................'}
                </p>
              </div>
              <div>
                <p className="text-slate-600">
                  {db.profile.city}, {formatDateId(getTodayIso())}
                </p>
                <p className="mt-0.5 text-slate-600">Kepala Sekolah</p>
                <div className="h-10" />
                <p className="font-semibold underline underline-offset-4">{db.profile.principalName}</p>
                <p className="font-mono text-[10px] text-slate-500">NIP. {db.profile.principalNip}</p>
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
            onDeleteViolation(deleteTarget.id);
            onNotify('Catatan pelanggaran berhasil dihapus.');
          }
        }}
        title="Hapus Catatan Pelanggaran"
        description={`Hapus catatan "${deleteTarget?.title ?? ''}" (+${deleteTarget?.points ?? 0} poin)? Skor akumulasi siswa akan dihitung ulang otomatis.`}
      />

      <ConfirmDialog
        open={!!deleteRuleTarget}
        onClose={() => setDeleteRuleTarget(null)}
        onConfirm={() => {
          if (deleteRuleTarget) {
            onDeleteRule(deleteRuleTarget.id);
            onNotify(`Aturan ${deleteRuleTarget.code} berhasil dihapus.`);
          }
        }}
        title="Hapus Aturan Tata Tertib"
        description={`Hapus aturan "${deleteRuleTarget?.title ?? ''}" dari daftar master? Catatan pelanggaran yang sudah tersimpan tidak akan terhapus.`}
      />
    </div>
  );
}
