import {
  AcademyAccount,
  AccountRole,
  IdentityGovernanceConfig,
  LangCode,
  LoginSecurityLog,
  Student,
  Teacher,
  UserRole,
} from './types';

export const isAdminTierRole = (role?: UserRole): boolean =>
  role === 'super_admin' || role === 'admin' || role === 'manager';

export const ROLE_LABELS: Record<AccountRole, Record<LangCode, string>> = {
  super_admin: { en: 'Super Admin', ar: 'المدير الأعلى', ur: 'سپرایڈمن' },
  admin: { en: 'Admin', ar: 'مدير النظام', ur: 'ایڈمن' },
  manager: { en: 'Manager', ar: 'مشرف أكاديمي', ur: 'مینیجر' },
  teacher: { en: 'Teacher', ar: 'معلم / عالم', ur: 'استاد / عالم' },
  student: { en: 'Student', ar: 'طالب', ur: 'طالب علم' },
};

// Pure synchronous salted digest so client demo models never store plaintext passwords
export function hashPasswordDemo(salt: string, plainPassword: string): string {
  const input = `${salt}::eMahadAuth::${plainPassword}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let round = 0; round < 64; round++) {
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 ^= ch ^ ((round + i) & 0xff);
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= (ch << 3) | (h1 >>> 29);
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    h1 ^= h2 >>> 13;
    h2 ^= h1 >>> 15;
  }
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `sha256-demo$${hex1}${hex2}`;
}

export function verifyPasswordDemo(salt: string, storedHash: string, candidate: string): boolean {
  return hashPasswordDemo(salt, candidate) === storedHash;
}

export function generateSaltDemo(seed?: string): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint32Array(2);
    crypto.getRandomValues(arr);
    return `s_${arr[0].toString(16)}${arr[1].toString(16)}`;
  }
  return `s_${(seed || Date.now().toString(36)).replace(/[^a-z0-9]/gi, '')}`;
}

export function generateSecureTempPassword(length = 10): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*';
  const all = upper + lower + digits + symbols;

  const pick = (pool: string): string => {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      return pool[buf[0] % pool.length];
    }
    return pool[Math.floor(Math.random() * pool.length)];
  };

  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  while (chars.length < length) {
    chars.push(pick(all));
  }
  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      j = buf[0] % (i + 1);
    }
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export function formatAcademyId(prefix: string, sequence: number, padding = 4): string {
  const cleanPrefix = (prefix || 'USR').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'USR';
  const numStr = String(Math.max(1, sequence)).padStart(Math.max(3, padding), '0');
  return `${cleanPrefix}-${numStr}`;
}

export function suggestUniqueUsername(
  name: string,
  existingAccounts: AcademyAccount[],
  preferredUsername?: string
): string {
  const taken = new Set(existingAccounts.map((a) => a.username.toLowerCase()));
  const raw = (preferredUsername || name)
    .toLowerCase()
    .replace(/\b(shaykh|dr|mufti|maulana|ustadha|ustadh|prof)\.?\b/g, ' ')
    .replace(/[^a-z0-9\s._-]/g, '')
    .trim()
    .replace(/[\s]+/g, '.')
    .replace(/\.+/g, '.')
    .replace(/^\.|\.$/g, '');

  const base = raw || 'member';
  if (!taken.has(base)) return base;
  let suffix = 2;
  while (taken.has(`${base}${suffix}`)) {
    suffix++;
  }
  return `${base}${suffix}`;
}

export function buildVirtualAcademyEmail(username: string, domain: string): string {
  const cleanUser = username.toLowerCase().replace(/[^a-z0-9._-]/g, '') || 'member';
  const cleanDomain = (domain || 'emahad.edu').toLowerCase().replace(/[^a-z0-9.-]/g, '') || 'emahad.edu';
  return `${cleanUser}@${cleanDomain}`;
}

export function evaluatePasswordStrength(
  password: string,
  minLength = 8
): {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Weak' | 'Fair' | 'Good' | 'Strong';
  checks: {
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasDigit: boolean;
    hasSymbol: boolean;
  };
} {
  const checks = {
    minLength: password.length >= minLength,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasDigit: /[0-9]/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password),
  };
  const passed = Object.values(checks).filter(Boolean).length;
  const score = (passed <= 1 ? 1 : passed === 2 ? 2 : passed === 3 || passed === 4 ? 3 : 4) as 0 | 1 | 2 | 3 | 4;
  const label = score === 1 ? 'Weak' : score === 2 ? 'Fair' : score === 3 ? 'Good' : 'Strong';
  return {
    score: password.length === 0 ? 0 : score,
    label,
    checks,
  };
}

export const INITIAL_IDENTITY_CONFIG: IdentityGovernanceConfig = {
  academyDomain: 'emahad.edu',
  idPrefixes: {
    super_admin: 'ADMIN',
    admin: 'ADMIN',
    manager: 'MGR',
    teacher: 'TCH',
    student: 'STU',
  },
  idDigitPadding: 4,
  nextSequenceByPrefix: {
    TCH: 11,
    STU: 21,
  },
  maxLoginAttempts: 5,
  lockoutMinutes: 15,
  sessionTimeoutMinutes: 60,
  allowStudentSelfEnrollment: true,
  requirePasswordChangeOnFirstLogin: true,
  autoGenerateVirtualEmail: true,
  minPasswordLength: 8,
};

// Demo seed helper (salted hashes derived on module init; demo reference only lists preset login identifiers)
const seedCredential = (saltSeed: string, demoSecret: string) => {
  const salt = `seed_${saltSeed}`;
  return {
    passwordSalt: salt,
    passwordHash: hashPasswordDemo(salt, demoSecret),
  };
};

export const DEMO_LOGIN_PRESETS: {
  role: AccountRole;
  academyId: string;
  username: string;
  demoPass: string;
  note: string;
}[] = [
  {
    role: 'super_admin',
    academyId: 'admin',
    username: 'admin',
    demoPass: 'Emahad@2026!',
    note: 'Single Admin (full access & governance)',
  },
  {
    role: 'manager',
    academyId: 'mgr.hassan',
    username: 'mgr.hassan',
    demoPass: 'Manager@2026!',
    note: 'Manager 1 (academic coordination)',
  },
  {
    role: 'manager',
    academyId: 'mgr.nadia',
    username: 'mgr.nadia',
    demoPass: 'Manager@2026!',
    note: 'Manager 2 (scheduling & supervision)',
  },
  {
    role: 'teacher',
    academyId: 'TCH-0001',
    username: 'abdullah.mansoor',
    demoPass: 'Scholar@2026!',
    note: 'Shaykh Dr. Abdullah (teacher dashboard)',
  },
  {
    role: 'teacher',
    academyId: 'TCH-0006',
    username: 'hamza.sindi',
    demoPass: 'Temp#Hamza6',
    note: 'First-login password change demo',
  },
  {
    role: 'student',
    academyId: 'STU-0001',
    username: 'zayd.omar',
    demoPass: 'Student@2026!',
    note: 'Zayd Ibn Omar (student portal)',
  },
];

export function buildInitialAccounts(teachers: Teacher[], students: Student[]): AcademyAccount[] {
  const coreAccounts: AcademyAccount[] = [
    {
      id: 'acc-adm-1',
      academyId: 'ADMIN',
      username: 'admin',
      virtualEmail: 'admin@emahad.edu',
      role: 'super_admin',
      name: 'Maulana Tariq Mahmood (Admin)',
      phone: '+44 20 7946 0192',
      status: 'Active',
      mustChangePassword: false,
      ...seedCredential('adm1', 'Emahad@2026!'),
      failedAttempts: 0,
      lastLoginAt: '2026-12-02 09:40 UTC',
      lastLoginIp: '185.44.12.91',
      createdAt: '2025-09-01',
    },
    {
      id: 'acc-mgr-1',
      academyId: 'Manager-1',
      username: 'mgr.hassan',
      virtualEmail: 'mgr.hassan@emahad.edu',
      role: 'manager',
      name: 'Hassan Raza (Manager)',
      phone: '+92 300 412 9001',
      status: 'Active',
      mustChangePassword: false,
      ...seedCredential('mgr1', 'Manager@2026!'),
      failedAttempts: 0,
      lastLoginAt: '2026-12-01 19:22 UTC',
      lastLoginIp: '39.48.101.45',
      createdAt: '2026-01-15',
    },
    {
      id: 'acc-mgr-2',
      academyId: 'Manager-2',
      username: 'mgr.nadia',
      virtualEmail: 'mgr.nadia@emahad.edu',
      role: 'manager',
      name: 'Nadia Siddiqa (Manager)',
      phone: '+44 7700 900321',
      status: 'Active',
      mustChangePassword: false,
      ...seedCredential('mgr2', 'Manager@2026!'),
      failedAttempts: 0,
      lastLoginAt: '2026-12-01 14:10 UTC',
      lastLoginIp: '82.14.90.18',
      createdAt: '2026-02-02',
    },
  ];

  const teacherUsernames = [
    'abdullah.mansoor',
    'maryam.yusuf',
    'tariq.harbi',
    'bilal.qureshi',
    'fatima.zahra',
    'hamza.sindi',
    'aisha.siddiqui',
    'yusuf.ghazali',
    'usman.farooq',
    'khadijah.noor',
  ];

  const teacherAccounts: AcademyAccount[] = teachers.map((t, i) => {
    const seq = i + 1;
    const uname = teacherUsernames[i] || `teacher.${seq}`;
    const isFirstLoginDemo = t.id === 't6';
    const demoPass = isFirstLoginDemo ? 'Temp#Hamza6' : 'Scholar@2026!';
    return {
      id: `acc-${t.id}`,
      academyId: formatAcademyId('TCH', seq, 4),
      username: uname,
      virtualEmail: `${uname}@emahad.edu`,
      personalEmail: t.email,
      role: 'teacher',
      name: t.name,
      phone: t.phone,
      profileId: t.id,
      status: t.status === 'Suspended' ? 'Suspended' : isFirstLoginDemo ? 'Pending Activation' : 'Active',
      mustChangePassword: isFirstLoginDemo,
      ...seedCredential(`t${seq}`, demoPass),
      failedAttempts: 0,
      lastLoginAt: isFirstLoginDemo ? undefined : '2026-12-02 07:50 UTC',
      lastLoginIp: isFirstLoginDemo ? undefined : `172.16.${10 + i}.${24 + i}`,
      createdAt: '2026-02-01',
    };
  });

  const studentAccounts: AcademyAccount[] = students.map((s, i) => {
    const seq = i + 1;
    const uname =
      i === 0
        ? 'zayd.omar'
        : s.name
            .toLowerCase()
            .replace(/[^a-z\s]/g, '')
            .trim()
            .replace(/\s+/g, '.');
    return {
      id: `acc-${s.id}`,
      academyId: formatAcademyId('STU', seq, 4),
      username: uname,
      virtualEmail: `${uname}@emahad.edu`,
      role: 'student',
      name: s.name,
      phone: s.phone,
      profileId: s.id,
      status: s.status === 'Suspended' ? 'Suspended' : 'Active',
      mustChangePassword: false,
      ...seedCredential(`s${seq}`, 'Student@2026!'),
      failedAttempts: 0,
      lastLoginAt: i < 6 ? '2026-12-02 10:05 UTC' : '2026-11-30 16:40 UTC',
      lastLoginIp: `104.22.${12 + i}.${50 + i}`,
      createdAt: s.joined,
    };
  });

  return [...coreAccounts, ...teacherAccounts, ...studentAccounts];
}

export const INITIAL_SECURITY_LOGS: LoginSecurityLog[] = [
  {
    id: 'log-1',
    academyId: 'ADMIN',
    username: 'admin',
    actorName: 'Maulana Tariq Mahmood (Admin)',
    role: 'super_admin',
    eventType: 'LOGIN_SUCCESS',
    status: 'Success',
    detail: 'Authenticated as Admin (admin)',
    ipAddress: '185.44.12.91',
    device: 'Chrome 131 · Desktop',
    timestamp: '2026-12-02 09:40:12 UTC',
  },
  {
    id: 'log-2',
    academyId: 'TCH-0006',
    username: 'hamza.sindi',
    actorName: 'Shaykh Hamza Al-Sindi',
    role: 'teacher',
    eventType: 'TEMP_PASSWORD_ISSUED',
    status: 'Warning',
    detail: 'Temporary password issued by Admin; first-login reset enforced',
    ipAddress: '185.44.12.91',
    device: 'Admin Console',
    timestamp: '2026-12-02 09:12:44 UTC',
  },
  {
    id: 'log-3',
    academyId: 'TCH-0001',
    username: 'abdullah.mansoor',
    actorName: 'Shaykh Dr. Abdullah Al-Mansoor',
    role: 'teacher',
    eventType: 'LOGIN_SUCCESS',
    status: 'Success',
    detail: 'Authenticated via Username (abdullah.mansoor)',
    ipAddress: '172.16.10.24',
    device: 'Safari · macOS',
    timestamp: '2026-12-02 07:50:08 UTC',
  },
  {
    id: 'log-4',
    academyId: 'STU-0013',
    username: 'daniyal.raza',
    actorName: 'Daniyal Raza',
    role: 'student',
    eventType: 'LOGIN_FAILED',
    status: 'Blocked',
    detail: 'Blocked login attempt — account status is Suspended',
    ipAddress: '104.22.24.62',
    device: 'Mobile Safari · iOS',
    timestamp: '2026-12-01 21:18:30 UTC',
  },
  {
    id: 'log-5',
    academyId: 'STU-0001',
    username: 'zayd.omar',
    actorName: 'Zayd Ibn Omar',
    role: 'student',
    eventType: 'PASSWORD_CHANGED',
    status: 'Success',
    detail: 'User updated account password successfully',
    ipAddress: '104.22.12.50',
    device: 'Edge · Windows',
    timestamp: '2026-12-01 18:04:19 UTC',
  },
];

export const AUTH_I18N: Record<
  LangCode,
  {
    portalTitle: string;
    portalSubtitle: string;
    identifierLabel: string;
    passwordLabel: string;
    rememberMe: string;
    forgotPassword: string;
    signInBtn: string;
    firstLoginTitle: string;
    firstLoginDesc: string;
    newPasswordLabel: string;
    confirmPasswordLabel: string;
    saveNewPasswordBtn: string;
    recoveryTitle: string;
    recoveryDesc: string;
    phoneLast4Label: string;
    verifyRecoverBtn: string;
    requestAdminResetBtn: string;
    backToSignIn: string;
    demoQuickTitle: string;
    userMgmtTitle: string;
    securityLogsTitle: string;
    superAdminGovTitle: string;
  }
> = {
  en: {
    portalTitle: 'Sign In',
    portalSubtitle: 'Sign in with your ID or Username and Password.',
    identifierLabel: 'ID or Username',
    passwordLabel: 'Password',
    rememberMe: 'Remember my ID',
    forgotPassword: 'Forgot password?',
    signInBtn: 'Sign In',
    firstLoginTitle: 'Change Temporary Password',
    firstLoginDesc: 'Please set a new password before entering your dashboard.',
    newPasswordLabel: 'New Password',
    confirmPasswordLabel: 'Confirm New Password',
    saveNewPasswordBtn: 'Update Password & Enter Portal',
    recoveryTitle: 'Account Recovery',
    recoveryDesc: 'Recover access using your ID or Username.',
    phoneLast4Label: 'Last 4 digits of registered phone',
    verifyRecoverBtn: 'Verify & Set New Password',
    requestAdminResetBtn: 'Request Admin Reset',
    backToSignIn: 'Back to Sign In',
    demoQuickTitle: 'Demo Accounts (Click to Fill)',
    userMgmtTitle: 'Users & IDs Directory',
    securityLogsTitle: 'Login History & Security Logs',
    superAdminGovTitle: 'Admin Identity & Security Settings',
  },
  ar: {
    portalTitle: 'تسجيل الدخول',
    portalSubtitle: 'أدخل الرقم التعريفي أو اسم المستخدم وكلمة المرور.',
    identifierLabel: 'الرقم التعريفي أو اسم المستخدم',
    passwordLabel: 'كلمة المرور',
    rememberMe: 'تذكر رقمي التعريفي',
    forgotPassword: 'نسيت كلمة المرور؟',
    signInBtn: 'تسجيل الدخول',
    firstLoginTitle: 'تغيير كلمة المرور المؤقتة',
    firstLoginDesc: 'يرجى تعيين كلمة مرور جديدة قبل الدخول إلى لوحة التحكم.',
    newPasswordLabel: 'كلمة المرور الجديدة',
    confirmPasswordLabel: 'تأكيد كلمة المرور الجديدة',
    saveNewPasswordBtn: 'حفظ كلمة المرور والدخول',
    recoveryTitle: 'استعادة الحساب',
    recoveryDesc: 'استعد حسابك باستخدام الرقم التعريفي أو اسم المستخدم.',
    phoneLast4Label: 'آخر 4 أرقام من الهاتف المسجل',
    verifyRecoverBtn: 'تحقق وعيّن كلمة مرور جديدة',
    requestAdminResetBtn: 'طلب إعادة تعيين من الإدارة',
    backToSignIn: 'العودة لتسجيل الدخول',
    demoQuickTitle: 'حسابات تجريبية (اضغط للتعبئة)',
    userMgmtTitle: 'إدارة المستخدمين والأرقام التعريفية',
    securityLogsTitle: 'سجل الدخول وأحداث الأمان',
    superAdminGovTitle: 'إعدادات الهوية والأمان',
  },
  ur: {
    portalTitle: 'لاگ ان کریں',
    portalSubtitle: 'اپنا آئی ڈی یا یوزرنیم اور پاس ورڈ درج کریں۔',
    identifierLabel: 'آئی ڈی یا یوزرنیم',
    passwordLabel: 'پاس ورڈ',
    rememberMe: 'میرا آئی ڈی یاد رکھیں',
    forgotPassword: 'پاس ورڈ بھول گئے؟',
    signInBtn: 'لاگ ان کریں',
    firstLoginTitle: 'عارضی پاس ورڈ تبدیل کریں',
    firstLoginDesc: 'ڈیش بورڈ کھولنے سے پہلے نیا پاس ورڈ مقرر کریں۔',
    newPasswordLabel: 'نیا پاس ورڈ',
    confirmPasswordLabel: 'نئے پاس ورڈ کی تصدیق کریں',
    saveNewPasswordBtn: 'پاس ورڈ محفوظ کریں اور پورٹل کھولیں',
    recoveryTitle: 'اکاؤنٹ کی بحالی',
    recoveryDesc: 'اپنے آئی ڈی یا یوزرنیم سے رسائی بحال کریں۔',
    phoneLast4Label: 'رجسٹرڈ فون نمبر کے آخری 4 ہندسے',
    verifyRecoverBtn: 'تصدیق کریں اور نیا پاس ورڈ رکھیں',
    requestAdminResetBtn: 'ایڈمن سے ری سیٹ کی درخواست کریں',
    backToSignIn: 'لاگ ان پر واپس جائیں',
    demoQuickTitle: 'ڈیمو اکاؤنٹس (کلک کریں)',
    userMgmtTitle: 'صارفین اور آئی ڈی مینجمنٹ',
    securityLogsTitle: 'لاگ ان ہسٹری اور سیکیورٹی لاگز',
    superAdminGovTitle: 'آئی ڈی اور سیکیورٹی کنٹرول',
  },
};
