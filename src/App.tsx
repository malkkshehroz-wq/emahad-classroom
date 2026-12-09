import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCircle2, Clock, LogIn, LogOut, Menu, Moon, Sparkles, Sun, UserCheck, Video, X } from 'lucide-react';
import {
  buildInitialAccounts,
  buildVirtualAcademyEmail,
  formatAcademyId,
  generateSaltDemo,
  generateSecureTempPassword,
  getPresetInitialPassword,
  hashPasswordDemo,
  INITIAL_IDENTITY_CONFIG,
  INITIAL_SECURITY_LOGS,
  isAdminTierRole,
  ROLE_LABELS,
  suggestUniqueUsername,
  verifyPasswordDemo,
} from './authData';
import {
  DEFAULT_ADMIN_GMAIL,
  auth,
  fetchAcademyConfigFromFirestore,
  getConfiguredAdminGmail,
  isFirebaseAdminUser,
  isFirebaseMemberAuthenticated,
  provisionMemberFirebaseAuth,
  reauthenticateMemberWithPassword,
  saveAcademyConfigToFirestore,
  setConfiguredAdminGmail,
  signInWithEmailPasswordFirebase,
  signInWithGooglePopup,
  signOutFirebase,
  subscribeFirebaseAuth,
  updateCurrentUserFirebasePassword,
} from './lib/firebase';
import {
  loadOwnMemberAccountFromFirestore,
  loadStep2AuthStateFromFirestore,
  resolveAccountLoginEmail,
  resolveLoginLookupFromFirestore,
  saveAccountToFirestore,
  saveSecurityLogToFirestore,
  seedInitialStep2ToFirestore,
} from './lib/firebaseAuthSync';
import {
  loadStep3ProfilesFromFirestore,
  saveAccessControlToFirestore,
  saveStudentToFirestore,
  saveTeacherToFirestore,
  seedInitialStep3ToFirestore,
  subscribeAccessControlRealtime,
} from './lib/firebaseProfilesSync';
import {
  deleteInquiryFromFirestore,
  loadStep4CatalogFromFirestore,
  saveCourseToFirestore,
  saveInquiryToFirestore,
  saveProgramToFirestore,
  seedInitialStep4ToFirestore,
  submitPublicInquiryToFirestore,
  subscribeInquiriesRealtime,
} from './lib/firebaseCatalogSync';
import {
  deleteLiveNotificationFromFirestore,
  ensureClassTeacherUidsInFirestore,
  joinClassRosterInFirestore,
  loadStep5ClassroomFromFirestore,
  saveAttendanceRecordToFirestore,
  saveLiveClassToFirestore,
  saveLiveNotificationToFirestore,
  seedInitialStep5ToFirestore,
  subscribeClassesRealtime,
  subscribeLiveNotificationsRealtime,
  updateLiveClassFieldsInFirestore,
} from './lib/firebaseClassroomSync';
import {
  loadStep6AcademicsFromFirestore,
  saveAssignmentToFirestore,
  saveCertificateToFirestore,
  seedInitialStep6ToFirestore,
  subscribeAssignmentsRealtime,
} from './lib/firebaseAcademicsSync';
import {
  sendPortalMessageToFirestore,
  subscribePortalMessagesRealtime,
} from './lib/firebasePortalMessagesSync';
import {
  loadPublicSiteSettingsFromFirestore,
  savePublicSiteSettingsToFirestore,
} from './lib/firebaseSiteSync';
import {
  cleanupDemoSeedDataInFirestore,
  hasSeededDemoDataInCloud,
} from './lib/firebaseDemoCleanup';
import { AdminPanel } from './components/AdminPanel';
import { CredentialSlipModal, REMEMBERED_ID_KEY } from './components/AuthPortal';
import { PublicSite } from './components/PublicSite';
import { StudentPortal } from './components/StudentPortal';
import { TeacherPortal } from './components/TeacherPortal';
import { Badge, Btn, Logo, Modal } from './components/UI';
import { VirtualClassroom } from './components/VirtualClassroom';
import { AppCtx, AuthAttemptResult, CreateAccountInput } from './context/AppContext';
import {
  I18N,
  INITIAL_ASSIGNMENTS,
  INITIAL_ATTENDANCE_RECORDS,
  INITIAL_BLOGS,
  INITIAL_CERTIFICATES,
  INITIAL_CHATS,
  INITIAL_CLASSES,
  INITIAL_COURSES,
  INITIAL_INQUIRIES,
  INITIAL_LIVE_NOTIFICATIONS,
  INITIAL_PAYMENTS,
  INITIAL_PROGRAMS,
  INITIAL_SITE_CONFIG,
  INITIAL_STUDENTS,
  INITIAL_TEACHERS,
} from './data';
import {
  AcademicProgram,
  AcademyAccount,
  AccountStatus,
  Assignment,
  AttendanceRecord,
  AuthUser,
  Certificate,
  ClassroomNotification,
  ColorThemeId,
  Course,
  HeroBannerConfig,
  IdentityGovernanceConfig,
  IssuedCredentialSlip,
  LangCode,
  LiveClass,
  LoginSecurityLog,
  PortalMessage,
  PortalMode,
  PublicInquiry,
  RoleModuleAccess,
  SiteConfig,
  Student,
  Teacher,
  ThemeMode,
  ToastItem,
  UserRole,
} from './types';

const FULL_ACCESS: RoleModuleAccess = {
  classroom: true,
  courses: true,
  students: true,
  assignments: true,
  certificates: true,
  calendar: true,
  earnings: true,
  payments: true,
  messages: true,
  profileEdit: true,
};

export const HERO_BANNER_PRESETS = [
  {
    id: 'library',
    label: 'Classical Seminary Library',
    url: '/src/assets/images/hero_emahad_seminary_1796154652332.jpg',
  },
  {
    id: 'courtyard',
    label: 'Sandstone Campus Courtyard',
    url: '/src/assets/images/campus_courtyard_archive_1796154653492.jpg',
  },
];

const formatUtcTimestamp = (): string => {
  const d = new Date();
  return `${d.toISOString().slice(0, 10)} ${d.toISOString().slice(11, 19)} UTC`;
};

