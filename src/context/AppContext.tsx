import React, { createContext, useContext } from 'react';
import { I18N } from '../data';
import {
  AcademicProgram,
  AcademyAccount,
  AccountRole,
  AccountStatus,
  Assignment,
  AttendanceRecord,
  AuthUser,
  BlogPost,
  Certificate,
  ChatThread,
  ClassroomNotification,
  ColorThemeId,
  Course,
  HeroBannerConfig,
  IdentityGovernanceConfig,
  IssuedCredentialSlip,
  LangCode,
  LiveClass,
  LoginSecurityLog,
  Payment,
  PortalMessage,
  PortalMode,
  PublicInquiry,
  RoleModuleAccess,
  SecurityEventType,
  SiteConfig,
  Student,
  Teacher,
  ThemeMode,
  UserRole,
} from '../types';

export interface AuthAttemptResult {
  ok: boolean;
  reason?: string;
  lockedMinutes?: number;
  remainingAttempts?: number;
  requiresPasswordChange?: boolean;
  account?: AcademyAccount;
}

export interface CreateAccountInput {
  role: AccountRole;
  name: string;
  phone?: string;
  personalEmail?: string;
  preferredUsername?: string;
  generateVirtualEmail?: boolean;
  mustChangePassword?: boolean;
  profileId?: string;
  status?: AccountStatus;
}

