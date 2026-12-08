import { doc, writeBatch } from 'firebase/firestore';
import {
  AcademyAccount,
  AcademicProgram,
  Assignment,
  AttendanceRecord,
  Certificate,
  ClassroomNotification,
  Course,
  LiveClass,
  PublicInquiry,
  Student,
  Teacher,
} from '../types';
import { db } from './firebase';
import { makeLoginLookupDocId, saveAccountToFirestore } from './firebaseAuthSync';
import { saveCourseToFirestore, saveProgramToFirestore } from './firebaseCatalogSync';
import { saveLiveClassToFirestore } from './firebaseClassroomSync';
import { saveStudentToFirestore, saveTeacherToFirestore } from './firebaseProfilesSync';

const OLD_DEMO_ACCOUNT_IDS = new Set([
  'acc-mgr-1',
  'acc-mgr-2',
  'acc-t2',
  'acc-t3',
  'acc-t4',
  'acc-t5',
  'acc-t6',
  'acc-t7',
  'acc-t8',
  'acc-t9',
  'acc-t10',
  'acc-s2',
  'acc-s3',
  'acc-s4',
  'acc-s5',
  'acc-s6',
  'acc-s7',
  'acc-s8',
  'acc-s9',
  'acc-s10',
  'acc-s11',
  'acc-s12',
  'acc-s13',
  'acc-s14',
  'acc-s15',
  'acc-s16',
  'acc-s17',
  'acc-s18',
  'acc-s19',
  'acc-s20',
]);

const OLD_DEMO_TEACHER_IDS = new Set(['t2', 't3', 't4', 't5', 't6', 't7', 't8', 't9', 't10']);

const OLD_DEMO_STUDENT_IDS = new Set([
  's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11',
  's12', 's13', 's14', 's15', 's16', 's17', 's18', 's19', 's20',
]);

const OLD_DEMO_COURSE_IDS = new Set([
  'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'c10', 'c11', 'c12', 'c13', 'c14', 'c15',
]);

const OLD_DEMO_CLASS_IDS = new Set([
  'cl2', 'cl3', 'cl4', 'cl5', 'cl6', 'cl7', 'cl8', 'cl9', 'cl10', 'cl11', 'cl12', 'cl13', 'cl14', 'cl15', 'cl16',
]);

const OLD_DEMO_PROGRAM_IDS = new Set(['prog-alim', 'prog-aalima', 'prog-tafsir', 'prog-arabic', 'prog-short']);
const OLD_DEMO_ASSIGNMENT_IDS = new Set(['a1', 'a2', 'a3', 'a4']);
const OLD_DEMO_CERTIFICATE_IDS = new Set(['crt1', 'crt2']);
const OLD_DEMO_ATTENDANCE_IDS = new Set(['att-101', 'att-102', 'att-103', 'att-104']);
const OLD_DEMO_NOTIFICATION_IDS = new Set(['notif-cl3']);
const OLD_DEMO_INQUIRY_IDS = new Set(['inq-1', 'inq-2']);

const OLD_DEMO_LOGIN_IDENTIFIERS = [
  'Manager-1',
  'Manager-2',
  'mgr.hassan',
  'mgr.nadia',
  'abdullah.mansoor',
  'zayd.omar',
  'TCH-0002', 'TCH-0003', 'TCH-0004', 'TCH-0005', 'TCH-0006',
  'TCH-0007', 'TCH-0008', 'TCH-0009', 'TCH-0010',
  'maryam.yusuf', 'tariq.harbi', 'bilal.qureshi', 'fatima.zahra',
  'hamza.sindi', 'aisha.siddiqui', 'yusuf.ghazali', 'usman.farooq', 'khadijah.noor',
  'STU-0002', 'STU-0003', 'STU-0004', 'STU-0005', 'STU-0006', 'STU-0007',
  'STU-0008', 'STU-0009', 'STU-0010', 'STU-0011', 'STU-0012', 'STU-0013',
  'STU-0014', 'STU-0015', 'STU-0016', 'STU-0017', 'STU-0018', 'STU-0019', 'STU-0020',
  'amina.rahman', 'rayyan.siddiqui', 'hafsa.malik', 'yusuf.al-sharif', 'yusuf.alsharif',
  'maryam.khan', 'ibrahim.patel', 'sumayyah.noor', 'hamza.abdullah', 'zainab.farooq',
  'adam.al-hakim', 'adam.alhakim', 'safiyyah.ali', 'daniyal.raza', 'khadija.hassan',
  'bilal.chowdhury', 'ruqayyah.mansoor', 'sulaiman.tariq', 'asma.begum',
  'musa.al-farsi', 'musa.alfarsi', 'noor-ul-ain.zahid', 'noorulain.zahid',
];

