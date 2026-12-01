export type PortalMode = 'public' | 'admin' | 'teacher' | 'student' | 'classroom';
export type UserRole = 'admin' | 'teacher' | 'student';
export type LangCode = 'en' | 'ar' | 'ur';
export type ThemeMode = 'light' | 'dark';
export type ColorThemeId = 'camel' | 'teal-sand' | 'sand-sage' | 'graphite';

export interface RoleModuleAccess {
  classroom: boolean;
  courses: boolean;
  students: boolean;
  assignments: boolean;
  certificates: boolean;
  calendar: boolean;
  earnings: boolean;
  payments: boolean;
  messages: boolean;
  profileEdit: boolean;
}

export interface AuthUser {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  profileId?: string;
}

export interface HeroBannerConfig {
  imageUrl: string;
  title: string;
  subtitle: string;
}

export interface AcademicProgram {
  id: string;
  title: string;
  subtitle: string;
  duration: string;
  level: string;
  format: string;
  description: string;
  highlights: string[];
  courseIds: string[];
  featured: boolean;
  visible: boolean;
}

export interface SiteConfig {
  academyName: string;
  topBannerText: string;
  topBannerCta: string;
  badgeLine: string;
  pillars: { title: string; desc: string }[];
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  campusLocation: string;
  officeHours: string;
  aboutBadge: string;
  aboutHeadline: string;
  aboutBody: string;
  aboutVision: string;
  footerTagline: string;
  stats: { num: string; label: string }[];
}

export interface PublicInquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  programInterest?: string;
  message: string;
  date: string;
  status: 'New' | 'Replied';
}

export interface Teacher {
  id: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  initials: string;
  color: string;
  photoUrl?: string;
  title: string;
  bio: string;
  academic: string[];
  islamic: string[];
  exp: number;
  specs: string[];
  langs: string[];
  subjects: string[];
  rating: number;
  reviews: number;
  rate: number;
  students: number;
  classes: number;
  status: string;
  verified: boolean;
  avail: string[];
  tz: string;
  earned: number;
  pending: number;
  monthlyEarnings?: number;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  guardian: string;
  initials: string;
  color: string;
  lang: string;
  attendance: number;
  progress: number;
  status: string;
  payStatus: string;
  courses: string[];
  assignedTeacherIds?: string[];
  joined: string;
}

export interface CourseModule {
  title: string;
  lessons: string[];
}

export interface CourseBook {
  id: string;
  title: string;
  author?: string;
  teacherId: string;
  teacherName: string;
  schedule?: string;
}

export interface Course {
  id: string;
  title: string;
  category: string;
  teacherId: string;
  teacherName: string;
  level: string;
  classType: string;
  language: string;
  price: number;
  weeks: number;
  sessions: number;
  rating: number;
  students: number;
  featured: boolean;
  status: string;
  gradient: string;
  schedule: string;
  desc: string;
  objectives: string[];
  outcomes: string[];
  curriculum: CourseModule[];
  books: CourseBook[];
}

export interface LiveClass {
  id: string;
  title: string;
  courseId: string;
  course: string;
  bookTitle?: string;
  teacherId: string;
  teacher: string;
  students: string[];
  type: string;
  status: string;
  date: string;
  time: string;
  mins: number;
  rec: string;
  att: number;
  liveActivity?: string;
  startedMinsAgo?: number;
}

export interface Assignment {
  id: string;
  title: string;
  course: string;
  teacher: string;
  teacherId?: string;
  studentId?: string;
  studentName?: string;
  due: string;
  status: string;
  score: string;
  feedback: string;
  fileName?: string;
  fileUrl?: string;
  fileType?: string;
  studentNote?: string;
  submittedAt?: string;
}

export interface Payment {
  id: string;
  inv: string;
  student: string;
  course: string;
  amount: number;
  method: string;
  plan: string;
  status: string;
  date: string;
}

export interface Certificate {
  id: string;
  serial: string;
  student: string;
  course: string;
  teacher: string;
  date: string;
  grade: string;
  ijazah: string;
}

export interface ChatMessage {
  id: number;
  who: 'me' | 'them';
  text: string;
  time: string;
}

export interface ChatThread {
  id: string;
  name: string;
  role: string;
  unread: number;
  last: string;
  time: string;
  msgs: ChatMessage[];
}

export interface BlogPost {
  id: string;
  cat: string;
  title: string;
  author: string;
  date: string;
  read: string;
  body: string;
}

export interface ToastItem {
  id: number;
  msg: string;
}
