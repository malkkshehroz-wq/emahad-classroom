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
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AttendanceRecord,
  ClassroomNotification,
  LiveClass,
  RoomParticipant,
  RoomSignal,
  UserRole,
  WhiteboardPageDoc,
} from '../types';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  isFirebaseMemberAuthenticated,
} from './firebase';

export interface CloudClassroomMessage {
  id: string;
  senderUid: string;
  sender: string;
  role: UserRole;
  scope: 'Group' | 'Private (Teacher)';
  text: string;
  time: string;
}

export interface SharedClassroomMaterialDoc {
  id: string;
  authorUid: string;
  channel: 'kitab' | 'slides' | 'file';
  title: string;
  kind: 'image' | 'pdf' | 'text' | 'other';
  pageIndex: number;
  totalPages: number;
  sizeLabel?: string;
  dataUrl?: string;
  textContent?: string;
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
  if (typeof cls.stageMode === 'string' && cls.stageMode.trim()) {
    payload.stageMode = cls.stageMode.trim().slice(0, 40);
  }
  if (typeof cls.kitabIdx === 'number' && Number.isFinite(cls.kitabIdx)) {
    payload.kitabIdx = Math.max(0, Math.min(5000, Math.floor(cls.kitabIdx)));
  }
  if (typeof cls.activePassage === 'number' && Number.isFinite(cls.activePassage)) {
    payload.activePassage = Math.max(0, Math.min(100, Math.floor(cls.activePassage)));
  }
  if (typeof cls.slideIdx === 'number' && Number.isFinite(cls.slideIdx)) {
    payload.slideIdx = Math.max(0, Math.min(5000, Math.floor(cls.slideIdx)));
  }
  if (typeof cls.studentDrawAllowed === 'boolean') {
    payload.studentDrawAllowed = cls.studentDrawAllowed;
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
    stageMode: typeof data.stageMode === 'string' ? data.stageMode : undefined,
    kitabIdx: typeof data.kitabIdx === 'number' ? data.kitabIdx : undefined,
    activePassage: typeof data.activePassage === 'number' ? data.activePassage : undefined,
    slideIdx: typeof data.slideIdx === 'number' ? data.slideIdx : undefined,
    studentDrawAllowed:
      typeof data.studentDrawAllowed === 'boolean' ? data.studentDrawAllowed : undefined,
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
    if (isAdminUser) {
      const clsSnap = await getDocs(collection(db, classesPath));
      classes = clsSnap.docs.map((d) =>
        parseLiveClass(d.id, d.data() as Record<string, unknown>)
      );
    } else {
      const liveUpcomingSnap = await getDocs(
        query(collection(db, classesPath), where('status', 'in', ['Live', 'Upcoming']))
      );
      const merged = new Map<string, LiveClass>();
      liveUpcomingSnap.docs.forEach((d) => {
        merged.set(d.id, parseLiveClass(d.id, d.data() as Record<string, unknown>));
      });
      if (isFirebaseMemberAuthenticated() && auth.currentUser?.uid) {
        const ownSnap = await getDocs(
          query(collection(db, classesPath), where('teacherUid', '==', auth.currentUser.uid))
        );
        ownSnap.docs.forEach((d) => {
          merged.set(d.id, parseLiveClass(d.id, d.data() as Record<string, unknown>));
        });
      }
      classes = Array.from(merged.values());
    }
    classes.sort((a, b) => {
      if (a.status === 'Live' && b.status !== 'Live') return -1;
      if (b.status === 'Live' && a.status !== 'Live') return 1;
      return a.id.localeCompare(b.id);
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, classesPath);
  }

  if (isAdminUser || isFirebaseMemberAuthenticated()) {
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
    teacherUidByTeacherId?: Record<string, string>;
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
        const resolvedTeacherUid =
          options.teacherUidByTeacherId?.[cls.teacherId] || actorUid;
        classBatch.set(
          doc(db, 'classes', clsId),
          buildLiveClassDoc(cls, resolvedTeacherUid)
        );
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

export async function saveLiveClassToFirestore(
  cls: LiveClass,
  preferredTeacherUid?: string
): Promise<void> {
  const clsId = sanitizeId(cls.id, 'cl');
  const path = `classes/${clsId}`;
  const actorUid = auth.currentUser?.uid;
  if (!actorUid) return;

  const writePromise = (async () => {
    try {
      const ref = doc(db, 'classes', clsId);
      const existing = await getDoc(ref);
      const existingTeacherUid = existing.exists()
        ? String(existing.data().teacherUid || preferredTeacherUid || actorUid)
        : preferredTeacherUid || actorUid;
      const finalTeacherUid =
        preferredTeacherUid && existingTeacherUid !== preferredTeacherUid
          ? preferredTeacherUid
          : existingTeacherUid;
      await setDoc(ref, buildLiveClassDoc(cls, finalTeacherUid));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    } finally {
      inFlightClassWrites.delete(clsId);
    }
  })();

  inFlightClassWrites.set(clsId, writePromise);
  await writePromise;
}

export async function ensureClassTeacherUidsInFirestore(
  teacherUidByTeacherId: Record<string, string>
): Promise<void> {
  if (!auth.currentUser || Object.keys(teacherUidByTeacherId).length === 0) return;
  try {
    const snap = await getDocs(collection(db, 'classes'));
    for (const d of snap.docs) {
      const data = d.data();
      const teacherId = String(data.teacherId || '');
      const targetUid = teacherUidByTeacherId[teacherId];
      if (targetUid && data.teacherUid !== targetUid) {
        await updateDoc(d.ref, {
          teacherUid: sanitizeId(targetUid, 'usr'),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (err) {
    console.warn('Class teacherUid sync skipped:', err);
  }
}

export async function joinClassRosterInFirestore(
  classId: string,
  studentName: string
): Promise<void> {
  const clsId = sanitizeId(classId, 'cl');
  const actorUid = auth.currentUser?.uid;
  if (!actorUid || !studentName.trim()) return;
  const ref = doc(db, 'classes', clsId);
  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) return;
    const data = existing.data();
    if (data.roomLocked === true || (data.status !== 'Live' && data.status !== 'Upcoming')) {
      return;
    }
    const curStudents = Array.isArray(data.students) ? data.students.map(String) : [];
    if (curStudents.includes(studentName)) return;
    const curAtt = typeof data.att === 'number' ? data.att : curStudents.length;
    await updateDoc(ref, {
      students: [...curStudents.slice(0, 99), studentName.slice(0, 120)],
      att: Math.min(1000, curAtt + 1),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `classes/${clsId}`);
  }
}

export async function updateLiveClassFieldsInFirestore(
  classId: string,
  patch: Partial<
    Pick<
      LiveClass,
      | 'allowStudentMics'
      | 'roomLocked'
      | 'liveActivity'
      | 'stageMode'
      | 'kitabIdx'
      | 'activePassage'
      | 'slideIdx'
      | 'studentDrawAllowed'
    >
  >
): Promise<void> {
  const clsId = sanitizeId(classId, 'cl');
  if (!auth.currentUser) return;
  const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (typeof patch.allowStudentMics === 'boolean') cleanPatch.allowStudentMics = patch.allowStudentMics;
  if (typeof patch.roomLocked === 'boolean') cleanPatch.roomLocked = patch.roomLocked;
  if (typeof patch.liveActivity === 'string') cleanPatch.liveActivity = patch.liveActivity.slice(0, 200);
  if (typeof patch.stageMode === 'string') cleanPatch.stageMode = patch.stageMode.slice(0, 40);
  if (typeof patch.kitabIdx === 'number' && Number.isFinite(patch.kitabIdx)) {
    cleanPatch.kitabIdx = Math.max(0, Math.min(5000, Math.floor(patch.kitabIdx)));
  }
  if (typeof patch.activePassage === 'number' && Number.isFinite(patch.activePassage)) {
    cleanPatch.activePassage = Math.max(0, Math.min(100, Math.floor(patch.activePassage)));
  }
  if (typeof patch.slideIdx === 'number' && Number.isFinite(patch.slideIdx)) {
    cleanPatch.slideIdx = Math.max(0, Math.min(5000, Math.floor(patch.slideIdx)));
  }
  if (typeof patch.studentDrawAllowed === 'boolean') cleanPatch.studentDrawAllowed = patch.studentDrawAllowed;
  try {
    await updateDoc(doc(db, 'classes', clsId), cleanPatch);
  } catch (err) {
    console.warn(`Live class sync skipped (classes/${clsId}):`, err);
  }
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

export function subscribeClassesRealtime(
  isAdminUser: boolean,
  onClasses: (items: LiveClass[]) => void
): () => void {
  const uid = auth.currentUser?.uid;
  if (!uid) return () => {};
  const colRef = collection(db, 'classes');

  if (isAdminUser) {
    return onSnapshot(
      colRef,
      (snap) => {
        const list = snap.docs.map((d) =>
          parseLiveClass(d.id, d.data() as Record<string, unknown>)
        );
        list.sort((a, b) => {
          if (a.status === 'Live' && b.status !== 'Live') return -1;
          if (b.status === 'Live' && a.status !== 'Live') return 1;
          return a.id.localeCompare(b.id);
        });
        onClasses(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'classes')
    );
  }

  const activeMap = new Map<string, LiveClass>();
  const ownMap = new Map<string, LiveClass>();
  const emitMerged = () => {
    const merged = new Map<string, LiveClass>([...activeMap, ...ownMap]);
    const list = Array.from(merged.values());
    list.sort((a, b) => {
      if (a.status === 'Live' && b.status !== 'Live') return -1;
      if (b.status === 'Live' && a.status !== 'Live') return 1;
      return a.id.localeCompare(b.id);
    });
    onClasses(list);
  };

  const unsubActive = onSnapshot(
    query(colRef, where('status', 'in', ['Live', 'Upcoming'])),
    (snap) => {
      activeMap.clear();
      snap.docs.forEach((d) =>
        activeMap.set(d.id, parseLiveClass(d.id, d.data() as Record<string, unknown>))
      );
      emitMerged();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'classes')
  );

  const unsubOwn = onSnapshot(
    query(colRef, where('teacherUid', '==', uid)),
    (snap) => {
      ownMap.clear();
      snap.docs.forEach((d) =>
        ownMap.set(d.id, parseLiveClass(d.id, d.data() as Record<string, unknown>))
      );
      emitMerged();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'classes')
  );

  return () => {
    unsubActive();
    unsubOwn();
  };
}

export function subscribeLiveNotificationsRealtime(
  onNotifications: (items: ClassroomNotification[]) => void
): () => void {
  if (!auth.currentUser) return () => {};
  return onSnapshot(
    collection(db, 'live_notifications'),
    (snap) => {
      const list = snap.docs.map((d) => {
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
      onNotifications(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'live_notifications')
  );
}

export function subscribeClassMessages(
  classId: string,
  isAdminUser: boolean,
  onMessages: (msgs: CloudClassroomMessage[]) => void
): () => void {
  const safeClassId = sanitizeId(classId, 'cl');
  const path = `classes/${safeClassId}/messages`;
  const currentUid = auth.currentUser?.uid;
  if (!currentUid || !isFirebaseMemberAuthenticated()) {
    return () => {};
  }

  const msgsRef = collection(db, 'classes', safeClassId, 'messages');

  const toMessageWithSort = (d: { id: string; data: () => Record<string, unknown> }) => {
    const data = d.data();
    const tsMs =
      data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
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
  };

  if (isAdminUser) {
    return onSnapshot(
      query(msgsRef),
      (snapshot) => {
        const list = snapshot.docs.map((d) => toMessageWithSort(d));
        list.sort((a, b) => a.tsMs - b.tsMs);
        onMessages(list.map((x) => x.msg));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  }

  const groupMap = new Map<string, { msg: CloudClassroomMessage; tsMs: number }>();
  const ownMap = new Map<string, { msg: CloudClassroomMessage; tsMs: number }>();
  const teacherMap = new Map<string, { msg: CloudClassroomMessage; tsMs: number }>();

  const emitMerged = () => {
    const merged = new Map<string, { msg: CloudClassroomMessage; tsMs: number }>([
      ...groupMap,
      ...ownMap,
      ...teacherMap,
    ]);
    const list = Array.from(merged.values());
    list.sort((a, b) => a.tsMs - b.tsMs);
    onMessages(list.map((x) => x.msg));
  };

  const unsubGroup = onSnapshot(
    query(msgsRef, where('scope', '==', 'Group')),
    (snap) => {
      groupMap.clear();
      snap.docs.forEach((d) => groupMap.set(d.id, toMessageWithSort(d)));
      emitMerged();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );

  const unsubOwn = onSnapshot(
    query(msgsRef, where('senderUid', '==', currentUid)),
    (snap) => {
      ownMap.clear();
      snap.docs.forEach((d) => ownMap.set(d.id, toMessageWithSort(d)));
      emitMerged();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );

  const unsubTeacher = onSnapshot(
    query(msgsRef, where('teacherUid', '==', currentUid)),
    (snap) => {
      teacherMap.clear();
      snap.docs.forEach((d) => teacherMap.set(d.id, toMessageWithSort(d)));
      emitMerged();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );

  return () => {
    unsubGroup();
    unsubOwn();
    unsubTeacher();
  };
}

export async function sendClassMessageToFirestore(
  classId: string,
  input: {
    senderName: string;
    senderRole: UserRole;
    scope: 'Group' | 'Private (Teacher)';
    text: string;
    timeLabel: string;
    teacherUid?: string;
  }
): Promise<void> {
  const safeClassId = sanitizeId(classId, 'cl');
  const actorUid = auth.currentUser?.uid;
  if (!actorUid || !isFirebaseMemberAuthenticated()) return;

  const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `classes/${safeClassId}/messages/${msgId}`;

  const pendingClass = inFlightClassWrites.get(safeClassId);
  if (pendingClass) {
    await pendingClass.catch(() => undefined);
  }

  try {
    await setDoc(doc(db, 'classes', safeClassId, 'messages', msgId), {
      senderUid: sanitizeId(actorUid, 'usr'),
      ...(input.teacherUid ? { teacherUid: sanitizeId(input.teacherUid, 'usr') } : {}),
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

export async function joinRoomPresence(
  classId: string,
  data: {
    name: string;
    role: UserRole;
    mic: boolean;
    cam: boolean;
    audioOnly: boolean;
    hand: boolean;
  }
): Promise<void> {
  const safeClassId = sanitizeId(classId, 'cl');
  const actorUid = auth.currentUser?.uid;
  if (!actorUid || !isFirebaseMemberAuthenticated()) return;
  const participantUid = sanitizeId(actorUid, 'usr');
  const ref = doc(db, 'classes', safeClassId, 'participants', participantUid);
  const path = `classes/${safeClassId}/participants/${participantUid}`;
  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        uid: participantUid,
        name: (data.name || 'Participant').slice(0, 120),
        role: data.role,
        mic: Boolean(data.mic),
        cam: Boolean(data.cam),
        audioOnly: Boolean(data.audioOnly),
        hand: Boolean(data.hand),
        joinedAt: serverTimestamp(),
        lastSeen: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: existing.data().uid || participantUid,
        name: (data.name || 'Participant').slice(0, 120),
        role: data.role,
        mic: Boolean(data.mic),
        cam: Boolean(data.cam),
        audioOnly: Boolean(data.audioOnly),
        hand: Boolean(data.hand),
        joinedAt: existing.data().joinedAt || serverTimestamp(),
        lastSeen: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateRoomParticipantSelf(
  classId: string,
  patch: Partial<Pick<RoomParticipant, 'mic' | 'cam' | 'audioOnly' | 'hand'>>
): Promise<void> {
  const safeClassId = sanitizeId(classId, 'cl');
  const actorUid = auth.currentUser?.uid;
  if (!actorUid || !isFirebaseMemberAuthenticated()) return;
  const participantUid = sanitizeId(actorUid, 'usr');
  try {
    await updateDoc(doc(db, 'classes', safeClassId, 'participants', participantUid), {
      ...patch,
      lastSeen: serverTimestamp(),
    });
  } catch {
    // Ignore if presence doc already removed on leave
  }
}

export async function updateRoomParticipantModeration(
  classId: string,
  targetUid: string,
  patch: Partial<Pick<RoomParticipant, 'mic' | 'hand'>>
): Promise<void> {
  const safeClassId = sanitizeId(classId, 'cl');
  const safeTarget = sanitizeId(targetUid, 'usr');
  if (!auth.currentUser || !isFirebaseMemberAuthenticated()) return;
  const clean: Record<string, unknown> = { lastSeen: serverTimestamp() };
  if (typeof patch.mic === 'boolean') clean.mic = patch.mic;
  if (typeof patch.hand === 'boolean') clean.hand = patch.hand;
  try {
    await updateDoc(
      doc(db, 'classes', safeClassId, 'participants', safeTarget),
      clean
    );
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `classes/${safeClassId}/participants/${safeTarget}`
    );
  }
}

export async function leaveRoomPresence(classId: string): Promise<void> {
  const safeClassId = sanitizeId(classId, 'cl');
  const actorUid = auth.currentUser?.uid;
  if (!actorUid) return;
  const participantUid = sanitizeId(actorUid, 'usr');
  try {
    await deleteDoc(doc(db, 'classes', safeClassId, 'participants', participantUid));
  } catch {
    // Ignore already deleted or signed out
  }
}

export function subscribeRoomParticipants(
  classId: string,
  onParticipants: (list: RoomParticipant[]) => void
): () => void {
  const safeClassId = sanitizeId(classId, 'cl');
  if (!isFirebaseMemberAuthenticated()) return () => {};
  const colRef = collection(db, 'classes', safeClassId, 'participants');
  return onSnapshot(
    colRef,
    (snap) => {
      const nowMs = Date.now();
      const list: RoomParticipant[] = snap.docs
        .filter((d) => {
          const data = d.data();
          if (data.lastSeen instanceof Timestamp) {
            return nowMs - data.lastSeen.toMillis() <= 65000;
          }
          return true;
        })
        .map((d) => {
          const data = d.data();
          return {
            uid: String(data.uid || d.id),
            name: String(data.name || 'Participant'),
            role: (data.role || 'student') as UserRole,
            mic: Boolean(data.mic),
            cam: Boolean(data.cam),
            audioOnly: Boolean(data.audioOnly),
            hand: Boolean(data.hand),
          };
        });
      list.sort((a, b) => {
        if (a.role === 'teacher' && b.role !== 'teacher') return -1;
        if (b.role === 'teacher' && a.role !== 'teacher') return 1;
        return a.uid.localeCompare(b.uid);
      });
      onParticipants(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, `classes/${safeClassId}/participants`);
    }
  );
}

export async function sendWebRTCSignal(
  classId: string,
  input: { toUid: string; type: 'offer' | 'answer' | 'ice'; payload: string }
): Promise<void> {
  const safeClassId = sanitizeId(classId, 'cl');
  const actorUid = auth.currentUser?.uid;
  if (!actorUid || !isFirebaseMemberAuthenticated()) return;
  const sigId = `sig-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `classes/${safeClassId}/signals/${sigId}`;
  try {
    await setDoc(doc(db, 'classes', safeClassId, 'signals', sigId), {
      fromUid: sanitizeId(actorUid, 'usr'),
      toUid: sanitizeId(input.toUid, 'usr'),
      type: input.type,
      payload: input.payload.slice(0, 20000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeIncomingWebRTCSignals(
  classId: string,
  myUid: string,
  onSignals: (signals: RoomSignal[]) => void
): () => void {
  const safeClassId = sanitizeId(classId, 'cl');
  const safeMyUid = sanitizeId(myUid, 'usr');
  if (!safeMyUid || !isFirebaseMemberAuthenticated()) return () => {};
  const q = query(
    collection(db, 'classes', safeClassId, 'signals'),
    where('toUid', '==', safeMyUid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: RoomSignal[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          fromUid: String(data.fromUid || ''),
          toUid: String(data.toUid || ''),
          type:
            data.type === 'offer' || data.type === 'answer' ? data.type : 'ice',
          payload: String(data.payload || ''),
        };
      });
      const typeRank = (tp: RoomSignal['type']) =>
        tp === 'offer' ? 0 : tp === 'answer' ? 1 : 2;
      list.sort((a, b) => {
        const ta = Number(a.id.split('-')[1] || 0);
        const tb = Number(b.id.split('-')[1] || 0);
        if (ta !== tb) return ta - tb;
        return typeRank(a.type) - typeRank(b.type);
      });
      if (list.length > 0) {
        onSignals(list);
      }
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, `classes/${safeClassId}/signals`);
    }
  );
}

export async function deleteWebRTCSignal(
  classId: string,
  signalId: string
): Promise<void> {
  const safeClassId = sanitizeId(classId, 'cl');
  const safeSignalId = sanitizeId(signalId, 'sig');
  try {
    await deleteDoc(doc(db, 'classes', safeClassId, 'signals', safeSignalId));
  } catch {
    // Ignore if already consumed
  }
}

export async function clearStaleWebRTCSignals(
  classId: string,
  myUid: string
): Promise<void> {
  const safeClassId = sanitizeId(classId, 'cl');
  const safeMyUid = sanitizeId(myUid, 'usr');
  if (!safeMyUid || !isFirebaseMemberAuthenticated()) return;
  try {
    const snap = await getDocs(
      query(
        collection(db, 'classes', safeClassId, 'signals'),
        where('toUid', '==', safeMyUid)
      )
    );
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch {
    // Ignore if signals empty or permission not applicable
  }
}

export async function saveWhiteboardPageToFirestore(
  classId: string,
  input: {
    pageIndex: number;
    dataUrl: string;
    bg: 'blank' | 'dots' | 'lined';
  }
): Promise<void> {
  const safeClassId = sanitizeId(classId, 'cl');
  const actorUid = auth.currentUser?.uid;
  if (!actorUid || !isFirebaseMemberAuthenticated()) return;
  const pageIdx = Math.max(0, Math.min(50, Math.floor(input.pageIndex)));
  const pageId = `page-${pageIdx}`;
  const path = `classes/${safeClassId}/whiteboard/${pageId}`;
  try {
    await setDoc(doc(db, 'classes', safeClassId, 'whiteboard', pageId), {
      authorUid: sanitizeId(actorUid, 'usr'),
      pageIndex: pageIdx,
      dataUrl: (input.dataUrl || '').slice(0, 600000),
      bg: input.bg === 'blank' || input.bg === 'lined' ? input.bg : 'dots',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeWhiteboardPages(
  classId: string,
  onPages: (pages: WhiteboardPageDoc[]) => void
): () => void {
  const safeClassId = sanitizeId(classId, 'cl');
  if (!isFirebaseMemberAuthenticated()) return () => {};
  return onSnapshot(
    collection(db, 'classes', safeClassId, 'whiteboard'),
    (snap) => {
      const list: WhiteboardPageDoc[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorUid: String(data.authorUid || ''),
          pageIndex: typeof data.pageIndex === 'number' ? data.pageIndex : 0,
          dataUrl: String(data.dataUrl || ''),
          bg:
            data.bg === 'blank' || data.bg === 'lined'
              ? data.bg
              : 'dots',
        };
      });
      list.sort((a, b) => a.pageIndex - b.pageIndex);
      onPages(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, `classes/${safeClassId}/whiteboard`);
    }
  );
}

export async function saveSharedMaterialToFirestore(
  classId: string,
  materialId: string,
  input: {
    channel: 'kitab' | 'slides' | 'file';
    title: string;
    kind: 'image' | 'pdf' | 'text' | 'other';
    pageIndex: number;
    totalPages: number;
    sizeLabel?: string;
    dataUrl?: string;
    textContent?: string;
  }
): Promise<boolean> {
  const safeClassId = sanitizeId(classId, 'cl');
  const safeMaterialId = sanitizeId(materialId, 'mat');
  const actorUid = auth.currentUser?.uid;
  if (!actorUid || !isFirebaseMemberAuthenticated()) return false;
  const path = `classes/${safeClassId}/shared_materials/${safeMaterialId}`;
  const payload: Record<string, unknown> = {
    authorUid: sanitizeId(actorUid, 'usr'),
    channel: input.channel,
    title: (input.title || 'Shared Material').slice(0, 200),
    kind: input.kind,
    pageIndex: Math.max(0, Math.min(5000, Math.floor(input.pageIndex))),
    totalPages: Math.max(1, Math.min(5000, Math.floor(input.totalPages))),
    updatedAt: serverTimestamp(),
  };
  if (input.sizeLabel) {
    payload.sizeLabel = String(input.sizeLabel).slice(0, 40);
  }
  if (input.dataUrl) {
    payload.dataUrl = String(input.dataUrl).slice(0, 650000);
  }
  if (typeof input.textContent === 'string' && input.textContent.length > 0) {
    payload.textContent = input.textContent.slice(0, 350000);
  }
  try {
    await setDoc(
      doc(db, 'classes', safeClassId, 'shared_materials', safeMaterialId),
      payload
    );
    return true;
  } catch (err) {
    console.warn(`Shared material write failed (${path}):`, err);
    return false;
  }
}

export async function deleteSharedMaterialFromFirestore(
  classId: string,
  materialId: string
): Promise<void> {
  const safeClassId = sanitizeId(classId, 'cl');
  const safeMaterialId = sanitizeId(materialId, 'mat');
  if (!auth.currentUser || !isFirebaseMemberAuthenticated()) return;
  try {
    await deleteDoc(
      doc(db, 'classes', safeClassId, 'shared_materials', safeMaterialId)
    );
  } catch {
    // Ignore if already removed
  }
}

export function subscribeSharedMaterials(
  classId: string,
  onMaterials: (items: SharedClassroomMaterialDoc[]) => void
): () => void {
  const safeClassId = sanitizeId(classId, 'cl');
  if (!isFirebaseMemberAuthenticated()) return () => {};
  return onSnapshot(
    collection(db, 'classes', safeClassId, 'shared_materials'),
    (snap) => {
      const list: SharedClassroomMaterialDoc[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorUid: String(data.authorUid || ''),
          channel:
            data.channel === 'kitab' || data.channel === 'slides'
              ? data.channel
              : 'file',
          title: String(data.title || 'Shared Material'),
          kind:
            data.kind === 'image' ||
            data.kind === 'pdf' ||
            data.kind === 'text'
              ? data.kind
              : 'other',
          pageIndex: typeof data.pageIndex === 'number' ? data.pageIndex : 0,
          totalPages: typeof data.totalPages === 'number' ? data.totalPages : 1,
          sizeLabel:
            typeof data.sizeLabel === 'string' ? data.sizeLabel : undefined,
          dataUrl: typeof data.dataUrl === 'string' ? data.dataUrl : undefined,
          textContent:
            typeof data.textContent === 'string' ? data.textContent : undefined,
        };
      });
      onMaterials(list);
    },
    (err) => {
      handleFirestoreError(
        err,
        OperationType.LIST,
        `classes/${safeClassId}/shared_materials`
      );
    }
  );
}