export function hasSeededDemoDataInCloud(
  cloudAccounts: AcademyAccount[],
  cloudTeachers: Teacher[],
  cloudStudents: Student[],
  cloudCourses: Course[]
): boolean {
  const hasOldT1 = cloudTeachers.some(
    (t) => t.id === 't1' && t.name === 'Shaykh Dr. Abdullah Al-Mansoor'
  );
  const hasOldTeachers = cloudTeachers.some((t) => OLD_DEMO_TEACHER_IDS.has(t.id));
  const hasOldStudents = cloudStudents.some((s) => OLD_DEMO_STUDENT_IDS.has(s.id));
  const hasOldCourses = cloudCourses.some((c) => OLD_DEMO_COURSE_IDS.has(c.id));
  const hasOldAccounts = cloudAccounts.some((a) => OLD_DEMO_ACCOUNT_IDS.has(a.id));
  return hasOldT1 || hasOldTeachers || hasOldStudents || hasOldCourses || hasOldAccounts;
}

async function commitDeletesInChunks(refs: ReturnType<typeof doc>[]): Promise<void> {
  const CHUNK_SIZE = 350;
  for (let i = 0; i < refs.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    for (const ref of refs.slice(i, i + CHUNK_SIZE)) {
      batch.delete(ref);
    }
    await batch.commit();
  }
}

function extractMaxSeqByPrefix(accounts: AcademyAccount[], prefix: string): number {
  let maxSeq = 1;
  const upperPrefix = `${prefix.toUpperCase()}-`;
  for (const acc of accounts) {
    const idUpper = (acc.academyId || '').toUpperCase();
    if (idUpper.startsWith(upperPrefix)) {
      const n = Number(idUpper.slice(upperPrefix.length));
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
    }
  }
  return maxSeq;
}

export interface CleanupDemoResult {
  accounts: AcademyAccount[];
  accountsToProvision: AcademyAccount[];
  teachers: Teacher[];
  students: Student[];
  courses: Course[];
  classes: LiveClass[];
  programs: AcademicProgram[];
  inquiries: PublicInquiry[];
  assignments: Assignment[];
  certificates: Certificate[];
  attendanceRecords: AttendanceRecord[];
  liveNotifications: ClassroomNotification[];
  nextTeacherSeq: number;
  nextStudentSeq: number;
  preservedStudentsCount: number;
}

