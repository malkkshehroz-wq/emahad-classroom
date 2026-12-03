import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { RoleModuleAccess, Student, Teacher } from '../types';
import { OperationType, auth, db, handleFirestoreError } from './firebase';

function buildTeacherPublic(t: Teacher, includeCreatedAt: boolean) {
  const payload: Record<string, unknown> = {
    ownerUid: t.id,
    name: t.name.slice(0, 120),
    country: (t.country || 'Online').slice(0, 80),
    city: (t.city || 'Global').slice(0, 80),
    initials: (t.initials || 'TR').slice(0, 8),
    color: (t.color || 'bg-brand-700').slice(0, 40),
    title: (t.title || 'Faculty Lecturer').slice(0, 140),
    bio: (t.bio || '').slice(0, 1500),
    academic: (t.academic || []).slice(0, 20),
    islamic: (t.islamic || []).slice(0, 20),
    exp: Math.max(0, Math.min(100, Number(t.exp || 0))),
    specs: (t.specs || []).slice(0, 20),
    langs: (t.langs || []).slice(0, 20),
    subjects: (t.subjects || []).slice(0, 20),
    rate: Math.max(0, Math.min(10000, Number(t.rate || 0))),
    status: t.status === 'Suspended' || t.status === 'Pending' ? t.status : 'Approved',
    verified: Boolean(t.verified),
    avail: (t.avail || []).slice(0, 20),
    tz: (t.tz || 'GMT+0').slice(0, 40),
    updatedAt: serverTimestamp(),
  };
  if (includeCreatedAt) payload.createdAt = serverTimestamp();
  if (t.photoUrl) payload.photoUrl = t.photoUrl.slice(0, 500);
  return payload;
}

function buildTeacherPrivate(t: Teacher) {
  return {
    ownerUid: t.id,
    email: (t.email || '').slice(0, 200),
    phone: (t.phone || '').slice(0, 40),
    updatedAt: serverTimestamp(),
  };
}

function buildStudentPublic(s: Student, includeCreatedAt: boolean) {
  const payload: Record<string, unknown> = {
    ownerUid: s.id,
    name: s.name.slice(0, 120),
    country: (s.country || 'International').slice(0, 80),
    city: (s.city || 'Online').slice(0, 80),
    initials: (s.initials || 'ST').slice(0, 8),
    color: (s.color || 'bg-brand-600').slice(0, 40),
    lang: (s.lang || 'en').slice(0, 10),
    status:
      s.status === 'Pending' || s.status === 'Suspended' || s.status === 'Deactivated'
        ? s.status
        : 'Active',
    courses: (s.courses || []).slice(0, 50),
    assignedTeacherIds: (s.assignedTeacherIds || []).slice(0, 30),
    joined: (s.joined || '2026-01-01').slice(0, 40),
    updatedAt: serverTimestamp(),
  };
  if (includeCreatedAt) payload.createdAt = serverTimestamp();
  return payload;
}

function buildStudentPrivate(s: Student) {
  return {
    ownerUid: s.id,
    email: (s.email || '').slice(0, 200),
    phone: (s.phone || '').slice(0, 40),
    guardian: (s.guardian || '').slice(0, 120),
    updatedAt: serverTimestamp(),
  };
}

type StoredModuleAccess = Omit<RoleModuleAccess, 'earnings' | 'payments'>;

function stripRemovedAccessFields(raw: Partial<RoleModuleAccess>): Partial<StoredModuleAccess> {
  const cleaned: Partial<StoredModuleAccess> = {};
  if (typeof raw.classroom === 'boolean') cleaned.classroom = raw.classroom;
  if (typeof raw.courses === 'boolean') cleaned.courses = raw.courses;
  if (typeof raw.students === 'boolean') cleaned.students = raw.students;
  if (typeof raw.assignments === 'boolean') cleaned.assignments = raw.assignments;
  if (typeof raw.certificates === 'boolean') cleaned.certificates = raw.certificates;
  if (typeof raw.calendar === 'boolean') cleaned.calendar = raw.calendar;
  if (typeof raw.messages === 'boolean') cleaned.messages = raw.messages;
  if (typeof raw.profileEdit === 'boolean') cleaned.profileEdit = raw.profileEdit;
  return cleaned;
}

function hydrateRoleAccessEntry(raw: Partial<RoleModuleAccess> | undefined): RoleModuleAccess {
  return {
    classroom: raw?.classroom ?? true,
    courses: raw?.courses ?? true,
    students: raw?.students ?? true,
    assignments: raw?.assignments ?? true,
    certificates: raw?.certificates ?? true,
    calendar: raw?.calendar ?? true,
    earnings: false,
    payments: false,
    messages: raw?.messages ?? true,
    profileEdit: raw?.profileEdit ?? true,
  };
}

