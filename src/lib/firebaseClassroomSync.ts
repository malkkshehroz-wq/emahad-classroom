import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AttendanceRecord,
  ClassroomNotification,
  LiveClass,
  UserRole,
} from '../types';
import { OperationType, auth, db, handleFirestoreError } from './firebase';

export interface CloudClassroomMessage {
  id: string;
  senderUid: string;
  sender: string;
  role: UserRole;
  scope: 'Group' | 'Private (Teacher)';
  text: string;
  time: string;
}

const inFlightClassWrites = new Map<string, Promise<void>>();

function sanitizeId(raw: string, fallbackPrefix: string): string {
  const cleaned = String(raw || '')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 120);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

function normalizeClassStatus(
  status: string
): 'Live' | 'Upcoming' | 'Completed' | 'Cancelled' {
  if (
    status === 'Live' ||
    status === 'Upcoming' ||
    status === 'Completed' ||
    status === 'Cancelled'
  ) {
    return status;
  }
  return 'Upcoming';
}

function buildLiveClassDoc(cls: LiveClass, teacherUid: string) {
  const payload: Record<string, unknown> = {
    title: (cls.title || 'Live Class Session').slice(0, 200),
    courseId: sanitizeId(cls.courseId || 'c1', 'c'),
    course: (cls.course || 'Academy Course').slice(0, 150),
    teacherId: sanitizeId(cls.teacherId || 't1', 't'),
    teacherUid: sanitizeId(teacherUid || 'admin', 'usr'),
    teacher: (cls.teacher || 'Faculty Scholar').slice(0, 120),
    students: (cls.students || [])
      .slice(0, 100)
      .map((s) => String(s).slice(0, 120)),
    type: (cls.type || 'Group').slice(0, 60),
    status: normalizeClassStatus(cls.status),
    date: (cls.date || new Date().toISOString().slice(0, 10)).slice(0, 40),
    time: (cls.time || '18:00').slice(0, 40),
    mins: Math.max(1, Math.min(600, Number(cls.mins || 60))),
    att: Math.max(0, Math.min(1000, Number(cls.att || 0))),
    updatedAt: serverTimestamp(),
  };

  if (cls.sessionCode) payload.sessionCode = String(cls.sessionCode).slice(0, 40);
  if (cls.bookTitle) payload.bookTitle = String(cls.bookTitle).slice(0, 200);
  if (cls.liveActivity) payload.liveActivity = String(cls.liveActivity).slice(0, 200);
  if (typeof cls.startedMinsAgo === 'number' && Number.isFinite(cls.startedMinsAgo)) {
    payload.startedMinsAgo = Math.max(0, Math.min(1440, cls.startedMinsAgo));
  }
  if (cls.startedAtIso) payload.startedAtIso = String(cls.startedAtIso).slice(0, 64);
  if (cls.endedAtIso) payload.endedAtIso = String(cls.endedAtIso).slice(0, 64);
  if (typeof cls.roomLocked === 'boolean') payload.roomLocked = cls.roomLocked;
  if (typeof cls.allowStudentMics === 'boolean') {
    payload.allowStudentMics = cls.allowStudentMics;
  }

  return payload;
}

function buildAttendanceDoc(
  rec: AttendanceRecord,
  ownerUid: string,
  includeCreatedAt: boolean
) {
  const payload: Record<string, unknown> = {
    ownerUid: sanitizeId(ownerUid || 'admin', 'usr'),
    sessionId: sanitizeId(rec.sessionId, 'cl'),
    courseId: sanitizeId(rec.courseId || 'c1', 'c'),
    courseTitle: (rec.courseTitle || 'Academy Course').slice(0, 200),
    teacherId: sanitizeId(rec.teacherId || 't1', 't'),
    teacherAcademyId: (rec.teacherAcademyId || 'TCH-0001').slice(0, 40),
    teacherName: (rec.teacherName || 'Faculty Scholar').slice(0, 120),
    studentId: sanitizeId(rec.studentId || 's1', 's'),
    studentAcademyId: (rec.studentAcademyId || 'STU-0001').slice(0, 40),
    studentName: (rec.studentName || 'Student').slice(0, 120),
    joinTime: (rec.joinTime || new Date().toISOString().slice(0, 19).replace('T', ' ')).slice(0, 40),
    durationLabel: (rec.durationLabel || 'In Class').slice(0, 60),
    status: rec.status === 'Completed' ? 'Completed' : 'In Class',
    updatedAt: serverTimestamp(),
  };

  if (rec.leaveTime) payload.leaveTime = String(rec.leaveTime).slice(0, 40);
  if (typeof rec.durationSeconds === 'number' && Number.isFinite(rec.durationSeconds)) {
    payload.durationSeconds = Math.max(0, Math.min(86400, rec.durationSeconds));
  }
  if (rec.mode === 'Video' || rec.mode === 'Audio-Only') {
    payload.mode = rec.mode;
  }
  if (includeCreatedAt) {
    payload.createdAt = serverTimestamp();
  }

  return payload;
}

