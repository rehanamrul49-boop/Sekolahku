import {
  AttendanceStatus,
  GradeRecord,
  PaymentStatus,
  SchoolDatabase,
  Student,
  WaReportTemplate,
} from './types';

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatShortRupiah(amount: number): string {
  if (amount >= 1_000_000_000) {
    return `Rp ${(amount / 1_000_000_000).toFixed(1).replace('.', ',')} M`;
  }
  if (amount >= 1_000_000) {
    return `Rp ${(amount / 1_000_000).toFixed(1).replace('.', ',')} jt`;
  }
  if (amount >= 1_000) {
    return `Rp ${Math.round(amount / 1_000)} rb`;
  }
  return formatRupiah(amount);
}

export function formatDateId(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatMonthId(ym: string): string {
  if (!ym) return '-';
  const [y, m] = ym.split('-');
  const date = new Date(Number(y), Number(m) - 1, 1);
  if (Number.isNaN(date.getTime())) return ym;
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthIso(): string {
  return getTodayIso().slice(0, 7);
}

export function getCurrentTimeHm(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function buildStudentQrPayload(student: {id: string; nis: string}): string {
  return `SISEKOLAH:SISWA:${student.nis}:${student.id}`;
}

export function buildTeacherQrPayload(teacher: {id: string; nip: string}): string {
  return `SISEKOLAH:GURU:${teacher.nip}:${teacher.id}`;
}

export function parseQrPayload(raw: string): {
  kind: 'SISWA' | 'GURU' | 'UNKNOWN';
  code: string;
  id?: string;
} {
  const trimmed = raw.trim();
  const parts = trimmed.split(':');
  if (parts.length >= 3 && parts[0].toUpperCase() === 'SISEKOLAH') {
    const type = parts[1].toUpperCase();
    if (type === 'SISWA' || type === 'GURU') {
      return {kind: type, code: parts[2], id: parts[3]};
    }
  }
  return {kind: 'UNKNOWN', code: trimmed};
}

export function computeFinalGrade(g: Pick<GradeRecord, 'tugas' | 'uts' | 'uas'>): number {
  return Math.round((g.tugas * 0.3 + g.uts * 0.3 + g.uas * 0.4) * 10) / 10;
}

export function getGradePredicate(score: number): {
  letter: 'A' | 'B' | 'C' | 'D';
  label: string;
  colorClass: string;
} {
  if (score >= 90) {
    return {letter: 'A', label: 'Sangat Baik', colorClass: 'text-emerald-700'};
  }
  if (score >= 80) {
    return {letter: 'B', label: 'Baik', colorClass: 'text-teal-700'};
  }
  if (score >= 70) {
    return {letter: 'C', label: 'Cukup', colorClass: 'text-amber-700'};
  }
  return {letter: 'D', label: 'Perlu Bimbingan', colorClass: 'text-red-700'};
}

export function getAttendanceMeta(status: AttendanceStatus): {
  label: string;
  short: string;
  textClass: string;
} {
  switch (status) {
    case 'H':
      return {label: 'Hadir', short: 'H', textClass: 'text-emerald-700'};
    case 'S':
      return {label: 'Sakit', short: 'S', textClass: 'text-amber-700'};
    case 'I':
      return {label: 'Izin', short: 'I', textClass: 'text-sky-700'};
    case 'A':
      return {label: 'Alpa', short: 'A', textClass: 'text-red-700'};
  }
}

export function computePaymentStatus(amount: number, paidAmount: number): PaymentStatus {
  if (paidAmount >= amount && amount > 0) return 'Lunas';
  if (paidAmount > 0) return 'Sebagian';
  return 'Belum Bayar';
}

export function getPaymentStatusColor(status: PaymentStatus): string {
  switch (status) {
    case 'Lunas':
      return 'text-emerald-700';
    case 'Sebagian':
      return 'text-amber-700';
    case 'Belum Bayar':
      return 'text-red-700';
  }
}

export function getViolationStanding(totalPoints: number): {
  level: string;
  action: string;
  textClass: string;
} {
  if (totalPoints <= 0) {
    return {level: 'Aman', action: 'Tidak ada catatan pelanggaran', textClass: 'text-emerald-700'};
  }
  if (totalPoints < 25) {
    return {level: 'Pembinaan', action: 'Teguran & bimbingan wali kelas', textClass: 'text-teal-700'};
  }
  if (totalPoints < 50) {
    return {level: 'SP 1', action: 'Surat peringatan tertulis pertama', textClass: 'text-amber-700'};
  }
  if (totalPoints < 75) {
    return {level: 'SP 2', action: 'Panggilan orang tua / wali siswa', textClass: 'text-orange-700'};
  }
  return {level: 'SP 3', action: 'Rapat dewan guru & tindakan berat', textClass: 'text-red-700'};
}

export function getSeverityTextClass(severity: 'Ringan' | 'Sedang' | 'Berat'): string {
  switch (severity) {
    case 'Ringan':
      return 'text-slate-700';
    case 'Sedang':
      return 'text-amber-700';
    case 'Berat':
      return 'text-red-700';
  }
}

export function getIndonesianDayName(dateIso: string): string {
  const parts = dateIso.split('-');
  const d =
    parts.length === 3
      ? new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
      : new Date();
  const names = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  return names[d.getDay()];
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\r\n');
  const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.json') ? filename : `${filename}.json`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function normalizeWaPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function buildWaLink(phone: string, message: string): string {
  const normalized = normalizeWaPhone(phone);
  if (!normalized) return '';
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function getWaTemplateLabel(template: WaReportTemplate): string {
  switch (template) {
    case 'terpadu':
      return 'Laporan Terpadu';
    case 'absensi':
      return 'Absensi Harian';
    case 'pelanggaran':
      return 'Skor Pelanggaran';
    case 'spp':
      return 'Tagihan SPP';
    case 'nilai':
      return 'Nilai Akademik';
  }
}

export function buildWaReportMessage(
  db: SchoolDatabase,
  student: Student,
  template: WaReportTemplate,
  targetDate?: string,
): string {
  const dateIso = targetDate || getTodayIso();
  const cls = db.classes.find((c) => c.id === student.classId);
  const className = cls?.name ?? '-';
  const homeroom = db.teachers.find((t) => t.id === cls?.homeroomTeacherId)?.name ?? 'Wali Kelas';
  const parentGreeting = student.parentName ? `Yth. Bapak/Ibu ${student.parentName}` : 'Yth. Bapak/Ibu Orang Tua/Wali';

  const attAll = db.attendances.filter((a) => a.studentId === student.id);
  const attToday = attAll.find((a) => a.date === dateIso);
  const attH = attAll.filter((a) => a.status === 'H').length;
  const attS = attAll.filter((a) => a.status === 'S').length;
  const attI = attAll.filter((a) => a.status === 'I').length;
  const attA = attAll.filter((a) => a.status === 'A').length;

  const viols = db.violations
    .filter((v) => v.studentId === student.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const totalPoints = viols.reduce((acc, v) => acc + v.points, 0);
  const standing = getViolationStanding(totalPoints);

  const grades = db.grades.filter(
    (g) => g.studentId === student.id && g.semester === db.profile.semester && g.academicYear === db.profile.academicYear,
  );
  const avgGrade =
    grades.length > 0
      ? Math.round((grades.reduce((acc, g) => acc + computeFinalGrade(g), 0) / grades.length) * 10) / 10
      : 0;

  const invoices = db.invoices.filter((i) => i.studentId === student.id);
  const unpaidInvoices = invoices.filter((i) => i.status !== 'Lunas');
  const totalArrears = unpaidInvoices.reduce((acc, i) => acc + Math.max(0, i.amount - i.paidAmount), 0);

  const header =
    `*${db.profile.name.toUpperCase()}*\n` +
    `Assalamu'alaikum / Salam Sejahtera,\n${parentGreeting},\n\n` +
    `Berikut kami sampaikan informasi perkembangan putra/putri Bapak/Ibu:\n` +
    `Nama: *${student.name}*\n` +
    `NIS / Kelas: ${student.nis} / ${className}\n`;

  const footer =
    `\nDemikian informasi ini kami sampaikan. Terima kasih atas perhatian dan kerja sama Bapak/Ibu.\n\n` +
    `Hormat kami,\n${homeroom}\n${db.profile.name}`;

  if (template === 'absensi') {
    const statusLabel = attToday ? getAttendanceMeta(attToday.status).label : 'Belum tercatat';
    const timeInfo = attToday?.checkInTime ? ` (pukul ${attToday.checkInTime} WIB)` : '';
    const noteInfo = attToday?.note ? `\nCatatan: ${attToday.note}` : '';
    return (
      header +
      `\n*Laporan Kehadiran — ${formatDateId(dateIso)}*\n` +
      `Status Hari Ini: *${statusLabel}*${timeInfo}${noteInfo}\n\n` +
      `Rekap Tercatat:\n• Hadir: ${attH} hari\n• Sakit: ${attS} hari\n• Izin: ${attI} hari\n• Alpa: ${attA} hari\n` +
      footer
    );
  }

  if (template === 'pelanggaran') {
    const latestList =
      viols.length === 0
        ? 'Tidak ada catatan pelanggaran.'
        : viols
            .slice(0, 5)
            .map(
              (v) =>
                `• ${formatDateId(v.date)}: ${v.title} (+${v.points} poin)${v.actionTaken ? ` — ${v.actionTaken}` : ''}`,
            )
            .join('\n');
    return (
      header +
      `\n*Laporan Catatan Tata Tertib & Skor Pelanggaran*\n` +
      `Total Akumulasi Poin: *${totalPoints} poin*\n` +
      `Status Pembinaan: *${standing.level}* (${standing.action})\n\n` +
      `Rincian Catatan Terbaru:\n${latestList}\n` +
      footer
    );
  }

  if (template === 'spp') {
    const detail =
      unpaidInvoices.length === 0
        ? 'Seluruh tagihan SPP & administrasi telah *LUNAS*. Terima kasih.'
        : unpaidInvoices
            .map((inv) => {
              const sisa = Math.max(0, inv.amount - inv.paidAmount);
              return `• ${inv.title}: sisa *${formatRupiah(sisa)}* (jatuh tempo ${formatDateId(inv.dueDate)})`;
            })
            .join('\n') + `\n\nTotal Tagihan Belum Lunas: *${formatRupiah(totalArrears)}*`;
    return (
      header +
      `\n*Informasi Administrasi Keuangan & SPP*\n` +
      `${detail}\n` +
      (unpaidInvoices.length > 0
        ? `\nPembayaran dapat dilakukan melalui Tata Usaha sekolah, Transfer Bank, atau QRIS.\n`
        : '') +
      footer
    );
  }

  if (template === 'nilai') {
    const subjectLines =
      grades.length === 0
        ? 'Nilai semester ini belum diinput.'
        : grades
            .slice(0, 8)
            .map((g) => {
              const sc = computeFinalGrade(g);
              const pred = getGradePredicate(sc);
              return `• ${g.subject}: *${sc}* (Predikat ${pred.letter})`;
            })
            .join('\n');
    return (
      header +
      `\n*Ringkasan Nilai Akademik — Semester ${db.profile.semester} ${db.profile.academicYear}*\n` +
      `Rata-rata Sementara: *${grades.length > 0 ? avgGrade : '-'}* (KKM ${db.profile.defaultKkm})\n\n` +
      `${subjectLines}\n` +
      footer
    );
  }

  // Laporan Terpadu
  const todayStatus = attToday ? getAttendanceMeta(attToday.status).label : 'Belum tercatat';
  return (
    header +
    `\n*Ringkasan Laporan Terpadu Siswa (${formatDateId(dateIso)})*\n` +
    `• Kehadiran: ${todayStatus} (H:${attH} · S:${attS} · I:${attI} · A:${attA})\n` +
    `• Rata-rata Nilai (${db.profile.semester}): *${grades.length > 0 ? avgGrade : '-'}*\n` +
    `• Skor Pelanggaran: *${totalPoints} poin* (${standing.level})\n` +
    `• Tunggakan SPP: *${totalArrears === 0 ? 'Lunas' : formatRupiah(totalArrears)}*\n` +
    footer
  );
}
