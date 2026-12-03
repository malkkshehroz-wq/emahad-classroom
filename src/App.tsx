import React, { useEffect, useState } from 'react';
import { Bell, CheckCircle2, Clock, LogIn, LogOut, Menu, Moon, Sparkles, Sun, UserCheck, Video, X } from 'lucide-react';
import {
  buildInitialAccounts,
  buildVirtualAcademyEmail,
  formatAcademyId,
  generateSaltDemo,
  generateSecureTempPassword,
  hashPasswordDemo,
  INITIAL_IDENTITY_CONFIG,
  INITIAL_SECURITY_LOGS,
  isAdminTierRole,
  ROLE_LABELS,
  suggestUniqueUsername,
  verifyPasswordDemo,
} from './authData';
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
  AcademyAccount,
  AccountStatus,
  AttendanceRecord,
  AuthUser,
  ClassroomNotification,
  ColorThemeId,
  HeroBannerConfig,
  IdentityGovernanceConfig,
  IssuedCredentialSlip,
  LangCode,
  LiveClass,
  LoginSecurityLog,
  PortalMode,
  RoleModuleAccess,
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
  const [enrollProgramId, setEnrollProgramId] = useState(INITIAL_PROGRAMS[0]?.id || 'prog-alim');
  const [askMeOpen, setAskMeOpen] = useState(false);
  const [assignments, setAssignments] = useState(INITIAL_ASSIGNMENTS);
  const [payments] = useState(INITIAL_PAYMENTS);
  const [chats, setChats] = useState(INITIAL_CHATS);
  const [selectedCourseId, setSelectedCourseId] = useState('c1');
  const [selectedTeacherId, setSelectedTeacherId] = useState('t1');
  const [activeClassId, setActiveClassId] = useState('cl1');
  const [classroomReturnPortal, setClassroomReturnPortal] = useState<PortalMode>('student');
  const [enrolledIds, setEnrolledIds] = useState(['c1', 'c3']);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [trialModalTitle, setTrialModalTitle] = useState<string | null>(null);

  // Academy ID & Identity Governance State
  const [identityConfig, setIdentityConfig] = useState<IdentityGovernanceConfig>(INITIAL_IDENTITY_CONFIG);
  const [accounts, setAccounts] = useState<AcademyAccount[]>(() => buildInitialAccounts(INITIAL_TEACHERS, INITIAL_STUDENTS));
  const [securityLogs, setSecurityLogs] = useState<LoginSecurityLog[]>(INITIAL_SECURITY_LOGS);
  const [pendingPasswordAccountId, setPendingPasswordAccountId] = useState<string | null>(null);
  const [issuedCredentialSlip, setIssuedCredentialSlip] = useState<IssuedCredentialSlip | null>(null);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null);

  const t = I18N[lang];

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
    const defaultPortal: PortalMode =
      targetPortal || (isAdminTierRole(user.role) ? 'admin' : user.role === 'teacher' ? 'teacher' : 'student');
    setPortal(defaultPortal);
    setRoute('/');
    setMobileMenu(false);
    addToast(`Signed in as ${user.name} (${user.academyId})`);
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
    setCurrentUser(null);
    setSessionExpiresAt(null);
    setPendingPasswordAccountId(null);
    setPortal('public');
    setRoute('/');
    setNotifOpen(false);
    setMobileMenu(false);
    addToast('Signed out cleanly');
  };

  const authenticateWithAcademyId = (identifier: string, password: string, rememberMe: boolean): AuthAttemptResult => {
    const needle = identifier.trim().toLowerCase();
    const matched = accounts.find(
      (a) => a.academyId.toLowerCase() === needle || a.username.toLowerCase() === needle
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

    const valid = verifyPasswordDemo(matched.passwordSalt, matched.passwordHash, password);
    if (!valid) {
      const nextAttempts = matched.failedAttempts + 1;
      const maxAtt = Math.max(2, identityConfig.maxLoginAttempts);
      if (nextAttempts >= maxAtt) {
        const lockedUntilIso = new Date(Date.now() + identityConfig.lockoutMinutes * 60 * 1000).toISOString();
        setAccounts((prev) =>
          prev.map((a) =>
            a.id === matched.id
              ? { ...a, failedAttempts: nextAttempts, status: 'Locked', lockedUntil: lockedUntilIso }
              : a
          )
        );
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

      setAccounts((prev) =>
        prev.map((a) => (a.id === matched.id ? { ...a, failedAttempts: nextAttempts } : a))
      );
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
        localStorage.setItem(REMEMBERED_ID_KEY, matched.role === 'manager' || matched.role === 'super_admin' || matched.role === 'admin' ? matched.username : matched.academyId);
      } else {
        localStorage.removeItem(REMEMBERED_ID_KEY);
      }
    } catch {
      // ignore storage errors
    }

    const stamp = formatUtcTimestamp();
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === matched.id
          ? {
              ...a,
              failedAttempts: 0,
              lockedUntil: undefined,
              status: a.status === 'Locked' ? 'Active' : a.status,
              lastLoginAt: stamp,
              lastLoginIp: '192.168.10.24',
            }
          : a
      )
    );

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

  const completeForcedPasswordChange = (accountId: string, newPassword: string): { ok: boolean; error?: string } => {
    const acc = accounts.find((a) => a.id === accountId);
    if (!acc) return { ok: false, error: 'Account not found.' };
    if (verifyPasswordDemo(acc.passwordSalt, acc.passwordHash, newPassword)) {
      return { ok: false, error: 'New password cannot be identical to your temporary password.' };
    }
    const newSalt = generateSaltDemo(acc.academyId);
    const newHash = hashPasswordDemo(newSalt, newPassword);
    const stamp = formatUtcTimestamp();

    setAccounts((prev) =>
      prev.map((a) =>
        a.id === acc.id
          ? {
              ...a,
              passwordSalt: newSalt,
              passwordHash: newHash,
              mustChangePassword: false,
              status: a.status === 'Pending Activation' || a.status === 'Locked' ? 'Active' : a.status,
              failedAttempts: 0,
              lockedUntil: undefined,
              lastLoginAt: stamp,
            }
          : a
      )
    );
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

  const changeOwnPassword = (
    accountId: string,
    currentPassword: string,
    newPassword: string
  ): { ok: boolean; error?: string } => {
    const acc = accounts.find((a) => a.id === accountId);
    if (!acc) return { ok: false, error: 'Account record not found.' };
    if (!verifyPasswordDemo(acc.passwordSalt, acc.passwordHash, currentPassword)) {
      return { ok: false, error: 'Current password is incorrect.' };
    }
    if (newPassword.length < identityConfig.minPasswordLength) {
      return { ok: false, error: `New password must be at least ${identityConfig.minPasswordLength} characters.` };
    }
    if (verifyPasswordDemo(acc.passwordSalt, acc.passwordHash, newPassword)) {
      return { ok: false, error: 'New password must be different from your current password.' };
    }
    const newSalt = generateSaltDemo(acc.academyId);
    const newHash = hashPasswordDemo(newSalt, newPassword);
    setAccounts((prev) =>
      prev.map((a) => (a.id === acc.id ? { ...a, passwordSalt: newSalt, passwordHash: newHash, mustChangePassword: false } : a))
    );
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
      setIdentityConfig((prev) => ({
        ...prev,
        nextSequenceByPrefix: {
          ...prev.nextSequenceByPrefix,
          [prefix]: seq + 1,
        },
      }));
    }
    setAccounts((prev) => [newAccount, ...prev]);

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
    const target = accounts.find((a) => a.id === accountId);
    if (!target) return null;
    const tempPassword = generateSecureTempPassword(Math.max(10, identityConfig.minPasswordLength));
    const salt = generateSaltDemo(target.academyId);
    const hash = hashPasswordDemo(salt, tempPassword);

    setAccounts((prev) =>
      prev.map((a) =>
        a.id === accountId
          ? {
              ...a,
              passwordSalt: salt,
              passwordHash: hash,
              mustChangePassword: true,
              failedAttempts: 0,
              lockedUntil: undefined,
              status: a.status === 'Locked' ? 'Pending Activation' : a.status,
            }
          : a
      )
    );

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
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === accountId
          ? {
              ...a,
              status,
              failedAttempts: status === 'Active' ? 0 : a.failedAttempts,
              lockedUntil: status === 'Active' ? undefined : a.lockedUntil,
            }
          : a
      )
    );
    if (target.profileId && target.role === 'teacher') {
      const mappedTeacherStatus = status === 'Active' || status === 'Pending Activation' ? 'Approved' : 'Suspended';
      setTeachers((prev) =>
        prev.map((tr) => (tr.id === target.profileId ? { ...tr, status: mappedTeacherStatus, verified: mappedTeacherStatus === 'Approved' } : tr))
      );
    }
    if (target.profileId && target.role === 'student') {
      const mappedStudentStatus = status === 'Active' || status === 'Pending Activation' ? 'Active' : status;
      setStudents((prev) =>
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
    if (currentUser && !isAdminTierRole(currentUser.role)) {
      const access = getEffectiveAccess(currentUser.role, currentUser.profileId);
      if (pk === 'admin' || (pk === 'teacher' && currentUser.role !== 'teacher') || (pk === 'student' && currentUser.role !== 'student')) {
        addToast('Access restricted to your signed-in role');
        return;
      }
      if (pk === 'classroom' && !access.classroom) {
        addToast('Virtual Classroom access is disabled for your account by Admin');
        return;
      }
    }
    if (pk === 'classroom') {
      if (currentUser?.role === 'student') {
        const myStudent = students.find((s) => s.id === currentUser.profileId) || students[0];
        const myClasses = classes.filter((cl) => myStudent.courses.includes(cl.courseId));
        if (myClasses.length === 0) {
          addToast('Please choose and enroll in a course first to unlock your classroom');
          setPortal('student');
          return;
        }
        const preferred =
          myClasses.find((cl) => cl.id === activeClassId) ||
          myClasses.find((cl) => cl.status === 'Live') ||
          myClasses[0];
        setActiveClassId(preferred.id);
      }
      const fallbackPortal: PortalMode =
        !currentUser || isAdminTierRole(currentUser.role)
          ? 'admin'
          : currentUser.role === 'teacher'
          ? 'teacher'
          : 'student';
      setClassroomReturnPortal(portal === 'classroom' ? fallbackPortal : portal);
    }
    setPortal(pk);
    setMobileMenu(false);
  };

  const availablePortals: [PortalMode, string][] = (() => {
    if (!currentUser || isAdminTierRole(currentUser.role)) {
      return [
        ['public', 'Website'],
        ['admin', currentUser?.role === 'manager' ? 'Manager' : 'Admin'],
        ['teacher', 'Teacher'],
        ['student', 'Student'],
        ['classroom', 'Classroom'],
      ];
    }
    const access = getEffectiveAccess(currentUser.role, currentUser.profileId);
    const list: [PortalMode, string][] = [
      ['public', 'Website'],
      currentUser.role === 'teacher' ? ['teacher', 'Teacher Portal'] : ['student', 'Student Portal'],
    ];
    if (access.classroom) {
      list.push(['classroom', 'Classroom']);
    }
    return list;
  })();

  const activeStudent = currentUser?.role === 'student' ? students.find((s) => s.id === currentUser.profileId) || students[0] : null;
  const effectiveEnrolledIds = activeStudent ? activeStudent.courses : enrolledIds;

  const toggleEnroll = (cid: string) => {
    if (activeStudent) {
      const already = activeStudent.courses.includes(cid);
      const nextCourses = already ? activeStudent.courses.filter((x) => x !== cid) : [...activeStudent.courses, cid];
      setStudents((prev) => prev.map((s) => (s.id === activeStudent.id ? { ...s, courses: nextCourses } : s)));
      setEnrolledIds(nextCourses);
      if (!already) {
        setClasses((prev) =>
          prev.map((cl) =>
            cl.courseId === cid && !cl.students.includes(activeStudent.name)
              ? { ...cl, students: [...cl.students, activeStudent.name] }
              : cl
          )
        );
      }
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
    setLiveNotifications((prev) => prev.filter((n) => n.id !== notifId));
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
        students: Array.from(new Set([...upcomingSlot.students, ...enrolledStudentNames])),
        liveActivity: matchedBook ? `Live Lecture · ${matchedBook}` : 'Internal Live Classroom',
      };
      setClasses((prev) => prev.map((cl) => (cl.id === upcomingSlot.id ? createdOrActivated : cl)));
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
        students: enrolledStudentNames,
        type: course.classType || 'Group',
        status: 'Live',
        date: todayDate,
        time: nowTime,
        mins: 60,
        att: enrolledStudentNames.length,
        liveActivity: matchedBook ? `Live Lecture · ${matchedBook}` : 'Internal Live Classroom',
        startedMinsAgo: 0,
        startedAtIso: now.toISOString(),
        roomLocked: false,
        allowStudentMics: true,
      };
      setClasses((prev) => [createdOrActivated, ...prev]);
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
    setLiveNotifications((prev) => [notif, ...prev.filter((n) => n.sessionId !== createdOrActivated.id)]);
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

    const joiningAsTeacher = portal === 'teacher' || currentUser?.role === 'teacher';
    if (joiningAsTeacher) {
      const teacherProfile = teachers.find((t) => t.id === currentUser?.profileId) || teachers.find((t) => t.id === target.teacherId) || teachers[0];
      const targetCourse = courses.find((c) => c.id === target.courseId);
      const isAuthorizedTeacher =
        isAdminTierRole(currentUser?.role) ||
        target.teacherId === teacherProfile.id ||
        targetCourse?.teacherId === teacherProfile.id ||
        (targetCourse?.books || []).some((b) => b.teacherId === teacherProfile.id);

      if (!isAuthorizedTeacher) {
        return { ok: false, error: 'Only an assigned teacher can host this classroom.' };
      }
      setActiveClassId(target.id);
      setClassroomReturnPortal('teacher');
      setPortal('classroom');
      return { ok: true };
    }

    const stu = students.find((s) => s.id === currentUser?.profileId) || students[0];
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

    setAttendanceRecords((prev) => {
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

    setClasses((prev) =>
      prev.map((cl) =>
        cl.id === target.id && !cl.students.includes(stu.name)
          ? { ...cl, students: [...cl.students, stu.name], att: cl.att + 1 }
          : cl
      )
    );
    setLiveNotifications((prev) => prev.filter((n) => n.sessionId !== target.id));
    setActiveClassId(target.id);
    setClassroomReturnPortal('student');
    setPortal('classroom');
    addToast(`Joined ${target.course} live classroom — attendance logged.`);
    return { ok: true };
  };

  const leaveLiveClassSession = (sessionId: string) => {
    const dest = classroomReturnPortal || 'student';
    if (dest === 'student' || currentUser?.role === 'student') {
      const stu = students.find((s) => s.id === currentUser?.profileId) || students[0];
      const leaveStamp = formatLocalTimestamp(new Date());
      setAttendanceRecords((prev) =>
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
    setClassroomReturnPortal('student');
    setPortal(dest);
  };

  const endLiveClassSession = (sessionId: string) => {
    const now = new Date();
    const leaveStamp = formatLocalTimestamp(now);
    setClasses((prev) =>
      prev.map((cl) =>
        cl.id === sessionId
          ? { ...cl, status: 'Completed', endedAtIso: now.toISOString(), roomLocked: false }
          : cl
      )
    );
    setAttendanceRecords((prev) =>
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
    setLiveNotifications((prev) => prev.filter((n) => n.sessionId !== sessionId));
    const dest = classroomReturnPortal === 'admin' ? 'admin' : 'teacher';
    setClassroomReturnPortal('student');
    setPortal(dest);
    addToast('Live class ended for all participants. Attendance finalized.');
  };

  const updateClassroomControls = (
    sessionId: string,
    patch: Partial<Pick<LiveClass, 'allowStudentMics' | 'roomLocked' | 'liveActivity'>>
  ) => {
    setClasses((prev) => prev.map((cl) => (cl.id === sessionId ? { ...cl, ...patch } : cl)));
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
    completeForcedPasswordChange,
    changeOwnPassword,
    createAcademyAccount,
    resetAccountPassword,
    updateAccountStatus,
    recordSecurityLog,
    heroBanner,
    setHeroBanner,
    siteConfig,
    setSiteConfig,
    programs,
    setPrograms,
    inquiries,
    setInquiries,
    enrollDrawerOpen,
    setEnrollDrawerOpen,
    enrollProgramId,
    setEnrollProgramId,
    askMeOpen,
    setAskMeOpen,
    roleAccess,
    setRoleAccess,
    userAccessOverrides,
    setUserAccessOverrides,
    getEffectiveAccess,
    route,
    navigate,
    lang,
    setLang,
    t,
    theme,
    setTheme,
    colorTheme,
    setColorTheme,
    teachers,
    setTeachers,
    students,
    setStudents,
    courses,
    setCourses,
    classes,
    setClasses,
    attendanceRecords,
    setAttendanceRecords,
    liveNotifications,
    dismissLiveNotification,
    startLiveClassSession,
    joinLiveClassSession,
    leaveLiveClassSession,
    endLiveClassSession,
    updateClassroomControls,
    assignments,
    setAssignments,
    payments,
    chats,
    setChats,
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
  };

  return (
    <AppCtx.Provider value={ctxVal}>
      {portal === 'classroom' ? (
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
                    <Btn size="sm" onClick={() => navigate('/auth')}>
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
                  <>
                    <div className="grid grid-cols-3 gap-1.5">
                      {availablePortals.map(([pk, pl]) => (
                        <Btn key={pk} size="sm" variant={portal === pk ? 'primary' : 'outline'} onClick={() => switchPortal(pk)}>
                          {pl}
                        </Btn>
                      ))}
                    </div>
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
                      <Btn size="sm" onClick={() => navigate('/auth')}>
                        <LogIn className="w-3.5 h-3.5" />
                        Sign In
                      </Btn>
                    </div>
                  </>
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
            {portal === 'admin' && (!currentUser || isAdminTierRole(currentUser.role)) && <AdminPanel />}
            {portal === 'teacher' && (!currentUser || currentUser.role === 'teacher' || isAdminTierRole(currentUser.role)) && <TeacherPortal />}
            {portal === 'student' && (!currentUser || currentUser.role === 'student' || isAdminTierRole(currentUser.role)) && <StudentPortal />}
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
                    <button onClick={() => navigate('/auth')} className="block text-brand-glow hover:underline">
                      Login Page Preview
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
              onSubmit={(e) => {
                e.preventDefault();
                setTrialModalTitle(null);
                addToast('Consultation & placement session booked! Check Student Portal.');
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="font-bold block mb-1">Student Full Name *</label>
                <input required className="w-full px-3 py-2.5 rounded-xl border border-[#C3C6BF] dark:border-[#524E49] bg-[#F5F2EB] dark:bg-[#3D3A36]" />
              </div>
              <div>
                <label className="font-bold block mb-1">WhatsApp / Contact Phone *</label>
                <input
                  required
                  className="w-full px-3 py-2.5 rounded-xl border border-[#C3C6BF] dark:border-[#524E49] bg-[#F5F2EB] dark:bg-[#3D3A36]"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Personal Email (Optional)</label>
                <input
                  type="email"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#C3C6BF] dark:border-[#524E49] bg-[#F5F2EB] dark:bg-[#3D3A36]"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Course</label>
                <select className="w-full px-3 py-2.5 rounded-xl border border-[#C3C6BF] dark:border-[#524E49] bg-[#F5F2EB] dark:bg-[#3D3A36]">
                  {courses.filter((c) => c.status === 'Published').map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">Scholar Preference</label>
                <select className="w-full px-3 py-2.5 rounded-xl border border-[#C3C6BF] dark:border-[#524E49] bg-[#F5F2EB] dark:bg-[#3D3A36]">
                  <option>Prefer Male Scholar</option>
                  <option>Prefer Female Aalima</option>
                  <option>Either Available Scholar</option>
                </select>
              </div>
              <Btn type="submit" variant="gold" className="w-full">
                Confirm Academic Consultation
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
