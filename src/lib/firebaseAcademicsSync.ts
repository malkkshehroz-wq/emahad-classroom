import {
  collection,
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
import { Assignment, Certificate } from '../types';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  isFirebaseMemberAuthenticated,
} from './firebase';

function sanitizeId(raw: string, fallbackPrefix: string): string {
  const cleaned = String(raw || '')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 120);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

function normalizeAssignmentStatus(
  status: string
): 'Pending' | 'Submitted' | 'Graded' {
  if (status === 'Submitted' || status === 'Graded') return status;
  return 'Pending';
}

function buildAssignmentDoc(
  a: Assignment,
  teacherUid: string,
  studentUid: string
) {
  const payload: Record<string, unknown> = {
    title: (a.title || 'Course Assignment').slice(0, 200),
    course: (a.course || 'Islamic Studies').slice(0, 150),
    teacher: (a.teacher || 'eMahad Scholar').slice(0, 120),
    teacherUid: sanitizeId(teacherUid || 'admin', 'usr'),
    studentUid: sanitizeId(studentUid || 'admin', 'usr'),
    due: (a.due || 'Scheduled').slice(0, 40),
    status: normalizeAssignmentStatus(a.status),
    score: (a.score || '').slice(0, 40),
    feedback: (a.feedback || '').slice(0, 1500),
    updatedAt: serverTimestamp(),
  };

  if (a.teacherId) payload.teacherId = sanitizeId(a.teacherId, 't');
  if (a.studentId) payload.studentId = sanitizeId(a.studentId, 's');
  if (a.studentName) payload.studentName = String(a.studentName).slice(0, 120);
  if (a.fileName) payload.fileName = String(a.fileName).slice(0, 200);
  if (a.fileType) payload.fileType = String(a.fileType).slice(0, 100);
  if (a.fileUrl && a.fileUrl.length <= 500000) {
    payload.fileUrl = a.fileUrl;
  }
  if (a.studentNote) payload.studentNote = String(a.studentNote).slice(0, 1500);
  if (a.submittedAt) payload.submittedAt = String(a.submittedAt).slice(0, 40);

  return payload;
}

function buildCertificateDoc(cert: Certificate, studentUid: string) {
  const payload: Record<string, unknown> = {
    serial: (cert.serial || `DH-${Date.now()}`).slice(0, 80),
    studentUid: sanitizeId(studentUid || 'admin', 'usr'),
    student: (cert.student || 'Student').slice(0, 120),
    course: (cert.course || 'Academy Course').slice(0, 150),
    teacher: (cert.teacher || 'Faculty Scholar').slice(0, 120),
    date: (cert.date || new Date().toISOString().slice(0, 10)).slice(0, 40),
    grade: (cert.grade || 'Pass').slice(0, 80),
    ijazah: (cert.ijazah || 'Verified Academic Seal').slice(0, 120),
    updatedAt: serverTimestamp(),
  };
  if (cert.studentId) payload.studentId = sanitizeId(cert.studentId, 's');
  return payload;
}

function parseAssignment(id: string, data: Record<string, unknown>): Assignment {
  return {
    id,
    title: String(data.title || ''),
    course: String(data.course || ''),
    teacher: String(data.teacher || ''),
    teacherId: typeof data.teacherId === 'string' ? data.teacherId : undefined,
    studentId: typeof data.studentId === 'string' ? data.studentId : undefined,
    studentName: typeof data.studentName === 'string' ? data.studentName : undefined,
    due: String(data.due || ''),
    status: normalizeAssignmentStatus(String(data.status || 'Pending')),
    score: String(data.score || ''),
    feedback: String(data.feedback || ''),
    fileName: typeof data.fileName === 'string' ? data.fileName : undefined,
    fileUrl: typeof data.fileUrl === 'string' ? data.fileUrl : undefined,
    fileType: typeof data.fileType === 'string' ? data.fileType : undefined,
    studentNote: typeof data.studentNote === 'string' ? data.studentNote : undefined,
    submittedAt: typeof data.submittedAt === 'string' ? data.submittedAt : undefined,
  };
}

function parseCertificate(id: string, data: Record<string, unknown>): Certificate {
  return {
    id,
    serial: String(data.serial || ''),
    studentId: typeof data.studentId === 'string' ? data.studentId : undefined,
    student: String(data.student || ''),
    course: String(data.course || ''),
    teacher: String(data.teacher || ''),
    date: String(data.date || ''),
    grade: String(data.grade || ''),
    ijazah: String(data.ijazah || ''),
  };
}

