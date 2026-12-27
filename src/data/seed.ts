import {createDefaultUsers} from '../auth';
import {AttendanceRecord, FeeInvoice, GradeRecord, SchoolDatabase} from '../types';
import {getTodayIso} from '../utils';

export const SUBJECT_LIST: string[] = [
  'Matematika',
  'Bahasa Indonesia',
  'Bahasa Inggris',
  'Fisika',
  'Kimia',
  'Biologi',
  'Sejarah Indonesia',
  'Ekonomi',
  'Geografi',
  'Sosiologi',
  'Informatika',
  'Pendidikan Agama',
  'Pendidikan Pancasila',
  'PJOK',
  'Seni Budaya',
];

export const PERIOD_TIMES: Record<number, {start: string; end: string}> = {
  1: {start: '07:00', end: '07:45'},
  2: {start: '07:45', end: '08:30'},
  3: {start: '08:30', end: '09:15'},
  4: {start: '09:30', end: '10:15'},
  5: {start: '10:15', end: '11:00'},
  6: {start: '11:00', end: '11:45'},
  7: {start: '12:30', end: '13:15'},
  8: {start: '13:15', end: '14:00'},
};

function offsetDate(baseIso: string, deltaDays: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function createSeedDatabase(): SchoolDatabase {
  const today = getTodayIso();
  const currentMonth = today.slice(0, 7);
  const prevMonth = offsetDate(`${currentMonth}-01`, -5).slice(0, 7);
  const prevMonth2 = offsetDate(`${prevMonth}-01`, -5).slice(0, 7);

  const teachers = [
    {
      id: 'g-1',
      nip: '197804122005011004',
      nuptk: '4744756658200012',
      name: 'Drs. Hendra Wijaya, M.Pd.',
      gender: 'L' as const,
      role: 'Kepala Sekolah',
      subject: 'Matematika',
      employmentStatus: 'PNS' as const,
      phone: '081221445001',
      email: 'hendra.wijaya@smanusantarabakti.sch.id',
      education: 'S2 Pendidikan Matematika',
      joinYear: '2005',
      isActive: true,
    },
    {
      id: 'g-2',
      nip: '198309182009022007',
      nuptk: '5250761662300043',
      name: 'Sri Rahayu, S.Pd., M.Si.',
      gender: 'P' as const,
      role: 'Wakasek Kurikulum',
      subject: 'Fisika',
      employmentStatus: 'PNS' as const,
      phone: '081322556012',
      email: 'sri.rahayu@smanusantarabakti.sch.id',
      education: 'S2 Ilmu Fisika',
      joinYear: '2009',
      isActive: true,
    },
    {
      id: 'g-3',
      nip: '198602052011011009',
      nuptk: '6537764665200021',
      name: 'Budi Santoso, S.Pd.',
      gender: 'L' as const,
      role: 'Wali Kelas X-1',
      subject: 'Bahasa Indonesia',
      employmentStatus: 'PNS' as const,
      phone: '081394112233',
      email: 'budi.santoso@smanusantarabakti.sch.id',
      education: 'S1 Pendidikan Bahasa Indonesia',
      joinYear: '2011',
      isActive: true,
    },
    {
      id: 'g-4',
      nip: '198911212015022003',
      nuptk: '7453767668300018',
      name: 'Dewi Lestari, S.Pd.',
      gender: 'P' as const,
      role: 'Wali Kelas X-2',
      subject: 'Bahasa Inggris',
      employmentStatus: 'PPPK' as const,
      phone: '085220889911',
      email: 'dewi.lestari@smanusantarabakti.sch.id',
      education: 'S1 Pendidikan Bahasa Inggris',
      joinYear: '2015',
      isActive: true,
    },
    {
      id: 'g-5',
      nip: '198707142014011005',
      nuptk: '8046765666200055',
      name: 'Rizky Pratama, S.Kom.',
      gender: 'L' as const,
      role: 'Wali Kelas XI-IPA-1',
      subject: 'Informatika',
      employmentStatus: 'GTY' as const,
      phone: '087822334455',
      email: 'rizky.pratama@smanusantarabakti.sch.id',
      education: 'S1 Teknik Informatika',
      joinYear: '2017',
      isActive: true,
    },
    {
      id: 'g-6',
      nip: '199003282019032011',
      nuptk: '9160768669300032',
      name: 'Nadia Kartika, S.Pd.',
      gender: 'P' as const,
      role: 'Wali Kelas XI-IPS-1',
      subject: 'Ekonomi',
      employmentStatus: 'PPPK' as const,
      phone: '081214556677',
      email: 'nadia.kartika@smanusantarabakti.sch.id',
      education: 'S1 Pendidikan Ekonomi',
      joinYear: '2019',
      isActive: true,
    },
    {
      id: 'g-7',
      nip: '198506092010012014',
      nuptk: '3941763664300061',
      name: 'Ratna Sari, S.Si.',
      gender: 'P' as const,
      role: 'Wali Kelas XII-IPA-1',
      subject: 'Biologi',
      employmentStatus: 'PNS' as const,
      phone: '081312340987',
      email: 'ratna.sari@smanusantarabakti.sch.id',
      education: 'S1 Biologi',
      joinYear: '2010',
      isActive: true,
    },
    {
      id: 'g-8',
      nip: '198112302008011002',
      nuptk: '2562759660200019',
      name: 'Agus Setiawan, S.Pd.',
      gender: 'L' as const,
      role: 'Wali Kelas XII-IPS-1',
      subject: 'Sejarah Indonesia',
      employmentStatus: 'PNS' as const,
      phone: '085623456789',
      email: 'agus.setiawan@smanusantarabakti.sch.id',
      education: 'S1 Pendidikan Sejarah',
      joinYear: '2008',
      isActive: true,
    },
    {
      id: 'g-9',
      nip: '199205172020121008',
      nuptk: '1849770671200027',
      name: 'Fajar Nugroho, S.Pd.',
      gender: 'L' as const,
      role: 'Guru Mapel',
      subject: 'Matematika',
      employmentStatus: 'GTT' as const,
      phone: '089654321098',
      email: 'fajar.nugroho@smanusantarabakti.sch.id',
      education: 'S1 Pendidikan Matematika',
      joinYear: '2020',
      isActive: true,
    },
    {
      id: 'g-10',
      nip: '198808102015042001',
      nuptk: '4142766667300015',
      name: 'Yulia Wulandari, S.E.',
      gender: 'P' as const,
      role: 'Kepala Tata Usaha',
      subject: 'Administrasi Sekolah',
      employmentStatus: 'GTY' as const,
      phone: '081223344112',
      email: 'tu@smanusantarabakti.sch.id',
      education: 'S1 Akuntansi',
      joinYear: '2015',
      isActive: true,
    },
  ];

  const classes = [
    {
      id: 'k-1',
      name: 'X-1',
      level: 'X' as const,
      major: 'Umum (Fase E)',
      homeroomTeacherId: 'g-3',
      room: 'R. 101',
      capacity: 32,
      academicYear: '2026/2027',
    },
    {
      id: 'k-2',
      name: 'X-2',
      level: 'X' as const,
      major: 'Umum (Fase E)',
      homeroomTeacherId: 'g-4',
      room: 'R. 102',
      capacity: 32,
      academicYear: '2026/2027',
    },
    {
      id: 'k-3',
      name: 'XI-IPA-1',
      level: 'XI' as const,
      major: 'MIPA',
      homeroomTeacherId: 'g-5',
      room: 'R. 201',
      capacity: 30,
      academicYear: '2026/2027',
    },
    {
      id: 'k-4',
      name: 'XI-IPS-1',
      level: 'XI' as const,
      major: 'IPS',
      homeroomTeacherId: 'g-6',
      room: 'R. 202',
      capacity: 30,
      academicYear: '2026/2027',
    },
    {
      id: 'k-5',
      name: 'XII-IPA-1',
      level: 'XII' as const,
      major: 'MIPA',
      homeroomTeacherId: 'g-7',
      room: 'R. 301',
      capacity: 30,
      academicYear: '2026/2027',
    },
    {
      id: 'k-6',
      name: 'XII-IPS-1',
      level: 'XII' as const,
      major: 'IPS',
      homeroomTeacherId: 'g-8',
      room: 'R. 302',
      capacity: 30,
      academicYear: '2026/2027',
    },
  ];

  const students = [
    {id: 's-1', nis: '261001', nisn: '0094812011', name: 'Aditya Ramadhan', gender: 'L' as const, birthPlace: 'Bandung', birthDate: '2010-08-19', religion: 'Islam', classId: 'k-1', address: 'Jl. Sukajadi No. 45, Bandung', phone: '081290112201', parentName: 'Rahmat Hidayat', parentPhone: '081220112201', parentJob: 'Pegawai Swasta', entryYear: '2026', status: 'Aktif' as const},
    {id: 's-2', nis: '261002', nisn: '0094812012', name: 'Aulia Putri Azzahra', gender: 'P' as const, birthPlace: 'Cimahi', birthDate: '2010-03-11', religion: 'Islam', classId: 'k-1', address: 'Jl. Setiabudi No. 18, Bandung', phone: '081290112202', parentName: 'Deden Kurniawan', parentPhone: '081220112202', parentJob: 'Wiraswasta', entryYear: '2026', status: 'Aktif' as const},
    {id: 's-3', nis: '261003', nisn: '0094812013', name: 'Bagas Prakoso', gender: 'L' as const, birthPlace: 'Bandung', birthDate: '2010-11-02', religion: 'Kristen', classId: 'k-1', address: 'Jl. Cihampelas No. 72, Bandung', phone: '081290112203', parentName: 'Joko Prakoso', parentPhone: '081220112203', parentJob: 'Arsitek', entryYear: '2026', status: 'Aktif' as const},
    {id: 's-4', nis: '261004', nisn: '0094812014', name: 'Citra Kirana Dewi', gender: 'P' as const, birthPlace: 'Sumedang', birthDate: '2010-05-24', religion: 'Islam', classId: 'k-2', address: 'Jl. Dipatiukur No. 9, Bandung', phone: '081290112204', parentName: 'Asep Sunandar', parentPhone: '081220112204', parentJob: 'Guru', entryYear: '2026', status: 'Aktif' as const},
    {id: 's-5', nis: '261005', nisn: '0094812015', name: 'Dimas Arya Saputra', gender: 'L' as const, birthPlace: 'Garut', birthDate: '2010-01-14', religion: 'Islam', classId: 'k-2', address: 'Jl. Buah Batu No. 114, Bandung', phone: '081290112205', parentName: 'Taufik Ismail', parentPhone: '081220112205', parentJob: 'Pedagang', entryYear: '2026', status: 'Aktif' as const},
    {id: 's-6', nis: '261006', nisn: '0094812016', name: 'Elena Mariska', gender: 'P' as const, birthPlace: 'Bandung', birthDate: '2010-09-07', religion: 'Katolik', classId: 'k-2', address: 'Jl. Pasteur No. 33, Bandung', phone: '081290112206', parentName: 'Haryanto Gunawan', parentPhone: '081220112206', parentJob: 'Akuntan', entryYear: '2026', status: 'Aktif' as const},
    {id: 's-7', nis: '251001', nisn: '0083711021', name: 'Farhan Alfarizi', gender: 'L' as const, birthPlace: 'Jakarta', birthDate: '2009-04-28', religion: 'Islam', classId: 'k-3', address: 'Jl. Dago Asri No. 12, Bandung', phone: '081290112207', parentName: 'Ridwan Kamiluddin', parentPhone: '081220112207', parentJob: 'Dosen', entryYear: '2025', status: 'Aktif' as const},
    {id: 's-8', nis: '251002', nisn: '0083711022', name: 'Gita Savitri', gender: 'P' as const, birthPlace: 'Bandung', birthDate: '2009-07-15', religion: 'Islam', classId: 'k-3', address: 'Jl. Antapani No. 51, Bandung', phone: '081290112208', parentName: 'Bambang Sutrisno', parentPhone: '081220112208', parentJob: 'PNS', entryYear: '2025', status: 'Aktif' as const},
    {id: 's-9', nis: '251003', nisn: '0083711023', name: 'Hafiz Mahendra', gender: 'L' as const, birthPlace: 'Tasikmalaya', birthDate: '2009-10-03', religion: 'Islam', classId: 'k-3', address: 'Jl. Kiara Condong No. 88, Bandung', phone: '081290112209', parentName: 'Irfan Mahendra', parentPhone: '081220112209', parentJob: 'Dokter', entryYear: '2025', status: 'Aktif' as const},
    {id: 's-10', nis: '251004', nisn: '0083711024', name: 'Indah Permatasari', gender: 'P' as const, birthPlace: 'Bandung', birthDate: '2009-02-20', religion: 'Islam', classId: 'k-4', address: 'Jl. Arcamanik No. 27, Bandung', phone: '081290112210', parentName: 'Ujang Rohman', parentPhone: '081220112210', parentJob: 'Wiraswasta', entryYear: '2025', status: 'Aktif' as const},
    {id: 's-11', nis: '251005', nisn: '0083711025', name: 'Jihan Nabila', gender: 'P' as const, birthPlace: 'Subang', birthDate: '2009-12-09', religion: 'Islam', classId: 'k-4', address: 'Jl. Pahlawan No. 64, Bandung', phone: '081290112211', parentName: 'Ahmad Fauzi', parentPhone: '081220112211', parentJob: 'Pegawai BUMN', entryYear: '2025', status: 'Aktif' as const},
    {id: 's-12', nis: '251006', nisn: '0083711026', name: 'Kevin Wijaya', gender: 'L' as const, birthPlace: 'Surabaya', birthDate: '2009-06-30', religion: 'Buddha', classId: 'k-4', address: 'Jl. Braga No. 41, Bandung', phone: '081290112212', parentName: 'Hendra Gunawan', parentPhone: '081220112212', parentJob: 'Pengusaha', entryYear: '2025', status: 'Pindahan' as const},
    {id: 's-13', nis: '241001', nisn: '0072601031', name: 'Larasati Ningrum', gender: 'P' as const, birthPlace: 'Yogyakarta', birthDate: '2008-03-17', religion: 'Islam', classId: 'k-5', address: 'Jl. Tubagus Ismail No. 23, Bandung', phone: '081290112213', parentName: 'Slamet Riyadi', parentPhone: '081220112213', parentJob: 'Insinyur', entryYear: '2024', status: 'Aktif' as const},
    {id: 's-14', nis: '241002', nisn: '0072601032', name: 'Muhammad Rizqi', gender: 'L' as const, birthPlace: 'Bandung', birthDate: '2008-11-25', religion: 'Islam', classId: 'k-5', address: 'Jl. Lengkong Kecil No. 16, Bandung', phone: '081290112214', parentName: 'Hasan Basri', parentPhone: '081220112214', parentJob: 'Karyawan Swasta', entryYear: '2024', status: 'Aktif' as const},
    {id: 's-15', nis: '241003', nisn: '0072601033', name: 'Naila Salsabila', gender: 'P' as const, birthPlace: 'Cirebon', birthDate: '2008-08-05', religion: 'Islam', classId: 'k-5', address: 'Jl. Riau No. 92, Bandung', phone: '081290112215', parentName: 'Yusuf Mansur', parentPhone: '081220112215', parentJob: 'Apoteker', entryYear: '2024', status: 'Aktif' as const},
    {id: 's-16', nis: '241004', nisn: '0072601034', name: 'Omar Farooq', gender: 'L' as const, birthPlace: 'Bandung', birthDate: '2008-05-12', religion: 'Islam', classId: 'k-6', address: 'Jl. Gatot Subroto No. 105, Bandung', phone: '081290112216', parentName: 'Ali Akbar', parentPhone: '081220112216', parentJob: 'Notaris', entryYear: '2024', status: 'Aktif' as const},
    {id: 's-17', nis: '241005', nisn: '0072601035', name: 'Putri Maharani', gender: 'P' as const, birthPlace: 'Bogor', birthDate: '2008-01-29', religion: 'Hindu', classId: 'k-6', address: 'Jl. Asia Afrika No. 57, Bandung', phone: '081290112217', parentName: 'I Made Suarta', parentPhone: '081220112217', parentJob: 'Manajer Hotel', entryYear: '2024', status: 'Aktif' as const},
    {id: 's-18', nis: '241006', nisn: '0072601036', name: 'Raka Aditya Pratama', gender: 'L' as const, birthPlace: 'Bandung', birthDate: '2008-09-14', religion: 'Islam', classId: 'k-6', address: 'Jl. Soekarno-Hatta No. 210, Bandung', phone: '081290112218', parentName: 'Eko Pratama', parentPhone: '081220112218', parentJob: 'Wiraswasta', entryYear: '2024', status: 'Aktif' as const},
  ];

  const schedules = [
    // X-1
    {id: 'j-1', classId: 'k-1', day: 'Senin' as const, period: 1, startTime: '07:00', endTime: '07:45', subject: 'Matematika', teacherId: 'g-9', room: 'R. 101'},
    {id: 'j-2', classId: 'k-1', day: 'Senin' as const, period: 2, startTime: '07:45', endTime: '08:30', subject: 'Matematika', teacherId: 'g-9', room: 'R. 101'},
    {id: 'j-3', classId: 'k-1', day: 'Senin' as const, period: 3, startTime: '08:30', endTime: '09:15', subject: 'Bahasa Indonesia', teacherId: 'g-3', room: 'R. 101'},
    {id: 'j-4', classId: 'k-1', day: 'Senin' as const, period: 4, startTime: '09:30', endTime: '10:15', subject: 'Bahasa Inggris', teacherId: 'g-4', room: 'R. 101'},
    {id: 'j-5', classId: 'k-1', day: 'Selasa' as const, period: 1, startTime: '07:00', endTime: '07:45', subject: 'Fisika', teacherId: 'g-2', room: 'Lab Fisika'},
    {id: 'j-6', classId: 'k-1', day: 'Selasa' as const, period: 2, startTime: '07:45', endTime: '08:30', subject: 'Fisika', teacherId: 'g-2', room: 'Lab Fisika'},
    {id: 'j-7', classId: 'k-1', day: 'Selasa' as const, period: 3, startTime: '08:30', endTime: '09:15', subject: 'Informatika', teacherId: 'g-5', room: 'Lab Komputer'},
    {id: 'j-8', classId: 'k-1', day: 'Rabu' as const, period: 1, startTime: '07:00', endTime: '07:45', subject: 'Biologi', teacherId: 'g-7', room: 'Lab Biologi'},
    {id: 'j-9', classId: 'k-1', day: 'Rabu' as const, period: 2, startTime: '07:45', endTime: '08:30', subject: 'Sejarah Indonesia', teacherId: 'g-8', room: 'R. 101'},
    {id: 'j-10', classId: 'k-1', day: 'Kamis' as const, period: 1, startTime: '07:00', endTime: '07:45', subject: 'Ekonomi', teacherId: 'g-6', room: 'R. 101'},
    {id: 'j-11', classId: 'k-1', day: 'Jumat' as const, period: 1, startTime: '07:00', endTime: '07:45', subject: 'Bahasa Indonesia', teacherId: 'g-3', room: 'R. 101'},
    // X-2
    {id: 'j-12', classId: 'k-2', day: 'Senin' as const, period: 1, startTime: '07:00', endTime: '07:45', subject: 'Bahasa Inggris', teacherId: 'g-4', room: 'R. 102'},
    {id: 'j-13', classId: 'k-2', day: 'Senin' as const, period: 3, startTime: '08:30', endTime: '09:15', subject: 'Matematika', teacherId: 'g-9', room: 'R. 102'},
    {id: 'j-14', classId: 'k-2', day: 'Selasa' as const, period: 1, startTime: '07:00', endTime: '07:45', subject: 'Informatika', teacherId: 'g-5', room: 'Lab Komputer'},
    {id: 'j-15', classId: 'k-2', day: 'Rabu' as const, period: 3, startTime: '08:30', endTime: '09:15', subject: 'Fisika', teacherId: 'g-2', room: 'Lab Fisika'},
    // XI-IPA-1
    {id: 'j-16', classId: 'k-3', day: 'Senin' as const, period: 1, startTime: '07:00', endTime: '07:45', subject: 'Fisika', teacherId: 'g-2', room: 'Lab Fisika'},
    {id: 'j-17', classId: 'k-3', day: 'Senin' as const, period: 2, startTime: '07:45', endTime: '08:30', subject: 'Biologi', teacherId: 'g-7', room: 'Lab Biologi'},
    {id: 'j-18', classId: 'k-3', day: 'Selasa' as const, period: 2, startTime: '07:45', endTime: '08:30', subject: 'Matematika', teacherId: 'g-9', room: 'R. 201'},
    {id: 'j-19', classId: 'k-3', day: 'Kamis' as const, period: 2, startTime: '07:45', endTime: '08:30', subject: 'Informatika', teacherId: 'g-5', room: 'Lab Komputer'},
    // XI-IPS-1
    {id: 'j-20', classId: 'k-4', day: 'Senin' as const, period: 1, startTime: '07:00', endTime: '07:45', subject: 'Ekonomi', teacherId: 'g-6', room: 'R. 202'},
    {id: 'j-21', classId: 'k-4', day: 'Selasa' as const, period: 1, startTime: '07:00', endTime: '07:45', subject: 'Sejarah Indonesia', teacherId: 'g-8', room: 'R. 202'},
    // XII-IPA-1
    {id: 'j-22', classId: 'k-5', day: 'Senin' as const, period: 1, startTime: '07:00', endTime: '07:45', subject: 'Biologi', teacherId: 'g-7', room: 'R. 301'},
    {id: 'j-23', classId: 'k-5', day: 'Rabu' as const, period: 1, startTime: '07:00', endTime: '07:45', subject: 'Matematika', teacherId: 'g-1', room: 'R. 301'},
    // XII-IPS-1
    {id: 'j-24', classId: 'k-6', day: 'Senin' as const, period: 2, startTime: '07:45', endTime: '08:30', subject: 'Sejarah Indonesia', teacherId: 'g-8', room: 'R. 302'},
    {id: 'j-25', classId: 'k-6', day: 'Selasa' as const, period: 3, startTime: '08:30', endTime: '09:15', subject: 'Ekonomi', teacherId: 'g-6', room: 'R. 302'},
  ];

  // Populate attendance across the last 5 days
  const attendances: AttendanceRecord[] = [];
  for (let d = -4; d <= 0; d++) {
    const dateStr = offsetDate(today, d);
    students.forEach((s, idx) => {
      let status: AttendanceRecord['status'] = 'H';
      let note = '';
      if (d === 0 && idx === 4) {
        status = 'S';
        note = 'Demam, surat dokter menyusul';
      } else if (d === 0 && idx === 11) {
        status = 'I';
        note = 'Acara keluarga di luar kota';
      } else if (d === -1 && idx === 2) {
        status = 'I';
        note = 'Mengikuti lomba olahraga';
      } else if (d === -2 && idx === 13) {
        status = 'S';
        note = 'Flu';
      } else if (d === -3 && idx === 9) {
        status = 'A';
        note = 'Belum ada konfirmasi wali';
      }
      attendances.push({
        id: `att-${dateStr}-${s.id}`,
        date: dateStr,
        classId: s.classId,
        studentId: s.id,
        status,
        note,
      });
    });
  }

  // Grades for core subjects
  const coreSubjects = ['Matematika', 'Bahasa Indonesia', 'Bahasa Inggris', 'Informatika', 'Fisika', 'Ekonomi'];
  const grades: GradeRecord[] = [];
  students.forEach((s, sIdx) => {
    coreSubjects.forEach((subj, subIdx) => {
      const seed = (sIdx * 7 + subIdx * 11) % 19;
      const tugas = Math.min(98, 76 + seed);
      const uts = Math.min(96, 74 + ((seed + 5) % 21));
      const uas = Math.min(97, 75 + ((seed + 9) % 20));
      grades.push({
        id: `gr-${s.id}-${subIdx}`,
        studentId: s.id,
        classId: s.classId,
        subject: subj,
        semester: 'Ganjil',
        academicYear: '2026/2027',
        tugas,
        uts,
        uas,
        note: tugas >= 88 ? 'Aktif dan konsisten' : uas < 78 ? 'Perlu latihan tambahan' : 'Tuntas sesuai capaian',
      });
    });
  });

  // SPP Invoices for prevMonth2, prevMonth, currentMonth
  const invoices: FeeInvoice[] = [];
  const sppAmount = 350000;
  let invCounter = 1;
  students.forEach((s, idx) => {
    // Month -2: all Lunas
    invoices.push({
      id: `inv-${invCounter}`,
      studentId: s.id,
      classId: s.classId,
      category: 'SPP',
      title: `SPP Bulan ${prevMonth2}`,
      month: prevMonth2,
      dueDate: `${prevMonth2}-10`,
      amount: sppAmount,
      paidAmount: sppAmount,
      status: 'Lunas',
      transactions: [
        {
          id: `tx-${invCounter}-1`,
          date: `${prevMonth2}-0${(idx % 8) + 2}`,
          amount: sppAmount,
          method: idx % 3 === 0 ? 'Transfer Bank' : idx % 3 === 1 ? 'QRIS' : 'Tunai',
          receiptNo: `KWT/${prevMonth2.replace('-', '')}/${String(invCounter).padStart(4, '0')}`,
          note: 'Pembayaran tepat waktu',
        },
      ],
    });
    invCounter++;

    // Month -1: mostly Lunas, 2 Sebagian, 1 Belum Bayar
    const p1 = idx === 4 || idx === 13 ? 200000 : idx === 9 ? 0 : sppAmount;
    invoices.push({
      id: `inv-${invCounter}`,
      studentId: s.id,
      classId: s.classId,
      category: 'SPP',
      title: `SPP Bulan ${prevMonth}`,
      month: prevMonth,
      dueDate: `${prevMonth}-10`,
      amount: sppAmount,
      paidAmount: p1,
      status: p1 === sppAmount ? 'Lunas' : p1 > 0 ? 'Sebagian' : 'Belum Bayar',
      transactions:
        p1 > 0
          ? [
              {
                id: `tx-${invCounter}-1`,
                date: `${prevMonth}-0${(idx % 7) + 3}`,
                amount: p1,
                method: idx % 2 === 0 ? 'Transfer Bank' : 'Tunai',
                receiptNo: `KWT/${prevMonth.replace('-', '')}/${String(invCounter).padStart(4, '0')}`,
                note: p1 < sppAmount ? 'Cicilan pertama' : 'Lunas',
              },
            ]
          : [],
    });
    invCounter++;

    // Current Month: mix of Lunas, Sebagian, Belum Bayar
    const p2 = idx < 10 ? sppAmount : idx < 13 ? 175000 : 0;
    invoices.push({
      id: `inv-${invCounter}`,
      studentId: s.id,
      classId: s.classId,
      category: 'SPP',
      title: `SPP Bulan ${currentMonth}`,
      month: currentMonth,
      dueDate: `${currentMonth}-10`,
      amount: sppAmount,
      paidAmount: p2,
      status: p2 === sppAmount ? 'Lunas' : p2 > 0 ? 'Sebagian' : 'Belum Bayar',
      transactions:
        p2 > 0
          ? [
              {
                id: `tx-${invCounter}-1`,
                date: offsetDate(today, -(idx % 5)),
                amount: p2,
                method: idx % 3 === 0 ? 'QRIS' : idx % 3 === 1 ? 'Transfer Bank' : 'Tunai',
                receiptNo: `KWT/${currentMonth.replace('-', '')}/${String(invCounter).padStart(4, '0')}`,
                note: p2 < sppAmount ? 'Pembayaran tahap 1' : 'Pembayaran SPP bulanan',
              },
            ]
          : [],
    });
    invCounter++;
  });

  const letters = [
    {
      id: 'l-1',
      type: 'Masuk' as const,
      number: '421.3/1184/Disdik.Jbr',
      date: offsetDate(today, -6),
      subject: 'Edaran Pelaksanaan Asesmen Sumatif Akhir Semester',
      correspondent: 'Dinas Pendidikan Provinsi Jawa Barat',
      category: 'Dinas' as const,
      status: 'Didisposisi' as const,
      summary: 'Panduan jadwal dan teknis pelaksanaan ASAS semester ganjil tahun ajaran 2026/2027.',
    },
    {
      id: 'l-2',
      type: 'Keluar' as const,
      number: '048/SMA-NB/TU/XII/2026',
      date: offsetDate(today, -3),
      subject: 'Undangan Pengambilan Rapor Semester Ganjil',
      correspondent: 'Seluruh Orang Tua / Wali Siswa Kelas X–XII',
      category: 'Wali Murid' as const,
      status: 'Terkirim' as const,
      summary: 'Pemberitahuan jadwal pertemuan wali kelas dan pengambilan rapor siswa.',
    },
    {
      id: 'l-3',
      type: 'Masuk' as const,
      number: '019/OSIS/XII/2026',
      date: offsetDate(today, -2),
      subject: 'Permohonan Izin Kegiatan Class Meeting & Pentas Seni',
      correspondent: 'Pengurus OSIS SMA Nusantara Bakti',
      category: 'Undangan' as const,
      status: 'Diproses' as const,
      summary: 'Proposal kegiatan setelah ujian akhir semester di lapangan utama sekolah.',
    },
    {
      id: 'l-4',
      type: 'Keluar' as const,
      number: '051/SMA-NB/KS/XII/2026',
      date: offsetDate(today, -1),
      subject: 'Surat Keterangan Aktif Belajar — Farhan Alfarizi',
      correspondent: 'Panitia Olimpiade Sains Nasional',
      category: 'Keterangan' as const,
      status: 'Diarsipkan' as const,
      summary: 'Keterangan resmi keaktifan siswa untuk persyaratan administrasi lomba.',
    },
  ];

  const announcements = [
    {
      id: 'ann-1',
      title: 'Rapat Dewan Guru & Evaluasi Nilai Semester Ganjil',
      category: 'Rapat' as const,
      audience: 'Guru & Staf' as const,
      date: today,
      eventDate: offsetDate(today, 2),
      author: 'Wakasek Kurikulum',
      pinned: true,
      content: 'Seluruh wali kelas dan guru mata pelajaran dimohon melengkapi input nilai tugas, UTS, dan UAS sebelum rapat evaluasi pukul 13.30 WIB di Ruang Guru.',
    },
    {
      id: 'ann-2',
      title: 'Pembagian Rapor & Pertemuan Orang Tua / Wali Siswa',
      category: 'Akademik' as const,
      audience: 'Semua' as const,
      date: offsetDate(today, -1),
      eventDate: offsetDate(today, 6),
      author: 'Kepala Sekolah',
      pinned: true,
      content: 'Pengambilan rapor dilaksanakan serentak di ruang kelas masing-masing mulai pukul 08.00 hingga 11.30 WIB. Mohon memastikan administrasi SPP semester ganjil telah terkonfirmasi.',
    },
    {
      id: 'ann-3',
      title: 'Jadwal Batas Akhir Konfirmasi Pembayaran SPP Bulan Berjalan',
      category: 'Keuangan' as const,
      audience: 'Siswa & Wali' as const,
      date: offsetDate(today, -3),
      eventDate: `${currentMonth}-10`,
      author: 'Bagian Tata Usaha',
      pinned: false,
      content: 'Pembayaran SPP dapat dilakukan melalui loket Tata Usaha, transfer bank sekolah, atau QRIS. Bukti transaksi otomatis dicatat dalam kwitansi resmi.',
    },
    {
      id: 'ann-4',
      title: 'Pelaksanaan Libur Akhir Semester Ganjil 2026/2027',
      category: 'Libur' as const,
      audience: 'Semua' as const,
      date: offsetDate(today, -5),
      eventDate: offsetDate(today, 10),
      author: 'Kepala Sekolah',
      pinned: false,
      content: 'Kegiatan belajar mengajar semester genap akan dimulai kembali pada awal Januari 2027 sesuai kalender pendidikan provinsi.',
    },
  ];

  const violationRules = createDefaultViolationRules();
  const violations = createDefaultViolations(today);
  const teacherAttendances = createDefaultTeacherAttendances(today, teachers);

  return {
    profile: {
      name: 'SMA Nusantara Bakti',
      npsn: '20219842',
      accreditation: 'A (Unggul)',
      address: 'Jl. Diponegoro No. 42, Citarum',
      city: 'Bandung',
      province: 'Jawa Barat',
      postalCode: '40115',
      phone: '(022) 4218890',
      email: 'admin@smanusantarabakti.sch.id',
      website: 'www.smanusantarabakti.sch.id',
      principalName: 'Drs. Hendra Wijaya, M.Pd.',
      principalNip: '19780412 200501 1 004',
      academicYear: '2026/2027',
      semester: 'Ganjil',
      defaultSppAmount: 350000,
      defaultKkm: 75,
    },
    students,
    teachers,
    classes,
    schedules,
    attendances,
    teacherAttendances,
    grades,
    invoices,
    letters,
    announcements,
    violationRules,
    violations,
    waLogs: [],
    mediaItems: createDefaultMediaItems(today),
    users: createDefaultUsers(),
    subjects: SUBJECT_LIST,
    updatedAt: new Date().toISOString(),
  };
}

export function createDefaultMediaItems(today: string) {
  return [
    {
      id: 'med-1',
      title: 'Gedung Utama SMA Nusantara Bakti',
      description: 'Tampak depan gedung sekolah dan halaman upacara pagi hari.',
      category: 'Fasilitas' as const,
      type: 'image' as const,
      mimeType: 'image/jpeg',
      fileName: 'school_campus_banner.jpg',
      size: 0,
      date: offsetDate(today, -14),
      uploader: 'Humas Sekolah',
      source: 'url' as const,
      externalUrl: '/src/assets/images/school_campus_banner_1798369759459.jpg',
    },
    {
      id: 'med-2',
      title: 'Profil Kepala Sekolah',
      description: 'Drs. Hendra Wijaya, M.Pd. — Kepala SMA Nusantara Bakti periode aktif.',
      category: 'Akademik' as const,
      type: 'image' as const,
      mimeType: 'image/jpeg',
      fileName: 'avatar_kepala_sekolah.jpg',
      size: 0,
      date: offsetDate(today, -30),
      uploader: 'Tata Usaha',
      source: 'url' as const,
      externalUrl: '/src/assets/images/avatar_kepala_sekolah_1798369762786.jpg',
    },
  ];
}

export function createDefaultTeacherAttendances(
  today: string,
  teachers: {id: string}[],
) {
  return teachers.map((t, idx) => {
    const isIzin = idx === 8;
    return {
      id: `tatt-${today}-${t.id}`,
      date: today,
      teacherId: t.id,
      status: (isIzin ? 'I' : 'H') as 'H' | 'I' | 'S' | 'A',
      checkInTime: isIzin ? undefined : `06:${String(42 + (idx * 3) % 17).padStart(2, '0')}`,
      checkOutTime: undefined,
      method: (isIzin ? 'Manual' : 'QR') as 'QR' | 'Manual',
      note: isIzin ? 'Izin dinas pelatihan guru' : 'Scan gerbang utama',
    };
  });
}

export function createDefaultViolationRules() {
  return [
    {id: 'vr-1', code: 'DIS-01', title: 'Terlambat hadir ke sekolah (> 10 menit)', category: 'Kedisiplinan' as const, severity: 'Ringan' as const, points: 5, sanction: 'Teguran lisan & piket kebersihan 15 menit'},
    {id: 'vr-2', code: 'DIS-02', title: 'Tidak mengikuti upacara bendera tanpa izin', category: 'Kedisiplinan' as const, severity: 'Ringan' as const, points: 10, sanction: 'Pembinaan wali kelas & menulis refleksi'},
    {id: 'vr-3', code: 'DIS-03', title: 'Meninggalkan kelas / membolos jam pelajaran', category: 'Kedisiplinan' as const, severity: 'Sedang' as const, points: 20, sanction: 'Pemanggilan BK & tugas tambahan mapel'},
    {id: 'vr-4', code: 'DIS-04', title: 'Alpa (tidak hadir tanpa keterangan)', category: 'Kedisiplinan' as const, severity: 'Sedang' as const, points: 15, sanction: 'Konfirmasi orang tua melalui wali kelas'},
    {id: 'vr-5', code: 'KRP-01', title: 'Seragam / atribut sekolah tidak lengkap', category: 'Kerapian' as const, severity: 'Ringan' as const, points: 5, sanction: 'Teguran & melengkapi atribut besok'},
    {id: 'vr-6', code: 'KRP-02', title: 'Rambut tidak rapi / melanggar ketentuan sekolah', category: 'Kerapian' as const, severity: 'Ringan' as const, points: 5, sanction: 'Peringatan tertulis untuk dirapikan 3 hari'},
    {id: 'vr-7', code: 'AKD-01', title: 'Menggunakan ponsel saat KBM tanpa izin guru', category: 'Akademik' as const, severity: 'Ringan' as const, points: 10, sanction: 'Penitipan sementara hingga pulang sekolah'},
    {id: 'vr-8', code: 'AKD-02', title: 'Menyontek / pelanggaran integritas ujian', category: 'Akademik' as const, severity: 'Sedang' as const, points: 25, sanction: 'Peringatan tertulis & ujian ulang terjadwal'},
    {id: 'vr-9', code: 'SKP-01', title: 'Berbicara tidak sopan terhadap guru / staf', category: 'Sikap' as const, severity: 'Sedang' as const, points: 30, sanction: 'Konseling BK & surat pernyataan siswa'},
    {id: 'vr-10', code: 'SKP-02', title: 'Perundungan (bullying) / intimidasi teman', category: 'Sikap' as const, severity: 'Berat' as const, points: 50, sanction: 'Panggilan orang tua & pembinaan khusus'},
    {id: 'vr-11', code: 'SKP-03', title: 'Berkelahi di lingkungan sekolah', category: 'Sikap' as const, severity: 'Berat' as const, points: 60, sanction: 'Sidang kesiswaan & panggilan orang tua'},
    {id: 'vr-12', code: 'FAS-01', title: 'Merusak fasilitas / sarana prasarana sekolah', category: 'Fasilitas' as const, severity: 'Sedang' as const, points: 30, sanction: 'Penggantian / perbaikan bersama orang tua'},
  ];
}

export function createDefaultViolations(today: string) {
  return [
    {
      id: 'v-1',
      studentId: 's-1',
      classId: 'k-1',
      date: offsetDate(today, -8),
      ruleId: 'vr-1',
      title: 'Terlambat hadir ke sekolah (> 10 menit)',
      category: 'Kedisiplinan' as const,
      severity: 'Ringan' as const,
      points: 5,
      reporter: 'Budi Santoso, S.Pd.',
      actionTaken: 'Teguran lisan & piket pagi',
      status: 'Selesai' as const,
      note: 'Kendala ban motor bocor di perjalanan',
    },
    {
      id: 'v-2',
      studentId: 's-5',
      classId: 'k-2',
      date: offsetDate(today, -5),
      ruleId: 'vr-3',
      title: 'Meninggalkan kelas / membolos jam pelajaran',
      category: 'Kedisiplinan' as const,
      severity: 'Sedang' as const,
      points: 20,
      reporter: 'Dewi Lestari, S.Pd.',
      actionTaken: 'Pembinaan guru BK & panggilan ke ruang konseling',
      status: 'Ditindaklanjuti' as const,
      note: 'Tidak mengikuti jam ke-5 dan ke-6 tanpa izin piket',
    },
    {
      id: 'v-3',
      studentId: 's-5',
      classId: 'k-2',
      date: offsetDate(today, -2),
      ruleId: 'vr-5',
      title: 'Seragam / atribut sekolah tidak lengkap',
      category: 'Kerapian' as const,
      severity: 'Ringan' as const,
      points: 5,
      reporter: 'Agus Setiawan, S.Pd.',
      actionTaken: 'Teguran & wajib memakai dasi keesokan hari',
      status: 'Selesai' as const,
      note: 'Tidak mengenakan dasi dan ikat pinggang standar',
    },
    {
      id: 'v-4',
      studentId: 's-10',
      classId: 'k-4',
      date: offsetDate(today, -4),
      ruleId: 'vr-4',
      title: 'Alpa (tidak hadir tanpa keterangan)',
      category: 'Kedisiplinan' as const,
      severity: 'Sedang' as const,
      points: 15,
      reporter: 'Nadia Kartika, S.Pd.',
      actionTaken: 'Konfirmasi melalui telepon orang tua',
      status: 'Dicatat' as const,
      note: 'Wali kelas menunggu surat keterangan dari wali',
    },
    {
      id: 'v-5',
      studentId: 's-14',
      classId: 'k-5',
      date: offsetDate(today, -3),
      ruleId: 'vr-8',
      title: 'Menyontek / pelanggaran integritas ujian',
      category: 'Akademik' as const,
      severity: 'Sedang' as const,
      points: 25,
      reporter: 'Sri Rahayu, S.Pd., M.Si.',
      actionTaken: 'Peringatan tertulis (SP 1) & ujian ulang',
      status: 'Ditindaklanjuti' as const,
      note: 'Ditemukan catatan kecil saat ulangan harian Fisika',
    },
    {
      id: 'v-6',
      studentId: 's-14',
      classId: 'k-5',
      date: offsetDate(today, -1),
      ruleId: 'vr-7',
      title: 'Menggunakan ponsel saat KBM tanpa izin guru',
      category: 'Akademik' as const,
      severity: 'Ringan' as const,
      points: 10,
      reporter: 'Ratna Sari, S.Si.',
      actionTaken: 'Ponsel dititipkan di TU hingga pulang sekolah',
      status: 'Selesai' as const,
      note: 'Sudah diambil kembali oleh siswa bersama wali kelas',
    },
    {
      id: 'v-7',
      studentId: 's-3',
      classId: 'k-1',
      date: offsetDate(today, -6),
      ruleId: 'vr-1',
      title: 'Terlambat hadir ke sekolah (> 10 menit)',
      category: 'Kedisiplinan' as const,
      severity: 'Ringan' as const,
      points: 5,
      reporter: 'Budi Santoso, S.Pd.',
      actionTaken: 'Teguran lisan',
      status: 'Selesai' as const,
      note: 'Terlambat 12 menit',
    },
  ];
}
