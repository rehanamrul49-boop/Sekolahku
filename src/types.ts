export type ModuleKey =
  | 'beranda'
  | 'siswa'
  | 'guru'
  | 'kelas'
  | 'jadwal'
  | 'absensi'
  | 'qr-absensi'
  | 'nilai'
  | 'pelanggaran'
  | 'keuangan'
  | 'persuratan'
  | 'pengumuman'
  | 'galeri'
  | 'laporan-wa'
  | 'akun'
  | 'pengaturan';

export type Gender = 'L' | 'P';
export type StudentStatus = 'Aktif' | 'Pindahan' | 'Lulus' | 'Keluar';
export type StaffStatus = 'PNS' | 'PPPK' | 'GTY' | 'GTT' | 'Honorer';
export type AttendanceStatus = 'H' | 'S' | 'I' | 'A';
export type PaymentStatus = 'Lunas' | 'Sebagian' | 'Belum Bayar';
export type PaymentMethod = 'Tunai' | 'Transfer Bank' | 'QRIS' | 'Virtual Account';
export type LetterType = 'Masuk' | 'Keluar';
export type LetterStatus = 'Baru' | 'Diproses' | 'Didisposisi' | 'Diarsipkan' | 'Terkirim';
export type DayOfWeek = 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';
export type SemesterType = 'Ganjil' | 'Genap';

export interface SchoolProfile {
  name: string;
  npsn: string;
  accreditation: string;
  address: string;
  city: string;
  province: string;
  postalCode: string;
  phone: string;
  email: string;
  website: string;
  principalName: string;
  principalNip: string;
  academicYear: string;
  semester: SemesterType;
  defaultSppAmount: number;
  defaultKkm: number;
  logoUrl?: string;
  bannerUrl?: string;
}

export interface Student {
  id: string;
  nis: string;
  nisn: string;
  name: string;
  gender: Gender;
  birthPlace: string;
  birthDate: string;
  religion: string;
  classId: string;
  address: string;
  phone: string;
  parentName: string;
  parentPhone: string;
  parentJob: string;
  entryYear: string;
  status: StudentStatus;
}

export interface Teacher {
  id: string;
  nip: string;
  nuptk: string;
  name: string;
  gender: Gender;
  role: string;
  subject: string;
  employmentStatus: StaffStatus;
  phone: string;
  email: string;
  education: string;
  joinYear: string;
  isActive: boolean;
}

export interface ClassRoom {
  id: string;
  name: string;
  level: 'X' | 'XI' | 'XII';
  major: string;
  homeroomTeacherId: string;
  room: string;
  capacity: number;
  academicYear: string;
}

export interface ScheduleSlot {
  id: string;
  classId: string;
  day: DayOfWeek;
  period: number;
  startTime: string;
  endTime: string;
  subject: string;
  teacherId: string;
  room: string;
}

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  classId: string;
  studentId: string;
  status: AttendanceStatus;
  checkInTime?: string; // HH:mm
  method?: 'QR' | 'Manual';
  note: string;
}

export interface TeacherAttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  teacherId: string;
  status: AttendanceStatus;
  checkInTime?: string; // HH:mm
  checkOutTime?: string; // HH:mm
  method: 'QR' | 'Manual';
  note: string;
}

export interface GradeRecord {
  id: string;
  studentId: string;
  classId: string;
  subject: string;
  semester: SemesterType;
  academicYear: string;
  tugas: number;
  uts: number;
  uas: number;
  note: string;
}

export interface PaymentTransaction {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number;
  method: PaymentMethod;
  receiptNo: string;
  note: string;
}

export interface FeeInvoice {
  id: string;
  studentId: string;
  classId: string;
  category: 'SPP' | 'Daftar Ulang' | 'Buku & Modul' | 'Seragam' | 'Kegiatan';
  title: string;
  month: string; // YYYY-MM
  dueDate: string; // YYYY-MM-DD
  amount: number;
  paidAmount: number;
  status: PaymentStatus;
  transactions: PaymentTransaction[];
}

export interface LetterRecord {
  id: string;
  type: LetterType;
  number: string;
  date: string;
  subject: string;
  correspondent: string;
  category: 'Dinas' | 'Wali Murid' | 'Keterangan' | 'Undangan' | 'Keuangan' | 'Lainnya';
  status: LetterStatus;
  summary: string;
}

export interface Announcement {
  id: string;
  title: string;
  category: 'Akademik' | 'Ujian' | 'Libur' | 'Rapat' | 'Kegiatan' | 'Keuangan';
  audience: 'Semua' | 'Guru & Staf' | 'Siswa & Wali';
  date: string;
  eventDate?: string;
  author: string;
  pinned: boolean;
  content: string;
}

export type ViolationSeverity = 'Ringan' | 'Sedang' | 'Berat';
export type ViolationCategory = 'Kedisiplinan' | 'Kerapian' | 'Akademik' | 'Sikap' | 'Fasilitas';
export type ViolationStatus = 'Dicatat' | 'Ditindaklanjuti' | 'Selesai';

export interface ViolationRule {
  id: string;
  code: string;
  title: string;
  category: ViolationCategory;
  severity: ViolationSeverity;
  points: number;
  sanction: string;
}

export interface ViolationRecord {
  id: string;
  studentId: string;
  classId: string;
  date: string; // YYYY-MM-DD
  ruleId: string;
  title: string;
  category: ViolationCategory;
  severity: ViolationSeverity;
  points: number;
  reporter: string;
  actionTaken: string;
  status: ViolationStatus;
  note: string;
}

export type WaReportTemplate = 'terpadu' | 'absensi' | 'pelanggaran' | 'spp' | 'nilai';

export interface WaReportLog {
  id: string;
  studentId: string;
  parentName: string;
  phone: string;
  template: WaReportTemplate;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  messagePreview: string;
}

export type UserRole = 'Admin' | 'Kepala Sekolah' | 'Tata Usaha' | 'Guru';

export interface AppUser {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  salt: string;
  passwordHash: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

export type MediaType = 'image' | 'video';
export type MediaCategory = 'Kegiatan' | 'Fasilitas' | 'Prestasi' | 'Akademik' | 'Lainnya';

export interface MediaItem {
  id: string;
  title: string;
  description: string;
  category: MediaCategory;
  type: MediaType;
  mimeType: string;
  fileName: string;
  size: number;
  width?: number;
  height?: number;
  duration?: number;
  date: string; // YYYY-MM-DD
  uploader: string;
  source: 'local' | 'url';
  externalUrl?: string;
}

export interface SchoolDatabase {
  profile: SchoolProfile;
  students: Student[];
  teachers: Teacher[];
  classes: ClassRoom[];
  schedules: ScheduleSlot[];
  attendances: AttendanceRecord[];
  teacherAttendances: TeacherAttendanceRecord[];
  grades: GradeRecord[];
  invoices: FeeInvoice[];
  letters: LetterRecord[];
  announcements: Announcement[];
  violationRules: ViolationRule[];
  violations: ViolationRecord[];
  waLogs: WaReportLog[];
  mediaItems: MediaItem[];
  users: AppUser[];
  subjects: string[];
  updatedAt: string;
}
