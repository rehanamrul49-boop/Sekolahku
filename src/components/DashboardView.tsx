import React, {useEffect, useMemo, useState} from 'react';
import {ArrowRight, Plus} from 'lucide-react';
import {ModuleKey, SchoolDatabase} from '../types';
import {
  formatDateId,
  formatMonthId,
  formatRupiah,
  formatShortRupiah,
  getCurrentMonthIso,
  getIndonesianDayName,
  getTodayIso,
} from '../utils';

interface DashboardViewProps {
  db: SchoolDatabase;
  onNavigate: (module: ModuleKey) => void;
}

const CAMPUS_IMAGE = '/src/assets/images/school_campus_banner_1798369759459.jpg';

export function DashboardView({db, onNavigate}: DashboardViewProps) {
  const [imgError, setImgError] = useState(false);
  const bannerSrc = db.profile.bannerUrl || CAMPUS_IMAGE;
  useEffect(() => {
    setImgError(false);
  }, [bannerSrc]);
  const today = getTodayIso();
  const currentMonth = getCurrentMonthIso();
  const todayName = getIndonesianDayName(today);

  const stats = useMemo(() => {
    const activeStudents = db.students.filter((s) => s.status === 'Aktif').length;
    const totalStudents = db.students.length;
    const activeTeachers = db.teachers.filter((t) => t.isActive).length;

    const todayAtt = db.attendances.filter((a) => a.date === today);
    const allAtt = todayAtt.length > 0 ? todayAtt : db.attendances.slice(-db.students.length);
    const presentCount = allAtt.filter((a) => a.status === 'H').length;
    const attendanceRate = allAtt.length > 0 ? Math.round((presentCount / allAtt.length) * 100) : 0;

    const monthInvoices = db.invoices.filter((i) => i.month === currentMonth);
    const totalBilled = monthInvoices.reduce((acc, i) => acc + i.amount, 0);
    const totalPaid = monthInvoices.reduce((acc, i) => acc + i.paidAmount, 0);
    const collectionRate = totalBilled > 0 ? Math.round((totalPaid / totalBilled) * 100) : 0;
    const unpaidCount = monthInvoices.filter((i) => i.status !== 'Lunas').length;

    return {
      activeStudents,
      totalStudents,
      activeTeachers,
      attendanceRate,
      presentCount,
      todayAttTotal: allAtt.length,
      totalPaid,
      totalBilled,
      collectionRate,
      unpaidCount,
    };
  }, [db, today, currentMonth]);

  const classDistribution = useMemo(() => {
    return db.classes.map((cls) => {
      const count = db.students.filter((s) => s.classId === cls.id && s.status === 'Aktif').length;
      const pct = cls.capacity > 0 ? Math.min(100, Math.round((count / cls.capacity) * 100)) : 0;
      const teacher = db.teachers.find((t) => t.id === cls.homeroomTeacherId);
      return {cls, count, pct, teacherName: teacher?.name ?? 'Belum ditentukan'};
    });
  }, [db.classes, db.students, db.teachers]);

  const monthlyRevenue = useMemo(() => {
    const months = Array.from(new Set(db.invoices.map((i) => i.month))).sort().slice(-4);
    return months.map((m) => {
      const invs = db.invoices.filter((i) => i.month === m);
      const billed = invs.reduce((acc, i) => acc + i.amount, 0);
      const paid = invs.reduce((acc, i) => acc + i.paidAmount, 0);
      const pct = billed > 0 ? Math.round((paid / billed) * 100) : 0;
      return {month: m, billed, paid, pct};
    });
  }, [db.invoices]);

  const todaySchedule = useMemo(() => {
    const targetDay = todayName === 'Minggu' ? 'Senin' : todayName;
    return {
      dayLabel: todayName === 'Minggu' ? 'Senin (Berikutnya)' : todayName,
      items: db.schedules
        .filter((s) => s.day === targetDay)
        .sort((a, b) => a.period - b.period)
        .slice(0, 6),
    };
  }, [db.schedules, todayName]);

  const recentAnnouncements = useMemo(() => {
    return [...db.announcements]
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date))
      .slice(0, 4);
  }, [db.announcements]);

  return (
    <div className="space-y-8">
      {/* Institutional overview split banner */}
      <section className="grid grid-cols-1 items-stretch overflow-hidden rounded-xl border border-slate-200 bg-white lg:grid-cols-12">
        <div className="flex flex-col justify-between p-6 lg:col-span-7 lg:p-8">
          <div>
            <p className="text-xs font-medium text-teal-700">
              Tahun Ajaran {db.profile.academicYear} · Semester {db.profile.semester}
            </p>
            <div className="mt-2 flex items-center gap-3.5">
              {db.profile.logoUrl && (
                <img
                  src={db.profile.logoUrl}
                  alt={`Logo ${db.profile.name}`}
                  className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 bg-white object-cover"
                />
              )}
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
                {db.profile.name}
              </h1>
            </div>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
              Pusat kendali administrasi akademik, kesiswaan, kepegawaian, absensi, penilaian rapor, keuangan SPP, dan persuratan sekolah dalam satu ruang kerja terpadu.
            </p>
            <p className="mt-4 text-xs text-slate-500">
              NPSN <span className="font-mono tabular-nums text-slate-700">{db.profile.npsn}</span>
              <span className="mx-2 text-slate-300">·</span>
              Akreditasi <span className="text-slate-700">{db.profile.accreditation}</span>
              <span className="mx-2 text-slate-300">·</span>
              {db.profile.city}, {db.profile.province}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('absensi')}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
            >
              Isi Absensi Hari Ini
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('galeri')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Galeri Foto & Video
            </button>
          </div>
        </div>

        <div className="relative min-h-[200px] bg-slate-100 lg:col-span-5">
          {!imgError ? (
            <img
              key={bannerSrc}
              src={bannerSrc}
              alt={`Lingkungan sekolah ${db.profile.name}`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-teal-50 p-6 text-center">
              <span className="text-sm font-semibold text-slate-800">{db.profile.name}</span>
              <span className="mt-1 text-xs text-slate-500">{db.profile.address}</span>
            </div>
          )}
        </div>
      </section>

      {/* Primary KPI row */}
      <section className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('siswa')}
          className="bg-white p-5 text-left transition-colors hover:bg-slate-50/80"
        >
          <p className="text-xs font-medium text-slate-500">Siswa Aktif</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {stats.activeStudents}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Dari {stats.totalStudents} terdaftar · {db.classes.length} rombel
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('guru')}
          className="bg-white p-5 text-left transition-colors hover:bg-slate-50/80"
        >
          <p className="text-xs font-medium text-slate-500">Guru & Staf Aktif</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {stats.activeTeachers}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {db.schedules.length} sesi jadwal aktif per pekan
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('absensi')}
          className="bg-white p-5 text-left transition-colors hover:bg-slate-50/80"
        >
          <p className="text-xs font-medium text-slate-500">Kehadiran Siswa</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {stats.attendanceRate}%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.presentCount} hadir dari {stats.todayAttTotal} data absensi
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('keuangan')}
          className="bg-white p-5 text-left transition-colors hover:bg-slate-50/80"
        >
          <p className="text-xs font-medium text-slate-500">Realisasi SPP Bulan Ini</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {formatShortRupiah(stats.totalPaid)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.collectionRate}% tercapai · {stats.unpaidCount} belum lunas
          </p>
        </button>
      </section>

      {/* Middle 2-column analytics */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Class distribution */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Kapasitas Kelas & Rombel</h2>
              <p className="mt-0.5 text-xs text-slate-500">Jumlah siswa aktif dibanding daya tampung kelas</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('kelas')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
            >
              Kelola Kelas
            </button>
          </div>
          <div className="mt-5 space-y-3.5">
            {classDistribution.map(({cls, count, pct, teacherName}) => (
              <div key={cls.id}>
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <div className="min-w-0 truncate">
                    <span className="font-semibold text-slate-900">{cls.name}</span>
                    <span className="mx-1.5 text-slate-300">·</span>
                    <span className="text-slate-500">{teacherName}</span>
                  </div>
                  <span className="font-mono tabular-nums text-slate-700 shrink-0">
                    {count}/{cls.capacity}
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-teal-700 transition-all"
                    style={{width: `${Math.max(pct, count > 0 ? 6 : 0)}%`}}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Revenue collection chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Rekap Realisasi Tagihan SPP</h2>
              <p className="mt-0.5 text-xs text-slate-500">Perbandingan tagihan diterbitkan dan dana diterima</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('keuangan')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
            >
              Buka Keuangan
            </button>
          </div>

          <div className="mt-5 space-y-4">
            {monthlyRevenue.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">Belum ada data tagihan SPP.</p>
            ) : (
              monthlyRevenue.map((row) => (
                <div key={row.month} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-800">{formatMonthId(row.month)}</span>
                    <span className="font-mono tabular-nums text-slate-600">
                      {formatRupiah(row.paid)} / {formatRupiah(row.billed)} ({row.pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        row.pct >= 90 ? 'bg-emerald-700' : row.pct >= 60 ? 'bg-teal-700' : 'bg-amber-600'
                      }`}
                      style={{width: `${row.pct}%`}}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Bottom 2-column operational feed */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Today's schedule */}
        <div className="rounded-xl border border-slate-200 bg-white lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Jadwal Mengajar — {todaySchedule.dayLabel}</h2>
              <p className="mt-0.5 text-xs text-slate-500">{formatDateId(today)}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('jadwal')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
            >
              Lihat Semua
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {todaySchedule.items.length === 0 ? (
              <p className="px-6 py-10 text-center text-xs text-slate-500">
                Belum ada jadwal pelajaran untuk hari ini.
              </p>
            ) : (
              todaySchedule.items.map((item) => {
                const cls = db.classes.find((c) => c.id === item.classId);
                const teacher = db.teachers.find((t) => t.id === item.teacherId);
                return (
                  <div key={item.id} className="flex items-center justify-between gap-4 px-6 py-3.5">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{item.subject}</p>
                      <p className="mt-0.5 text-xs text-slate-500 truncate">
                        {cls?.name ?? '-'} · {teacher?.name ?? '-'} · {item.room}
                      </p>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-slate-600 shrink-0">
                      {item.startTime}–{item.endTime}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Announcements */}
        <div className="rounded-xl border border-slate-200 bg-white lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Pengumuman & Agenda Sekolah</h2>
              <p className="mt-0.5 text-xs text-slate-500">Informasi terbaru untuk guru, siswa, dan wali</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pengumuman')}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Kelola
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentAnnouncements.length === 0 ? (
              <p className="px-6 py-10 text-center text-xs text-slate-500">Belum ada pengumuman aktif.</p>
            ) : (
              recentAnnouncements.map((ann) => (
                <div key={ann.id} className="px-6 py-3.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-sm font-medium text-slate-900 truncate">
                      {ann.pinned ? `Disematkan · ${ann.title}` : ann.title}
                    </h3>
                    <span className="font-mono text-[11px] tabular-nums text-slate-500 shrink-0">
                      {formatDateId(ann.date)}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">{ann.content}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {ann.category} · {ann.audience} · {ann.author}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
