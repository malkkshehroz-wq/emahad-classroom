export type PortalMode = 'public' | 'admin' | 'teacher' | 'student' | 'classroom';
export type AccountRole = 'super_admin' | 'admin' | 'manager' | 'teacher' | 'student';
export type UserRole = AccountRole;
export type AccountStatus = 'Active' | 'Pending Activation' | 'Suspended' | 'Deactivated' | 'Locked';
export type LangCode = 'en' | 'ar' | 'ur';
export type ThemeMode = 'light' | 'dark';
export type ColorThemeId = 'camel' | 'pewter-sand' | 'mauve-pearl' | 'oxford-brass';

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
  academyId: string;
  username: string;
  role: UserRole;
  name: string;
  email: string;
  virtualEmail?: string;
  mustChangePassword?: boolean;
  profileId?: string;
}

export interface AcademyAccount {
  id: string;
  firebaseUid?: string;
  academyId: string;
  username: string;
  virtualEmail?: string;
  cloudLoginEmail?: string;
  personalEmail?: string;
  role: AccountRole;
  name: string;
  phone?: string;
  profileId?: string;
  status: AccountStatus;
  mustChangePassword: boolean;
  passwordSalt: string;
  passwordHash: string;
  failedAttempts: number;
  lockedUntil?: string;
  lastLoginAt?: string;
  lastLoginIp?: string;
  createdAt: string;
  assignedCoursesCount?: number;
}

export type SecurityEventType =
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILED'
  | 'ACCOUNT_LOCKED'
  | 'PASSWORD_CHANGED'
  | 'PASSWORD_RESET'
  | 'TEMP_PASSWORD_ISSUED'
  | 'ACCOUNT_CREATED'
  | 'STATUS_CHANGED'
  | 'LOGOUT'
  | 'PERMISSION_UPDATED';

export interface LoginSecurityLog {
  id: string;
  academyId: string;
  username: string;
  actorName: string;
  role: AccountRole;
  eventType: SecurityEventType;
  status: 'Success' | 'Warning' | 'Blocked';
  detail: string;
  ipAddress: string;
  device: string;
  timestamp: string;
}

export interface IdentityGovernanceConfig {
  academyDomain: string;
  idPrefixes: Record<AccountRole, string>;
  idDigitPadding: number;
  nextSequenceByPrefix: Record<string, number>;
  maxLoginAttempts: number;
  lockoutMinutes: number;
  sessionTimeoutMinutes: number;
  allowStudentSelfEnrollment: boolean;
  requirePasswordChangeOnFirstLogin: boolean;
  autoGenerateVirtualEmail: boolean;
  minPasswordLength: number;
}

export interface IssuedCredentialSlip {
  academyId: string;
  username: string;
  temporaryPassword: string;
  virtualEmail?: string;
  name: string;
  role: AccountRole;
  mustChangePassword: boolean;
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
  requestType?: 'Enrollment' | 'Contact' | 'Trial';
  name: string;
  email: string;
  phone?: string;
  country?: string;
  city?: string;
  lang?: string;
  courseIds?: string[];
  courseTitles?: string[];
  programInterest?: string;
  message: string;
  date: string;
  status: 'New' | 'Approved' | 'Replied' | 'Declined';
  issuedAcademyId?: string;
  issuedStudentId?: string;
}

export interface Teacher {
  id: string;
  firebaseUid?: string;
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
  firebaseUid?: string;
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
  assignedTeacherUids?: string[];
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
  sessionCode?: string;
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
  att: number;
  liveActivity?: string;
  startedMinsAgo?: number;
  startedAtIso?: string;
  endedAtIso?: string;
  roomLocked?: boolean;
  allowStudentMics?: boolean;
  stageMode?: string;
  kitabIdx?: number;
  activePassage?: number;
  slideIdx?: number;
  studentDrawAllowed?: boolean;
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  courseId: string;
  courseTitle: string;
  teacherId: string;
  teacherAcademyId: string;
  teacherName: string;
  studentId: string;
  studentAcademyId: string;
  studentName: string;
  joinTime: string;
  leaveTime?: string;
  durationSeconds?: number;
  durationLabel: string;
  status: 'In Class' | 'Completed';
  mode?: 'Video' | 'Audio-Only';
}

export interface ClassroomNotification {
  id: string;
  sessionId: string;
  courseId: string;
  courseTitle: string;
  teacherId: string;
  teacherName: string;
  startedAt: string;
  message: string;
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
  studentId?: string;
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

export interface PortalMessage {
  id: string;
  participants: [string, string];
  senderUid: string;
  senderName: string;
  senderRole: UserRole;
  recipientUid: string;
  recipientName: string;
  text: string;
  timeLabel?: string;
  createdAtMs: number;
}

export interface RoomParticipant {
  uid: string;
  name: string;
  role: UserRole;
  mic: boolean;
  cam: boolean;
  audioOnly: boolean;
  hand: boolean;
}

export interface RoomSignal {
  id: string;
  fromUid: string;
  toUid: string;
  type: 'offer' | 'answer' | 'ice';
  payload: string;
}

export interface WhiteboardPageDoc {
  id: string;
  authorUid: string;
  pageIndex: number;
  dataUrl: string;
  bg: 'blank' | 'dots' | 'lined';
}

