import {useCallback, useEffect, useState} from 'react';
import {createDefaultUsers} from '../auth';
import {
  createDefaultMediaItems,
  createDefaultTeacherAttendances,
  createDefaultViolationRules,
  createDefaultViolations,
  createSeedDatabase,
} from '../data/seed';
import {clearAllMediaBlobs, deleteMediaBlob} from '../mediaDb';
import {
  Announcement,
  AppUser,
  AttendanceRecord,
  ClassRoom,
  FeeInvoice,
  GradeRecord,
  LetterRecord,
  MediaItem,
  PaymentMethod,
  ScheduleSlot,
  SchoolDatabase,
  SchoolProfile,
  Student,
  Teacher,
  TeacherAttendanceRecord,
  ViolationRecord,
  ViolationRule,
  WaReportLog,
} from '../types';
import {computePaymentStatus, getTodayIso, uid} from '../utils';

const STORAGE_KEY = 'sisekolah_db_v1';

function loadInitialDb(): SchoolDatabase {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SchoolDatabase>;
      if (parsed && parsed.profile && Array.isArray(parsed.students)) {
        const teachers = Array.isArray(parsed.teachers) ? parsed.teachers : [];
        return {
          ...(parsed as SchoolDatabase),
          violationRules: Array.isArray(parsed.violationRules)
            ? parsed.violationRules
            : createDefaultViolationRules(),
          violations: Array.isArray(parsed.violations)
            ? parsed.violations
            : createDefaultViolations(getTodayIso()),
          teacherAttendances: Array.isArray(parsed.teacherAttendances)
            ? parsed.teacherAttendances
            : createDefaultTeacherAttendances(getTodayIso(), teachers),
          waLogs: Array.isArray(parsed.waLogs) ? parsed.waLogs : [],
          mediaItems: Array.isArray(parsed.mediaItems)
            ? parsed.mediaItems
            : createDefaultMediaItems(getTodayIso()),
          users: Array.isArray(parsed.users) && parsed.users.length > 0 ? parsed.users : createDefaultUsers(),
        };
      }
    }
  } catch {
    // Fallback to seed if corrupted
  }
  return createSeedDatabase();
}