export async function cleanupDemoSeedDataInFirestore(params: {
  existingAccounts: AcademyAccount[];
  existingTeachers: Teacher[];
  existingStudents: Student[];
  existingCourses: Course[];
  existingClasses: LiveClass[];
  existingPrograms: AcademicProgram[];
  existingInquiries: PublicInquiry[];
  existingAssignments: Assignment[];
  existingCertificates: Certificate[];
  existingAttendanceRecords: AttendanceRecord[];
  existingLiveNotifications: ClassroomNotification[];
  starterTeacher: Teacher;
  starterStudent: Student;
  starterCourse: Course;
  starterClass: LiveClass;
  starterProgram: AcademicProgram;
  starterAccounts: AcademyAccount[];
}): Promise<CleanupDemoResult> {
  const existingT1 = params.existingTeachers.find((t) => t.id === 't1');
  const replaceT1WithAhsan =
    !existingT1 || existingT1.name === 'Shaykh Dr. Abdullah Al-Mansoor' || existingT1.name === 'Ahsan';
  const finalT1 = replaceT1WithAhsan ? params.starterTeacher : existingT1;

  const existingS1 = params.existingStudents.find((s) => s.id === 's1');
  const replaceS1WithStarter =
    !existingS1 || existingS1.name === 'Amina Rahman' || existingS1.name === 'Bilal Ahmed';
  const finalS1 = replaceS1WithStarter ? params.starterStudent : existingS1;

  // Preserve every real student added by Admin or via approved enrollment (e.g. Shoaib)
  const rawPreservedStudents = params.existingStudents.filter(
    (s) => s.id !== 's1' && !OLD_DEMO_STUDENT_IDS.has(s.id)
  );

  // Preserve any custom courses/teachers/classes/programs/inquiries/records not in OLD_DEMO_* sets
  const keptCustomTeachers = params.existingTeachers.filter(
    (t) => t.id !== 't1' && !OLD_DEMO_TEACHER_IDS.has(t.id)
  );
  const keptCustomCourses = params.existingCourses.filter(
    (c) => c.id !== 'c1' && !OLD_DEMO_COURSE_IDS.has(c.id)
  );
  const keptCustomClasses = params.existingClasses.filter(
    (cl) => cl.id !== 'cl1' && !OLD_DEMO_CLASS_IDS.has(cl.id)
  );
  const keptCustomPrograms = params.existingPrograms.filter(
    (p) => p.id !== 'prog-1' && !OLD_DEMO_PROGRAM_IDS.has(p.id)
  );
  const keptInquiries = params.existingInquiries.filter((i) => !OLD_DEMO_INQUIRY_IDS.has(i.id));
  const keptAssignments = params.existingAssignments.filter((a) => !OLD_DEMO_ASSIGNMENT_IDS.has(a.id));
  const keptCertificates = params.existingCertificates.filter((c) => !OLD_DEMO_CERTIFICATE_IDS.has(c.id));
  const keptAttendance = params.existingAttendanceRecords.filter((r) => !OLD_DEMO_ATTENDANCE_IDS.has(r.id));
  const keptNotifications = params.existingLiveNotifications.filter((n) => !OLD_DEMO_NOTIFICATION_IDS.has(n.id));

  const validCourseIds = new Set([params.starterCourse.id, ...keptCustomCourses.map((c) => c.id)]);
  const validTeacherIds = new Set([finalT1.id, ...keptCustomTeachers.map((t) => t.id)]);

  // Relink preserved real students if they only pointed to deleted demo courses/teachers
  const studentsToSave: Student[] = [];
  const fixedPreservedStudents: Student[] = rawPreservedStudents.map((st) => {
    const cleanCourses = (st.courses || []).filter((cid) => validCourseIds.has(cid));
    const nextCourses = cleanCourses.length > 0 ? cleanCourses : [params.starterCourse.id];

    const cleanTeachers = (st.assignedTeacherIds || []).filter((tid) => validTeacherIds.has(tid));
    const nextTeachers = cleanTeachers.length > 0 ? cleanTeachers : [finalT1.id];

    const coursesChanged =
      nextCourses.length !== (st.courses || []).length ||
      nextCourses.some((cid, idx) => cid !== (st.courses || [])[idx]);
    const teachersChanged =
      nextTeachers.length !== (st.assignedTeacherIds || []).length ||
      nextTeachers.some((tid, idx) => tid !== (st.assignedTeacherIds || [])[idx]);

    if (coursesChanged || teachersChanged) {
      const updated: Student = {
        ...st,
        courses: nextCourses,
        assignedTeacherIds: nextTeachers,
      };
      studentsToSave.push(updated);
      return updated;
    }
    return st;
  });

  // Also ensure finalS1 has valid course/teacher if preserved
  let fixedS1 = finalS1;
  if (!replaceS1WithStarter) {
    const cleanCourses = (finalS1.courses || []).filter((cid) => validCourseIds.has(cid));
    const cleanTeachers = (finalS1.assignedTeacherIds || []).filter((tid) => validTeacherIds.has(tid));
    fixedS1 = {
      ...finalS1,
      courses: cleanCourses.length > 0 ? cleanCourses : [params.starterCourse.id],
      assignedTeacherIds: cleanTeachers.length > 0 ? cleanTeachers : [finalT1.id],
    };
  }

  // Build kept real accounts (never delete real student/teacher accounts!)
  const preservedProfileIds = new Set(fixedPreservedStudents.map((s) => s.id));
  const keptNonStarterAccounts = params.existingAccounts.filter((acc) => {
    if (acc.role === 'super_admin' || acc.role === 'admin') return false;
    if (OLD_DEMO_ACCOUNT_IDS.has(acc.id)) return false;
    if (acc.id === 'acc-t1' || acc.id === 'acc-s1') return false;
    // Keep any account tied to a kept custom profile or real student/teacher
    return Boolean(acc.profileId ? preservedProfileIds.has(acc.profileId) || !OLD_DEMO_STUDENT_IDS.has(acc.profileId) : true);
  });

  const starterAccT1 = params.starterAccounts.find((a) => a.id === 'acc-t1');
  const starterAccS1 = params.starterAccounts.find((a) => a.id === 'acc-s1');
  const existingAccT1 = params.existingAccounts.find((a) => a.id === 'acc-t1');
  const existingAccS1 = params.existingAccounts.find((a) => a.id === 'acc-s1');

  const finalAccT1 =
    !replaceT1WithAhsan && existingAccT1 ? existingAccT1 : starterAccT1;
  const finalAccS1 =
    !replaceS1WithStarter && existingAccS1 ? existingAccS1 : starterAccS1;

  const finalAccounts: AcademyAccount[] = [
    ...(finalAccT1 ? [finalAccT1] : []),
    ...(finalAccS1 ? [finalAccS1] : []),
    ...keptNonStarterAccounts,
  ];

  // Accounts whose starter credentials are fresh and should be linked to Firebase Auth
  const accountsToProvision: AcademyAccount[] = [
    ...(replaceT1WithAhsan && starterAccT1 ? [starterAccT1] : []),
    ...(replaceS1WithStarter && starterAccS1 ? [starterAccS1] : []),
  ];

  // Collect keys that MUST NOT be deleted from login_lookup because a kept account uses them
  const protectedLookupKeys = new Set<string>();
  for (const acc of keptNonStarterAccounts) {
    if (acc.username) protectedLookupKeys.add(makeLoginLookupDocId(acc.username));
    if (acc.academyId) protectedLookupKeys.add(makeLoginLookupDocId(acc.academyId));
    if (acc.firebaseUid) protectedLookupKeys.add(makeLoginLookupDocId(`uid_${acc.firebaseUid}`));
  }
  if (!replaceT1WithAhsan && finalAccT1) {
    if (finalAccT1.username) protectedLookupKeys.add(makeLoginLookupDocId(finalAccT1.username));
    if (finalAccT1.academyId) protectedLookupKeys.add(makeLoginLookupDocId(finalAccT1.academyId));
    if (finalAccT1.firebaseUid) protectedLookupKeys.add(makeLoginLookupDocId(`uid_${finalAccT1.firebaseUid}`));
  }
  if (!replaceS1WithStarter && finalAccS1) {
    if (finalAccS1.username) protectedLookupKeys.add(makeLoginLookupDocId(finalAccS1.username));
    if (finalAccS1.academyId) protectedLookupKeys.add(makeLoginLookupDocId(finalAccS1.academyId));
    if (finalAccS1.firebaseUid) protectedLookupKeys.add(makeLoginLookupDocId(`uid_${finalAccS1.firebaseUid}`));
  }

  const deleteRefs: ReturnType<typeof doc>[] = [];
  for (const id of OLD_DEMO_ACCOUNT_IDS) {
    deleteRefs.push(doc(db, 'accounts', id, 'private', 'credentials'));
    deleteRefs.push(doc(db, 'accounts', id));
  }
  for (const id of OLD_DEMO_TEACHER_IDS) {
    deleteRefs.push(doc(db, 'teachers', id, 'private', 'contact'));
    deleteRefs.push(doc(db, 'teachers', id));
  }
  for (const id of OLD_DEMO_STUDENT_IDS) {
    deleteRefs.push(doc(db, 'students', id, 'private', 'contact'));
    deleteRefs.push(doc(db, 'students', id));
  }
  for (const id of OLD_DEMO_CLASS_IDS) {
    deleteRefs.push(doc(db, 'classes', id));
  }
  for (const id of OLD_DEMO_COURSE_IDS) {
    deleteRefs.push(doc(db, 'courses', id));
  }
  for (const id of OLD_DEMO_PROGRAM_IDS) {
    deleteRefs.push(doc(db, 'programs', id));
  }
  for (const id of OLD_DEMO_ASSIGNMENT_IDS) {
    deleteRefs.push(doc(db, 'assignments', id));
  }
  for (const id of OLD_DEMO_CERTIFICATE_IDS) {
    deleteRefs.push(doc(db, 'certificates', id));
  }
  for (const id of OLD_DEMO_ATTENDANCE_IDS) {
    deleteRefs.push(doc(db, 'attendance_records', id));
  }
  for (const id of OLD_DEMO_NOTIFICATION_IDS) {
    deleteRefs.push(doc(db, 'live_notifications', id));
  }
  for (const id of OLD_DEMO_INQUIRY_IDS) {
    deleteRefs.push(doc(db, 'inquiries', id));
  }

  const lookupKeysToDelete = new Set<string>();
  for (const ident of OLD_DEMO_LOGIN_IDENTIFIERS) {
    const lk = makeLoginLookupDocId(ident);
    if (!protectedLookupKeys.has(lk)) lookupKeysToDelete.add(lk);
  }
  for (const acc of params.existingAccounts) {
    const isDeletedDemoAccount = OLD_DEMO_ACCOUNT_IDS.has(acc.id);
    const isReplacedT1 = replaceT1WithAhsan && acc.id === 'acc-t1';
    const isReplacedS1 = replaceS1WithStarter && acc.id === 'acc-s1';
    if (isDeletedDemoAccount || isReplacedT1 || isReplacedS1) {
      if (acc.username) {
        const lk = makeLoginLookupDocId(acc.username);
        if (!protectedLookupKeys.has(lk)) lookupKeysToDelete.add(lk);
      }
      if (acc.academyId) {
        const lk = makeLoginLookupDocId(acc.academyId);
        if (!protectedLookupKeys.has(lk)) lookupKeysToDelete.add(lk);
      }
      if (acc.firebaseUid) {
        const lk = makeLoginLookupDocId(`uid_${acc.firebaseUid}`);
        if (!protectedLookupKeys.has(lk)) lookupKeysToDelete.add(lk);
      }
    }
  }
  lookupKeysToDelete.forEach((lk) => {
    deleteRefs.push(doc(db, 'login_lookup', lk));
  });

  await commitDeletesInChunks(deleteRefs);

  // Include preserved real students enrolled in c1 or assigned to t1 in starter class cl1
  const c1EnrolledNames = Array.from(
    new Set([
      fixedS1.name,
      ...fixedPreservedStudents
        .filter((s) => s.courses.includes(params.starterCourse.id) || (s.assignedTeacherIds || []).includes(finalT1.id))
        .map((s) => s.name),
    ])
  );
  const finalStarterClass: LiveClass = {
    ...params.starterClass,
    teacherId: finalT1.id,
    teacher: finalT1.name,
    students: c1EnrolledNames,
  };

  // Write clean starter docs sequentially to satisfy Firestore rules existence checks
  await saveTeacherToFirestore(finalT1, true);
  await saveStudentToFirestore(fixedS1);
  for (const st of studentsToSave) {
    await saveStudentToFirestore(st);
  }
  await saveCourseToFirestore(params.starterCourse);
  await saveLiveClassToFirestore(finalStarterClass);
  await saveProgramToFirestore(params.starterProgram);
  for (const acc of accountsToProvision) {
    await saveAccountToFirestore(acc, false, true);
  }

  const nextTeacherSeq = Math.max(2, extractMaxSeqByPrefix(finalAccounts, 'TCH') + 1);
  const nextStudentSeq = Math.max(2, extractMaxSeqByPrefix(finalAccounts, 'STU') + 1);

  return {
    accounts: finalAccounts,
    accountsToProvision,
    teachers: [finalT1, ...keptCustomTeachers],
    students: [fixedS1, ...fixedPreservedStudents],
    courses: [params.starterCourse, ...keptCustomCourses],
    classes: [finalStarterClass, ...keptCustomClasses],
    programs: [params.starterProgram, ...keptCustomPrograms],
    inquiries: keptInquiries,
    assignments: keptAssignments,
    certificates: keptCertificates,
    attendanceRecords: keptAttendance,
    liveNotifications: keptNotifications,
    nextTeacherSeq,
    nextStudentSeq,
    preservedStudentsCount: fixedPreservedStudents.length,
  };
}