function buildLiveNotificationDoc(notif: ClassroomNotification) {
  return {
    sessionId: sanitizeId(notif.sessionId, 'cl'),
    courseId: sanitizeId(notif.courseId || 'c1', 'c'),
    courseTitle: (notif.courseTitle || 'Academy Course').slice(0, 200),
    teacherId: sanitizeId(notif.teacherId || 't1', 't'),
    teacherName: (notif.teacherName || 'Faculty Scholar').slice(0, 120),
    startedAt: (notif.startedAt || 'Now').slice(0, 40),
    message: (notif.message || 'Live class started').slice(0, 400),
    updatedAt: serverTimestamp(),
  };
}

function parseLiveClass(id: string, data: Record<string, unknown>): LiveClass {
  return {
    id,
    sessionCode: typeof data.sessionCode === 'string' ? data.sessionCode : undefined,
    title: String(data.title || ''),
    courseId: String(data.courseId || 'c1'),
    course: String(data.course || ''),
    bookTitle: typeof data.bookTitle === 'string' ? data.bookTitle : undefined,
    teacherId: String(data.teacherId || 't1'),
    teacher: String(data.teacher || ''),
    students: Array.isArray(data.students) ? data.students.map((s) => String(s)) : [],
    type: String(data.type || 'Group'),
    status: normalizeClassStatus(String(data.status || 'Upcoming')),
    date: String(data.date || ''),
    time: String(data.time || ''),
    mins: Number(data.mins || 60),
    att: Number(data.att || 0),
    liveActivity: typeof data.liveActivity === 'string' ? data.liveActivity : undefined,
    startedMinsAgo: typeof data.startedMinsAgo === 'number' ? data.startedMinsAgo : undefined,
    startedAtIso: typeof data.startedAtIso === 'string' ? data.startedAtIso : undefined,
    endedAtIso: typeof data.endedAtIso === 'string' ? data.endedAtIso : undefined,
    roomLocked: typeof data.roomLocked === 'boolean' ? data.roomLocked : false,
    allowStudentMics: typeof data.allowStudentMics === 'boolean' ? data.allowStudentMics : true,
  };
}