export function useSchoolStore() {
  const [db, setDb] = useState<SchoolDatabase>(loadInitialDb);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore quota errors
    }
  }, [db]);

  const touch = <T extends SchoolDatabase>(next: T): T => ({
    ...next,
    updatedAt: new Date().toISOString(),
  });

  // Profile
  const updateProfile = useCallback((patch: Partial<SchoolProfile>) => {
    setDb((prev) => touch({...prev, profile: {...prev.profile, ...patch}}));
  }, []);

  // Students
  const saveStudent = useCallback((student: Omit<Student, 'id'> & {id?: string}) => {
    setDb((prev) => {
      if (student.id) {
        return touch({
          ...prev,
          students: prev.students.map((s) => (s.id === student.id ? (student as Student) : s)),
        });
      }
      const created: Student = {...student, id: uid('s')};
      return touch({...prev, students: [created, ...prev.students]});
    });
  }, []);

  const deleteStudent = useCallback((id: string) => {
    setDb((prev) =>
      touch({
        ...prev,
        students: prev.students.filter((s) => s.id !== id),
        attendances: prev.attendances.filter((a) => a.studentId !== id),
        grades: prev.grades.filter((g) => g.studentId !== id),
        invoices: prev.invoices.filter((i) => i.studentId !== id),
        violations: prev.violations.filter((v) => v.studentId !== id),
      }),
    );
  }, []);

  // Teachers
  const saveTeacher = useCallback((teacher: Omit<Teacher, 'id'> & {id?: string}) => {
    setDb((prev) => {
      if (teacher.id) {
        return touch({
          ...prev,
          teachers: prev.teachers.map((t) => (t.id === teacher.id ? (teacher as Teacher) : t)),
        });
      }
      return touch({...prev, teachers: [{...teacher, id: uid('g')}, ...prev.teachers]});
    });
  }, []);

  const deleteTeacher = useCallback((id: string) => {
    setDb((prev) =>
      touch({
        ...prev,
        teachers: prev.teachers.filter((t) => t.id !== id),
        teacherAttendances: prev.teacherAttendances.filter((a) => a.teacherId !== id),
      }),
    );
  }, []);

  // Classes
  const saveClass = useCallback((cls: Omit<ClassRoom, 'id'> & {id?: string}) => {
    setDb((prev) => {
      if (cls.id) {
        return touch({
          ...prev,
          classes: prev.classes.map((c) => (c.id === cls.id ? (cls as ClassRoom) : c)),
        });
      }
      return touch({...prev, classes: [...prev.classes, {...cls, id: uid('k')}]});
    });
  }, []);

  const deleteClass = useCallback((id: string) => {
    setDb((prev) =>
      touch({
        ...prev,
        classes: prev.classes.filter((c) => c.id !== id),
      }),
    );
  }, []);

  // Schedules
  const saveSchedule = useCallback((slot: Omit<ScheduleSlot, 'id'> & {id?: string}) => {
    setDb((prev) => {
      if (slot.id) {
        return touch({
          ...prev,
          schedules: prev.schedules.map((j) => (j.id === slot.id ? (slot as ScheduleSlot) : j)),
        });
      }
      return touch({...prev, schedules: [...prev.schedules, {...slot, id: uid('j')}]});
    });
  }, []);

  const deleteSchedule = useCallback((id: string) => {
    setDb((prev) =>
      touch({
        ...prev,
        schedules: prev.schedules.filter((j) => j.id !== id),
      }),
    );
  }, []);

  // Attendance bulk save for date + class
  const saveAttendanceBatch = useCallback((records: Omit<AttendanceRecord, 'id'>[]) => {
    setDb((prev) => {
      const keyMap = new Set(records.map((r) => `${r.date}|${r.studentId}`));
      const remaining = prev.attendances.filter((a) => !keyMap.has(`${a.date}|${a.studentId}`));
      const added: AttendanceRecord[] = records.map((r) => ({
        ...r,
        id: `att-${r.date}-${r.studentId}`,
      }));
      return touch({...prev, attendances: [...remaining, ...added]});
    });
  }, []);

  // QR Attendance for student
  const recordStudentQrAttendance = useCallback(
    (student: Student, date: string, time: string) => {
      setDb((prev) => {
        const id = `att-${date}-${student.id}`;
        const existing = prev.attendances.find((a) => a.date === date && a.studentId === student.id);
        const updated: AttendanceRecord = {
          id,
          date,
          classId: student.classId,
          studentId: student.id,
          status: 'H',
          checkInTime: existing?.checkInTime ?? time,
          method: 'QR',
          note: existing?.note ? existing.note : `Scan QR pukul ${time}`,
        };
        const remaining = prev.attendances.filter((a) => !(a.date === date && a.studentId === student.id));
        return touch({...prev, attendances: [updated, ...remaining]});
      });
    },
    [],
  );

  // QR Attendance for teacher (masuk / pulang)
  const recordTeacherQrAttendance = useCallback(
    (teacher: Teacher, date: string, time: string, mode: 'masuk' | 'pulang') => {
      setDb((prev) => {
        const id = `tatt-${date}-${teacher.id}`;
        const existing = prev.teacherAttendances.find((a) => a.date === date && a.teacherId === teacher.id);
        const updated: TeacherAttendanceRecord = {
          id,
          date,
          teacherId: teacher.id,
          status: 'H',
          checkInTime: mode === 'masuk' ? existing?.checkInTime ?? time : existing?.checkInTime ?? time,
          checkOutTime: mode === 'pulang' ? time : existing?.checkOutTime,
          method: 'QR',
          note:
            mode === 'pulang'
              ? `Scan QR pulang pukul ${time}`
              : existing?.note || `Scan QR masuk pukul ${time}`,
        };
        const remaining = prev.teacherAttendances.filter(
          (a) => !(a.date === date && a.teacherId === teacher.id),
        );
        return touch({...prev, teacherAttendances: [updated, ...remaining]});
      });
    },
    [],
  );

  const saveTeacherAttendanceBatch = useCallback((records: Omit<TeacherAttendanceRecord, 'id'>[]) => {
    setDb((prev) => {
      const keyMap = new Set(records.map((r) => `${r.date}|${r.teacherId}`));
      const remaining = prev.teacherAttendances.filter((a) => !keyMap.has(`${a.date}|${a.teacherId}`));
      const added: TeacherAttendanceRecord[] = records.map((r) => ({
        ...r,
        id: `tatt-${r.date}-${r.teacherId}`,
      }));
      return touch({...prev, teacherAttendances: [...remaining, ...added]});
    });
  }, []);

  // Grades upsert
  const upsertGrade = useCallback(
    (entry: Omit<GradeRecord, 'id'>) => {
      setDb((prev) => {
        const idx = prev.grades.findIndex(
          (g) =>
            g.studentId === entry.studentId &&
            g.subject === entry.subject &&
            g.semester === entry.semester &&
            g.academicYear === entry.academicYear,
        );
        if (idx >= 0) {
          const nextGrades = [...prev.grades];
          nextGrades[idx] = {...nextGrades[idx], ...entry};
          return touch({...prev, grades: nextGrades});
        }
        return touch({...prev, grades: [...prev.grades, {...entry, id: uid('gr')}]});
      });
    },
    [],
  );

  // Invoices & Payments
  const createInvoice = useCallback((invoice: Omit<FeeInvoice, 'id' | 'paidAmount' | 'status' | 'transactions'>) => {
    setDb((prev) => {
      const created: FeeInvoice = {
        ...invoice,
        id: uid('inv'),
        paidAmount: 0,
        status: 'Belum Bayar',
        transactions: [],
      };
      return touch({...prev, invoices: [created, ...prev.invoices]});
    });
  }, []);

  const generateMonthlySpp = useCallback((month: string, amount: number, classId: string | 'ALL') => {
    let createdCount = 0;
    setDb((prev) => {
      const targets = prev.students.filter(
        (s) => s.status === 'Aktif' && (classId === 'ALL' || s.classId === classId),
      );
      const existingSet = new Set(
        prev.invoices.filter((i) => i.category === 'SPP' && i.month === month).map((i) => i.studentId),
      );
      const newInvoices: FeeInvoice[] = [];
      targets.forEach((s) => {
        if (!existingSet.has(s.id)) {
          newInvoices.push({
            id: uid('inv'),
            studentId: s.id,
            classId: s.classId,
            category: 'SPP',
            title: `SPP Bulan ${month}`,
            month,
            dueDate: `${month}-10`,
            amount,
            paidAmount: 0,
            status: 'Belum Bayar',
            transactions: [],
          });
        }
      });
      createdCount = newInvoices.length;
      return touch({...prev, invoices: [...newInvoices, ...prev.invoices]});
    });
    return createdCount;
  }, []);

  const recordPayment = useCallback(
    (invoiceId: string, amount: number, method: PaymentMethod, date: string, note: string) => {
      setDb((prev) => {
        const nextInvoices = prev.invoices.map((inv) => {
          if (inv.id !== invoiceId) return inv;
          const remaining = Math.max(0, inv.amount - inv.paidAmount);
          const actual = Math.min(Math.max(0, amount), remaining);
          if (actual <= 0) return inv;
          const newPaid = inv.paidAmount + actual;
          const receiptNo = `KWT/${date.replace(/-/g, '').slice(0, 6)}/${String(Math.floor(1000 + Math.random() * 9000))}`;
          return {
            ...inv,
            paidAmount: newPaid,
            status: computePaymentStatus(inv.amount, newPaid),
            transactions: [
              ...inv.transactions,
              {id: uid('tx'), date, amount: actual, method, receiptNo, note},
            ],
          };
        });
        return touch({...prev, invoices: nextInvoices});
      });
    },
    [],
  );

  const deleteInvoice = useCallback((id: string) => {
    setDb((prev) => touch({...prev, invoices: prev.invoices.filter((i) => i.id !== id)}));
  }, []);

  // Letters
  const saveLetter = useCallback((letter: Omit<LetterRecord, 'id'> & {id?: string}) => {
    setDb((prev) => {
      if (letter.id) {
        return touch({
          ...prev,
          letters: prev.letters.map((l) => (l.id === letter.id ? (letter as LetterRecord) : l)),
        });
      }
      return touch({...prev, letters: [{...letter, id: uid('l')}, ...prev.letters]});
    });
  }, []);

  const deleteLetter = useCallback((id: string) => {
    setDb((prev) => touch({...prev, letters: prev.letters.filter((l) => l.id !== id)}));
  }, []);

  // Announcements
  const saveAnnouncement = useCallback((ann: Omit<Announcement, 'id'> & {id?: string}) => {
    setDb((prev) => {
      if (ann.id) {
        return touch({
          ...prev,
          announcements: prev.announcements.map((a) => (a.id === ann.id ? (ann as Announcement) : a)),
        });
      }
      return touch({...prev, announcements: [{...ann, id: uid('ann')}, ...prev.announcements]});
    });
  }, []);

  const deleteAnnouncement = useCallback((id: string) => {
    setDb((prev) => touch({...prev, announcements: prev.announcements.filter((a) => a.id !== id)}));
  }, []);

  const togglePinAnnouncement = useCallback((id: string) => {
    setDb((prev) =>
      touch({
        ...prev,
        announcements: prev.announcements.map((a) => (a.id === id ? {...a, pinned: !a.pinned} : a)),
      }),
    );
  }, []);

  // Violations
  const saveViolation = useCallback((record: Omit<ViolationRecord, 'id'> & {id?: string}) => {
    setDb((prev) => {
      if (record.id) {
        return touch({
          ...prev,
          violations: prev.violations.map((v) => (v.id === record.id ? (record as ViolationRecord) : v)),
        });
      }
      return touch({...prev, violations: [{...record, id: uid('v')}, ...prev.violations]});
    });
  }, []);

  const deleteViolation = useCallback((id: string) => {
    setDb((prev) => touch({...prev, violations: prev.violations.filter((v) => v.id !== id)}));
  }, []);

  const saveViolationRule = useCallback((rule: Omit<ViolationRule, 'id'> & {id?: string}) => {
    setDb((prev) => {
      if (rule.id) {
        return touch({
          ...prev,
          violationRules: prev.violationRules.map((r) => (r.id === rule.id ? (rule as ViolationRule) : r)),
        });
      }
      return touch({...prev, violationRules: [...prev.violationRules, {...rule, id: uid('vr')}]});
    });
  }, []);

  const deleteViolationRule = useCallback((id: string) => {
    setDb((prev) => touch({...prev, violationRules: prev.violationRules.filter((r) => r.id !== id)}));
  }, []);

  // WhatsApp report logs
  const logWaReport = useCallback((entry: Omit<WaReportLog, 'id'>) => {
    setDb((prev) => touch({...prev, waLogs: [{...entry, id: uid('wa')}, ...prev.waLogs].slice(0, 100)}));
  }, []);

  const deleteWaLog = useCallback((id: string) => {
    setDb((prev) => touch({...prev, waLogs: prev.waLogs.filter((w) => w.id !== id)}));
  }, []);

  // User accounts
  const saveUser = useCallback((user: Omit<AppUser, 'id'> & {id?: string}) => {
    setDb((prev) => {
      if (user.id) {
        return touch({
          ...prev,
          users: prev.users.map((u) => (u.id === user.id ? (user as AppUser) : u)),
        });
      }
      return touch({...prev, users: [...prev.users, {...user, id: uid('u')}]});
    });
  }, []);

  const deleteUser = useCallback((id: string) => {
    setDb((prev) => touch({...prev, users: prev.users.filter((u) => u.id !== id)}));
  }, []);

  const recordUserLogin = useCallback((id: string) => {
    const now = new Date().toISOString();
    setDb((prev) =>
      touch({
        ...prev,
        users: prev.users.map((u) => (u.id === id ? {...u, lastLoginAt: now} : u)),
      }),
    );
  }, []);

  // Media gallery (metadata in localStorage, binary blobs in IndexedDB)
  const saveMediaItem = useCallback((item: Omit<MediaItem, 'id'> & {id?: string}) => {
    const id = item.id ?? uid('med');
    setDb((prev) => {
      if (item.id) {
        return touch({
          ...prev,
          mediaItems: prev.mediaItems.map((m) => (m.id === item.id ? (item as MediaItem) : m)),
        });
      }
      return touch({...prev, mediaItems: [{...item, id}, ...prev.mediaItems]});
    });
    return id;
  }, []);

  const deleteMediaItem = useCallback((id: string) => {
    setDb((prev) => {
      const target = prev.mediaItems.find((m) => m.id === id);
      if (target && target.source === 'local') {
        void deleteMediaBlob(id).catch(() => {});
      }
      return touch({...prev, mediaItems: prev.mediaItems.filter((m) => m.id !== id)});
    });
  }, []);

  // Data management
  const importDatabase = useCallback((incoming: SchoolDatabase) => {
    setDb(
      touch({
        ...incoming,
        violationRules: Array.isArray(incoming.violationRules)
          ? incoming.violationRules
          : createDefaultViolationRules(),
        violations: Array.isArray(incoming.violations) ? incoming.violations : [],
        teacherAttendances: Array.isArray(incoming.teacherAttendances)
          ? incoming.teacherAttendances
          : [],
        waLogs: Array.isArray(incoming.waLogs) ? incoming.waLogs : [],
        mediaItems: Array.isArray(incoming.mediaItems)
          ? incoming.mediaItems
          : createDefaultMediaItems(getTodayIso()),
        users: Array.isArray(incoming.users) && incoming.users.length > 0 ? incoming.users : createDefaultUsers(),
      }),
    );
  }, []);

  const resetToSeed = useCallback(() => {
    void clearAllMediaBlobs().catch(() => {});
    setDb(createSeedDatabase());
  }, []);

  const clearAllData = useCallback(() => {
    void clearAllMediaBlobs().catch(() => {});
    setDb((prev) =>
      touch({
        ...prev,
        students: [],
        teachers: [],
        classes: [],
        schedules: [],
        attendances: [],
        teacherAttendances: [],
        grades: [],
        invoices: [],
        letters: [],
        announcements: [],
        violations: [],
        waLogs: [],
        mediaItems: [],
      }),
    );
  }, []);

  return {
    db,
    updateProfile,
    saveStudent,
    deleteStudent,
    saveTeacher,
    deleteTeacher,
    saveClass,
    deleteClass,
    saveSchedule,
    deleteSchedule,
    saveAttendanceBatch,
    recordStudentQrAttendance,
    recordTeacherQrAttendance,
    saveTeacherAttendanceBatch,
    upsertGrade,
    createInvoice,
    generateMonthlySpp,
    recordPayment,
    deleteInvoice,
    saveLetter,
    deleteLetter,
    saveAnnouncement,
    deleteAnnouncement,
    togglePinAnnouncement,
    saveViolation,
    deleteViolation,
    saveViolationRule,
    deleteViolationRule,
    logWaReport,
    deleteWaLog,
    saveMediaItem,
    deleteMediaItem,
    saveUser,
    deleteUser,
    recordUserLogin,
    importDatabase,
    resetToSeed,
    clearAllData,
  };
}
