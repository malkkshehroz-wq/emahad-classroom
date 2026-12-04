import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { AcademicProgram, Course, CourseBook, CourseModule, PublicInquiry } from '../types';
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

function buildProgramDoc(p: AcademicProgram) {
  return {
    title: (p.title || 'Academic Program').slice(0, 150),
    subtitle: (p.subtitle || '').slice(0, 250),
    duration: (p.duration || '').slice(0, 80),
    level: (p.level || '').slice(0, 80),
    format: (p.format || '').slice(0, 100),
    description: (p.description || '').slice(0, 2000),
    highlights: (p.highlights || []).slice(0, 20).map((h) => String(h).slice(0, 250)),
    courseIds: (p.courseIds || []).slice(0, 30).map((cid) => sanitizeId(cid, 'c')),
    featured: Boolean(p.featured),
    visible: Boolean(p.visible),
    updatedAt: serverTimestamp(),
  };
}

function sanitizeCurriculum(modules: CourseModule[] | undefined): CourseModule[] {
  return (modules || []).slice(0, 20).map((m, idx) => ({
    title: (m.title || `Module ${idx + 1}`).slice(0, 200),
    lessons: (m.lessons || []).slice(0, 30).map((l) => String(l).slice(0, 250)),
  }));
}

function sanitizeBooks(books: CourseBook[] | undefined, fallbackTeacherId: string, fallbackTeacherName: string): CourseBook[] {
  return (books || []).slice(0, 30).map((b, idx) => {
    const cleanBook: CourseBook = {
      id: sanitizeId(b.id || `book-${idx + 1}`, 'book'),
      title: (b.title || `Course Book ${idx + 1}`).slice(0, 200),
      teacherId: sanitizeId(b.teacherId || fallbackTeacherId, 't1'),
      teacherName: (b.teacherName || fallbackTeacherName || 'Faculty Scholar').slice(0, 120),
    };
    if (b.author) cleanBook.author = String(b.author).slice(0, 150);
    if (b.schedule) cleanBook.schedule = String(b.schedule).slice(0, 120);
    return cleanBook;
  });
}

function normalizeCourseStatus(status: string): 'Published' | 'Pending Approval' | 'Draft' | 'Archived' {
  if (status === 'Pending Approval' || status === 'Draft' || status === 'Archived') {
    return status;
  }
  return 'Published';
}

function buildCourseDoc(c: Course) {
  const safeTeacherId = sanitizeId(c.teacherId || 't1', 't1');
  const safeTeacherName = (c.teacherName || 'Faculty Scholar').slice(0, 120);
  return {
    title: (c.title || 'Untitled Course').slice(0, 150),
    category: (c.category || 'General').slice(0, 80),
    teacherId: safeTeacherId,
    teacherName: safeTeacherName,
    level: (c.level || 'Beginner').slice(0, 60),
    classType: (c.classType || 'Group').slice(0, 60),
    language: (c.language || 'English').slice(0, 80),
    price: Math.max(0, Math.min(100000, Number(c.price || 0))),
    weeks: Math.max(0, Math.min(520, Number(c.weeks || 0))),
    sessions: Math.max(0, Math.min(2000, Number(c.sessions || 0))),
    students: Math.max(0, Math.min(100000, Number(c.students || 0))),
    status: normalizeCourseStatus(c.status),
    featured: Boolean(c.featured),
    gradient: (c.gradient || 'from-brand-700 to-brand-500').slice(0, 80),
    schedule: (c.schedule || 'Scheduled Weekly').slice(0, 200),
    desc: (c.desc || '').slice(0, 2000),
    objectives: (c.objectives || []).slice(0, 20).map((o) => String(o).slice(0, 300)),
    outcomes: (c.outcomes || []).slice(0, 20).map((o) => String(o).slice(0, 300)),
    curriculum: sanitizeCurriculum(c.curriculum),
    books: sanitizeBooks(c.books, safeTeacherId, safeTeacherName),
    updatedAt: serverTimestamp(),
  };
}

function buildInquiryDoc(inq: PublicInquiry, ownerUid: string, includeCreatedAt: boolean) {
  const payload: Record<string, unknown> = {
    ownerUid: sanitizeId(ownerUid, 'user'),
    name: (inq.name || 'Visitor').slice(0, 120),
    email: (inq.email || 'visitor@emahad.edu').slice(0, 200),
    message: (inq.message || 'Inquiry').slice(0, 2000),
    date: (inq.date || new Date().toISOString().slice(0, 10)).slice(0, 40),
    status: inq.status === 'Replied' ? 'Replied' : 'New',
  };
  if (inq.phone) payload.phone = String(inq.phone).slice(0, 40);
  if (inq.programInterest) payload.programInterest = String(inq.programInterest).slice(0, 150);
  if (includeCreatedAt) payload.createdAt = serverTimestamp();
  return payload;
}