function buildAccessControlPayload(
  roleAccess: Record<'manager' | 'teacher' | 'student', RoleModuleAccess>,
  userAccessOverrides: Record<string, Partial<RoleModuleAccess>>
) {
  const cleanRoleAccess = {
    manager: stripRemovedAccessFields(roleAccess.manager),
    teacher: stripRemovedAccessFields(roleAccess.teacher),
    student: stripRemovedAccessFields(roleAccess.student),
  };
  const cleanOverrides: Record<string, Partial<StoredModuleAccess>> = {};
  Object.entries(userAccessOverrides || {}).forEach(([uid, ov]) => {
    cleanOverrides[uid] = stripRemovedAccessFields(ov);
  });
  return {
    roleAccess: cleanRoleAccess,
    userAccessOverrides: cleanOverrides,
    updatedBy: auth.currentUser?.uid || 'admin',
    updatedAt: serverTimestamp(),
  };
}

export async function loadStep3ProfilesFromFirestore(): Promise<{
  empty: boolean;
  teachers: Teacher[];
  students: Student[];
  roleAccess?: Record<'manager' | 'teacher' | 'student', RoleModuleAccess>;
  userAccessOverrides?: Record<string, Partial<RoleModuleAccess>>;
}> {
  const teachersPath = 'teachers';
  try {
    const tSnap = await getDocs(collection(db, teachersPath));
    const sSnap = await getDocs(collection(db, 'students'));
    if (tSnap.empty && sSnap.empty) {
      return { empty: true, teachers: [], students: [] };
    }

    const teachers: Teacher[] = await Promise.all(
      tSnap.docs.map(async (d) => {
        const pub = d.data();
        let priv: Record<string, unknown> = {};
        try {
          const privSnap = await getDoc(doc(db, 'teachers', d.id, 'private', 'contact'));
          if (privSnap.exists()) priv = privSnap.data();
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `teachers/${d.id}/private/contact`);
        }
        const teacherObj: Teacher = {
          id: d.id,
          name: String(pub.name || ''),
          email: String(priv.email || ''),
          phone: String(priv.phone || ''),
          country: String(pub.country || 'Online'),
          city: String(pub.city || 'Global'),
          initials: String(pub.initials || 'TR'),
          color: String(pub.color || 'bg-brand-700'),
          photoUrl: typeof pub.photoUrl === 'string' ? pub.photoUrl : undefined,
          title: String(pub.title || ''),
          bio: String(pub.bio || ''),
          academic: Array.isArray(pub.academic) ? pub.academic : [],
          islamic: Array.isArray(pub.islamic) ? pub.islamic : [],
          exp: Number(pub.exp || 0),
          specs: Array.isArray(pub.specs) ? pub.specs : [],
          langs: Array.isArray(pub.langs) ? pub.langs : [],
          subjects: Array.isArray(pub.subjects) ? pub.subjects : [],
          rating: 0,
          reviews: 0,
          rate: Number(pub.rate || 0),
          students: 0,
          classes: 0,
          status: String(pub.status || 'Approved'),
          verified: Boolean(pub.verified),
          avail: Array.isArray(pub.avail) ? pub.avail : [],
          tz: String(pub.tz || 'GMT+0'),
          earned: 0,
          pending: 0,
        };
        const hasRemovedTeacherFields =
          'rating' in pub ||
          'reviews' in pub ||
          'students' in pub ||
          'classes' in pub ||
          'earned' in priv ||
          'pending' in priv ||
          'monthlyEarnings' in priv;
        if (hasRemovedTeacherFields && auth.currentUser?.emailVerified) {
          void saveTeacherToFirestore(teacherObj);
        }
        return teacherObj;
      })
    );

    const students: Student[] = await Promise.all(
      sSnap.docs.map(async (d) => {
        const pub = d.data();
        let priv: Record<string, unknown> = {};
        try {
          const privSnap = await getDoc(doc(db, 'students', d.id, 'private', 'contact'));
          if (privSnap.exists()) priv = privSnap.data();
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `students/${d.id}/private/contact`);
        }
        const studentObj: Student = {
          id: d.id,
          name: String(pub.name || ''),
          email: String(priv.email || ''),
          phone: String(priv.phone || ''),
          country: String(pub.country || ''),
          city: String(pub.city || ''),
          guardian: String(priv.guardian || ''),
          initials: String(pub.initials || 'ST'),
          color: String(pub.color || 'bg-brand-600'),
          lang: String(pub.lang || 'en'),
          attendance: 0,
          progress: 0,
          status: String(pub.status || 'Active'),
          payStatus: 'Up to Date',
          courses: Array.isArray(pub.courses) ? pub.courses : [],
          assignedTeacherIds: Array.isArray(pub.assignedTeacherIds)
            ? pub.assignedTeacherIds
            : undefined,
          joined: String(pub.joined || '2026-01-01'),
        };
        const hasRemovedStudentFields =
          'attendance' in pub || 'progress' in pub || 'payStatus' in pub;
        if (hasRemovedStudentFields && auth.currentUser?.emailVerified) {
          void saveStudentToFirestore(studentObj);
        }
        return studentObj;
      })
    );

    let roleAccess: Record<'manager' | 'teacher' | 'student', RoleModuleAccess> | undefined;
    let userAccessOverrides: Record<string, Partial<RoleModuleAccess>> | undefined;
    try {
      const acSnap = await getDoc(doc(db, 'access_control', 'rules'));
      if (acSnap.exists()) {
        const acData = acSnap.data();
        if (acData.roleAccess) {
          roleAccess = {
            manager: hydrateRoleAccessEntry(acData.roleAccess.manager),
            teacher: hydrateRoleAccessEntry(acData.roleAccess.teacher),
            student: hydrateRoleAccessEntry(acData.roleAccess.student),
          };
        }
        if (acData.userAccessOverrides) {
          const cleanedOv: Record<string, Partial<RoleModuleAccess>> = {};
          Object.entries(acData.userAccessOverrides as Record<string, Partial<RoleModuleAccess>>).forEach(
            ([uid, ov]) => {
              cleanedOv[uid] = stripRemovedAccessFields(ov);
            }
          );
          userAccessOverrides = cleanedOv;
        }
        const rawMgr = acData.roleAccess?.manager || {};
        const hasRemovedAccessFields =
          'earnings' in rawMgr || 'payments' in rawMgr;
        if (hasRemovedAccessFields && roleAccess && userAccessOverrides && auth.currentUser?.emailVerified) {
          void saveAccessControlToFirestore(roleAccess, userAccessOverrides);
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, 'access_control/rules');
    }

    return { empty: false, teachers, students, roleAccess, userAccessOverrides };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, teachersPath);
  }
}