export interface AppContextValue {
  portal: PortalMode;
  setPortal: React.Dispatch<React.SetStateAction<PortalMode>>;
  currentUser: AuthUser | null;
  loginUser: (user: AuthUser, targetPortal?: PortalMode) => void;
  logoutUser: () => void;
  accounts: AcademyAccount[];
  setAccounts: React.Dispatch<React.SetStateAction<AcademyAccount[]>>;
  securityLogs: LoginSecurityLog[];
  setSecurityLogs: React.Dispatch<React.SetStateAction<LoginSecurityLog[]>>;
  identityConfig: IdentityGovernanceConfig;
  setIdentityConfig: React.Dispatch<React.SetStateAction<IdentityGovernanceConfig>>;
  pendingPasswordAccountId: string | null;
  setPendingPasswordAccountId: React.Dispatch<React.SetStateAction<string | null>>;
  issuedCredentialSlip: IssuedCredentialSlip | null;
  setIssuedCredentialSlip: React.Dispatch<React.SetStateAction<IssuedCredentialSlip | null>>;
  sessionExpiresAt: number | null;
  authenticateWithAcademyId: (identifier: string, password: string, rememberMe: boolean) => AuthAttemptResult;
  signInWithAcademyIdCloud: (identifier: string, password: string, rememberMe: boolean) => Promise<AuthAttemptResult>;
  completeForcedPasswordChange: (
    accountId: string,
    newPassword: string,
    currentPassword?: string
  ) => Promise<{ ok: boolean; error?: string; requiresRecentLogin?: boolean }>;
  changeOwnPassword: (accountId: string, currentPassword: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  createAcademyAccount: (input: CreateAccountInput) => { account: AcademyAccount; credentialSlip: IssuedCredentialSlip };
  resetAccountPassword: (accountId: string) => IssuedCredentialSlip | null;
  updateAccountStatus: (accountId: string, status: AccountStatus, detail?: string) => void;
  recordSecurityLog: (entry: Omit<LoginSecurityLog, 'id' | 'timestamp' | 'ipAddress' | 'device'>) => void;
  heroBanner: HeroBannerConfig;
  setHeroBanner: React.Dispatch<React.SetStateAction<HeroBannerConfig>>;
  siteConfig: SiteConfig;
  setSiteConfig: React.Dispatch<React.SetStateAction<SiteConfig>>;
  programs: AcademicProgram[];
  setPrograms: React.Dispatch<React.SetStateAction<AcademicProgram[]>>;
  inquiries: PublicInquiry[];
  setInquiries: React.Dispatch<React.SetStateAction<PublicInquiry[]>>;
  submitPublicInquiry: (inquiry: PublicInquiry) => Promise<boolean>;
  enrollDrawerOpen: boolean;
  setEnrollDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  enrollProgramId: string;
  setEnrollProgramId: React.Dispatch<React.SetStateAction<string>>;
  roleAccess: Record<'manager' | 'teacher' | 'student', RoleModuleAccess>;
  setRoleAccess: React.Dispatch<React.SetStateAction<Record<'manager' | 'teacher' | 'student', RoleModuleAccess>>>;
  userAccessOverrides: Record<string, Partial<RoleModuleAccess>>;
  setUserAccessOverrides: React.Dispatch<React.SetStateAction<Record<string, Partial<RoleModuleAccess>>>>;
  managerPortalEnabled: boolean;
  setManagerPortalEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  adminCloudUid: string | null;
  activeAdminEmail: string;
  transferAdminGmail: (newGmail: string) => Promise<{ ok: boolean; error?: string }>;
  getEffectiveAccess: (role: UserRole, profileId?: string) => RoleModuleAccess;
  route: string;
  navigate: (r: string) => void;
  lang: LangCode;
  setLang: React.Dispatch<React.SetStateAction<LangCode>>;
  t: (typeof I18N)['en'];
  theme: ThemeMode;
  setTheme: React.Dispatch<React.SetStateAction<ThemeMode>>;
  colorTheme: ColorThemeId;
  setColorTheme: React.Dispatch<React.SetStateAction<ColorThemeId>>;
  teachers: Teacher[];
  setTeachers: React.Dispatch<React.SetStateAction<Teacher[]>>;
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  courses: Course[];
  setCourses: React.Dispatch<React.SetStateAction<Course[]>>;
  classes: LiveClass[];
  setClasses: React.Dispatch<React.SetStateAction<LiveClass[]>>;
  attendanceRecords: AttendanceRecord[];
  setAttendanceRecords: React.Dispatch<React.SetStateAction<AttendanceRecord[]>>;
  liveNotifications: ClassroomNotification[];
  dismissLiveNotification: (notifId: string) => void;
  startLiveClassSession: (
    courseId: string,
    teacherId: string,
    bookTitle?: string,
    allowDuplicate?: boolean
  ) => { ok: boolean; session?: LiveClass; existingSession?: LiveClass; error?: string };
  joinLiveClassSession: (
    sessionId: string,
    options?: { audioOnly?: boolean; asObserver?: boolean }
  ) => { ok: boolean; error?: string };
  leaveLiveClassSession: (sessionId: string) => void;
  endLiveClassSession: (sessionId: string) => void;
  updateClassroomControls: (
    sessionId: string,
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
  ) => void;
  assignments: Assignment[];
  setAssignments: React.Dispatch<React.SetStateAction<Assignment[]>>;
  certificates: Certificate[];
  setCertificates: React.Dispatch<React.SetStateAction<Certificate[]>>;
  payments: Payment[];
  chats: ChatThread[];
  setChats: React.Dispatch<React.SetStateAction<ChatThread[]>>;
  portalMessages: PortalMessage[];
  sendPortalMessage: (input: {
    recipientUid: string;
    recipientName: string;
    text: string;
  }) => Promise<boolean>;
  blogs: BlogPost[];
  addToast: (msg: string) => void;
  selectedCourseId: string;
  setSelectedCourseId: React.Dispatch<React.SetStateAction<string>>;
  selectedTeacherId: string;
  setSelectedTeacherId: React.Dispatch<React.SetStateAction<string>>;
  activeClassId: string;
  setActiveClassId: React.Dispatch<React.SetStateAction<string>>;
  classroomReturnPortal: PortalMode;
  setClassroomReturnPortal: React.Dispatch<React.SetStateAction<PortalMode>>;
  enrolledIds: string[];
  toggleEnroll: (cid: string) => void;
  openTrialModal: (title: string) => void;
  firebaseUserEmail: string | null;
  firebaseAuthReady: boolean;
  connectGoogleCloudSync: (signIntoAdminOnMatch?: boolean) => Promise<void>;
  disconnectGoogleCloudSync: () => Promise<void>;
  saveCloudAcademyConfig: () => Promise<void>;
  loadCloudAcademyConfig: () => Promise<void>;
  syncAccountToCloud: (acc: AcademyAccount, isNew?: boolean) => void;
  syncStep2FromCloud: () => Promise<void>;
  provisionPresetAccountsToCloud: () => Promise<void>;
}

export type SecurityLogEvent = SecurityEventType;

export const AppCtx = createContext<AppContextValue | null>(null);

export const useApp = (): AppContextValue => {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error('useApp must be used inside AppCtx.Provider');
  return ctx;
};