export async function loadStep6AcademicsFromFirestore(isAdminUser: boolean): Promise<{
  assignmentsEmpty: boolean;
  certificatesEmpty: boolean;
  assignments: Assignment[];
  certificates: Certificate[];
}> {
  const assignmentsPath = 'assignments';
  const certificatesPath = 'certificates';
  let assignments: Assignment[] = [];
  let certificates: Certificate[] = [];

  if (!isAdminUser && !isFirebaseMemberAuthenticated()) {
    return {
      assignmentsEmpty: true,
      certificatesEmpty: true,
      assignments: [],
      certificates: [],
    };
  }

  try {
    if (isAdminUser) {
      const aSnap = await getDocs(collection(db, assignmentsPath));
      assignments = aSnap.docs.map((d) =>
        parseAssignment(d.id, d.data() as Record<string, unknown>)
      );
    } else {
      const uid = auth.currentUser!.uid;
      const [stuSnap, tchSnap] = await Promise.all([
        getDocs(query(collection(db, assignmentsPath), where('studentUid', '==', uid))),
        getDocs(query(collection(db, assignmentsPath), where('teacherUid', '==', uid))),
      ]);
      const merged = new Map<string, Assignment>();
      [...stuSnap.docs, ...tchSnap.docs].forEach((d) => {
        merged.set(d.id, parseAssignment(d.id, d.data() as Record<string, unknown>));
      });
      assignments = Array.from(merged.values());
    }
    assignments.sort((a, b) => a.id.localeCompare(b.id));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, assignmentsPath);
  }

  try {
    const cQuery = isAdminUser
      ? collection(db, certificatesPath)
      : query(
          collection(db, certificatesPath),
          where('studentUid', '==', auth.currentUser!.uid)
        );
    const cSnap = await getDocs(cQuery);
    certificates = cSnap.docs.map((d) =>
      parseCertificate(d.id, d.data() as Record<string, unknown>)
    );
    certificates.sort((a, b) => a.id.localeCompare(b.id));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, certificatesPath);
  }

  return {
    assignmentsEmpty: assignments.length === 0,
    certificatesEmpty: certificates.length === 0,
    assignments,
    certificates,
  };
}

export async function seedInitialStep6ToFirestore(
  assignments: Assignment[],
  certificates: Certificate[],
  options: { seedAssignments: boolean; seedCertificates: boolean }
): Promise<void> {
  const path = options.seedAssignments ? 'assignments' : 'certificates';
  const adminUid = auth.currentUser?.uid || 'admin';
  try {
    const batch = writeBatch(db);
    let hasOps = false;
    if (options.seedAssignments) {
      for (const a of assignments) {
        const aId = sanitizeId(a.id, 'a');
        batch.set(
          doc(db, 'assignments', aId),
          buildAssignmentDoc(a, adminUid, adminUid)
        );
        hasOps = true;
      }
    }
    if (options.seedCertificates) {
      for (const cert of certificates) {
        const certId = sanitizeId(cert.id, 'crt');
        batch.set(
          doc(db, 'certificates', certId),
          buildCertificateDoc(cert, adminUid)
        );
        hasOps = true;
      }
    }
    if (hasOps) {
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveAssignmentToFirestore(
  a: Assignment,
  uidOverrides?: { teacherUid?: string; studentUid?: string }
): Promise<void> {
  const aId = sanitizeId(a.id, 'a');
  const path = `assignments/${aId}`;
  const actorUid = auth.currentUser?.uid;
  if (!actorUid) return;

  try {
    const ref = doc(db, 'assignments', aId);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(
        ref,
        buildAssignmentDoc(
          a,
          uidOverrides?.teacherUid || actorUid,
          uidOverrides?.studentUid || actorUid
        )
      );
      return;
    }
    const existingData = existing.data();
    await setDoc(
      ref,
      buildAssignmentDoc(
        a,
        String(existingData.teacherUid || uidOverrides?.teacherUid || actorUid),
        String(existingData.studentUid || uidOverrides?.studentUid || actorUid)
      )
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveCertificateToFirestore(
  cert: Certificate,
  studentUidOverride?: string
): Promise<void> {
  const certId = sanitizeId(cert.id, 'crt');
  const path = `certificates/${certId}`;
  const actorUid = auth.currentUser?.uid;
  if (!actorUid) return;

  try {
    const ref = doc(db, 'certificates', certId);
    const existing = await getDoc(ref);
    const studentUid = existing.exists()
      ? String(existing.data().studentUid || studentUidOverride || actorUid)
      : studentUidOverride || actorUid;
    await setDoc(ref, buildCertificateDoc(cert, studentUid));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeAssignmentsRealtime(
  isAdminUser: boolean,
  onAssignments: (items: Assignment[]) => void
): () => void {
  const uid = auth.currentUser?.uid;
  if (!uid || (!isAdminUser && !isFirebaseMemberAuthenticated())) {
    return () => {};
  }
  const colRef = collection(db, 'assignments');
  if (isAdminUser) {
    return onSnapshot(
      colRef,
      (snap) => {
        const list = snap.docs.map((d) =>
          parseAssignment(d.id, d.data() as Record<string, unknown>)
        );
        list.sort((a, b) => a.id.localeCompare(b.id));
        onAssignments(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'assignments');
      }
    );
  }

  const byStudent = new Map<string, Assignment>();
  const byTeacher = new Map<string, Assignment>();
  const emitMerged = () => {
    const merged = new Map<string, Assignment>([...byStudent, ...byTeacher]);
    const list = Array.from(merged.values());
    list.sort((a, b) => a.id.localeCompare(b.id));
    onAssignments(list);
  };

  const unsubStu = onSnapshot(
    query(colRef, where('studentUid', '==', uid)),
    (snap) => {
      byStudent.clear();
      snap.docs.forEach((d) =>
        byStudent.set(d.id, parseAssignment(d.id, d.data() as Record<string, unknown>))
      );
      emitMerged();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'assignments')
  );

  const unsubTch = onSnapshot(
    query(colRef, where('teacherUid', '==', uid)),
    (snap) => {
      byTeacher.clear();
      snap.docs.forEach((d) =>
        byTeacher.set(d.id, parseAssignment(d.id, d.data() as Record<string, unknown>))
      );
      emitMerged();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'assignments')
  );

  return () => {
    unsubStu();
    unsubTch();
  };
}