export async function seedInitialStep3ToFirestore(
  teachers: Teacher[],
  students: Student[],
  roleAccess: Record<'manager' | 'teacher' | 'student', RoleModuleAccess>,
  userAccessOverrides: Record<string, Partial<RoleModuleAccess>>
): Promise<void> {
  const path = 'teachers';
  try {
    const batch = writeBatch(db);
    for (const tr of teachers) {
      batch.set(doc(db, 'teachers', tr.id), buildTeacherPublic(tr, true));
      batch.set(doc(db, 'teachers', tr.id, 'private', 'contact'), buildTeacherPrivate(tr));
    }
    for (const st of students) {
      batch.set(doc(db, 'students', st.id), buildStudentPublic(st, true));
      batch.set(doc(db, 'students', st.id, 'private', 'contact'), buildStudentPrivate(st));
    }
    batch.set(
      doc(db, 'access_control', 'rules'),
      buildAccessControlPayload(roleAccess, userAccessOverrides)
    );
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveTeacherToFirestore(teacher: Teacher): Promise<void> {
  const path = `teachers/${teacher.id}`;
  try {
    const ref = doc(db, 'teachers', teacher.id);
    const privRef = doc(db, 'teachers', teacher.id, 'private', 'contact');
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      const batch = writeBatch(db);
      batch.set(ref, buildTeacherPublic(teacher, true));
      batch.set(privRef, buildTeacherPrivate(teacher));
      await batch.commit();
      return;
    }
    await setDoc(ref, {
      ...buildTeacherPublic(teacher, false),
      createdAt: existing.data().createdAt,
    });
    await setDoc(privRef, buildTeacherPrivate(teacher));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveStudentToFirestore(student: Student): Promise<void> {
  const path = `students/${student.id}`;
  try {
    const ref = doc(db, 'students', student.id);
    const privRef = doc(db, 'students', student.id, 'private', 'contact');
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      const batch = writeBatch(db);
      batch.set(ref, buildStudentPublic(student, true));
      batch.set(privRef, buildStudentPrivate(student));
      await batch.commit();
      return;
    }
    await setDoc(ref, {
      ...buildStudentPublic(student, false),
      createdAt: existing.data().createdAt,
    });
    await setDoc(privRef, buildStudentPrivate(student));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveAccessControlToFirestore(
  roleAccess: Record<'manager' | 'teacher' | 'student', RoleModuleAccess>,
  userAccessOverrides: Record<string, Partial<RoleModuleAccess>>
): Promise<void> {
  const path = 'access_control/rules';
  try {
    await setDoc(
      doc(db, 'access_control', 'rules'),
      buildAccessControlPayload(roleAccess, userAccessOverrides)
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