export default function App() {
  const [portal, setPortal] = useState<PortalMode>('public');
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [heroBanner, setHeroBanner] = useState<HeroBannerConfig>({
    imageUrl: '/src/assets/images/hero_emahad_seminary_1796154652332.jpg',
    title: '',
    subtitle: '',
  });
  const [roleAccess, setRoleAccess] = useState<Record<'manager' | 'teacher' | 'student', RoleModuleAccess>>({
    manager: { ...FULL_ACCESS },
    teacher: { ...FULL_ACCESS },
    student: { ...FULL_ACCESS },
  });
  const [userAccessOverrides, setUserAccessOverrides] = useState<Record<string, Partial<RoleModuleAccess>>>({});
  const [managerPortalEnabled, setManagerPortalEnabled] = useState<boolean>(true);
  const [adminCloudUid, setAdminCloudUid] = useState<string | null>(null);
  const [activeAdminEmail, setActiveAdminEmail] = useState<string>(DEFAULT_ADMIN_GMAIL);
  const [portalMessages, setPortalMessages] = useState<PortalMessage[]>([]);

  const [route, setRoute] = useState('/');
  const [lang, setLang] = useState<LangCode>('en');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [colorTheme, setColorTheme] = useState<ColorThemeId>(() => {
    try {
      const saved = localStorage.getItem('emahad_color_theme');
      if (saved === 'camel' || saved === 'pewter-sand' || saved === 'mauve-pearl' || saved === 'oxford-brass') {
        return saved;
      }
      return 'camel';
    } catch {
      return 'camel';
    }
  });
  const [teachers, setTeachers] = useState(INITIAL_TEACHERS);
  const [students, setStudents] = useState(INITIAL_STUDENTS);
  const [courses, setCourses] = useState(INITIAL_COURSES);
  const [classes, setClasses] = useState(INITIAL_CLASSES);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>(INITIAL_ATTENDANCE_RECORDS);
  const [liveNotifications, setLiveNotifications] = useState<ClassroomNotification[]>(INITIAL_LIVE_NOTIFICATIONS);
  const [programs, setPrograms] = useState(INITIAL_PROGRAMS);
  const [siteConfig, setSiteConfig] = useState(INITIAL_SITE_CONFIG);
  const [inquiries, setInquiries] = useState(INITIAL_INQUIRIES);
  const [enrollDrawerOpen, setEnrollDrawerOpen] = useState(false);
  const [enrollProgramId, setEnrollProgramId] = useState(INITIAL_PROGRAMS[0]?.id || 'prog-1');
  const [assignments, setAssignments] = useState(INITIAL_ASSIGNMENTS);
  const [certificates, setCertificates] = useState<Certificate[]>(INITIAL_CERTIFICATES);
  const [payments] = useState(INITIAL_PAYMENTS);
  const [chats, setChats] = useState(INITIAL_CHATS);
  const [selectedCourseId, setSelectedCourseId] = useState('c1');
  const [selectedTeacherId, setSelectedTeacherId] = useState('t1');
  const [activeClassId, setActiveClassId] = useState('cl1');
  const [classroomReturnPortal, setClassroomReturnPortal] = useState<PortalMode>('student');
  const [enrolledIds, setEnrolledIds] = useState(['c1']);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [trialModalTitle, setTrialModalTitle] = useState<string | null>(null);
  const [trialForm, setTrialForm] = useState({
    name: '',
    phone: '',
    email: '',
    courseId: INITIAL_COURSES[0]?.id || 'c1',
    scholarPref: 'Either Available Scholar',
  });

  // Academy ID & Identity Governance State
  const [identityConfig, setIdentityConfig] = useState<IdentityGovernanceConfig>(INITIAL_IDENTITY_CONFIG);
  const [accounts, setAccounts] = useState<AcademyAccount[]>(() => buildInitialAccounts(INITIAL_TEACHERS, INITIAL_STUDENTS));
  const [securityLogs, setSecurityLogs] = useState<LoginSecurityLog[]>(INITIAL_SECURITY_LOGS);
  const [pendingPasswordAccountId, setPendingPasswordAccountId] = useState<string | null>(null);
  const [issuedCredentialSlip, setIssuedCredentialSlip] = useState<IssuedCredentialSlip | null>(null);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null);
  const [firebaseUserEmail, setFirebaseUserEmail] = useState<string | null>(null);
  const [firebaseAuthReady, setFirebaseAuthReady] = useState(false);

  const t = I18N[lang];

  const accountsRef = useRef<AcademyAccount[]>(accounts);
  const identityConfigRef = useRef<IdentityGovernanceConfig>(identityConfig);
  const currentUserRef = useRef<AuthUser | null>(currentUser);
  const signingInRef = useRef(false);
  const presetAutoSyncRunningRef = useRef(false);
  const lastVerifiedTempPasswordRef = useRef<string | null>(null);
  const teachersRef = useRef<Teacher[]>(teachers);
  const studentsRef = useRef<Student[]>(students);
  const programsRef = useRef<AcademicProgram[]>(programs);
  const coursesRef = useRef<Course[]>(courses);
  const inquiriesRef = useRef<PublicInquiry[]>(inquiries);
  const classesRef = useRef<LiveClass[]>(classes);
  const attendanceRecordsRef = useRef<AttendanceRecord[]>(attendanceRecords);
  const liveNotificationsRef = useRef<ClassroomNotification[]>(liveNotifications);
  const assignmentsRef = useRef<Assignment[]>(assignments);
  const certificatesRef = useRef<Certificate[]>(certificates);
  const siteConfigRef = useRef<SiteConfig>(siteConfig);
  const heroBannerRef = useRef<HeroBannerConfig>(heroBanner);
  const colorThemeRef = useRef<ColorThemeId>(colorTheme);
  const siteSyncTimerRef = useRef<number | null>(null);
  const roleAccessRef = useRef<Record<'manager' | 'teacher' | 'student', RoleModuleAccess>>(roleAccess);
  const userAccessOverridesRef = useRef<Record<string, Partial<RoleModuleAccess>>>(userAccessOverrides);
  const managerPortalEnabledRef = useRef<boolean>(managerPortalEnabled);

  accountsRef.current = accounts;
  identityConfigRef.current = identityConfig;
  currentUserRef.current = currentUser;
  teachersRef.current = teachers;
  studentsRef.current = students;
  programsRef.current = programs;
  coursesRef.current = courses;
  inquiriesRef.current = inquiries;
  classesRef.current = classes;
  attendanceRecordsRef.current = attendanceRecords;
  liveNotificationsRef.current = liveNotifications;
  assignmentsRef.current = assignments;
  certificatesRef.current = certificates;
  siteConfigRef.current = siteConfig;
  heroBannerRef.current = heroBanner;
  colorThemeRef.current = colorTheme;
  roleAccessRef.current = roleAccess;
  userAccessOverridesRef.current = userAccessOverrides;
  managerPortalEnabledRef.current = managerPortalEnabled;

  const isCloudAdminActive = (): boolean => isFirebaseAdminUser();
  const isCloudMemberActive = (): boolean => isFirebaseMemberAuthenticated();

  const setTeachersSynced: React.Dispatch<React.SetStateAction<Teacher[]>> = (action) => {
    const prev = teachersRef.current;
    const next = typeof action === 'function' ? action(prev) : action;
    teachersRef.current = next;
    setTeachers(next);
    if (isCloudAdminActive()) {
      const prevMap = new Map(prev.map((x) => [x.id, x]));
      next.forEach((item) => {
        if (prevMap.get(item.id) !== item) {
          void saveTeacherToFirestore(item, true);
        }
      });
    } else if (isCloudMemberActive() && auth.currentUser) {
      const uid = auth.currentUser.uid;
      const myProfileId = currentUserRef.current?.profileId;
      const prevMap = new Map(prev.map((x) => [x.id, x]));
      next.forEach((item) => {
        if (
          prevMap.get(item.id) !== item &&
          (item.firebaseUid === uid || (myProfileId && item.id === myProfileId))
        ) {
          void saveTeacherToFirestore(item, false);
        }
      });
    }
  };

  const attachAssignedTeacherUids = (s: Student): Student => {
    const enrolledCourses = coursesRef.current.filter((c) => s.courses.includes(c.id));
    const teacherIds = new Set<string>([
      ...(s.assignedTeacherIds || []),
      ...enrolledCourses.map((c) => c.teacherId),
      ...enrolledCourses.flatMap((c) => (c.books || []).map((b) => b.teacherId)),
    ]);
    const assignedTeacherUids = Array.from(
      new Set(
        teachersRef.current
          .filter((tr) => teacherIds.has(tr.id) && tr.firebaseUid)
          .map((tr) => tr.firebaseUid as string)
      )
    );
    return { ...s, assignedTeacherUids };
  };

  const setStudentsSynced: React.Dispatch<React.SetStateAction<Student[]>> = (action) => {
    const prev = studentsRef.current;
    const rawNext = typeof action === 'function' ? action(prev) : action;
    const next = rawNext.map((st) => attachAssignedTeacherUids(st));
    studentsRef.current = next;
    setStudents(next);
    if (isCloudAdminActive()) {
      const prevMap = new Map(prev.map((x) => [x.id, x]));
      next.forEach((item) => {
        if (prevMap.get(item.id) !== item) {
          void saveStudentToFirestore(item);
        }
      });
    } else if (isCloudMemberActive() && auth.currentUser) {
      const uid = auth.currentUser.uid;
      const myProfileId = currentUserRef.current?.profileId;
      const prevMap = new Map(prev.map((x) => [x.id, x]));
      next.forEach((item) => {
        if (
          prevMap.get(item.id) !== item &&
          (item.firebaseUid === uid || (myProfileId && item.id === myProfileId))
        ) {
          void saveStudentToFirestore(item);
        }
      });
    }
  };

  const setRoleAccessSynced: React.Dispatch<
    React.SetStateAction<Record<'manager' | 'teacher' | 'student', RoleModuleAccess>>
  > = (action) => {
    const prev = roleAccessRef.current;
    const next = typeof action === 'function' ? action(prev) : action;
    roleAccessRef.current = next;
    setRoleAccess(next);
    if (isCloudAdminActive()) {
      void saveAccessControlToFirestore(
        next,
        userAccessOverridesRef.current,
        managerPortalEnabledRef.current
      );
    }
  };

  const setUserAccessOverridesSynced: React.Dispatch<
    React.SetStateAction<Record<string, Partial<RoleModuleAccess>>>
  > = (action) => {
    const prev = userAccessOverridesRef.current;
    const next = typeof action === 'function' ? action(prev) : action;
    userAccessOverridesRef.current = next;
    setUserAccessOverrides(next);
    if (isCloudAdminActive()) {
      void saveAccessControlToFirestore(
        roleAccessRef.current,
        next,
        managerPortalEnabledRef.current
      );
    }
  };

  const setManagerPortalEnabledSynced: React.Dispatch<React.SetStateAction<boolean>> = (action) => {
    const prev = managerPortalEnabledRef.current;
    const next = typeof action === 'function' ? action(prev) : action;
    managerPortalEnabledRef.current = next;
    setManagerPortalEnabled(next);
    if (isCloudAdminActive()) {
      void saveAccessControlToFirestore(
        roleAccessRef.current,
        userAccessOverridesRef.current,
        next
      );
    }
  };

  const setProgramsSynced: React.Dispatch<React.SetStateAction<AcademicProgram[]>> = (action) => {
    const prev = programsRef.current;
    const next = typeof action === 'function' ? action(prev) : action;
    programsRef.current = next;
    setPrograms(next);
    if (isCloudAdminActive()) {
      const prevMap = new Map(prev.map((x) => [x.id, x]));
      next.forEach((item) => {
        if (prevMap.get(item.id) !== item) {
          void saveProgramToFirestore(item);
        }
      });
    }
  };

  const setCoursesSynced: React.Dispatch<React.SetStateAction<Course[]>> = (action) => {
    const prev = coursesRef.current;
    const next = typeof action === 'function' ? action(prev) : action;
    coursesRef.current = next;
    setCourses(next);
    if (isCloudAdminActive()) {
      const prevMap = new Map(prev.map((x) => [x.id, x]));
      next.forEach((item) => {
        if (prevMap.get(item.id) !== item) {
          void saveCourseToFirestore(item);
        }
      });
    }
  };

  const setInquiriesSynced: React.Dispatch<React.SetStateAction<PublicInquiry[]>> = (action) => {
    const prev = inquiriesRef.current;
    const next = typeof action === 'function' ? action(prev) : action;
    inquiriesRef.current = next;
    setInquiries(next);
    const prevMap = new Map(prev.map((x) => [x.id, x]));
    const nextMap = new Map(next.map((x) => [x.id, x]));
    if (isCloudAdminActive()) {
      next.forEach((item) => {
        if (prevMap.get(item.id) !== item) {
          void saveInquiryToFirestore(item);
        }
      });
      prev.forEach((item) => {
        if (!nextMap.has(item.id)) {
          void deleteInquiryFromFirestore(item.id);
        }
      });
    } else if (isCloudMemberActive()) {
      next.forEach((item) => {
        if (!prevMap.has(item.id)) {
          void submitPublicInquiryToFirestore(item).catch(() => undefined);
        }
      });
    }
  };

  const submitPublicInquiry = async (inquiry: PublicInquiry): Promise<boolean> => {
    const next = [inquiry, ...inquiriesRef.current.filter((x) => x.id !== inquiry.id)];
    inquiriesRef.current = next;
    setInquiries(next);
    try {
      await submitPublicInquiryToFirestore(inquiry);
      return true;
    } catch {
      return false;
    }
  };

  const setClassesSynced: React.Dispatch<React.SetStateAction<LiveClass[]>> = (action) => {
    const prev = classesRef.current;
    const next = typeof action === 'function' ? action(prev) : action;
    classesRef.current = next;
    setClasses(next);
    if (isCloudAdminActive() || isCloudMemberActive()) {
      const prevMap = new Map(prev.map((x) => [x.id, x]));
      const adminActive = isCloudAdminActive();
      const uid = auth.currentUser?.uid;
      const role = currentUserRef.current?.role;
      next.forEach((item) => {
        if (prevMap.get(item.id) !== item) {
          const teacherUid = teachersRef.current.find((tr) => tr.id === item.teacherId)?.firebaseUid;
          if (adminActive) {
            void saveLiveClassToFirestore(item, teacherUid);
          } else if (
            role === 'teacher' &&
            (teacherUid === uid || item.teacherId === currentUserRef.current?.profileId)
          ) {
            void saveLiveClassToFirestore(item, uid);
          } else if (
            role === 'student' &&
            (item.status === 'Live' || item.status === 'Upcoming')
          ) {
            const oldStudents = prevMap.get(item.id)?.students || [];
            const addedNames = item.students.filter((nm) => !oldStudents.includes(nm));
            if (addedNames.length > 0) {
              void joinClassRosterInFirestore(item.id, addedNames[addedNames.length - 1]);
            }
          }
        }
      });
    }
  };

  const setAttendanceRecordsSynced: React.Dispatch<React.SetStateAction<AttendanceRecord[]>> = (action) => {
    const prev = attendanceRecordsRef.current;
    const next = typeof action === 'function' ? action(prev) : action;
    attendanceRecordsRef.current = next;
    setAttendanceRecords(next);
    if (isCloudAdminActive() || (isCloudMemberActive() && currentUserRef.current?.role === 'student')) {
      const prevMap = new Map(prev.map((x) => [x.id, x]));
      next.forEach((item) => {
        if (prevMap.get(item.id) !== item) {
          void saveAttendanceRecordToFirestore(item);
        }
      });
    }
  };

  const setLiveNotificationsSynced: React.Dispatch<React.SetStateAction<ClassroomNotification[]>> = (action) => {
    const prev = liveNotificationsRef.current;
    const next = typeof action === 'function' ? action(prev) : action;
    liveNotificationsRef.current = next;
    setLiveNotifications(next);
    if (isCloudAdminActive() || (isCloudMemberActive() && currentUserRef.current?.role === 'teacher')) {
      const prevMap = new Map(prev.map((x) => [x.id, x]));
      const nextIds = new Set(next.map((x) => x.id));
      next.forEach((item) => {
        if (prevMap.get(item.id) !== item) {
          void saveLiveNotificationToFirestore(item);
        }
      });
      prev.forEach((oldItem) => {
        if (!nextIds.has(oldItem.id)) {
          void deleteLiveNotificationFromFirestore(oldItem.id);
        }
      });
    }
  };

  const setAssignmentsSynced: React.Dispatch<React.SetStateAction<Assignment[]>> = (action) => {
    const prev = assignmentsRef.current;
    const next = typeof action === 'function' ? action(prev) : action;
    assignmentsRef.current = next;
    setAssignments(next);
    if (isCloudAdminActive() || isCloudMemberActive()) {
      const prevMap = new Map(prev.map((x) => [x.id, x]));
      next.forEach((item) => {
        if (prevMap.get(item.id) !== item) {
          const teacherUid = teachersRef.current.find((tr) => tr.id === item.teacherId)?.firebaseUid;
          const studentUid = studentsRef.current.find((st) => st.id === item.studentId)?.firebaseUid;
          void saveAssignmentToFirestore(item, { teacherUid, studentUid });
        }
      });
    }
  };

  const setCertificatesSynced: React.Dispatch<React.SetStateAction<Certificate[]>> = (action) => {
    const prev = certificatesRef.current;
    const next = typeof action === 'function' ? action(prev) : action;
    certificatesRef.current = next;
    setCertificates(next);
    if (isCloudAdminActive()) {
      const prevMap = new Map(prev.map((x) => [x.id, x]));
      next.forEach((item) => {
        if (prevMap.get(item.id) !== item) {
          const studentUid = studentsRef.current.find((st) => st.id === item.studentId)?.firebaseUid;
          void saveCertificateToFirestore(item, studentUid);
        }
      });
    }
  };

  const scheduleSiteSettingsSync = (
    nextSiteConfig: SiteConfig,
    nextHeroBanner: HeroBannerConfig,
    nextColorTheme: ColorThemeId
  ) => {
    if (!isCloudAdminActive()) return;
    if (siteSyncTimerRef.current !== null) {
      window.clearTimeout(siteSyncTimerRef.current);
    }
    siteSyncTimerRef.current = window.setTimeout(() => {
      siteSyncTimerRef.current = null;
      void savePublicSiteSettingsToFirestore(nextSiteConfig, nextHeroBanner, nextColorTheme);
    }, 650);
  };

  const setSiteConfigSynced: React.Dispatch<React.SetStateAction<SiteConfig>> = (action) => {
    const prev = siteConfigRef.current;
    const next = typeof action === 'function' ? action(prev) : action;
    siteConfigRef.current = next;
    setSiteConfig(next);
    scheduleSiteSettingsSync(next, heroBannerRef.current, colorThemeRef.current);
  };

  const setHeroBannerSynced: React.Dispatch<React.SetStateAction<HeroBannerConfig>> = (action) => {
    const prev = heroBannerRef.current;
    const next = typeof action === 'function' ? action(prev) : action;
    heroBannerRef.current = next;
    setHeroBanner(next);
    if (isCloudAdminActive()) {
      if (siteSyncTimerRef.current !== null) {
        window.clearTimeout(siteSyncTimerRef.current);
        siteSyncTimerRef.current = null;
      }
      void savePublicSiteSettingsToFirestore(siteConfigRef.current, next, colorThemeRef.current);
    }
  };

  const setColorThemeSynced: React.Dispatch<React.SetStateAction<ColorThemeId>> = (action) => {
    const prev = colorThemeRef.current;
    const next = typeof action === 'function' ? action(prev) : action;
    colorThemeRef.current = next;
    setColorTheme(next);
    scheduleSiteSettingsSync(siteConfigRef.current, heroBannerRef.current, next);
  };

  const syncAccountToCloud = (acc: AcademyAccount, isNew = false) => {
    if (isCloudAdminActive()) {
      void saveAccountToFirestore(acc, isNew, true);
    } else if (
      isCloudMemberActive() &&
      auth.currentUser &&
      (acc.firebaseUid === auth.currentUser.uid || acc.id === currentUserRef.current?.id)
    ) {
      void saveAccountToFirestore(acc, false, false);
    }
  };

  const syncStep2FromCloud = async () => {
    if (!isCloudAdminActive()) return;
    const [cloud, profilesCloud, catalogCloud] = await Promise.all([
      loadStep2AuthStateFromFirestore(),
      loadStep3ProfilesFromFirestore(true),
      loadStep4CatalogFromFirestore(true),
    ]);

    if (
      hasSeededDemoDataInCloud(
        cloud.accounts,
        profilesCloud.teachers,
        profilesCloud.students,
        catalogCloud.courses
      )
    ) {
      const [classroomCloud, academicsCloud, publicSiteCloud] = await Promise.all([
        loadStep5ClassroomFromFirestore(true),
        loadStep6AcademicsFromFirestore(true),
        loadPublicSiteSettingsFromFirestore(),
      ]);
      const freshAccounts = buildInitialAccounts(INITIAL_TEACHERS, INITIAL_STUDENTS);
      const cleanupRes = await cleanupDemoSeedDataInFirestore({
        existingAccounts: cloud.accounts,
        existingTeachers: profilesCloud.teachers,
        existingStudents: profilesCloud.students,
        existingCourses: catalogCloud.courses,
        existingClasses: classroomCloud.classes,
        existingPrograms: catalogCloud.programs,
        existingInquiries: catalogCloud.inquiries,
        existingAssignments: academicsCloud.assignments,
        existingCertificates: academicsCloud.certificates,
        existingAttendanceRecords: classroomCloud.attendanceRecords,
        existingLiveNotifications: classroomCloud.liveNotifications,
        starterTeacher: INITIAL_TEACHERS[0],
        starterStudent: INITIAL_STUDENTS[0],
        starterCourse: INITIAL_COURSES[0],
        starterClass: INITIAL_CLASSES[0],
        starterProgram: INITIAL_PROGRAMS[0],
        starterAccounts: freshAccounts,
      });

      const resolvedSiteConfig = publicSiteCloud?.siteConfig || INITIAL_SITE_CONFIG;
      const resolvedHeroBanner = publicSiteCloud?.heroBanner || heroBannerRef.current;
      const resolvedColorTheme = publicSiteCloud?.activeColorTheme || colorThemeRef.current;

      await Promise.all([
        saveAcademyConfigToFirestore({
          academyName: resolvedSiteConfig.academyName,
          academyDomain: INITIAL_IDENTITY_CONFIG.academyDomain,
          activeColorTheme: resolvedColorTheme,
          allowStudentSelfEnrollment: INITIAL_IDENTITY_CONFIG.allowStudentSelfEnrollment,
          nextTeacherSeq: cleanupRes.nextTeacherSeq,
          nextStudentSeq: cleanupRes.nextStudentSeq,
          adminUid: auth.currentUser?.uid,
          adminEmail: getConfiguredAdminGmail(),
        }),
        ...(publicSiteCloud
          ? []
          : [
              savePublicSiteSettingsToFirestore(
                resolvedSiteConfig,
                resolvedHeroBanner,
                resolvedColorTheme
              ),
            ]),
      ]);

      accountsRef.current = cleanupRes.accounts;
      setAccounts(cleanupRes.accounts);
      teachersRef.current = cleanupRes.teachers;
      setTeachers(cleanupRes.teachers);
      studentsRef.current = cleanupRes.students;
      setStudents(cleanupRes.students);
      coursesRef.current = cleanupRes.courses;
      setCourses(cleanupRes.courses);
      classesRef.current = cleanupRes.classes;
      setClasses(cleanupRes.classes);
      programsRef.current = cleanupRes.programs;
      setPrograms(cleanupRes.programs);
      attendanceRecordsRef.current = cleanupRes.attendanceRecords;
      setAttendanceRecords(cleanupRes.attendanceRecords);
      liveNotificationsRef.current = cleanupRes.liveNotifications;
      setLiveNotifications(cleanupRes.liveNotifications);
      assignmentsRef.current = cleanupRes.assignments;
      setAssignments(cleanupRes.assignments);
      certificatesRef.current = cleanupRes.certificates;
      setCertificates(cleanupRes.certificates);
      inquiriesRef.current = cleanupRes.inquiries;
      setInquiries(cleanupRes.inquiries);
      siteConfigRef.current = resolvedSiteConfig;
      setSiteConfig(resolvedSiteConfig);
      heroBannerRef.current = resolvedHeroBanner;
      setHeroBanner(resolvedHeroBanner);
      colorThemeRef.current = resolvedColorTheme;
      setColorTheme(resolvedColorTheme);
      if (profilesCloud.roleAccess) {
        roleAccessRef.current = profilesCloud.roleAccess;
        setRoleAccess(profilesCloud.roleAccess);
      }
      if (profilesCloud.userAccessOverrides) {
        userAccessOverridesRef.current = profilesCloud.userAccessOverrides;
        setUserAccessOverrides(profilesCloud.userAccessOverrides);
      }
      if (typeof profilesCloud.managerPortalEnabled === 'boolean') {
        managerPortalEnabledRef.current = profilesCloud.managerPortalEnabled;
        setManagerPortalEnabled(profilesCloud.managerPortalEnabled);
      }
      if (cloud.securityLogs.length > 0) {
        setSecurityLogs(cloud.securityLogs);
      }
      setIdentityConfig((prev) => ({
        ...prev,
        nextSequenceByPrefix: {
          ...prev.nextSequenceByPrefix,
          TCH: cleanupRes.nextTeacherSeq,
          STU: cleanupRes.nextStudentSeq,
        },
      }));
      if (auth.currentUser?.uid) setAdminCloudUid(auth.currentUser.uid);

      const keptMsg =
        cleanupRes.preservedStudentsCount > 0
          ? `Demo data removed — kept Teacher Ahsan and ${cleanupRes.preservedStudentsCount} real student(s).`
          : 'Demo data removed — clean Teacher Ahsan starter setup saved.';
      addToast(keptMsg);

      if (!presetAutoSyncRunningRef.current && isCloudAdminActive()) {
        const unlinkedPresets = cleanupRes.accountsToProvision.filter((acc) =>
          Boolean(getPresetInitialPassword(acc))
        );
        if (unlinkedPresets.length > 0) {
          presetAutoSyncRunningRef.current = true;
          void (async () => {
            try {
              for (const acc of unlinkedPresets) {
                if (!isCloudAdminActive()) break;
                const presetPass = getPresetInitialPassword(acc);
                if (!presetPass) continue;
                const res = await provisionAccountAuthAndLink(acc, presetPass, false, true);
                if (!res.ok && res.errorCode === 'auth/operation-not-allowed') {
                  break;
                }
              }
            } finally {
              presetAutoSyncRunningRef.current = false;
            }
          })();
        }
      }
      return;
    }

    if (cloud.empty) {
      await seedInitialStep2ToFirestore(accountsRef.current, securityLogs);
      await saveAcademyConfigToFirestore({
        academyName: siteConfig.academyName,
        academyDomain: identityConfig.academyDomain,
        activeColorTheme: colorTheme,
        allowStudentSelfEnrollment: identityConfig.allowStudentSelfEnrollment,
        nextTeacherSeq: identityConfig.nextSequenceByPrefix.TCH || 2,
        nextStudentSeq: identityConfig.nextSequenceByPrefix.STU || 2,
        adminUid: auth.currentUser?.uid,
        adminEmail: getConfiguredAdminGmail(),
      });
      if (auth.currentUser?.uid) setAdminCloudUid(auth.currentUser.uid);
    } else {
      const nonAdminCloudAccounts = cloud.accounts.filter(
        (a) => a.role !== 'super_admin' && a.role !== 'admin'
      );
      if (nonAdminCloudAccounts.length > 0) {
        accountsRef.current = nonAdminCloudAccounts;
        setAccounts(nonAdminCloudAccounts);
      }
      if (cloud.securityLogs.length > 0) {
        setSecurityLogs(cloud.securityLogs);
      }
      const cfg = await fetchAcademyConfigFromFirestore();
      if (cfg) {
        if (cfg.adminUid) setAdminCloudUid(cfg.adminUid);
        if (cfg.adminEmail) {
          setConfiguredAdminGmail(cfg.adminEmail);
          setActiveAdminEmail(getConfiguredAdminGmail());
        }
        if (cfg.academyName) {
          setSiteConfig((prev) => ({ ...prev, academyName: cfg.academyName! }));
        }
        if (cfg.activeColorTheme) {
          setColorTheme(cfg.activeColorTheme);
        }
        setIdentityConfig((prev) => ({
          ...prev,
          academyDomain: cfg.academyDomain || prev.academyDomain,
          allowStudentSelfEnrollment:
            typeof cfg.allowStudentSelfEnrollment === 'boolean'
              ? cfg.allowStudentSelfEnrollment
              : prev.allowStudentSelfEnrollment,
          nextSequenceByPrefix: {
            ...prev.nextSequenceByPrefix,
            ...(typeof cfg.nextTeacherSeq === 'number' ? { TCH: cfg.nextTeacherSeq } : {}),
            ...(typeof cfg.nextStudentSeq === 'number' ? { STU: cfg.nextStudentSeq } : {}),
          },
        }));
      }
      if (auth.currentUser?.uid) {
        setAdminCloudUid(auth.currentUser.uid);
        if (!cfg?.adminUid || !cfg?.adminEmail) {
          void saveAcademyConfigToFirestore({
            academyName: cfg?.academyName || siteConfig.academyName,
            academyDomain: cfg?.academyDomain || identityConfig.academyDomain,
            activeColorTheme: cfg?.activeColorTheme || colorTheme,
            allowStudentSelfEnrollment:
              typeof cfg?.allowStudentSelfEnrollment === 'boolean'
                ? cfg.allowStudentSelfEnrollment
                : identityConfig.allowStudentSelfEnrollment,
            nextTeacherSeq: cfg?.nextTeacherSeq || identityConfig.nextSequenceByPrefix.TCH || 2,
            nextStudentSeq: cfg?.nextStudentSeq || identityConfig.nextSequenceByPrefix.STU || 2,
            adminUid: auth.currentUser.uid,
            adminEmail: cfg?.adminEmail || getConfiguredAdminGmail(),
          });
        }
      }
    }

    if (profilesCloud.empty) {
      await seedInitialStep3ToFirestore(
        teachersRef.current,
        studentsRef.current.map((s) => attachAssignedTeacherUids(s)),
        roleAccessRef.current,
        userAccessOverridesRef.current,
        managerPortalEnabledRef.current
      );
    } else {
      if (profilesCloud.teachers.length > 0) {
        teachersRef.current = profilesCloud.teachers;
        setTeachers(profilesCloud.teachers);
      }
      if (profilesCloud.students.length > 0) {
        studentsRef.current = profilesCloud.students;
        setStudents(profilesCloud.students);
      }
      if (profilesCloud.roleAccess) {
        roleAccessRef.current = profilesCloud.roleAccess;
        setRoleAccess(profilesCloud.roleAccess);
      }
      if (profilesCloud.userAccessOverrides) {
        userAccessOverridesRef.current = profilesCloud.userAccessOverrides;
        setUserAccessOverrides(profilesCloud.userAccessOverrides);
      }
      if (typeof profilesCloud.managerPortalEnabled === 'boolean') {
        managerPortalEnabledRef.current = profilesCloud.managerPortalEnabled;
        setManagerPortalEnabled(profilesCloud.managerPortalEnabled);
      }
    }

    if (catalogCloud.programsEmpty || catalogCloud.coursesEmpty || catalogCloud.inquiriesEmpty) {
      await seedInitialStep4ToFirestore(
        programsRef.current,
        coursesRef.current,
        inquiriesRef.current,
        {
          seedPrograms: catalogCloud.programsEmpty,
          seedCourses: catalogCloud.coursesEmpty,
          seedInquiries: catalogCloud.inquiriesEmpty,
        }
      );
    }
    if (!catalogCloud.programsEmpty) {
      programsRef.current = catalogCloud.programs;
      setPrograms(catalogCloud.programs);
    }
    if (!catalogCloud.coursesEmpty) {
      coursesRef.current = catalogCloud.courses;
      setCourses(catalogCloud.courses);
    }
    if (!catalogCloud.inquiriesEmpty) {
      inquiriesRef.current = catalogCloud.inquiries;
      setInquiries(catalogCloud.inquiries);
    }

    const teacherUidMap: Record<string, string> = {};
    teachersRef.current.forEach((tr) => {
      if (tr.firebaseUid) {
        teacherUidMap[tr.id] = tr.firebaseUid;
      }
    });

    const classroomCloud = await loadStep5ClassroomFromFirestore(true);
    if (classroomCloud.classesEmpty) {
      await seedInitialStep5ToFirestore(
        classesRef.current,
        attendanceRecordsRef.current,
        liveNotificationsRef.current,
        {
          seedClasses: classroomCloud.classesEmpty,
          seedAttendance: classroomCloud.attendanceEmpty,
          seedNotifications: classroomCloud.notificationsEmpty,
          teacherUidByTeacherId: teacherUidMap,
        }
      );
    } else {
      classesRef.current = classroomCloud.classes;
      setClasses(classroomCloud.classes);
      void ensureClassTeacherUidsInFirestore(teacherUidMap);
      if (!classroomCloud.attendanceEmpty) {
        attendanceRecordsRef.current = classroomCloud.attendanceRecords;
        setAttendanceRecords(classroomCloud.attendanceRecords);
      } else if (attendanceRecordsRef.current.length > 0) {
        await seedInitialStep5ToFirestore(
          classroomCloud.classes,
          attendanceRecordsRef.current,
          [],
          { seedClasses: false, seedAttendance: true, seedNotifications: false }
        );
      }
      liveNotificationsRef.current = classroomCloud.liveNotifications;
      setLiveNotifications(classroomCloud.liveNotifications);
    }

    const academicsCloud = await loadStep6AcademicsFromFirestore(true);
    if (academicsCloud.assignmentsEmpty || academicsCloud.certificatesEmpty) {
      await seedInitialStep6ToFirestore(
        assignmentsRef.current,
        certificatesRef.current,
        {
          seedAssignments: academicsCloud.assignmentsEmpty,
          seedCertificates: academicsCloud.certificatesEmpty,
        }
      );
    }
    if (!academicsCloud.assignmentsEmpty) {
      assignmentsRef.current = academicsCloud.assignments;
      setAssignments(academicsCloud.assignments);
    }
    if (!academicsCloud.certificatesEmpty) {
      certificatesRef.current = academicsCloud.certificates;
      setCertificates(academicsCloud.certificates);
    }

    const publicSiteCloud = await loadPublicSiteSettingsFromFirestore();
    if (!publicSiteCloud) {
      await savePublicSiteSettingsToFirestore(
        siteConfigRef.current,
        heroBannerRef.current,
        colorThemeRef.current
      );
    } else {
      siteConfigRef.current = publicSiteCloud.siteConfig;
      setSiteConfig(publicSiteCloud.siteConfig);
      heroBannerRef.current = publicSiteCloud.heroBanner;
      setHeroBanner(publicSiteCloud.heroBanner);
      colorThemeRef.current = publicSiteCloud.activeColorTheme;
      setColorTheme(publicSiteCloud.activeColorTheme);
    }

    if (!presetAutoSyncRunningRef.current && isCloudAdminActive()) {
      const unlinkedPresets = accountsRef.current.filter((acc) => {
        if (acc.role === 'super_admin' || acc.role === 'admin' || acc.firebaseUid) return false;
        const presetPass = getPresetInitialPassword(acc);
        return Boolean(presetPass && verifyPasswordDemo(acc.passwordSalt, acc.passwordHash, presetPass));
      });
      if (unlinkedPresets.length > 0) {
        presetAutoSyncRunningRef.current = true;
        void (async () => {
          try {
            for (const acc of unlinkedPresets) {
              if (!isCloudAdminActive()) break;
              const presetPass = getPresetInitialPassword(acc);
              if (!presetPass) continue;
              const res = await provisionAccountAuthAndLink(acc, presetPass, false, true);
              if (!res.ok && res.errorCode === 'auth/operation-not-allowed') {
                break;
              }
            }
          } finally {
            presetAutoSyncRunningRef.current = false;
          }
        })();
      }
    }
  };

  useEffect(() => {
    void (async () => {
      try {
        const [pubCatalog, pubSite] = await Promise.all([
          loadStep4CatalogFromFirestore(false),
          loadPublicSiteSettingsFromFirestore(),
        ]);
        if (!isCloudAdminActive()) {
          if (!pubCatalog.programsEmpty) {
            programsRef.current = pubCatalog.programs;
            setPrograms(pubCatalog.programs);
          }
          if (!pubCatalog.coursesEmpty) {
            coursesRef.current = pubCatalog.courses;
            setCourses(pubCatalog.courses);
          }
          if (pubSite) {
            siteConfigRef.current = pubSite.siteConfig;
            setSiteConfig(pubSite.siteConfig);
            heroBannerRef.current = pubSite.heroBanner;
            setHeroBanner(pubSite.heroBanner);
            colorThemeRef.current = pubSite.activeColorTheme;
            setColorTheme(pubSite.activeColorTheme);
          }
        }
      } catch {
        // Keep initial local catalog when unseeded or offline
      }
    })();

    const unsub = subscribeFirebaseAuth((fbUser) => {
      void (async () => {
        if (fbUser) {
          const cfg = await fetchAcademyConfigFromFirestore().catch(() => null);
          if (cfg?.adminEmail) {
            setConfiguredAdminGmail(cfg.adminEmail);
            setActiveAdminEmail(getConfiguredAdminGmail());
          }
          if (cfg?.adminUid) {
            setAdminCloudUid(cfg.adminUid);
          }
        }
        setFirebaseUserEmail(fbUser?.email || null);
        setFirebaseAuthReady(true);

        if (fbUser && isFirebaseAdminUser(fbUser)) {
          setAdminCloudUid(fbUser.uid);
          if (!currentUserRef.current && !signingInRef.current) {
            const adminEmail = fbUser.email || getConfiguredAdminGmail();
            setCurrentUser({
              id: 'admin-google',
              academyId: 'ADMIN',
              username: adminEmail,
              role: 'admin',
              name: fbUser.displayName || 'Academy Admin',
              email: adminEmail,
              mustChangePassword: false,
            });
            setSessionExpiresAt(Date.now() + identityConfigRef.current.sessionTimeoutMinutes * 60 * 1000);
            setPortal('admin');
            setRoute('/');
          }
          void syncStep2FromCloud();
        } else if (
          fbUser &&
          isFirebaseMemberAuthenticated(fbUser) &&
          !signingInRef.current &&
          !currentUserRef.current
        ) {
          const isGoogleAccount = fbUser.providerData.some((p) => p.providerId === 'google.com');
          if (isGoogleAccount) {
            await signOutFirebase().catch(() => undefined);
            setFirebaseUserEmail(null);
            return;
          }
          void hydrateMemberSessionFromCloud(fbUser, { autoLogin: true });
        }
      })();
    });
    return () => unsub();
  }, []);

  // Real-time Firestore listeners for classes, notifications, access rules, assignments, and messages
  useEffect(() => {
    const fbUser = auth.currentUser;
    if (!firebaseAuthReady || !fbUser) {
      setPortalMessages([]);
      return;
    }
    const adminActive = isFirebaseAdminUser(fbUser);
    const memberActive = isFirebaseMemberAuthenticated(fbUser);
    if (!adminActive && !memberActive) return;

    const unsubs: (() => void)[] = [];
    unsubs.push(
      subscribeClassesRealtime(adminActive, (cloudClasses) => {
        classesRef.current = cloudClasses;
        setClasses(cloudClasses);
      })
    );
    unsubs.push(
      subscribeLiveNotificationsRealtime((notifs) => {
        liveNotificationsRef.current = notifs;
        setLiveNotifications(notifs);
      })
    );
    unsubs.push(
      subscribeAccessControlRealtime((ac) => {
        if (ac.roleAccess) {
          roleAccessRef.current = ac.roleAccess;
          setRoleAccess(ac.roleAccess);
        }
        if (ac.userAccessOverrides) {
          userAccessOverridesRef.current = ac.userAccessOverrides;
          setUserAccessOverrides(ac.userAccessOverrides);
        }
        if (typeof ac.managerPortalEnabled === 'boolean') {
          managerPortalEnabledRef.current = ac.managerPortalEnabled;
          setManagerPortalEnabled(ac.managerPortalEnabled);
          if (!ac.managerPortalEnabled && currentUserRef.current?.role === 'manager') {
            setPortal((p) => (p === 'admin' ? 'public' : p));
          }
        }
      })
    );
    unsubs.push(
      subscribeAssignmentsRealtime(adminActive, (list) => {
        assignmentsRef.current = list;
        setAssignments(list);
      })
    );
    unsubs.push(
      subscribePortalMessagesRealtime(adminActive, (msgs) => {
        setPortalMessages(msgs);
      })
    );
    if (adminActive) {
      unsubs.push(
        subscribeInquiriesRealtime(true, (cloudInquiries) => {
          inquiriesRef.current = cloudInquiries;
          setInquiries(cloudInquiries);
        })
      );
    }
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [firebaseAuthReady, firebaseUserEmail]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
    document.documentElement.lang = lang;
    if (colorTheme === 'camel') {
      document.documentElement.removeAttribute('data-color');
    } else {
      document.documentElement.setAttribute('data-color', colorTheme);
    }
    try {
      localStorage.setItem('emahad_color_theme', colorTheme);
    } catch {
      // ignore storage errors
    }
  }, [theme, lang, colorTheme]);

  // Session timeout check
  useEffect(() => {
    if (!currentUser || !sessionExpiresAt) return;
    const interval = setInterval(() => {
      if (Date.now() > sessionExpiresAt) {
        setCurrentUser(null);
        setSessionExpiresAt(null);
        setPortal('public');
        setRoute('/auth');
        addToast('Session expired for security. Please sign in again.');
      }
    }, 15000);
    return () => clearInterval(interval);
  }, [currentUser, sessionExpiresAt]);

  const addToast = (msg: string) => {
    const id = Date.now() + Math.random();
    setToasts((p) => [...p, { id, msg }]);
    setTimeout(() => setToasts((p) => p.filter((x) => x.id !== id)), 3400);
  };

  const recordSecurityLog = (entry: Omit<LoginSecurityLog, 'id' | 'timestamp' | 'ipAddress' | 'device'>) => {
    const logItem: LoginSecurityLog = {
      ...entry,
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: formatUtcTimestamp(),
      ipAddress: '192.168.10.24',
      device: typeof navigator !== 'undefined' && /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'Mobile Browser' : 'Desktop Web Session',
    };
    setSecurityLogs((prev) => [logItem, ...prev]);
    if (isCloudAdminActive() || isCloudMemberActive()) {
      void saveSecurityLogToFirestore(logItem);
    }
  };

  const getEffectiveAccess = (role: UserRole, profileId?: string): RoleModuleAccess => {
    if (role === 'super_admin' || role === 'admin') return FULL_ACCESS;
    const base = roleAccess[role];
    const override = profileId ? userAccessOverrides[profileId] : undefined;
    return override ? { ...base, ...override } : base;
  };

  const navigate = (r: string) => {
    setPortal('public');
    setRoute(r);
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const loginUser = (user: AuthUser, targetPortal?: PortalMode) => {
    setCurrentUser(user);
    setSessionExpiresAt(Date.now() + identityConfig.sessionTimeoutMinutes * 60 * 1000);
    const computedDefault: PortalMode =
      user.role === 'super_admin' || user.role === 'admin'
        ? 'admin'
        : user.role === 'manager'
        ? managerPortalEnabledRef.current
          ? 'admin'
          : 'public'
        : user.role === 'teacher'
        ? 'teacher'
        : 'student';
    const defaultPortal: PortalMode = targetPortal || computedDefault;
    setPortal(defaultPortal);
    setRoute('/');
    setMobileMenu(false);
    if (user.role === 'manager' && !managerPortalEnabledRef.current) {
      addToast(`Signed in as ${user.name}. Manager workspace is currently hidden by Admin.`);
    } else {
      addToast(`Signed in as ${user.name} (${user.academyId})`);
    }
  };

  const logoutUser = () => {
    if (currentUser) {
      recordSecurityLog({
        academyId: currentUser.academyId,
        username: currentUser.username,
        actorName: currentUser.name,
        role: currentUser.role,
        eventType: 'LOGOUT',
        status: 'Success',
        detail: 'User signed out cleanly',
      });
    }
    if (auth.currentUser) {
      void signOutFirebase();
    }
    setFirebaseUserEmail(null);
    setAdminCloudUid(null);
    setCurrentUser(null);
    setPortalMessages([]);
    setSessionExpiresAt(null);
    setPendingPasswordAccountId(null);
    lastVerifiedTempPasswordRef.current = null;
    setPortal('public');
    setRoute('/');
    setNotifOpen(false);
    setMobileMenu(false);
    addToast('Signed out cleanly');
  };

  const authenticateWithAcademyId = (identifier: string, password: string, rememberMe: boolean): AuthAttemptResult => {
    const needle = identifier.trim().toLowerCase();
    const matched = accountsRef.current.find(
      (a) =>
        a.academyId.toLowerCase() === needle ||
        a.username.toLowerCase() === needle ||
        (a.virtualEmail || '').toLowerCase() === needle ||
        (a.cloudLoginEmail || '').toLowerCase() === needle ||
        (a.personalEmail || '').toLowerCase() === needle
    );

    if (!matched) {
      recordSecurityLog({
        academyId: identifier.trim().toUpperCase() || 'UNKNOWN',
        username: identifier.trim(),
        actorName: 'Unrecognized Identity',
        role: 'student',
        eventType: 'LOGIN_FAILED',
        status: 'Warning',
        detail: `No account found for identifier "${identifier.trim()}"`,
      });
      return {
        ok: false,
        reason: 'Invalid ID / Username or Password.',
      };
    }

    if (matched.role === 'super_admin' || matched.role === 'admin') {
      return {
        ok: false,
        reason: 'Admin connects strictly via the single authorized Admin Gmail button.',
      };
    }

    if (matched.status === 'Suspended' || matched.status === 'Deactivated') {
      recordSecurityLog({
        academyId: matched.academyId,
        username: matched.username,
        actorName: matched.name,
        role: matched.role,
        eventType: 'LOGIN_FAILED',
        status: 'Blocked',
        detail: `Sign-in blocked — account status is ${matched.status}`,
      });
      return {
        ok: false,
        reason: `Account ${matched.academyId} is ${matched.status}. Please contact Administration.`,
      };
    }

    if (matched.status === 'Locked' && matched.lockedUntil) {
      const lockMs = new Date(matched.lockedUntil).getTime() - Date.now();
      if (lockMs > 0) {
        const minsLeft = Math.max(1, Math.ceil(lockMs / 60000));
        recordSecurityLog({
          academyId: matched.academyId,
          username: matched.username,
          actorName: matched.name,
          role: matched.role,
          eventType: 'LOGIN_FAILED',
          status: 'Blocked',
          detail: `Attempted login while locked (${minsLeft} min remaining)`,
        });
        return {
          ok: false,
          lockedMinutes: minsLeft,
          reason: `Account temporarily locked due to too many failed attempts. Try again in ${minsLeft} minute(s) or contact Admin.`,
        };
      }
    }

    const trimmedPassword = password.trim();
    const valid =
      verifyPasswordDemo(matched.passwordSalt, matched.passwordHash, password) ||
      (trimmedPassword !== password &&
        verifyPasswordDemo(matched.passwordSalt, matched.passwordHash, trimmedPassword));
    if (!valid) {
      const nextAttempts = matched.failedAttempts + 1;
      const maxAtt = Math.max(2, identityConfig.maxLoginAttempts);
      if (nextAttempts >= maxAtt) {
        const lockedUntilIso = new Date(Date.now() + identityConfig.lockoutMinutes * 60 * 1000).toISOString();
        const lockedAcc: AcademyAccount = {
          ...matched,
          failedAttempts: nextAttempts,
          status: 'Locked',
          lockedUntil: lockedUntilIso,
        };
        setAccounts((prev) => prev.map((a) => (a.id === matched.id ? lockedAcc : a)));
        syncAccountToCloud(lockedAcc, false);
        recordSecurityLog({
          academyId: matched.academyId,
          username: matched.username,
          actorName: matched.name,
          role: matched.role,
          eventType: 'ACCOUNT_LOCKED',
          status: 'Blocked',
          detail: `Account locked for ${identityConfig.lockoutMinutes} minutes after ${nextAttempts} failed password attempts`,
        });
        return {
          ok: false,
          lockedMinutes: identityConfig.lockoutMinutes,
          reason: `Too many failed attempts. Account ${matched.academyId} locked for ${identityConfig.lockoutMinutes} minutes.`,
        };
      }

      const attemptedAcc: AcademyAccount = { ...matched, failedAttempts: nextAttempts };
      setAccounts((prev) => prev.map((a) => (a.id === matched.id ? attemptedAcc : a)));
      syncAccountToCloud(attemptedAcc, false);
      const remaining = maxAtt - nextAttempts;
      recordSecurityLog({
        academyId: matched.academyId,
        username: matched.username,
        actorName: matched.name,
        role: matched.role,
        eventType: 'LOGIN_FAILED',
        status: 'Warning',
        detail: `Incorrect password attempt (${nextAttempts}/${maxAtt})`,
      });
      return {
        ok: false,
        remainingAttempts: remaining,
        reason: `Incorrect password. ${remaining} attempt(s) remaining before temporary lockout.`,
      };
    }

    // Store remembered ID only (never password)
    try {
      if (rememberMe) {
        localStorage.setItem(REMEMBERED_ID_KEY, matched.role === 'manager' ? matched.username : matched.academyId);
      } else {
        localStorage.removeItem(REMEMBERED_ID_KEY);
      }
    } catch {
      // ignore storage errors
    }

    const stamp = formatUtcTimestamp();
    const loggedAcc: AcademyAccount = {
      ...matched,
      failedAttempts: 0,
      lockedUntil: undefined,
      status: matched.status === 'Locked' ? 'Active' : matched.status,
      lastLoginAt: stamp,
      lastLoginIp: '192.168.10.24',
    };
    setAccounts((prev) => prev.map((a) => (a.id === matched.id ? loggedAcc : a)));
    syncAccountToCloud(loggedAcc, false);

    if (matched.mustChangePassword) {
      setPendingPasswordAccountId(matched.id);
      recordSecurityLog({
        academyId: matched.academyId,
        username: matched.username,
        actorName: matched.name,
        role: matched.role,
        eventType: 'LOGIN_SUCCESS',
        status: 'Warning',
        detail: 'Authenticated with temporary password — first-login password change required',
      });
      return {
        ok: true,
        requiresPasswordChange: true,
        account: matched,
      };
    }

    recordSecurityLog({
      academyId: matched.academyId,
      username: matched.username,
      actorName: matched.name,
      role: matched.role,
      eventType: 'LOGIN_SUCCESS',
      status: 'Success',
      detail: `Authenticated via ${matched.academyId} (${matched.username})`,
    });

    loginUser({
      id: matched.id,
      academyId: matched.academyId,
      username: matched.username,
      role: matched.role,
      name: matched.name,
      email: matched.virtualEmail || matched.personalEmail || `${matched.username}@${identityConfig.academyDomain}`,
      virtualEmail: matched.virtualEmail,
      mustChangePassword: false,
      profileId: matched.profileId,
    });

    return { ok: true, account: matched };
  };

  const buildResetAliasEmail = (
    acc: Pick<AcademyAccount, 'username' | 'academyId'>,
    fallbackDomain: string
  ): string => {
    const cleanUser =
      acc.username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '') ||
      acc.academyId.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '') ||
      'member';
    const cleanDomain =
      (fallbackDomain || 'emahad.edu').trim().toLowerCase().replace(/[^a-z0-9.-]/g, '') ||
      'emahad.edu';
    const tag = `${Date.now().toString(36).slice(-4)}${Math.random().toString(36).slice(2, 5)}`;
    return `${cleanUser}.r${tag}@${cleanDomain}`;
  };

  const provisionAccountAuthAndLink = async (
    targetAcc: AcademyAccount,
    plainPassword: string,
    notifyIfDisabled = false,
    forceAliasOnConflict = false
  ): Promise<{ ok: boolean; errorCode?: string; account?: AcademyAccount }> => {
    const oldUid = targetAcc.firebaseUid;
    const domain = identityConfigRef.current.academyDomain;
    let loginEmail = resolveAccountLoginEmail(targetAcc, domain);
    let res = await provisionMemberFirebaseAuth(loginEmail, plainPassword);
    if (!res.ok && res.errorCode === 'auth/email-already-in-use' && forceAliasOnConflict) {
      loginEmail = buildResetAliasEmail(targetAcc, domain);
      res = await provisionMemberFirebaseAuth(loginEmail, plainPassword);
    }
    if (!res.ok || !res.uid) {
      if (notifyIfDisabled && res.errorCode === 'auth/operation-not-allowed') {
        addToast('Enable Email/Password sign-in in Firebase Console Authentication to sync multi-device logins.');
      }
      return { ok: false, errorCode: res.errorCode };
    }

    const defaultEmail = (
      targetAcc.virtualEmail || buildVirtualAcademyEmail(targetAcc.username, domain)
    )
      .trim()
      .toLowerCase();
    const linkedAcc: AcademyAccount = {
      ...targetAcc,
      firebaseUid: res.uid,
      cloudLoginEmail: loginEmail !== defaultEmail ? loginEmail : targetAcc.cloudLoginEmail,
    };
    accountsRef.current = accountsRef.current.map((a) =>
      a.id === linkedAcc.id ? linkedAcc : a
    );
    setAccounts((prev) => prev.map((a) => (a.id === linkedAcc.id ? linkedAcc : a)));
    await saveAccountToFirestore(linkedAcc, false, true);

    if (linkedAcc.profileId && linkedAcc.role === 'teacher') {
      const targetTeacher = teachersRef.current.find((tr) => tr.id === linkedAcc.profileId);
      if (targetTeacher) {
        const updatedTeacher: Teacher = { ...targetTeacher, firebaseUid: res.uid };
        teachersRef.current = teachersRef.current.map((tr) =>
          tr.id === updatedTeacher.id ? updatedTeacher : tr
        );
        setTeachers((prev) => prev.map((tr) => (tr.id === updatedTeacher.id ? updatedTeacher : tr)));
        await saveTeacherToFirestore(updatedTeacher, true);
        // Propagate new teacher UID to assigned students so teachers immediately see them on login
        const affectedStudents = studentsRef.current.map((st) => attachAssignedTeacherUids(st));
        studentsRef.current = affectedStudents;
        setStudents(affectedStudents);
        for (const st of affectedStudents) {
          if ((st.assignedTeacherUids || []).includes(res.uid)) {
            await saveStudentToFirestore(st);
          }
        }
      }
      if (res.uid && oldUid !== res.uid) {
        for (const cls of classesRef.current) {
          if (cls.teacherId === linkedAcc.profileId) {
            await saveLiveClassToFirestore(cls, res.uid);
          }
        }
        for (const asg of assignmentsRef.current) {
          if (asg.teacherId === linkedAcc.profileId) {
            await saveAssignmentToFirestore(asg, { teacherUid: res.uid });
          }
        }
      }
    }

    if (linkedAcc.profileId && linkedAcc.role === 'student') {
      const targetStudent = studentsRef.current.find((st) => st.id === linkedAcc.profileId);
      if (targetStudent) {
        const updatedStudent = attachAssignedTeacherUids({
          ...targetStudent,
          firebaseUid: res.uid,
        });
        studentsRef.current = studentsRef.current.map((st) =>
          st.id === updatedStudent.id ? updatedStudent : st
        );
        setStudents((prev) => prev.map((st) => (st.id === updatedStudent.id ? updatedStudent : st)));
        await saveStudentToFirestore(updatedStudent);
      }
      if (res.uid && oldUid !== res.uid) {
        for (const asg of assignmentsRef.current) {
          if (asg.studentId === linkedAcc.profileId) {
            await saveAssignmentToFirestore(asg, { studentUid: res.uid });
          }
        }
        for (const cert of certificatesRef.current) {
          if (cert.studentId === linkedAcc.profileId) {
            await saveCertificateToFirestore(cert, res.uid);
          }
        }
      }
    }

    return { ok: true, account: linkedAcc };
  };

  async function hydrateMemberSessionFromCloud(
    fbUser: NonNullable<typeof auth.currentUser>,
    options: { autoLogin?: boolean; hintAccountId?: string } = {}
  ): Promise<AuthAttemptResult> {
    const autoLogin = options.autoLogin !== false;
    try {
      const ownAccount = await loadOwnMemberAccountFromFirestore(
        fbUser.uid,
        options.hintAccountId
      );
      if (!ownAccount) {
        if (autoLogin) {
          await signOutFirebase().catch(() => undefined);
        }
        return {
          ok: false,
          reason: 'Your cloud login exists, but no academy account record is linked yet. Contact Admin.',
        };
      }

      if (ownAccount.status === 'Suspended' || ownAccount.status === 'Deactivated') {
        await signOutFirebase().catch(() => undefined);
        return {
          ok: false,
          reason: `Account ${ownAccount.academyId} is ${ownAccount.status}. Please contact Administration.`,
        };
      }

      const hydratedAcc: AcademyAccount = {
        ...ownAccount,
        firebaseUid: ownAccount.firebaseUid || fbUser.uid,
      };

      const [
        profilesRes,
        catalogRes,
        classroomRes,
        academicsRes,
        siteRes,
        cfgRes,
      ] = await Promise.allSettled([
        loadStep3ProfilesFromFirestore(false),
        loadStep4CatalogFromFirestore(false),
        loadStep5ClassroomFromFirestore(false),
        loadStep6AcademicsFromFirestore(false),
        loadPublicSiteSettingsFromFirestore(),
        fetchAcademyConfigFromFirestore(),
      ]);

      if (profilesRes.status === 'fulfilled') {
        const p = profilesRes.value;
        if (p.teachers.length > 0) {
          teachersRef.current = p.teachers;
          setTeachers(p.teachers);
        }
        if (p.students.length > 0) {
          studentsRef.current = p.students;
          setStudents(p.students);
        }
        if (p.roleAccess) {
          roleAccessRef.current = p.roleAccess;
          setRoleAccess(p.roleAccess);
        }
        if (p.userAccessOverrides) {
          userAccessOverridesRef.current = p.userAccessOverrides;
          setUserAccessOverrides(p.userAccessOverrides);
        }
        if (typeof p.managerPortalEnabled === 'boolean') {
          managerPortalEnabledRef.current = p.managerPortalEnabled;
          setManagerPortalEnabled(p.managerPortalEnabled);
        }
      }

      if (catalogRes.status === 'fulfilled') {
        const c = catalogRes.value;
        if (!c.programsEmpty) {
          programsRef.current = c.programs;
          setPrograms(c.programs);
        }
        if (!c.coursesEmpty) {
          coursesRef.current = c.courses;
          setCourses(c.courses);
        }
      }

      if (classroomRes.status === 'fulfilled') {
        const cl = classroomRes.value;
        classesRef.current = cl.classes;
        setClasses(cl.classes);
        attendanceRecordsRef.current = cl.attendanceRecords;
        setAttendanceRecords(cl.attendanceRecords);
        liveNotificationsRef.current = cl.liveNotifications;
        setLiveNotifications(cl.liveNotifications);
      }

      if (academicsRes.status === 'fulfilled') {
        const ac = academicsRes.value;
        assignmentsRef.current = ac.assignments;
        setAssignments(ac.assignments);
        certificatesRef.current = ac.certificates;
        setCertificates(ac.certificates);
      }

      if (siteRes.status === 'fulfilled' && siteRes.value) {
        const ps = siteRes.value;
        siteConfigRef.current = ps.siteConfig;
        setSiteConfig(ps.siteConfig);
        heroBannerRef.current = ps.heroBanner;
        setHeroBanner(ps.heroBanner);
        colorThemeRef.current = ps.activeColorTheme;
        setColorTheme(ps.activeColorTheme);
      }

      if (cfgRes.status === 'fulfilled' && cfgRes.value) {
        const cfg = cfgRes.value;
        if (cfg.adminUid) setAdminCloudUid(cfg.adminUid);
        setIdentityConfig((prev) => ({
          ...prev,
          academyDomain: cfg.academyDomain || prev.academyDomain,
          allowStudentSelfEnrollment:
            typeof cfg.allowStudentSelfEnrollment === 'boolean'
              ? cfg.allowStudentSelfEnrollment
              : prev.allowStudentSelfEnrollment,
        }));
      }

      const stamp = formatUtcTimestamp();
      const loggedAcc: AcademyAccount = {
        ...hydratedAcc,
        failedAttempts: 0,
        lockedUntil: undefined,
        lastLoginAt: stamp,
        lastLoginIp: 'Cloud Session',
      };

      accountsRef.current = [
        loggedAcc,
        ...accountsRef.current.filter((a) => a.id !== loggedAcc.id),
      ];
      setAccounts(accountsRef.current);

      if (autoLogin) {
        void saveAccountToFirestore(loggedAcc, false, false).catch(() => undefined);
        if (loggedAcc.mustChangePassword) {
          setPendingPasswordAccountId(loggedAcc.id);
          return {
            ok: true,
            requiresPasswordChange: true,
            account: loggedAcc,
          };
        }

        loginUser({
          id: loggedAcc.id,
          academyId: loggedAcc.academyId,
          username: loggedAcc.username,
          role: loggedAcc.role,
          name: loggedAcc.name,
          email:
            loggedAcc.virtualEmail ||
            loggedAcc.personalEmail ||
            fbUser.email ||
            `${loggedAcc.username}@${identityConfigRef.current.academyDomain}`,
          virtualEmail: loggedAcc.virtualEmail,
          mustChangePassword: false,
          profileId: loggedAcc.profileId,
        });
      }

      return { ok: true, account: loggedAcc };
    } catch (err) {
      console.error('hydrateMemberSessionFromCloud failed:', err);
      if (autoLogin) {
        await signOutFirebase().catch(() => undefined);
      }
      return {
        ok: false,
        reason: 'Unable to load your cloud academy profile right now. Please try again.',
      };
    }
  }

  const signInWithAcademyIdCloud = async (
    identifier: string,
    password: string,
    rememberMe: boolean
  ): Promise<AuthAttemptResult> => {
    const trimmedId = identifier.trim();
    const needle = trimmedId.toLowerCase();
    const localMatch = accountsRef.current.find(
      (a) =>
        a.academyId.toLowerCase() === needle ||
        a.username.toLowerCase() === needle ||
        (a.virtualEmail || '').toLowerCase() === needle ||
        (a.cloudLoginEmail || '').toLowerCase() === needle ||
        (a.personalEmail || '').toLowerCase() === needle
    );

    if (localMatch && (localMatch.role === 'super_admin' || localMatch.role === 'admin')) {
      return {
        ok: false,
        reason: 'Admin connects strictly via the single authorized Admin Gmail button.',
      };
    }

    const candidateEmails: string[] = [];
    const pushEmail = (email?: string | null) => {
      const clean = (email || '').trim().toLowerCase();
      if (clean && clean.includes('@') && !candidateEmails.includes(clean)) {
        candidateEmails.push(clean);
      }
    };

    let hintedAccountId: string | undefined = localMatch?.id;
    if (trimmedId.includes('@')) {
      if (localMatch) {
        pushEmail(resolveAccountLoginEmail(localMatch, identityConfigRef.current.academyDomain));
      }
      pushEmail(needle);
      const emailPrefix = trimmedId.split('@')[0]?.trim();
      if (emailPrefix) {
        const prefixLookup = await resolveLoginLookupFromFirestore(emailPrefix);
        if (prefixLookup?.role === 'super_admin' || prefixLookup?.role === 'admin') {
          return {
            ok: false,
            reason: 'Admin connects strictly via the single authorized Admin Gmail button.',
          };
        }
        if (prefixLookup?.accountId && !hintedAccountId) {
          hintedAccountId = prefixLookup.accountId;
        }
        pushEmail(prefixLookup?.loginEmail);
      }
    } else {
      const lookup = await resolveLoginLookupFromFirestore(trimmedId);
      if (lookup?.role === 'super_admin' || lookup?.role === 'admin') {
        return {
          ok: false,
          reason: 'Admin connects strictly via the single authorized Admin Gmail button.',
        };
      }
      if (lookup?.accountId) {
        hintedAccountId = lookup.accountId;
      }
      pushEmail(lookup?.loginEmail);
      if (localMatch) {
        pushEmail(resolveAccountLoginEmail(localMatch, identityConfigRef.current.academyDomain));
      }
    }

    if (candidateEmails.length === 0) {
      return authenticateWithAcademyId(identifier, password, rememberMe);
    }

    const passwordVariants =
      password.trim() && password.trim() !== password ? [password, password.trim()] : [password];

    signingInRef.current = true;
    try {
      let fbUser: NonNullable<typeof auth.currentUser> | null = null;
      let usedPassword = password;
      let lastErrorCode = '';

      for (const emailCandidate of candidateEmails) {
        for (const pwdCandidate of passwordVariants) {
          try {
            fbUser = await signInWithEmailPasswordFirebase(emailCandidate, pwdCandidate);
            usedPassword = pwdCandidate;
            break;
          } catch (attemptErr) {
            lastErrorCode =
              typeof attemptErr === 'object' && attemptErr !== null && 'code' in attemptErr
                ? String((attemptErr as { code?: unknown }).code)
                : '';
            if (
              lastErrorCode === 'auth/too-many-requests' ||
              lastErrorCode === 'auth/operation-not-allowed'
            ) {
              break;
            }
          }
        }
        if (
          fbUser ||
          lastErrorCode === 'auth/too-many-requests' ||
          lastErrorCode === 'auth/operation-not-allowed'
        ) {
          break;
        }
      }

      if (!fbUser) {
        if (lastErrorCode === 'auth/too-many-requests') {
          return {
            ok: false,
            reason: 'Too many failed sign-in attempts. Please wait a few minutes and try again.',
          };
        }
        if (lastErrorCode === 'auth/operation-not-allowed') {
          if (localMatch && !localMatch.firebaseUid) {
            return authenticateWithAcademyId(identifier, password, rememberMe);
          }
          return {
            ok: false,
            reason: 'Email/Password authentication is not enabled yet in Firebase Console.',
          };
        }
        if (
          (lastErrorCode === 'auth/user-not-found' || lastErrorCode === 'auth/invalid-credential') &&
          localMatch &&
          !localMatch.firebaseUid
        ) {
          return authenticateWithAcademyId(identifier, password, rememberMe);
        }
        return {
          ok: false,
          reason: 'Invalid ID / Username or Password.',
        };
      }

      lastVerifiedTempPasswordRef.current = usedPassword;
      const res = await hydrateMemberSessionFromCloud(fbUser, {
        autoLogin: true,
        hintAccountId: hintedAccountId,
      });
      if (res.ok && res.account) {
        try {
          if (rememberMe) {
            localStorage.setItem(
              REMEMBERED_ID_KEY,
              res.account.role === 'manager' ||
                res.account.role === 'super_admin' ||
                res.account.role === 'admin'
                ? res.account.username
                : res.account.academyId
            );
          } else {
            localStorage.removeItem(REMEMBERED_ID_KEY);
          }
        } catch {
          // ignore storage errors
        }
        recordSecurityLog({
          academyId: res.account.academyId,
          username: res.account.username,
          actorName: res.account.name,
          role: res.account.role,
          eventType: 'LOGIN_SUCCESS',
          status: 'Success',
          detail: res.requiresPasswordChange
            ? 'Cloud sign-in with temporary password — reset required'
            : `Signed in across cloud session (${res.account.academyId})`,
        });
      }
      return res;
    } finally {
      signingInRef.current = false;
    }
  };

  const provisionPresetAccountsToCloud = async (): Promise<void> => {
    if (!isCloudAdminActive()) {
      addToast('Connect Admin Google account first to sync cloud logins.');
      return;
    }
    let linkedCount = 0;
    let refreshedCount = 0;
    let needsResetCount = 0;
    let disabledByConsole = false;

    for (const acc of accountsRef.current) {
      if (acc.role === 'super_admin' || acc.role === 'admin') continue;
      if (acc.firebaseUid) {
        await saveAccountToFirestore(acc, false, true);
        refreshedCount += 1;
        continue;
      }
      const presetPass = getPresetInitialPassword(acc);
      if (presetPass && verifyPasswordDemo(acc.passwordSalt, acc.passwordHash, presetPass)) {
        const res = await provisionAccountAuthAndLink(acc, presetPass, false, true);
        if (res.ok) {
          linkedCount += 1;
        } else if (res.errorCode === 'auth/operation-not-allowed') {
          disabledByConsole = true;
          break;
        } else {
          needsResetCount += 1;
        }
      } else {
        await saveAccountToFirestore(acc, false, true);
        needsResetCount += 1;
      }
    }

    if (disabledByConsole) {
      addToast('Enable Email/Password in Firebase Console Authentication -> Sign-in method first.');
      return;
    }
    const totalSynced = linkedCount + refreshedCount;
    if (needsResetCount > 0) {
      addToast(
        `Synced ${totalSynced} account(s). ${needsResetCount} custom account(s) need "Reset Pass" once to enable multi-device sign-in.`
      );
      return;
    }
    addToast(`Synced all ${totalSynced} member account(s) for multi-device ID/Username sign-in.`);
  };

  const completeForcedPasswordChange = async (
    accountId: string,
    newPassword: string,
    currentPassword?: string
  ): Promise<{ ok: boolean; error?: string; requiresRecentLogin?: boolean }> => {
    const acc = accountsRef.current.find((a) => a.id === accountId);
    if (!acc) return { ok: false, error: 'Account not found.' };
    if (verifyPasswordDemo(acc.passwordSalt, acc.passwordHash, newPassword)) {
      return { ok: false, error: 'New password cannot be identical to your temporary password.' };
    }
    if (isCloudMemberActive() && !isCloudAdminActive()) {
      const loginEmail =
        auth.currentUser?.email ||
        resolveAccountLoginEmail(acc, identityConfigRef.current.academyDomain);
      try {
        await updateCurrentUserFirebasePassword(newPassword);
      } catch (err) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : '';
        if (code === 'auth/requires-recent-login') {
          const verifySecret =
            (currentPassword && currentPassword.length > 0 ? currentPassword : null) ||
            lastVerifiedTempPasswordRef.current;
          if (!verifySecret) {
            return {
              ok: false,
              requiresRecentLogin: true,
              error: 'For security, please enter your current temporary password below to confirm.',
            };
          }
          try {
            await reauthenticateMemberWithPassword(loginEmail, verifySecret);
            await updateCurrentUserFirebasePassword(newPassword);
          } catch (reauthErr) {
            const reauthCode =
              typeof reauthErr === 'object' && reauthErr !== null && 'code' in reauthErr
                ? String((reauthErr as { code?: unknown }).code)
                : '';
            if (
              reauthCode === 'auth/wrong-password' ||
              reauthCode === 'auth/invalid-credential'
            ) {
              return {
                ok: false,
                requiresRecentLogin: true,
                error: 'Current temporary password is incorrect. Please check and try again.',
              };
            }
            const msg =
              reauthErr instanceof Error
                ? reauthErr.message
                : 'Unable to verify current temporary password.';
            return { ok: false, requiresRecentLogin: true, error: msg };
          }
        } else {
          const msg = err instanceof Error ? err.message : 'Unable to update cloud password.';
          return { ok: false, error: msg };
        }
      }
    }
    lastVerifiedTempPasswordRef.current = null;

    const newSalt = generateSaltDemo(acc.academyId);
    const newHash = hashPasswordDemo(newSalt, newPassword);
    const stamp = formatUtcTimestamp();

    const updatedAcc: AcademyAccount = {
      ...acc,
      passwordSalt: newSalt,
      passwordHash: newHash,
      mustChangePassword: false,
      status: acc.status === 'Pending Activation' || acc.status === 'Locked' ? 'Active' : acc.status,
      failedAttempts: 0,
      lockedUntil: undefined,
      lastLoginAt: stamp,
    };

    accountsRef.current = accountsRef.current.map((a) => (a.id === acc.id ? updatedAcc : a));
    setAccounts(accountsRef.current);
    syncAccountToCloud(updatedAcc, false);
    setPendingPasswordAccountId(null);

    recordSecurityLog({
      academyId: acc.academyId,
      username: acc.username,
      actorName: acc.name,
      role: acc.role,
      eventType: 'PASSWORD_CHANGED',
      status: 'Success',
      detail: 'Temporary password replaced on first login',
    });

    loginUser({
      id: acc.id,
      academyId: acc.academyId,
      username: acc.username,
      role: acc.role,
      name: acc.name,
      email: acc.virtualEmail || acc.personalEmail || `${acc.username}@${identityConfig.academyDomain}`,
      virtualEmail: acc.virtualEmail,
      mustChangePassword: false,
      profileId: acc.profileId,
    });
    return { ok: true };
  };

  const changeOwnPassword = async (
    accountId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const acc = accountsRef.current.find((a) => a.id === accountId);
    if (!acc) return { ok: false, error: 'Account record not found.' };
    if (acc.passwordHash && acc.passwordSalt) {
      if (!verifyPasswordDemo(acc.passwordSalt, acc.passwordHash, currentPassword)) {
        return { ok: false, error: 'Current password is incorrect.' };
      }
    }
    if (newPassword.length < identityConfig.minPasswordLength) {
      return { ok: false, error: `New password must be at least ${identityConfig.minPasswordLength} characters.` };
    }
    if (verifyPasswordDemo(acc.passwordSalt, acc.passwordHash, newPassword)) {
      return { ok: false, error: 'New password must be different from your current password.' };
    }

    if (isCloudMemberActive() && !isCloudAdminActive()) {
      const loginEmail =
        auth.currentUser?.email ||
        resolveAccountLoginEmail(acc, identityConfigRef.current.academyDomain);
      try {
        await updateCurrentUserFirebasePassword(newPassword);
      } catch (err) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : '';
        if (code === 'auth/requires-recent-login') {
          try {
            await reauthenticateMemberWithPassword(loginEmail, currentPassword);
            await updateCurrentUserFirebasePassword(newPassword);
          } catch (reauthErr) {
            const msg =
              reauthErr instanceof Error ? reauthErr.message : 'Unable to verify current cloud password.';
            return { ok: false, error: msg };
          }
        } else {
          const msg = err instanceof Error ? err.message : 'Unable to update cloud password.';
          return { ok: false, error: msg };
        }
      }
    }

    const newSalt = generateSaltDemo(acc.academyId);
    const newHash = hashPasswordDemo(newSalt, newPassword);
    const updatedAcc: AcademyAccount = {
      ...acc,
      passwordSalt: newSalt,
      passwordHash: newHash,
      mustChangePassword: false,
    };
    accountsRef.current = accountsRef.current.map((a) => (a.id === acc.id ? updatedAcc : a));
    setAccounts(accountsRef.current);
    syncAccountToCloud(updatedAcc, false);
    recordSecurityLog({
      academyId: acc.academyId,
      username: acc.username,
      actorName: acc.name,
      role: acc.role,
      eventType: 'PASSWORD_CHANGED',
      status: 'Success',
      detail: 'User updated own password from portal settings',
    });
    return { ok: true };
  };

  const createAcademyAccount = (
    input: CreateAccountInput
  ): { account: AcademyAccount; credentialSlip: IssuedCredentialSlip } => {
    const usesSequentialId = input.role === 'teacher' || input.role === 'student';
    const prefix = identityConfig.idPrefixes[input.role] || 'USR';
    let seq = identityConfig.nextSequenceByPrefix[prefix] || 1;
    const username = suggestUniqueUsername(input.name, accounts, input.preferredUsername);

    let candidateId: string;
    if (usesSequentialId) {
      candidateId = formatAcademyId(prefix, seq, identityConfig.idDigitPadding);
      const existingIds = new Set(accounts.map((a) => a.academyId.toUpperCase()));
      while (existingIds.has(candidateId.toUpperCase())) {
        seq += 1;
        candidateId = formatAcademyId(prefix, seq, identityConfig.idDigitPadding);
      }
    } else if (input.role === 'manager') {
      const mgrCount = accounts.filter((a) => a.role === 'manager').length + 1;
      candidateId = `Manager-${mgrCount}`;
    } else {
      candidateId = 'ADMIN';
    }

    const tempPassword = generateSecureTempPassword(Math.max(10, identityConfig.minPasswordLength));
    const salt = generateSaltDemo(candidateId);
    const hash = hashPasswordDemo(salt, tempPassword);
    const shouldMakeVirtual = input.generateVirtualEmail ?? identityConfig.autoGenerateVirtualEmail;
    const virtualEmail = shouldMakeVirtual ? buildVirtualAcademyEmail(username, identityConfig.academyDomain) : undefined;
    const mustChange = input.mustChangePassword ?? identityConfig.requirePasswordChangeOnFirstLogin;

    const newAccount: AcademyAccount = {
      id: `acc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      academyId: candidateId,
      username,
      virtualEmail,
      personalEmail: input.personalEmail?.trim() || undefined,
      role: input.role,
      name: input.name.trim(),
      phone: input.phone?.trim() || undefined,
      profileId: input.profileId,
      status: input.status || (mustChange ? 'Pending Activation' : 'Active'),
      mustChangePassword: mustChange,
      passwordSalt: salt,
      passwordHash: hash,
      failedAttempts: 0,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    if (usesSequentialId) {
      const nextTeacherSeq =
        prefix === 'TCH' ? seq + 1 : identityConfig.nextSequenceByPrefix.TCH || 2;
      const nextStudentSeq =
        prefix === 'STU' ? seq + 1 : identityConfig.nextSequenceByPrefix.STU || 2;
      setIdentityConfig((prev) => ({
        ...prev,
        nextSequenceByPrefix: {
          ...prev.nextSequenceByPrefix,
          [prefix]: seq + 1,
        },
      }));
      if (isCloudAdminActive()) {
        void saveAcademyConfigToFirestore({
          academyName: siteConfig.academyName,
          academyDomain: identityConfig.academyDomain,
          activeColorTheme: colorTheme,
          allowStudentSelfEnrollment: identityConfig.allowStudentSelfEnrollment,
          nextTeacherSeq,
          nextStudentSeq,
        });
      }
    }
    accountsRef.current = [newAccount, ...accountsRef.current];
    setAccounts((prev) => [newAccount, ...prev]);
    if (
      isCloudAdminActive() &&
      newAccount.role !== 'super_admin' &&
      newAccount.role !== 'admin'
    ) {
      void saveAccountToFirestore(newAccount, true, true)
        .then(() => provisionAccountAuthAndLink(newAccount, tempPassword, true, true))
        .catch(() => undefined);
    } else {
      syncAccountToCloud(newAccount, true);
    }

    recordSecurityLog({
      academyId: newAccount.academyId,
      username: newAccount.username,
      actorName: newAccount.name,
      role: newAccount.role,
      eventType: 'ACCOUNT_CREATED',
      status: 'Success',
      detail: usesSequentialId
        ? `Issued unique ID ${newAccount.academyId} (${ROLE_LABELS[newAccount.role].en})`
        : `Created ${ROLE_LABELS[newAccount.role].en} account (@${newAccount.username})`,
    });
    recordSecurityLog({
      academyId: newAccount.academyId,
      username: newAccount.username,
      actorName: newAccount.name,
      role: newAccount.role,
      eventType: 'TEMP_PASSWORD_ISSUED',
      status: 'Warning',
      detail: `Temporary password issued; first-login reset ${mustChange ? 'enforced' : 'optional'}`,
    });

    const credentialSlip: IssuedCredentialSlip = {
      academyId: newAccount.academyId,
      username: newAccount.username,
      temporaryPassword: tempPassword,
      virtualEmail: newAccount.virtualEmail,
      name: newAccount.name,
      role: newAccount.role,
      mustChangePassword: mustChange,
    };
    setIssuedCredentialSlip(credentialSlip);

    return { account: newAccount, credentialSlip };
  };

  const resetAccountPassword = (accountId: string): IssuedCredentialSlip | null => {
    const target = accountsRef.current.find((a) => a.id === accountId);
    if (!target) return null;
    const tempPassword = generateSecureTempPassword(Math.max(10, identityConfig.minPasswordLength));
    const salt = generateSaltDemo(target.academyId);
    const hash = hashPasswordDemo(salt, tempPassword);
    const isCloudReset =
      isCloudAdminActive() &&
      target.role !== 'super_admin' &&
      target.role !== 'admin';

    const resetUpdated: AcademyAccount = {
      ...target,
      passwordSalt: salt,
      passwordHash: hash,
      mustChangePassword: true,
      failedAttempts: 0,
      lockedUntil: undefined,
      status: target.status === 'Locked' ? 'Pending Activation' : target.status,
      ...(isCloudReset && target.firebaseUid
        ? {
            cloudLoginEmail: buildResetAliasEmail(
              target,
              identityConfigRef.current.academyDomain
            ),
          }
        : {}),
    };

    accountsRef.current = accountsRef.current.map((a) =>
      a.id === accountId ? resetUpdated : a
    );
    setAccounts((prev) => prev.map((a) => (a.id === accountId ? resetUpdated : a)));
    if (isCloudReset) {
      void saveAccountToFirestore(resetUpdated, false, true)
        .then(() => provisionAccountAuthAndLink(resetUpdated, tempPassword, true, true))
        .then((res) => {
          if (res.ok) {
            addToast(`Cloud password reset & synced for ${target.academyId}.`);
          } else if (res.errorCode && res.errorCode !== 'auth/operation-not-allowed') {
            addToast(`Cloud password sync failed for ${target.academyId}. Please try Reset Pass again.`);
          }
        })
        .catch(() => {
          addToast(`Unable to sync cloud password for ${target.academyId}.`);
        });
    } else {
      syncAccountToCloud(resetUpdated, false);
    }

    recordSecurityLog({
      academyId: target.academyId,
      username: target.username,
      actorName: target.name,
      role: target.role,
      eventType: 'PASSWORD_RESET',
      status: 'Warning',
      detail: `Temporary password reset issued by ${currentUser?.academyId || 'ADM-0001'}`,
    });

    const slip: IssuedCredentialSlip = {
      academyId: target.academyId,
      username: target.username,
      temporaryPassword: tempPassword,
      virtualEmail: target.virtualEmail,
      name: target.name,
      role: target.role,
      mustChangePassword: true,
    };
    setIssuedCredentialSlip(slip);
    return slip;
  };

  const updateAccountStatus = (accountId: string, status: AccountStatus, detail?: string) => {
    const target = accounts.find((a) => a.id === accountId);
    if (!target) return;
    const statusUpdated: AcademyAccount = {
      ...target,
      status,
      failedAttempts: status === 'Active' ? 0 : target.failedAttempts,
      lockedUntil: status === 'Active' ? undefined : target.lockedUntil,
    };
    setAccounts((prev) => prev.map((a) => (a.id === accountId ? statusUpdated : a)));
    syncAccountToCloud(statusUpdated, false);
    if (target.profileId && target.role === 'teacher') {
      const mappedTeacherStatus = status === 'Active' || status === 'Pending Activation' ? 'Approved' : 'Suspended';
      setTeachersSynced((prev) =>
        prev.map((tr) => (tr.id === target.profileId ? { ...tr, status: mappedTeacherStatus, verified: mappedTeacherStatus === 'Approved' } : tr))
      );
    }
    if (target.profileId && target.role === 'student') {
      const mappedStudentStatus = status === 'Active' || status === 'Pending Activation' ? 'Active' : status;
      setStudentsSynced((prev) =>
        prev.map((st) => (st.id === target.profileId ? { ...st, status: mappedStudentStatus } : st))
      );
    }
    recordSecurityLog({
      academyId: target.academyId,
      username: target.username,
      actorName: target.name,
      role: target.role,
      eventType: 'STATUS_CHANGED',
      status: status === 'Active' ? 'Success' : 'Warning',
      detail: detail || `Status changed from ${target.status} to ${status} by ${currentUser?.academyId || 'Admin'}`,
    });
    addToast(`${target.academyId} status updated to ${status}`);
  };

  const switchPortal = (pk: PortalMode) => {
    if (!currentUser) {
      if (pk === 'public') {
        setPortal('public');
        setMobileMenu(false);
        return;
      }
      setPortal('public');
      setRoute('/auth');
      setMobileMenu(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const isSuperOrAdmin = currentUser.role === 'super_admin' || currentUser.role === 'admin';
    if (!isSuperOrAdmin) {
      const access = getEffectiveAccess(currentUser.role, currentUser.profileId);
      if (currentUser.role === 'manager') {
        if (pk === 'admin' && !managerPortalEnabled) {
          addToast('Manager portal view is disabled by Admin');
          return;
        }
        if (pk === 'teacher' || pk === 'student') {
          addToast('Access restricted to your signed-in role');
          return;
        }
      } else if (
        pk === 'admin' ||
        (pk === 'teacher' && currentUser.role !== 'teacher') ||
        (pk === 'student' && currentUser.role !== 'student')
      ) {
        addToast('Access restricted to your signed-in role');
        return;
      }
      if (pk === 'classroom' && !access.classroom) {
        addToast('Virtual Classroom access is disabled for your account by Admin');
        return;
      }
    }

    if (pk === 'classroom') {
      if (currentUser.role === 'student') {
        const fbUid = auth.currentUser?.uid || null;
        const myStudent = students.find(
          (s) => s.id === currentUser.profileId || (fbUid && s.firebaseUid === fbUid)
        );
        const myClasses = myStudent ? classes.filter((cl) => myStudent.courses.includes(cl.courseId)) : [];
        if (myClasses.length === 0) {
          addToast('Please choose and enroll in a course first to unlock your classroom');
          setPortal('student');
          return;
        }
        const preferred =
          myClasses.find((cl) => cl.id === activeClassId) ||
          myClasses.find((cl) => cl.status === 'Live') ||
          myClasses.find((cl) => cl.status === 'Upcoming') ||
          myClasses[0];
        setActiveClassId(preferred.id);
      }
      const fallbackPortal: PortalMode = isSuperOrAdmin
        ? 'admin'
        : currentUser.role === 'manager'
        ? managerPortalEnabled
          ? 'admin'
          : 'public'
        : currentUser.role === 'teacher'
        ? 'teacher'
        : 'student';
      setClassroomReturnPortal(portal === 'classroom' ? fallbackPortal : portal);
    }
    setPortal(pk);
    setMobileMenu(false);
  };

  const availablePortals: [PortalMode, string][] = (() => {
    if (!currentUser) {
      return [];
    }
    if (currentUser.role === 'super_admin' || currentUser.role === 'admin') {
      return [
        ['admin', 'Admin'],
        ['teacher', 'Teacher'],
        ['student', 'Student'],
        ['classroom', 'Classroom'],
      ];
    }
    const access = getEffectiveAccess(currentUser.role, currentUser.profileId);
    if (currentUser.role === 'manager') {
      const list: [PortalMode, string][] = [];
      if (managerPortalEnabled) {
        list.push(['admin', 'Manager']);
      }
      if (access.classroom) {
        list.push(['classroom', 'Classroom']);
      }
      return list;
    }
    const list: [PortalMode, string][] = [
      currentUser.role === 'teacher' ? ['teacher', 'Teacher Portal'] : ['student', 'Student Portal'],
    ];
    if (access.classroom) {
      list.push(['classroom', 'Classroom']);
    }
    return list;
  })();

  const fbMemberUid = auth.currentUser?.uid || null;
  const activeStudent =
    currentUser?.role === 'student'
      ? students.find(
          (s) => s.id === currentUser.profileId || (fbMemberUid && s.firebaseUid === fbMemberUid)
        ) || null
      : null;
  const effectiveEnrolledIds = activeStudent ? activeStudent.courses : enrolledIds;

  const toggleEnroll = (cid: string) => {
    if (activeStudent) {
      const already = activeStudent.courses.includes(cid);
      const nextCourses = already ? activeStudent.courses.filter((x) => x !== cid) : [...activeStudent.courses, cid];
      setStudentsSynced((prev) => prev.map((s) => (s.id === activeStudent.id ? { ...s, courses: nextCourses } : s)));
      setEnrolledIds(nextCourses);
    } else {
      setEnrolledIds((p) => (p.includes(cid) ? p.filter((x) => x !== cid) : [...p, cid]));
    }
  };
  const openTrialModal = (title: string) => setTrialModalTitle(title);

  const formatDurationLabel = (secs: number) => {
    const safe = Math.max(1, Math.round(secs));
    const mins = Math.floor(safe / 60);
    const rem = safe % 60;
    return mins > 0 ? `${mins}m ${rem}s` : `${rem}s`;
  };

  const formatLocalTimestamp = (d = new Date()) => {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  };

  const dismissLiveNotification = (notifId: string) => {
    setLiveNotificationsSynced((prev) => prev.filter((n) => n.id !== notifId));
  };

  const startLiveClassSession = (
    courseId: string,
    teacherId: string,
    bookTitle?: string,
    allowDuplicate = false
  ): { ok: boolean; session?: LiveClass; existingSession?: LiveClass; error?: string } => {
    const course = courses.find((c) => c.id === courseId);
    const teacher = teachers.find((t) => t.id === teacherId);
    if (!course || !teacher) {
      return { ok: false, error: 'Course or teacher assignment not found.' };
    }
    const isAssigned =
      course.teacherId === teacher.id ||
      (course.books || []).some((b) => b.teacherId === teacher.id) ||
      isAdminTierRole(currentUser?.role);
    if (!isAssigned) {
      return { ok: false, error: 'You are not assigned to teach this course.' };
    }

    const existingLive = classes.find((cl) => cl.courseId === courseId && cl.status === 'Live');
    if (existingLive && !allowDuplicate) {
      return {
        ok: false,
        existingSession: existingLive,
        error: `An active live session is already running for "${course.title}". Join it or end it first.`,
      };
    }

    const now = new Date();
    const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const todayDate = now.toISOString().slice(0, 10);
    const enrolledStudentNames = students.filter((s) => s.courses.includes(course.id)).map((s) => s.name);
    const matchedBook = bookTitle || (course.books || []).find((b) => b.teacherId === teacher.id)?.title || course.books?.[0]?.title;

    const upcomingSlot = !allowDuplicate
      ? classes.find((cl) => cl.courseId === course.id && cl.teacherId === teacher.id && cl.status === 'Upcoming')
      : undefined;

    let createdOrActivated: LiveClass;
    if (upcomingSlot) {
      createdOrActivated = {
        ...upcomingSlot,
        status: 'Live',
        date: todayDate,
        time: nowTime,
        startedAtIso: now.toISOString(),
        startedMinsAgo: 0,
        roomLocked: false,
        allowStudentMics: true,
        bookTitle: matchedBook || upcomingSlot.bookTitle,
        students: [],
        att: 0,
        liveActivity: matchedBook ? `Live Lecture · ${matchedBook}` : 'Internal Live Classroom',
      };
      setClassesSynced((prev) => prev.map((cl) => (cl.id === upcomingSlot.id ? createdOrActivated : cl)));
    } else {
      const seqNum = 120 + classes.length + Math.floor(Math.random() * 50);
      createdOrActivated = {
        id: `cl-${Date.now()}`,
        sessionCode: `CLS-${now.getFullYear()}-${seqNum}`,
        title: matchedBook ? `${course.title} — ${matchedBook}` : `${course.title} Live Lecture`,
        courseId: course.id,
        course: course.title,
        bookTitle: matchedBook,
        teacherId: teacher.id,
        teacher: teacher.name,
        students: [],
        type: course.classType || 'Group',
        status: 'Live',
        date: todayDate,
        time: nowTime,
        mins: 60,
        att: 0,
        liveActivity: matchedBook ? `Live Lecture · ${matchedBook}` : 'Internal Live Classroom',
        startedMinsAgo: 0,
        startedAtIso: now.toISOString(),
        roomLocked: false,
        allowStudentMics: true,
      };
      setClassesSynced((prev) => [createdOrActivated, ...prev]);
    }

    const notif: ClassroomNotification = {
      id: `notif-${createdOrActivated.id}-${Date.now()}`,
      sessionId: createdOrActivated.id,
      courseId: course.id,
      courseTitle: course.title,
      teacherId: teacher.id,
      teacherName: teacher.name,
      startedAt: nowTime,
      message: `${teacher.name} started a live class for ${course.title}.`,
    };
    setLiveNotificationsSynced((prev) => [notif, ...prev.filter((n) => n.sessionId !== createdOrActivated.id)]);
    setActiveClassId(createdOrActivated.id);
    setClassroomReturnPortal('teacher');
    setPortal('classroom');
    addToast(`Live class started! ${enrolledStudentNames.length} enrolled student(s) notified.`);
    return { ok: true, session: createdOrActivated };
  };

  const joinLiveClassSession = (
    sessionId: string,
    options?: { audioOnly?: boolean; asObserver?: boolean }
  ): { ok: boolean; error?: string } => {
    const target = classes.find((cl) => cl.id === sessionId);
    if (!target) {
      return { ok: false, error: 'Classroom session not found.' };
    }
    if (target.status === 'Completed' && !options?.asObserver) {
      return { ok: false, error: 'This live classroom session has already ended.' };
    }

    if (options?.asObserver || (portal === 'admin' && (!currentUser || isAdminTierRole(currentUser.role)))) {
      setActiveClassId(target.id);
      setClassroomReturnPortal('admin');
      setPortal('classroom');
      return { ok: true };
    }

    const uidNow = auth.currentUser?.uid || null;
    const joiningAsTeacher = portal === 'teacher' || currentUser?.role === 'teacher';
    if (joiningAsTeacher) {
      const teacherProfile =
        teachers.find((t) => t.id === currentUser?.profileId || (uidNow && t.firebaseUid === uidNow)) ||
        teachers.find((t) => t.id === target.teacherId);
      const targetCourse = courses.find((c) => c.id === target.courseId);
      const isAuthorizedTeacher =
        isAdminTierRole(currentUser?.role) ||
        (teacherProfile &&
          (target.teacherId === teacherProfile.id ||
            targetCourse?.teacherId === teacherProfile.id ||
            (targetCourse?.books || []).some((b) => b.teacherId === teacherProfile.id)));

      if (!isAuthorizedTeacher) {
        return { ok: false, error: 'Only an assigned teacher can host this classroom.' };
      }
      setActiveClassId(target.id);
      setClassroomReturnPortal('teacher');
      setPortal('classroom');
      return { ok: true };
    }

    const stu =
      students.find((s) => s.id === currentUser?.profileId || (uidNow && s.firebaseUid === uidNow)) ||
      (!currentUser ? students[0] : undefined);
    if (!stu) {
      return { ok: false, error: 'Student profile not found. Please sign in again.' };
    }
    if (!stu.courses.includes(target.courseId) && !isAdminTierRole(currentUser?.role)) {
      return { ok: false, error: 'Access denied: you are not enrolled in this course.' };
    }
    if (target.roomLocked) {
      return { ok: false, error: 'This live classroom has been locked by the teacher.' };
    }

    const stuAccount = accounts.find((a) => a.profileId === stu.id && a.role === 'student');
    const tchAccount = accounts.find((a) => a.profileId === target.teacherId && a.role === 'teacher');
    const now = new Date();
    const joinStamp = formatLocalTimestamp(now);

    setAttendanceRecordsSynced((prev) => {
      const alreadyOpen = prev.some((r) => r.sessionId === target.id && r.studentId === stu.id && r.status === 'In Class');
      if (alreadyOpen) return prev;
      const entry: AttendanceRecord = {
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        sessionId: target.id,
        courseId: target.courseId,
        courseTitle: target.course,
        teacherId: target.teacherId,
        teacherAcademyId: tchAccount?.academyId || `TCH-${target.teacherId.toUpperCase()}`,
        teacherName: target.teacher,
        studentId: stu.id,
        studentAcademyId: stuAccount?.academyId || `STU-${stu.id.toUpperCase()}`,
        studentName: stu.name,
        joinTime: joinStamp,
        durationLabel: 'In Class',
        status: 'In Class',
        mode: options?.audioOnly ? 'Audio-Only' : 'Video',
      };
      return [entry, ...prev];
    });

    setClassesSynced((prev) =>
      prev.map((cl) =>
        cl.id === target.id && !cl.students.includes(stu.name)
          ? { ...cl, students: [...cl.students, stu.name], att: cl.att + 1 }
          : cl
      )
    );
    setLiveNotificationsSynced((prev) => prev.filter((n) => n.sessionId !== target.id));
    setActiveClassId(target.id);
    setClassroomReturnPortal('student');
    setPortal('classroom');
    addToast(`Joined ${target.course} live classroom — attendance logged.`);
    return { ok: true };
  };

  const leaveLiveClassSession = (sessionId: string) => {
    const dest = classroomReturnPortal || 'student';
    if (dest === 'student' || currentUser?.role === 'student') {
      const uidNow = auth.currentUser?.uid || null;
      const stu = students.find((s) => s.id === currentUser?.profileId || (uidNow && s.firebaseUid === uidNow));
      const leaveStamp = formatLocalTimestamp(new Date());
      if (stu) {
        setAttendanceRecordsSynced((prev) =>
          prev.map((rec) => {
            if (rec.sessionId === sessionId && rec.studentId === stu.id && rec.status === 'In Class') {
              const joinMs = new Date(rec.joinTime.replace(' ', 'T')).getTime();
              const secs = Number.isFinite(joinMs) ? Math.max(15, Math.round((Date.now() - joinMs) / 1000)) : 320;
              return {
                ...rec,
                leaveTime: leaveStamp,
                durationSeconds: secs,
                durationLabel: formatDurationLabel(secs),
                status: 'Completed',
              };
            }
            return rec;
          })
        );
        addToast('Left classroom — leave time and attendance duration recorded.');
      }
    }
    setClassroomReturnPortal('student');
    setPortal(dest);
  };

  const endLiveClassSession = (sessionId: string) => {
    const now = new Date();
    const leaveStamp = formatLocalTimestamp(now);
    setClassesSynced((prev) =>
      prev.map((cl) =>
        cl.id === sessionId
          ? { ...cl, status: 'Completed', endedAtIso: now.toISOString(), roomLocked: false }
          : cl
      )
    );
    setAttendanceRecordsSynced((prev) =>
      prev.map((rec) => {
        if (rec.sessionId === sessionId && rec.status === 'In Class') {
          const joinMs = new Date(rec.joinTime.replace(' ', 'T')).getTime();
          const secs = Number.isFinite(joinMs) ? Math.max(30, Math.round((now.getTime() - joinMs) / 1000)) : 900;
          return {
            ...rec,
            leaveTime: leaveStamp,
            durationSeconds: secs,
            durationLabel: formatDurationLabel(secs),
            status: 'Completed',
          };
        }
        return rec;
      })
    );
    setLiveNotificationsSynced((prev) => prev.filter((n) => n.sessionId !== sessionId));
    const dest = classroomReturnPortal === 'admin' ? 'admin' : 'teacher';
    setClassroomReturnPortal('student');
    setPortal(dest);
    addToast('Live class ended for all participants. Attendance finalized.');
  };

  const updateClassroomControls = (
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
  ) => {
    const next = classesRef.current.map((cl) => (cl.id === sessionId ? { ...cl, ...patch } : cl));
    classesRef.current = next;
    setClasses(next);
    if (isCloudAdminActive() || isCloudMemberActive()) {
      void updateLiveClassFieldsInFirestore(sessionId, patch);
    }
  };

  const sendPortalMessage = async (input: {
    recipientUid: string;
    recipientName: string;
    text: string;
  }): Promise<boolean> => {
    const cleanText = input.text.trim();
    if (!cleanText || !currentUser) return false;
    const senderUid = auth.currentUser?.uid || currentUser.id;
    const now = new Date();
    const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (isCloudAdminActive() || isCloudMemberActive()) {
      return sendPortalMessageToFirestore({
        senderName: currentUser.name,
        senderRole: currentUser.role,
        recipientUid: input.recipientUid,
        recipientName: input.recipientName,
        text: cleanText,
      });
    }
    setPortalMessages((prev) => [
      ...prev,
      {
        id: `pm-local-${Date.now()}`,
        participants: [senderUid, input.recipientUid],
        senderUid,
        senderName: currentUser.name,
        senderRole: currentUser.role,
        recipientUid: input.recipientUid,
        recipientName: input.recipientName,
        text: cleanText,
        timeLabel,
        createdAtMs: Date.now(),
      },
    ]);
    return true;
  };

  const ctxVal = {
    portal,
    setPortal: (next: React.SetStateAction<PortalMode>) => {
      if (typeof next === 'string') {
        switchPortal(next);
      } else {
        setPortal(next);
      }
    },
    currentUser,
    loginUser,
    logoutUser,
    accounts,
    setAccounts,
    securityLogs,
    setSecurityLogs,
    identityConfig,
    setIdentityConfig,
    pendingPasswordAccountId,
    setPendingPasswordAccountId,
    issuedCredentialSlip,
    setIssuedCredentialSlip,
    sessionExpiresAt,
    authenticateWithAcademyId,
    signInWithAcademyIdCloud,
    completeForcedPasswordChange,
    changeOwnPassword,
    createAcademyAccount,
    resetAccountPassword,
    updateAccountStatus,
    recordSecurityLog,
    heroBanner,
    setHeroBanner: setHeroBannerSynced,
    siteConfig,
    setSiteConfig: setSiteConfigSynced,
    programs,
    setPrograms: setProgramsSynced,
    inquiries,
    setInquiries: setInquiriesSynced,
    submitPublicInquiry,
    enrollDrawerOpen,
    setEnrollDrawerOpen,
    enrollProgramId,
    setEnrollProgramId,
    roleAccess,
    setRoleAccess: setRoleAccessSynced,
    userAccessOverrides,
    setUserAccessOverrides: setUserAccessOverridesSynced,
    managerPortalEnabled,
    setManagerPortalEnabled: setManagerPortalEnabledSynced,
    adminCloudUid,
    activeAdminEmail,
    transferAdminGmail: async (newGmail: string) => {
      const normalized = newGmail.trim().toLowerCase();
      if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
        return { ok: false, error: 'Please enter a valid Gmail address.' };
      }
      if (!isCloudAdminActive()) {
        return { ok: false, error: 'Sign in with the currently connected Admin Gmail first.' };
      }
      if (normalized === getConfiguredAdminGmail()) {
        return { ok: false, error: 'This Gmail is already set as the single Admin account.' };
      }
      try {
        await saveAcademyConfigToFirestore({
          academyName: siteConfigRef.current.academyName,
          academyDomain: identityConfigRef.current.academyDomain,
          activeColorTheme: colorThemeRef.current,
          allowStudentSelfEnrollment: identityConfigRef.current.allowStudentSelfEnrollment,
          nextTeacherSeq: identityConfigRef.current.nextSequenceByPrefix.TCH || 2,
          nextStudentSeq: identityConfigRef.current.nextSequenceByPrefix.STU || 2,
          adminUid: auth.currentUser?.uid,
          adminEmail: normalized,
        });
        recordSecurityLog({
          academyId: 'ADMIN',
          username: normalized,
          actorName: currentUser?.name || 'Academy Admin',
          role: 'admin',
          eventType: 'PERMISSION_UPDATED',
          status: 'Warning',
          detail: `Single Admin Gmail transferred from ${getConfiguredAdminGmail()} to ${normalized}`,
        });
        setConfiguredAdminGmail(normalized);
        setActiveAdminEmail(normalized);
        await signOutFirebase().catch(() => undefined);
        setFirebaseUserEmail(null);
        setAdminCloudUid(null);
        setCurrentUser(null);
        setPortalMessages([]);
        setSessionExpiresAt(null);
        setPortal('public');
        setRoute('/auth');
        addToast(`Admin Gmail updated to ${normalized}. Please sign in with the new Gmail.`);
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not update Admin Gmail in Firebase.';
        return { ok: false, error: msg };
      }
    },
    getEffectiveAccess,
    route,
    navigate,
    lang,
    setLang,
    t,
    theme,
    setTheme,
    colorTheme,
    setColorTheme: setColorThemeSynced,
    teachers,
    setTeachers: setTeachersSynced,
    students,
    setStudents: setStudentsSynced,
    courses,
    setCourses: setCoursesSynced,
    classes,
    setClasses: setClassesSynced,
    attendanceRecords,
    setAttendanceRecords: setAttendanceRecordsSynced,
    liveNotifications,
    dismissLiveNotification,
    startLiveClassSession,
    joinLiveClassSession,
    leaveLiveClassSession,
    endLiveClassSession,
    updateClassroomControls,
    assignments,
    setAssignments: setAssignmentsSynced,
    certificates,
    setCertificates: setCertificatesSynced,
    payments,
    chats,
    setChats,
    portalMessages,
    sendPortalMessage,
    blogs: INITIAL_BLOGS,
    addToast,
    selectedCourseId,
    setSelectedCourseId,
    selectedTeacherId,
    setSelectedTeacherId,
    activeClassId,
    setActiveClassId,
    classroomReturnPortal,
    setClassroomReturnPortal,
    enrolledIds: effectiveEnrolledIds,
    toggleEnroll,
    openTrialModal,
    firebaseUserEmail,
    firebaseAuthReady,
    connectGoogleCloudSync: async (signIntoAdminOnMatch = false) => {
      try {
        signingInRef.current = true;
        const fbUser = await signInWithGooglePopup();
        const cfg = await fetchAcademyConfigFromFirestore().catch(() => null);
        if (cfg?.adminEmail) {
          setConfiguredAdminGmail(cfg.adminEmail);
          setActiveAdminEmail(getConfiguredAdminGmail());
        }
        setFirebaseUserEmail(fbUser.email || null);
        const isAuthorizedAdmin = isFirebaseAdminUser(fbUser);
        if (isAuthorizedAdmin) {
          setAdminCloudUid(fbUser.uid);
          void syncStep2FromCloud();
          const adminEmail = fbUser.email || getConfiguredAdminGmail();
          if (signIntoAdminOnMatch) {
            recordSecurityLog({
              academyId: 'ADMIN',
              username: adminEmail,
              actorName: fbUser.displayName || 'Academy Admin',
              role: 'admin',
              eventType: 'LOGIN_SUCCESS',
              status: 'Success',
              detail: `Admin authenticated via single real Gmail (${adminEmail})`,
            });
            loginUser(
              {
                id: 'admin-google',
                academyId: 'ADMIN',
                username: adminEmail,
                role: 'admin',
                name: fbUser.displayName || 'Academy Admin',
                email: adminEmail,
                mustChangePassword: false,
              },
              'admin'
            );
          } else {
            addToast(`Connected single Admin Gmail (${adminEmail})`);
          }
        } else {
          await signOutFirebase();
          setFirebaseUserEmail(null);
          addToast(
            `Access denied. Only the configured Admin Gmail (${getConfiguredAdminGmail()}) can connect as Admin.`
          );
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
        addToast(msg);
      } finally {
        signingInRef.current = false;
      }
    },
    disconnectGoogleCloudSync: async () => {
      await signOutFirebase();
      setFirebaseUserEmail(null);
      setAdminCloudUid(null);
      if (currentUser?.role === 'admin' || currentUser?.role === 'super_admin') {
        setCurrentUser(null);
        setSessionExpiresAt(null);
        setPortal('public');
        setRoute('/auth');
      }
      addToast('Disconnected Admin Gmail');
    },
    saveCloudAcademyConfig: async () => {
      if (siteSyncTimerRef.current !== null) {
        window.clearTimeout(siteSyncTimerRef.current);
        siteSyncTimerRef.current = null;
      }
      await Promise.all([
        saveAcademyConfigToFirestore({
          academyName: siteConfigRef.current.academyName,
          academyDomain: identityConfig.academyDomain,
          activeColorTheme: colorThemeRef.current,
          allowStudentSelfEnrollment: identityConfig.allowStudentSelfEnrollment,
          nextTeacherSeq: identityConfig.nextSequenceByPrefix.TCH || 2,
          nextStudentSeq: identityConfig.nextSequenceByPrefix.STU || 2,
          adminEmail: getConfiguredAdminGmail(),
        }),
        savePublicSiteSettingsToFirestore(
          siteConfigRef.current,
          heroBannerRef.current,
          colorThemeRef.current
        ),
      ]);
      addToast('Academy & website settings saved to Firestore');
    },
    loadCloudAcademyConfig: async () => {
      const [cloud, pubSite] = await Promise.all([
        fetchAcademyConfigFromFirestore(),
        loadPublicSiteSettingsFromFirestore(),
      ]);
      if (!cloud && !pubSite) {
        addToast('No saved cloud settings found yet. Click Save to Cloud first.');
        return;
      }
      if (pubSite) {
        siteConfigRef.current = pubSite.siteConfig;
        setSiteConfig(pubSite.siteConfig);
        heroBannerRef.current = pubSite.heroBanner;
        setHeroBanner(pubSite.heroBanner);
        colorThemeRef.current = pubSite.activeColorTheme;
        setColorTheme(pubSite.activeColorTheme);
      }
      if (cloud) {
        if (cloud.adminEmail) {
          setConfiguredAdminGmail(cloud.adminEmail);
          setActiveAdminEmail(getConfiguredAdminGmail());
        }
        if (cloud.academyName && !pubSite) {
          setSiteConfig((prev) => ({ ...prev, academyName: cloud.academyName! }));
        }
        if (cloud.activeColorTheme && !pubSite) {
          setColorTheme(cloud.activeColorTheme);
        }
        setIdentityConfig((prev) => ({
          ...prev,
          academyDomain: cloud.academyDomain || prev.academyDomain,
          allowStudentSelfEnrollment:
            typeof cloud.allowStudentSelfEnrollment === 'boolean'
              ? cloud.allowStudentSelfEnrollment
              : prev.allowStudentSelfEnrollment,
          nextSequenceByPrefix: {
            ...prev.nextSequenceByPrefix,
            ...(typeof cloud.nextTeacherSeq === 'number' ? { TCH: cloud.nextTeacherSeq } : {}),
            ...(typeof cloud.nextStudentSeq === 'number' ? { STU: cloud.nextStudentSeq } : {}),
          },
        }));
      }
      addToast('Academy & website settings loaded from Firestore');
    },
    syncAccountToCloud,
    syncStep2FromCloud,
    provisionPresetAccountsToCloud,
  };

  return (
    <AppCtx.Provider value={ctxVal}>
      {portal === 'classroom' && currentUser ? (
        <VirtualClassroom />
      ) : (
        <div className="min-h-screen flex flex-col">
          {portal === 'public' && (
            <div className="bg-brand-shell text-[#ECE6D9] text-[11px] md:text-xs py-2 px-4 text-center font-medium flex items-center justify-center gap-3 border-b border-white/10">
              <span className="inline-flex items-center gap-1.5 text-[#ECE6D9]">
                <Sparkles className="w-3.5 h-3.5 text-[#DFC387] shrink-0" strokeWidth={1.75} />
                <span>{siteConfig.topBannerText}</span>
              </span>
              <button
                onClick={() => {
                  setPortal('public');
                  setEnrollDrawerOpen(true);
                }}
                className="underline text-[#DFC387] font-semibold whitespace-nowrap hover:text-white transition"
              >
                {siteConfig.topBannerCta}
              </button>
            </div>
          )}

          {/* Header & Auth-Gated Portal Navigation */}
          <header className="sticky top-0 z-40 h-16 bg-white/95 dark:bg-[#33312E]/95 backdrop-blur-md border-b border-[#C3C6BF]/80 dark:border-[#4D4A45] px-4">
            <div className="max-w-7xl mx-auto h-full flex items-center justify-between gap-4">
              <div className="flex items-center gap-5">
                <button onClick={() => navigate('/')}>
                  <Logo />
                </button>
                {portal === 'public' && (
                  <nav className="hidden lg:flex items-center gap-1 text-xs font-semibold">
                    {[
                      ['/', t.home],
                      ['/courses', t.courses],
                      ['/teachers', t.teachers],
                      ['/about', t.about],
                      ['/contact', t.contact],
                    ].map(([r, l]) => (
                      <button
                        key={r}
                        onClick={() => navigate(r)}
                        className={`px-3 py-2 rounded-xl transition whitespace-nowrap shrink-0 ${
                          route === r
                            ? 'bg-[#ECE6D9] dark:bg-[#BC984E]/20 text-brand-600 dark:text-[#DFC387] font-bold'
                            : 'text-[#5A5752] dark:text-[#ECE6D9]/80 hover:bg-[#ECE6D9]/60 dark:hover:bg-[#3D3A36]'
                        }`}
                      >
                        {l}
                      </button>
                    ))}
                  </nav>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {availablePortals.length > 0 && (
                  <div className="hidden sm:flex items-center bg-[#ECE6D9] dark:bg-[#3D3A36] p-1 rounded-xl text-[11px] font-semibold">
                    {availablePortals.map(([pk, pl]) => (
                      <button
                        key={pk}
                        onClick={() => switchPortal(pk)}
                        className={`px-2.5 py-1 rounded-lg transition whitespace-nowrap ${
                          portal === pk
                            ? 'bg-brand-600 text-[#FAF8F4] shadow-xs'
                            : 'text-[#5A5752] dark:text-[#C3C6BF] hover:text-[#33312E] dark:hover:text-white'
                        }`}
                      >
                        {pl}
                      </button>
                    ))}
                  </div>
                )}

                <select
                  value={lang}
                  onChange={(e) => setLang(e.target.value as LangCode)}
                  className="px-2.5 py-1.5 rounded-xl border border-[#C3C6BF] dark:border-[#524E49] bg-white dark:bg-[#33312E] text-[#33312E] dark:text-[#ECE6D9] text-xs font-semibold"
                >
                  <option value="en">EN (LTR)</option>
                  <option value="ar">AR (RTL)</option>
                  <option value="ur">UR (RTL)</option>
                </select>

                <button
                  onClick={() => setTheme((th) => (th === 'light' ? 'dark' : 'light'))}
                  className="w-9 h-9 rounded-xl border border-[#C3C6BF] dark:border-[#524E49] flex items-center justify-center text-[#33312E] dark:text-[#ECE6D9] hover:bg-[#ECE6D9]/70 dark:hover:bg-[#3D3A36] transition"
                  title="Toggle Light / Dark Mode"
                >
                  {theme === 'light' ? <Moon className="w-4 h-4" strokeWidth={1.75} /> : <Sun className="w-4 h-4 text-[#DFC387]" strokeWidth={1.75} />}
                </button>

                {currentUser ? (
                  <>
                    <div className="relative">
                      <button
                        onClick={() => setNotifOpen(!notifOpen)}
                        aria-label="Notifications"
                        className="w-9 h-9 rounded-xl border border-[#C3C6BF] dark:border-[#524E49] flex items-center justify-center text-[#33312E] dark:text-[#ECE6D9] hover:bg-[#ECE6D9]/70 dark:hover:bg-[#3D3A36] transition relative"
                      >
                        <Bell className="w-4 h-4" />
                        <span className="w-2 h-2 rounded-full bg-[#E56B6F] absolute top-1.5 end-1.5"></span>
                      </button>
                      {notifOpen && (
                        <div className="absolute end-0 mt-2 w-72 bg-white dark:bg-[#33312E] rounded-2xl border border-[#C3C6BF] dark:border-[#4D4A45] shadow-2xl p-3 space-y-2 text-xs z-50">
                          <div className="font-bold flex justify-between items-center text-[#33312E] dark:text-[#ECE6D9]">
                            <span>Session & Notifications</span>
                            <button onClick={() => setNotifOpen(false)} aria-label="Close notifications" className="p-1 rounded hover:bg-[#ECE6D9] dark:hover:bg-[#3D3A36]">
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="p-2.5 rounded-xl bg-[#ECE6D9]/70 dark:bg-[#BC984E]/20 flex items-center gap-2">
                            <UserCheck className="w-4 h-4 text-brand-600 dark:text-[#DFC387] shrink-0" />
                            <div>
                              <div className="font-bold text-[#33312E] dark:text-[#ECE6D9]">{currentUser.name}</div>
                              <div className="text-[11px] font-mono text-[#66625C] dark:text-[#C3C6BF]">
                                {currentUser.academyId} · @{currentUser.username}
                              </div>
                            </div>
                          </div>
                          <div className="p-2.5 rounded-xl bg-[#F5F2EB] dark:bg-[#3D3A36] flex items-center gap-2">
                            <Clock className="w-4 h-4 text-[#BC984E] shrink-0" />
                            <span>Session policy: {identityConfig.sessionTimeoutMinutes} min timeout active</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-[#F5F2EB] dark:bg-[#3D3A36] flex items-center gap-2">
                            <Video className="w-4 h-4 text-brand-600 dark:text-[#DFC387] shrink-0" />
                            <span>{classes.filter((c) => c.status === 'Live').length} Live Lectures active now in internal classrooms</span>
                          </div>
                          {liveNotifications.slice(0, 2).map((n) => (
                            <div key={n.id} className="p-2.5 rounded-xl bg-[#FDECEC] dark:bg-[#4A2626] border border-[#F4C4C4] dark:border-[#6E3838] space-y-1.5">
                              <div className="font-bold text-[#B83B3E] dark:text-[#F5B7B7]">LIVE NOW · {n.courseTitle}</div>
                              <div className="text-[11px] text-[#5A5752] dark:text-[#ECE6D9]">{n.message}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="hidden md:flex items-center gap-2 ps-2 border-s border-[#C3C6BF] dark:border-[#4D4A45]">
                      <Badge variant="camel">{currentUser.academyId}</Badge>
                      <span className="text-xs font-semibold text-[#33312E] dark:text-[#ECE6D9] max-w-[110px] truncate">{currentUser.name}</span>
                      <Btn size="sm" variant="outline" onClick={logoutUser}>
                        <LogOut className="w-3.5 h-3.5" />
                        Logout
                      </Btn>
                    </div>
                  </>
                ) : (
                  <div className="hidden sm:flex items-center gap-2">
                    <Btn
                      size="sm"
                      variant="gold"
                      onClick={() => {
                        setPortal('public');
                        setEnrollDrawerOpen(true);
                      }}
                    >
                      Enroll Now
                    </Btn>
                    <Btn
                      size="sm"
                      onClick={() => navigate('/auth')}
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      {t.login}
                    </Btn>
                  </div>
                )}

                <button
                  onClick={() => setMobileMenu(!mobileMenu)}
                  aria-label="Open mobile menu"
                  className="sm:hidden p-2 rounded-lg border border-[#C3C6BF] dark:border-[#524E49] text-[#33312E] dark:text-[#ECE6D9]"
                >
                  <Menu className="w-4 h-4" />
                </button>
              </div>
            </div>

            {mobileMenu && (
              <div className="sm:hidden mt-2 p-3 bg-white dark:bg-[#33312E] rounded-2xl border border-[#C3C6BF] dark:border-[#4D4A45] shadow-xl space-y-2 text-xs">
                {currentUser ? (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#5A5752] dark:text-[#ECE6D9] truncate">
                        {currentUser.academyId} · {currentUser.name}
                      </span>
                      <Btn size="sm" variant="outline" onClick={logoutUser}>
                        Logout
                      </Btn>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {availablePortals.map(([pk, pl]) => (
                        <Btn key={pk} size="sm" variant={portal === pk ? 'primary' : 'outline'} onClick={() => switchPortal(pk)}>
                          {pl}
                        </Btn>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Btn
                      size="sm"
                      variant="gold"
                      onClick={() => {
                        setMobileMenu(false);
                        setPortal('public');
                        setEnrollDrawerOpen(true);
                      }}
                    >
                      Enroll Now
                    </Btn>
                    <Btn
                      size="sm"
                      onClick={() => navigate('/auth')}
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      Sign In
                    </Btn>
                  </div>
                )}
                <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-[#C3C6BF]/60 dark:border-[#4D4A45]">
                  {[
                    ['/', t.home],
                    ['/courses', t.courses],
                    ['/teachers', t.teachers],
                    ['/about', t.about],
                    ['/contact', t.contact],
                  ].map(([r, l]) => (
                    <button key={r} onClick={() => navigate(r)} className="p-2 rounded-lg bg-[#F5F2EB] dark:bg-[#3D3A36] font-semibold">
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </header>

          {/* Active Portal Render */}
          <div className="flex-1">
            {portal === 'public' && <PublicSite />}
            {portal === 'admin' &&
              currentUser &&
              (currentUser.role === 'super_admin' ||
                currentUser.role === 'admin' ||
                (currentUser.role === 'manager' && managerPortalEnabled)) && <AdminPanel />}
            {portal === 'teacher' &&
              currentUser &&
              (currentUser.role === 'teacher' ||
                currentUser.role === 'super_admin' ||
                currentUser.role === 'admin') && <TeacherPortal />}
            {portal === 'student' &&
              currentUser &&
              (currentUser.role === 'student' ||
                currentUser.role === 'super_admin' ||
                currentUser.role === 'admin') && <StudentPortal />}
          </div>

          {portal === 'public' && (
            <footer className="bg-brand-shell text-[#ECE6D9] border-t border-white/10">
              <div className="max-w-7xl mx-auto px-4 py-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
                <div className="space-y-3">
                  <Logo dark />
                  <p className="text-[#ECE6D9]/80 leading-relaxed">{siteConfig.footerTagline}</p>
                  <div className="text-[11px] text-[#ECE6D9]/75 space-y-1">
                    <div>{siteConfig.contactEmail}</div>
                    <div>{siteConfig.contactPhone}</div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="font-bold text-white uppercase tracking-wider">Seminary & Courses</div>
                  {[
                    ['/courses', 'All Courses'],
                    ['/teachers', 'Scholars Directory'],
                    ['/about', 'About & Vision'],
                    ['/contact', 'Contact Admissions'],
                  ].map(([r, l]) => (
                    <button key={r} onClick={() => navigate(r)} className="block hover:text-brand-glow">
                      {l}
                    </button>
                  ))}
                </div>
                <div className="space-y-2">
                  <div className="font-bold text-white uppercase tracking-wider">Portals</div>
                  {availablePortals
                    .filter(([pk]) => pk !== 'public')
                    .map(([pk, pl]) => (
                      <button key={pk} onClick={() => switchPortal(pk)} className="block hover:text-brand-glow">
                        {pl}
                      </button>
                    ))}
                  {currentUser ? (
                    <button onClick={logoutUser} className="block text-brand-glow hover:underline">
                      Sign Out ({currentUser.username})
                    </button>
                  ) : (
                    <button
                      onClick={() => navigate('/auth')}
                      className="block text-brand-glow hover:underline"
                    >
                      Sign In
                    </button>
                  )}
                </div>
                <div className="space-y-2">
                  <div className="font-bold text-white uppercase tracking-wider">Legal & Support</div>
                  <button onClick={() => navigate('/legal')} className="block hover:text-brand-glow">
                    Privacy, Terms & Refund Policy
                  </button>
                  <button onClick={() => navigate('/contact')} className="block hover:text-brand-glow">
                    Contact Admissions
                  </button>
                  <button onClick={() => navigate('/auth')} className="block hover:text-brand-glow">
                    Account Recovery
                  </button>
                </div>
              </div>
              <div className="border-t border-white/10 py-4 text-center text-[11px] text-[#ECE6D9]/70">
                © 2026 eMahad
              </div>
            </footer>
          )}

          {/* Global Issued Credentials Slip Modal */}
          <CredentialSlipModal />

          {/* Consultation / Trial Modal */}
          <Modal open={!!trialModalTitle} onClose={() => setTrialModalTitle(null)} title={`Academic Consultation — ${trialModalTitle}`}>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const cleanName = trialForm.name.trim();
                const cleanPhone = trialForm.phone.trim();
                if (!cleanName || !cleanPhone) return;
                const chosenCourse = courses.find((c) => c.id === trialForm.courseId);
                const req: PublicInquiry = {
                  id: `trl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                  requestType: 'Trial',
                  name: cleanName,
                  email: trialForm.email.trim(),
                  phone: cleanPhone,
                  courseIds: chosenCourse ? [chosenCourse.id] : undefined,
                  courseTitles: chosenCourse ? [chosenCourse.title] : undefined,
                  programInterest: `${trialModalTitle || 'Consultation'} · ${trialForm.scholarPref}`,
                  message: `Trial consultation requested for ${chosenCourse?.title || 'Academy Course'} (${trialForm.scholarPref}). Topic: ${trialModalTitle || 'Placement'}.`,
                  date: new Date().toISOString().slice(0, 10),
                  status: 'New',
                };
                await submitPublicInquiry(req);
                setTrialForm({
                  name: '',
                  phone: '',
                  email: '',
                  courseId: courses.find((c) => c.status === 'Published')?.id || 'c1',
                  scholarPref: 'Either Available Scholar',
                });
                setTrialModalTitle(null);
                addToast('Consultation request sent to eMahad Administration!');
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="font-bold block mb-1">Student Full Name *</label>
                <input
                  required
                  value={trialForm.name}
                  onChange={(e) => setTrialForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#C3C6BF] dark:border-[#524E49] bg-[#F5F2EB] dark:bg-[#3D3A36]"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">WhatsApp / Contact Phone *</label>
                <input
                  required
                  value={trialForm.phone}
                  onChange={(e) => setTrialForm((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#C3C6BF] dark:border-[#524E49] bg-[#F5F2EB] dark:bg-[#3D3A36]"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Personal Email (Optional)</label>
                <input
                  type="email"
                  value={trialForm.email}
                  onChange={(e) => setTrialForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#C3C6BF] dark:border-[#524E49] bg-[#F5F2EB] dark:bg-[#3D3A36]"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Course</label>
                <select
                  value={trialForm.courseId}
                  onChange={(e) => setTrialForm((p) => ({ ...p, courseId: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#C3C6BF] dark:border-[#524E49] bg-[#F5F2EB] dark:bg-[#3D3A36]"
                >
                  {courses.filter((c) => c.status === 'Published').map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">Scholar Preference</label>
                <select
                  value={trialForm.scholarPref}
                  onChange={(e) => setTrialForm((p) => ({ ...p, scholarPref: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#C3C6BF] dark:border-[#524E49] bg-[#F5F2EB] dark:bg-[#3D3A36]"
                >
                  <option>Prefer Male Scholar</option>
                  <option>Prefer Female Aalima</option>
                  <option>Either Available Scholar</option>
                </select>
              </div>
              <Btn type="submit" variant="gold" className="w-full">
                Submit Consultation Request
              </Btn>
            </form>
          </Modal>

          {/* Toast Notification Stack */}
          <div className="fixed bottom-4 end-4 z-50 space-y-2 max-w-xs">
            {toasts.map((ts) => (
              <div
                key={ts.id}
                className="bg-brand-shell text-white border border-brand-400/50 px-4 py-2.5 rounded-xl shadow-xl text-xs font-semibold flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-brand-glow shrink-0" />
                <span>{ts.msg}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </AppCtx.Provider>
  );
}
