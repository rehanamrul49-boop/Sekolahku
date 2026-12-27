import React, {useMemo, useState} from 'react';
import {Download, FileText, Printer} from 'lucide-react';
import {GradeRecord, SchoolDatabase, SemesterType, Student} from '../types';
import {computeFinalGrade, exportToCsv, formatDateId, getGradePredicate, getTodayIso} from '../utils';
import {btnPrimaryClass, btnSecondaryClass, EmptyState, Modal} from './ui';

interface GradesViewProps {
  db: SchoolDatabase;
  onUpsertGrade: (entry: Omit<GradeRecord, 'id'>) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

export function GradesView({db, onUpsertGrade, onNotify}: GradesViewProps) {
  const [classId, setClassId] = useState(db.classes[0]?.id ?? '');
  const [subject, setSubject] = useState('Matematika');
  const [semester, setSemester] = useState<SemesterType>(db.profile.semester);
  const [reportStudent, setReportStudent] = useState<Student | null>(null);

  const classStudents = useMemo(
    () => db.students.filter((s) => s.classId === classId && s.status === 'Aktif'),
    [db.students, classId],
  );

  const getGrade = (studentId: string): GradeRecord | undefined =>
    db.grades.find(
      (g) =>
        g.studentId === studentId &&
        g.subject === subject &&
        g.semester === semester &&
        g.academicYear === db.profile.academicYear,
    );

  const handleScoreChange = (
    student: Student,
    field: 'tugas' | 'uts' | 'uas' | 'note',
    rawValue: string,
  ) => {
    const current = getGrade(student.id) ?? {
      studentId: student.id,
      classId: student.classId,
      subject,
      semester,
      academicYear: db.profile.academicYear,
      tugas: 0,
      uts: 0,
      uas: 0,
      note: '',
    };
    const nextValue =
      field === 'note' ? rawValue : Math.max(0, Math.min(100, Number(rawValue) || 0));
    onUpsertGrade({
      studentId: student.id,
      classId: student.classId,
      subject,
      semester,
      academicYear: db.profile.academicYear,
      tugas: field === 'tugas' ? (nextValue as number) : current.tugas,
      uts: field === 'uts' ? (nextValue as number) : current.uts,
      uas: field === 'uas' ? (nextValue as number) : current.uas,
      note: field === 'note' ? (nextValue as string) : current.note,
    });
  };

  const classStats = useMemo(() => {
    const scores = classStudents.map((s) => {
      const g = getGrade(s.id);
      return g ? computeFinalGrade(g) : 0;
    });
    const filled = scores.filter((sc) => sc > 0);
    const avg = filled.length > 0 ? Math.round((filled.reduce((a, b) => a + b, 0) / filled.length) * 10) / 10 : 0;
    const passed = filled.filter((sc) => sc >= db.profile.defaultKkm).length;
    return {avg, passed, filledCount: filled.length};
  }, [classStudents, db.grades, subject, semester, db.profile.academicYear, db.profile.defaultKkm]);

  const handleExport = () => {
    const clsName = db.classes.find((c) => c.id === classId)?.name ?? 'kelas';
    exportToCsv(
      `nilai-${clsName}-${subject}-${semester}.csv`,
      ['NIS', 'Nama Siswa', 'Tugas (30%)', 'UTS (30%)', 'UAS (40%)', 'Nilai Akhir', 'Predikat', 'Keterangan'],
      classStudents.map((s) => {
        const g = getGrade(s.id) ?? {tugas: 0, uts: 0, uas: 0, note: ''};
        const finalScore = computeFinalGrade(g);
        const pred = getGradePredicate(finalScore);
        return [s.nis, s.name, g.tugas, g.uts, g.uas, finalScore, pred.letter, g.note];
      }),
    );
    onNotify(`Daftar nilai ${subject} berhasil diekspor ke CSV.`);
  };

  const reportData = useMemo(() => {
    if (!reportStudent) return null;
    const grades = db.grades.filter(
      (g) => g.studentId === reportStudent.id && g.semester === semester && g.academicYear === db.profile.academicYear,
    );
    const avg =
      grades.length > 0
        ? Math.round((grades.reduce((acc, g) => acc + computeFinalGrade(g), 0) / grades.length) * 10) / 10
        : 0;
    const att = db.attendances.filter((a) => a.studentId === reportStudent.id);
    const cls = db.classes.find((c) => c.id === reportStudent.classId);
    const homeroom = db.teachers.find((t) => t.id === cls?.homeroomTeacherId);
    return {
      grades,
      avg,
      cls,
      homeroom,
      sakit: att.filter((a) => a.status === 'S').length,
      izin: att.filter((a) => a.status === 'I').length,
      alpa: att.filter((a) => a.status === 'A').length,
    };
  }, [reportStudent, db, semester]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Nilai & Rapor Siswa</h1>
          <p className="mt-1 text-xs text-slate-500">
            Formula Nilai Akhir: Tugas 30% + UTS 30% + UAS 40% · KKM{' '}
            <span className="font-mono tabular-nums text-slate-700">{db.profile.defaultKkm}</span> · Tersimpan otomatis
          </p>
        </div>
        <button type="button" onClick={handleExport} className={btnSecondaryClass}>
          <Download className="h-3.5 w-3.5" />
          Ekspor Nilai CSV
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <select
          value={classId}
          onChange={(e) => setClassId(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-teal-600 focus:outline-none"
          aria-label="Pilih kelas"
        >
          {db.classes.map((c) => (
            <option key={c.id} value={c.id}>
              Kelas {c.name}
            </option>
          ))}
        </select>

        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-teal-600 focus:outline-none"
          aria-label="Pilih mata pelajaran"
        >
          {db.subjects.map((sub) => (
            <option key={sub} value={sub}>
              {sub}
            </option>
          ))}
        </select>

        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(['Ganjil', 'Genap'] as const).map((sem) => (
            <button
              key={sem}
              type="button"
              onClick={() => setSemester(sem)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                semester === sem ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semester {sem}
            </button>
          ))}
        </div>

        <div className="ml-auto text-xs text-slate-500">
          Rata-rata kelas:{' '}
          <span className="font-mono font-semibold tabular-nums text-slate-900">{classStats.avg}</span>
          <span className="mx-2 text-slate-300">·</span>
          Tuntas KKM:{' '}
          <span className="font-mono font-semibold tabular-nums text-emerald-700">
            {classStats.passed}/{classStudents.length}
          </span>
        </div>
      </div>

      {classStudents.length === 0 ? (
        <EmptyState
          title="Belum ada siswa aktif di kelas ini"
          description="Pilih kelas lain untuk mulai menginput atau melihat nilai."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-4 py-3 w-24">NIS</th>
                  <th className="px-4 py-3">Nama Siswa</th>
                  <th className="px-3 py-3 text-right w-24">Tugas</th>
                  <th className="px-3 py-3 text-right w-24">UTS</th>
                  <th className="px-3 py-3 text-right w-24">UAS</th>
                  <th className="px-4 py-3 text-right">Akhir</th>
                  <th className="px-4 py-3">Predikat</th>
                  <th className="px-4 py-3">Catatan</th>
                  <th className="px-4 py-3 text-right">Rapor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classStudents.map((s) => {
                  const g = getGrade(s.id) ?? {tugas: 0, uts: 0, uas: 0, note: ''};
                  const finalScore = computeFinalGrade(g);
                  const pred = getGradePredicate(finalScore);
                  const tuntas = finalScore >= db.profile.defaultKkm;

                  return (
                    <tr key={s.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-slate-600">{s.nis}</td>
                      <td className="px-4 py-2.5 font-medium text-slate-900 whitespace-nowrap">{s.name}</td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={g.tugas}
                          onChange={(e) => handleScoreChange(s, 'tugas', e.target.value)}
                          className="w-16 rounded-md border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none"
                          aria-label={`Nilai tugas ${s.name}`}
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={g.uts}
                          onChange={(e) => handleScoreChange(s, 'uts', e.target.value)}
                          className="w-16 rounded-md border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none"
                          aria-label={`Nilai UTS ${s.name}`}
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={g.uas}
                          onChange={(e) => handleScoreChange(s, 'uas', e.target.value)}
                          className="w-16 rounded-md border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none"
                          aria-label={`Nilai UAS ${s.name}`}
                        />
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-sm font-semibold tabular-nums text-slate-900">
                        {finalScore}
                      </td>
                      <td className="px-4 py-2.5 text-xs whitespace-nowrap">
                        <span className={`font-semibold ${pred.colorClass}`}>{pred.letter}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className={tuntas ? 'text-slate-600' : 'text-red-700'}>
                          {tuntas ? 'Tuntas' : 'Remedial'}
                        </span>
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="text"
                          value={g.note}
                          onChange={(e) => handleScoreChange(s, 'note', e.target.value)}
                          placeholder="Deskripsi capaian..."
                          className="w-full min-w-[160px] rounded-md border border-slate-200 bg-slate-50/50 px-2.5 py-1 text-xs text-slate-700 focus:border-teal-600 focus:bg-white focus:outline-none"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setReportStudent(s)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-teal-600 hover:text-teal-700"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Rapor
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Printable Report Card Modal */}
      <Modal
        open={!!reportStudent}
        onClose={() => setReportStudent(null)}
        title="Pratinjau Laporan Hasil Belajar (Rapor)"
        maxWidthClass="max-w-3xl"
        footer={
          <>
            <button type="button" onClick={() => setReportStudent(null)} className={btnSecondaryClass}>
              Tutup
            </button>
            <button type="button" onClick={() => window.print()} className={btnPrimaryClass}>
              <Printer className="h-3.5 w-3.5" />
              Cetak Rapor
            </button>
          </>
        }
      >
        {reportStudent && reportData && (
          <div className="space-y-6 text-slate-900 print-only-sheet">
            <div className="border-b-2 border-slate-900 pb-4 text-center">
              <h2 className="text-lg font-bold tracking-tight">{db.profile.name}</h2>
              <p className="text-xs text-slate-600">
                {db.profile.address}, {db.profile.city} {db.profile.postalCode} · Telp {db.profile.phone}
              </p>
              <p className="mt-2 text-xs font-semibold text-slate-800">
                LAPORAN HASIL BELAJAR PESERTA DIDIK — SEMESTER {semester.toUpperCase()} {db.profile.academicYear}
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
                <dd className="font-mono tabular-nums font-medium">
                  {reportStudent.nis} / {reportStudent.nisn}
                </dd>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-1">
                <dt className="text-slate-500">Wali Kelas</dt>
                <dd className="font-medium">{reportData.homeroom?.name ?? '-'}</dd>
              </div>
            </dl>

            <table className="w-full border-collapse border border-slate-300 text-xs">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-3 py-2 text-left">No</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Mata Pelajaran</th>
                  <th className="border border-slate-300 px-3 py-2 text-right">Tugas</th>
                  <th className="border border-slate-300 px-3 py-2 text-right">UTS</th>
                  <th className="border border-slate-300 px-3 py-2 text-right">UAS</th>
                  <th className="border border-slate-300 px-3 py-2 text-right">Nilai Akhir</th>
                  <th className="border border-slate-300 px-3 py-2 text-center">Predikat</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {reportData.grades.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="border border-slate-300 px-3 py-6 text-center text-slate-500">
                      Belum ada nilai yang diinput pada semester ini.
                    </td>
                  </tr>
                ) : (
                  reportData.grades.map((g, idx) => {
                    const finalScore = computeFinalGrade(g);
                    const pred = getGradePredicate(finalScore);
                    return (
                      <tr key={g.id}>
                        <td className="border border-slate-300 px-3 py-2 font-mono tabular-nums">{idx + 1}</td>
                        <td className="border border-slate-300 px-3 py-2 font-medium">{g.subject}</td>
                        <td className="border border-slate-300 px-3 py-2 text-right font-mono tabular-nums">{g.tugas}</td>
                        <td className="border border-slate-300 px-3 py-2 text-right font-mono tabular-nums">{g.uts}</td>
                        <td className="border border-slate-300 px-3 py-2 text-right font-mono tabular-nums">{g.uas}</td>
                        <td className="border border-slate-300 px-3 py-2 text-right font-mono font-semibold tabular-nums">
                          {finalScore}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-center font-semibold">{pred.letter}</td>
                        <td className="border border-slate-300 px-3 py-2 text-slate-600">{g.note || pred.label}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 font-semibold">
                  <td colSpan={5} className="border border-slate-300 px-3 py-2 text-right">
                    Rata-rata Nilai Akhir
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-right font-mono tabular-nums">
                    {reportData.avg}
                  </td>
                  <td colSpan={2} className="border border-slate-300 px-3 py-2">
                    {reportData.avg >= db.profile.defaultKkm ? 'Memenuhi KKM' : 'Perlu Pembinaan'}
                  </td>
                </tr>
              </tfoot>
            </table>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-300 p-3 text-xs">
                <p className="font-semibold text-slate-900">Ketidakhadiran Tercatat</p>
                <div className="mt-2 flex items-center gap-6 font-mono tabular-nums text-slate-700">
                  <span>Sakit: {reportData.sakit} hari</span>
                  <span>Izin: {reportData.izin} hari</span>
                  <span>Alpa: {reportData.alpa} hari</span>
                </div>
              </div>
              <div className="text-right text-xs text-slate-700">
                <p>
                  {db.profile.city}, {formatDateId(getTodayIso())}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 pt-6 text-center text-xs">
              <div>
                <p className="text-slate-600">Orang Tua / Wali</p>
                <div className="h-14" />
                <p className="font-semibold underline underline-offset-4">{reportStudent.parentName || '................'}</p>
              </div>
              <div>
                <p className="text-slate-600">Wali Kelas</p>
                <div className="h-14" />
                <p className="font-semibold underline underline-offset-4">{reportData.homeroom?.name ?? '................'}</p>
              </div>
              <div>
                <p className="text-slate-600">Kepala Sekolah</p>
                <div className="h-14" />
                <p className="font-semibold underline underline-offset-4">{db.profile.principalName}</p>
                <p className="font-mono text-[10px] text-slate-500">NIP. {db.profile.principalNip}</p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