export async function loadStep4CatalogFromFirestore(isAdminUser: boolean): Promise<{
  programsEmpty: boolean;
  coursesEmpty: boolean;
  inquiriesEmpty: boolean;
  programs: AcademicProgram[];
  courses: Course[];
  inquiries: PublicInquiry[];
}> {
  const programsPath = 'programs';
  const coursesPath = 'courses';
  const inquiriesPath = 'inquiries';

  let programs: AcademicProgram[] = [];
  let courses: Course[] = [];
  let inquiries: PublicInquiry[] = [];

  try {
    const pQuery = isAdminUser
      ? collection(db, programsPath)
      : query(collection(db, programsPath), where('visible', '==', true));
    const pSnap = await getDocs(pQuery);
    programs = pSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        subtitle: String(data.subtitle || ''),
        duration: String(data.duration || ''),
        level: String(data.level || ''),
        format: String(data.format || ''),
        description: String(data.description || ''),
        highlights: Array.isArray(data.highlights) ? data.highlights : [],
        courseIds: Array.isArray(data.courseIds) ? data.courseIds : [],
        featured: Boolean(data.featured),
        visible: Boolean(data.visible),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, programsPath);
  }

  try {
    const cQuery = isAdminUser
      ? collection(db, coursesPath)
      : query(collection(db, coursesPath), where('status', '==', 'Published'));
    const cSnap = await getDocs(cQuery);
    courses = cSnap.docs.map((d) => {
      const data = d.data();
      const courseObj: Course = {
        id: d.id,
        title: String(data.title || ''),
        category: String(data.category || ''),
        teacherId: String(data.teacherId || 't1'),
        teacherName: String(data.teacherName || ''),
        level: String(data.level || 'Beginner'),
        classType: String(data.classType || 'Group'),
        language: String(data.language || 'English'),
        price: Number(data.price || 0),
        weeks: Number(data.weeks || 12),
        sessions: Number(data.sessions || 24),
        rating: 0,
        students: Number(data.students || 0),
        featured: Boolean(data.featured),
        status: String(data.status || 'Published'),
        gradient: String(data.gradient || 'from-brand-700 to-brand-500'),
        schedule: String(data.schedule || ''),
        desc: String(data.desc || ''),
        objectives: Array.isArray(data.objectives) ? data.objectives : [],
        outcomes: Array.isArray(data.outcomes) ? data.outcomes : [],
        curriculum: Array.isArray(data.curriculum) ? data.curriculum : [],
        books: Array.isArray(data.books) ? data.books : [],
      };
      if (isAdminUser && 'rating' in data && auth.currentUser?.emailVerified) {
        void saveCourseToFirestore(courseObj);
      }
      return courseObj;
    });
    courses.sort((a, b) => {
      const aMatch = /^c(\d+)$/.exec(a.id);
      const bMatch = /^c(\d+)$/.exec(b.id);
      const aNum = aMatch ? Number(aMatch[1]) : 0;
      const bNum = bMatch ? Number(bMatch[1]) : 0;
      const aIsNew = aNum > 100000;
      const bIsNew = bNum > 100000;
      if (aIsNew && bIsNew) return bNum - aNum;
      if (aIsNew) return -1;
      if (bIsNew) return 1;
      if (aNum && bNum) return aNum - bNum;
      return a.id.localeCompare(b.id);
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, coursesPath);
  }

  if (isAdminUser || isFirebaseMemberAuthenticated()) {
    try {
      const iQuery = isAdminUser
        ? collection(db, inquiriesPath)
        : query(collection(db, inquiriesPath), where('ownerUid', '==', auth.currentUser!.uid));
      const iSnap = await getDocs(iQuery);
      inquiries = iSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          email: String(data.email || ''),
          phone: typeof data.phone === 'string' ? data.phone : undefined,
          programInterest: typeof data.programInterest === 'string' ? data.programInterest : undefined,
          message: String(data.message || ''),
          date: String(data.date || ''),
          status: data.status === 'Replied' ? 'Replied' : 'New',
        };
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, inquiriesPath);
    }
  }

  return {
    programsEmpty: programs.length === 0,
    coursesEmpty: courses.length === 0,
    inquiriesEmpty: inquiries.length === 0,
    programs,
    courses,
    inquiries,
  };
}

export async function seedInitialStep4ToFirestore(
  programs: AcademicProgram[],
  courses: Course[],
  inquiries: PublicInquiry[],
  options: { seedPrograms: boolean; seedCourses: boolean; seedInquiries: boolean }
): Promise<void> {
  const path = 'courses';
  const adminUid = auth.currentUser?.uid || 'admin';
  try {
    const batch = writeBatch(db);
    if (options.seedPrograms) {
      for (const prog of programs) {
        const progId = sanitizeId(prog.id, 'prog');
        batch.set(doc(db, 'programs', progId), buildProgramDoc(prog));
      }
    }
    if (options.seedCourses) {
      for (const course of courses) {
        const courseId = sanitizeId(course.id, 'c');
        batch.set(doc(db, 'courses', courseId), buildCourseDoc(course));
      }
    }
    if (options.seedInquiries) {
      for (const inq of inquiries) {
        const inqId = sanitizeId(inq.id, 'inq');
        batch.set(doc(db, 'inquiries', inqId), buildInquiryDoc(inq, adminUid, true));
      }
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveProgramToFirestore(program: AcademicProgram): Promise<void> {
  const progId = sanitizeId(program.id, 'prog');
  const path = `programs/${progId}`;
  try {
    await setDoc(doc(db, 'programs', progId), buildProgramDoc(program));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveCourseToFirestore(course: Course): Promise<void> {
  const courseId = sanitizeId(course.id, 'c');
  const path = `courses/${courseId}`;
  try {
    await setDoc(doc(db, 'courses', courseId), buildCourseDoc(course));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveInquiryToFirestore(inquiry: PublicInquiry): Promise<void> {
  const inqId = sanitizeId(inquiry.id, 'inq');
  const path = `inquiries/${inqId}`;
  const actorUid = auth.currentUser?.uid;
  if (!actorUid) return;
  try {
    const ref = doc(db, 'inquiries', inqId);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, buildInquiryDoc(inquiry, actorUid, true));
      return;
    }
    const existingData = existing.data();
    await setDoc(ref, {
      ...buildInquiryDoc(inquiry, String(existingData.ownerUid || actorUid), false),
      createdAt: existingData.createdAt,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