export async function loadStep5ClassroomFromFirestore(isAdminUser: boolean): Promise<{
  classesEmpty: boolean;
  attendanceEmpty: boolean;
  notificationsEmpty: boolean;
  classes: LiveClass[];
  attendanceRecords: AttendanceRecord[];
  liveNotifications: ClassroomNotification[];
}> {
  const classesPath = 'classes';
  const attendancePath = 'attendance_records';
  const notificationsPath = 'live_notifications';

  let classes: LiveClass[] = [];
  let attendanceRecords: AttendanceRecord[] = [];
  let liveNotifications: ClassroomNotification[] = [];

  try {
    const clsQuery = isAdminUser
      ? collection(db, classesPath)
      : query(collection(db, classesPath), where('status', 'in', ['Live', 'Upcoming']));
    const clsSnap = await getDocs(clsQuery);
    classes = clsSnap.docs.map((d) => parseLiveClass(d.id, d.data() as Record<string, unknown>));
    classes.sort((a, b) => {
      if (a.status === 'Live' && b.status !== 'Live') return -1;
      if (b.status === 'Live' && a.status !== 'Live') return 1;
      return a.id.localeCompare(b.id);
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, classesPath);
  }

  if (isAdminUser || auth.currentUser?.emailVerified) {
    try {
      const attQuery = isAdminUser
        ? collection(db, attendancePath)
        : query(collection(db, attendancePath), where('ownerUid', '==', auth.currentUser!.uid));
      const attSnap = await getDocs(attQuery);
      attendanceRecords = attSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          sessionId: String(data.sessionId || ''),
          courseId: String(data.courseId || ''),
          courseTitle: String(data.courseTitle || ''),
          teacherId: String(data.teacherId || ''),
          teacherAcademyId: String(data.teacherAcademyId || ''),
          teacherName: String(data.teacherName || ''),
          studentId: String(data.studentId || ''),
          studentAcademyId: String(data.studentAcademyId || ''),
          studentName: String(data.studentName || ''),
          joinTime: String(data.joinTime || ''),
          leaveTime: typeof data.leaveTime === 'string' ? data.leaveTime : undefined,
          durationSeconds: typeof data.durationSeconds === 'number' ? data.durationSeconds : undefined,
          durationLabel: String(data.durationLabel || 'In Class'),
          status: data.status === 'Completed' ? 'Completed' : 'In Class',
          mode:
            data.mode === 'Video' || data.mode === 'Audio-Only'
              ? data.mode
              : undefined,
        };
      });
      attendanceRecords.sort((a, b) => b.joinTime.localeCompare(a.joinTime));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, attendancePath);
    }
  }

  try {
    const notifSnap = await getDocs(collection(db, notificationsPath));
    liveNotifications = notifSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        sessionId: String(data.sessionId || ''),
        courseId: String(data.courseId || ''),
        courseTitle: String(data.courseTitle || ''),
        teacherId: String(data.teacherId || ''),
        teacherName: String(data.teacherName || ''),
        startedAt: String(data.startedAt || ''),
        message: String(data.message || ''),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, notificationsPath);
  }

  return {
    classesEmpty: classes.length === 0,
    attendanceEmpty: attendanceRecords.length === 0,
    notificationsEmpty: liveNotifications.length === 0,
    classes,
    attendanceRecords,
    liveNotifications,
  };
}

export async function seedInitialStep5ToFirestore(
  classes: LiveClass[],
  attendanceRecords: AttendanceRecord[],
  liveNotifications: ClassroomNotification[],
  options: {
    seedClasses: boolean;
    seedAttendance: boolean;
    seedNotifications: boolean;
  }
): Promise<void> {
  const actorUid = auth.currentUser?.uid || 'admin';

  // Step 1: Commit classes first so exists(/classes/{sessionId}) passes for child attendance/notifications
  if (options.seedClasses && classes.length > 0) {
    const path = 'classes';
    try {
      const classBatch = writeBatch(db);
      for (const cls of classes) {
        const clsId = sanitizeId(cls.id, 'cl');
        classBatch.set(doc(db, 'classes', clsId), buildLiveClassDoc(cls, actorUid));
      }
      await classBatch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }

  if (options.seedAttendance || options.seedNotifications) {
    const path = options.seedAttendance ? 'attendance_records' : 'live_notifications';
    try {
      const childBatch = writeBatch(db);
      let hasOps = false;
      if (options.seedAttendance) {
        for (const rec of attendanceRecords) {
          const recId = sanitizeId(rec.id, 'att');
          childBatch.set(
            doc(db, 'attendance_records', recId),
            buildAttendanceDoc(rec, actorUid, true)
          );
          hasOps = true;
        }
      }
      if (options.seedNotifications) {
        for (const notif of liveNotifications) {
          const notifId = sanitizeId(notif.id, 'notif');
          childBatch.set(
            doc(db, 'live_notifications', notifId),
            buildLiveNotificationDoc(notif)
          );
          hasOps = true;
        }
      }
      if (hasOps) {
        await childBatch.commit();
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }
}

export async function saveLiveClassToFirestore(cls: LiveClass): Promise<void> {
  const clsId = sanitizeId(cls.id, 'cl');
  const path = `classes/${clsId}`;
  const actorUid = auth.currentUser?.uid;
  if (!actorUid) return;

  const writePromise = (async () => {
    try {
      const ref = doc(db, 'classes', clsId);
      const existing = await getDoc(ref);
      const existingTeacherUid = existing.exists()
        ? String(existing.data().teacherUid || actorUid)
        : actorUid;
      await setDoc(ref, buildLiveClassDoc(cls, existingTeacherUid));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    } finally {
      inFlightClassWrites.delete(clsId);
    }
  })();

  inFlightClassWrites.set(clsId, writePromise);
  await writePromise;
}

export async function saveAttendanceRecordToFirestore(
  rec: AttendanceRecord
): Promise<void> {
  const recId = sanitizeId(rec.id, 'att');
  const sessionId = sanitizeId(rec.sessionId, 'cl');
  const path = `attendance_records/${recId}`;
  const actorUid = auth.currentUser?.uid;
  if (!actorUid) return;

  const pendingClass = inFlightClassWrites.get(sessionId);
  if (pendingClass) {
    await pendingClass.catch(() => undefined);
  }

  try {
    const ref = doc(db, 'attendance_records', recId);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, buildAttendanceDoc(rec, actorUid, true));
      return;
    }
    const existingData = existing.data();
    await setDoc(ref, {
      ...buildAttendanceDoc(rec, String(existingData.ownerUid || actorUid), false),
      createdAt: existingData.createdAt,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveLiveNotificationToFirestore(
  notif: ClassroomNotification
): Promise<void> {
  const notifId = sanitizeId(notif.id, 'notif');
  const sessionId = sanitizeId(notif.sessionId, 'cl');
  const path = `live_notifications/${notifId}`;
  if (!auth.currentUser) return;

  const pendingClass = inFlightClassWrites.get(sessionId);
  if (pendingClass) {
    await pendingClass.catch(() => undefined);
  }

  try {
    await setDoc(doc(db, 'live_notifications', notifId), buildLiveNotificationDoc(notif));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteLiveNotificationFromFirestore(notifId: string): Promise<void> {
  const safeId = sanitizeId(notifId, 'notif');
  const path = `live_notifications/${safeId}`;
  if (!auth.currentUser) return;
  try {
    await deleteDoc(doc(db, 'live_notifications', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

function formatMessageTime(ts: unknown, fallbackLabel?: string): string {
  if (fallbackLabel) return fallbackLabel;
  if (ts instanceof Timestamp) {
    const d = ts.toDate();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
  return 'Now';
}

export function subscribeClassMessages(
  classId: string,
  isAdminUser: boolean,
  onMessages: (msgs: CloudClassroomMessage[]) => void
): () => void {
  const safeClassId = sanitizeId(classId, 'cl');
  const path = `classes/${safeClassId}/messages`;
  if (!auth.currentUser?.emailVerified) {
    return () => {};
  }

  const msgsRef = collection(db, 'classes', safeClassId, 'messages');
  const msgsQuery = isAdminUser
    ? query(msgsRef)
    : query(msgsRef, where('scope', '==', 'Group'));

  return onSnapshot(
    msgsQuery,
    (snapshot) => {
      const withSort = snapshot.docs.map((d) => {
        const data = d.data();
        const tsMs =
          data.createdAt instanceof Timestamp
            ? data.createdAt.toMillis()
            : Date.now();
        const msg: CloudClassroomMessage = {
          id: d.id,
          senderUid: String(data.senderUid || ''),
          sender: String(data.senderName || 'Participant'),
          role: (data.senderRole || 'student') as UserRole,
          scope: data.scope === 'Private (Teacher)' ? 'Private (Teacher)' : 'Group',
          text: String(data.text || ''),
          time: formatMessageTime(
            data.createdAt,
            typeof data.timeLabel === 'string' ? data.timeLabel : undefined
          ),
        };
        return { msg, tsMs };
      });
      withSort.sort((a, b) => a.tsMs - b.tsMs);
      onMessages(withSort.map((x) => x.msg));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function sendClassMessageToFirestore(
  classId: string,
  input: {
    senderName: string;
    senderRole: UserRole;
    scope: 'Group' | 'Private (Teacher)';
    text: string;
    timeLabel: string;
  }
): Promise<void> {
  const safeClassId = sanitizeId(classId, 'cl');
  const actorUid = auth.currentUser?.uid;
  if (!actorUid || !auth.currentUser?.emailVerified) return;

  const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `classes/${safeClassId}/messages/${msgId}`;

  const pendingClass = inFlightClassWrites.get(safeClassId);
  if (pendingClass) {
    await pendingClass.catch(() => undefined);
  }

  try {
    await setDoc(doc(db, 'classes', safeClassId, 'messages', msgId), {
      senderUid: sanitizeId(actorUid, 'usr'),
      senderName: (input.senderName || 'Participant').slice(0, 120),
      senderRole: input.senderRole,
      scope: input.scope === 'Private (Teacher)' ? 'Private (Teacher)' : 'Group',
      timeLabel: (input.timeLabel || 'Now').slice(0, 32),
      text: (input.text || '').trim().slice(0, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
