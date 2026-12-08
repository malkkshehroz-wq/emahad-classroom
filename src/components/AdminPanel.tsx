import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarRange,
  Check,
  Clock,
  Download,
  Eye,
  Globe,
  GraduationCap,
  HelpCircle,
  KeyRound,
  LayoutDashboard,
  LayoutTemplate,
  Lock,
  Mail,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  Radio,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
  Unlock,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  Video,
} from 'lucide-react';
import { AUTH_I18N, ROLE_LABELS, buildVirtualAcademyEmail, suggestUniqueUsername } from '../authData';
import { useApp } from '../context/AppContext';
import { ACCESS_MODULE_LABELS, HERO_BANNER_PRESETS } from '../data';
import { resolveAssetUrl } from '../lib/assetUrl';
import {
  AcademyAccount,
  AccountRole,
  AccountStatus,
  Course,
  CourseBook,
  LiveClass,
  PublicInquiry,
  RoleModuleAccess,
  SecurityEventType,
  Student,
  Teacher,
} from '../types';
import { Badge, Btn, Modal, StatCard, ThemeColorPicker } from './UI';

const SCHOLAR_PORTRAIT_PRESETS = [
  '/src/assets/images/scholar_portrait_1_1796158989312.jpg',
  '/src/assets/images/scholar_portrait_2_1796158989028.jpg',
  '/src/assets/images/scholar_portrait_3_1796158989917.jpg',
  '/src/assets/images/scholar_portrait_4_1796158991090.jpg',
];

const SECURITY_EVENT_META: Record<SecurityEventType, { label: string; hint: string }> = {
  LOGIN_SUCCESS: {
    label: 'Signed In Successfully',
    hint: 'User logged into their portal with a valid ID/Gmail and password.',
  },
  LOGIN_FAILED: {
    label: 'Wrong Password / Failed Login',
    hint: 'Someone entered an incorrect password or unknown ID during login.',
  },
  ACCOUNT_LOCKED: {
    label: 'Account Auto-Locked',
    hint: 'Temporarily locked after too many wrong password attempts in a row.',
  },
  PASSWORD_CHANGED: {
    label: 'Password Updated by User',
    hint: 'User replaced their temporary or old password with a new password.',
  },
  PASSWORD_RESET: {
    label: 'Password Reset by Admin',
    hint: 'Admin cleared an account password or forced a password reset.',
  },
  TEMP_PASSWORD_ISSUED: {
    label: 'Temporary Password Issued',
    hint: 'Admin generated a one-time temporary password for a teacher or student.',
  },
  ACCOUNT_CREATED: {
    label: 'New Account Created',
    hint: 'A new Teacher, Student, or Manager ID was added to the academy.',
  },
  STATUS_CHANGED: {
    label: 'Account Status Changed',
    hint: 'Admin activated, suspended, unlocked, or deactivated an account.',
  },
  LOGOUT: {
    label: 'Signed Out',
    hint: 'User manually logged out of their portal session.',
  },
  PERMISSION_UPDATED: {
    label: 'Access or Settings Updated',
    hint: 'Admin changed portal permissions, manager visibility, or security policy.',
  },
};

const SECURITY_OUTCOME_META: Record<'Success' | 'Warning' | 'Blocked', { label: string; hint: string; dot: string; text: string }> = {
  Success: {
    label: 'Success (Allowed)',
    hint: 'Normal action completed safely with valid authorization.',
    dot: 'bg-[#16A34A]',
    text: 'text-[#15803D] dark:text-[#86EFAC]',
  },
  Warning: {
    label: 'Warning (Attention)',
    hint: 'Failed attempt, temporary password state, or restriction that needs review.',
    dot: 'bg-[#D97706]',
    text: 'text-[#B45309] dark:text-[#FCD34D]',
  },
  Blocked: {
    label: 'Blocked (Stopped)',
    hint: 'Access was denied automatically (locked, suspended, or unauthorized account).',
    dot: 'bg-[#DC2626]',
    text: 'text-[#B91C1C] dark:text-[#FCA5A5]',
  },
};

export const AdminPanel: React.FC = () => {
  const {
    currentUser,
    lang,
    accounts,
    setAccounts,
    securityLogs,
    identityConfig,
    setIdentityConfig,
    createAcademyAccount,
    resetAccountPassword,
    updateAccountStatus,
    recordSecurityLog,
    teachers,
    setTeachers,
    students,
    setStudents,
    courses,
    setCourses,
    classes,
    setClasses,
    attendanceRecords,
    endLiveClassSession,
    addToast,
    setPortal,
    setActiveClassId,
    setClassroomReturnPortal,
    theme,
    setTheme,
    roleAccess,
    setRoleAccess,
    userAccessOverrides,
    setUserAccessOverrides,
    managerPortalEnabled,
    setManagerPortalEnabled,
    getEffectiveAccess,
    firebaseUserEmail,
    activeAdminEmail,
    transferAdminGmail,
    connectGoogleCloudSync,
    disconnectGoogleCloudSync,
    saveCloudAcademyConfig,
    loadCloudAcademyConfig,
    syncAccountToCloud,
    provisionPresetAccountsToCloud,
    heroBanner,
    setHeroBanner,
    siteConfig,
    setSiteConfig,
    inquiries,
    setInquiries,
    portalMessages,
    sendPortalMessage,
    adminCloudUid,
  } = useApp();

  const [tab, setTab] = useState('overview');
  const [collapsed, setCollapsed] = useState(false);
  const [classFilter, setClassFilter] = useState<'All' | 'Live' | 'Upcoming' | 'Completed'>('All');
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [selectedStudentCourseId, setSelectedStudentCourseId] = useState<string>(courses[0]?.id || 'ALL');
  const [moveFromCourseId, setMoveFromCourseId] = useState<string>('');
  const [moveToCourseId, setMoveToCourseId] = useState<string>(courses[0]?.id || 'c1');
  const [moveToTeacherId, setMoveToTeacherId] = useState<string>(teachers[0]?.id || 't1');
  const [selectedClass, setSelectedClass] = useState<LiveClass | null>(null);
  const [accessTarget, setAccessTarget] = useState<{ role: 'manager' | 'teacher' | 'student'; id: string; name: string } | null>(null);
  const [customBannerUrl, setCustomBannerUrl] = useState(heroBanner.imageUrl);
  const [attendanceSearch, setAttendanceSearch] = useState('');
  const [attendanceStatusFilter, setAttendanceStatusFilter] = useState<'ALL' | 'In Class' | 'Completed'>('ALL');
  const [attendanceCourseFilter, setAttendanceCourseFilter] = useState<string>('ALL');
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    courseId: courses[0]?.id || 'c1',
    teacherId: teachers[0]?.id || 't1',
    title: '',
    date: new Date().toISOString().slice(0, 10),
    time: '19:00',
    mins: 60,
    type: 'Group',
  });

  // User & Identity Management State
  const isAdminUser = currentUser?.role === 'super_admin' || currentUser?.role === 'admin';
  const authT = AUTH_I18N[lang];
  const [userSearch, setUserSearch] = useState('');
  const [teacherSearch, setTeacherSearch] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [accessTeacherSearch, setAccessTeacherSearch] = useState('');
  const [accessStudentSearch, setAccessStudentSearch] = useState('');
  const [newAdminGmailInput, setNewAdminGmailInput] = useState('');
  const [confirmAdminTransfer, setConfirmAdminTransfer] = useState(false);
  const [adminTransferError, setAdminTransferError] = useState<string | null>(null);
  const [transferringAdminGmail, setTransferringAdminGmail] = useState(false);
  const [userRoleFilter, setUserRoleFilter] = useState<'ALL' | AccountRole>('ALL');
  const [userStatusFilter, setUserStatusFilter] = useState<'ALL' | AccountStatus>('ALL');
  const [createAccountOpen, setCreateAccountOpen] = useState(false);
  const [newAccForm, setNewAccForm] = useState({
    role: 'teacher' as AccountRole,
    name: '',
    phone: '',
    personalEmail: '',
    preferredUsername: '',
    generateVirtualEmail: identityConfig.autoGenerateVirtualEmail,
    mustChangePassword: identityConfig.requirePasswordChangeOnFirstLogin,
  });
  const [editingAccount, setEditingAccount] = useState<AcademyAccount | null>(null);
  const [editAccForm, setEditAccForm] = useState({
    name: '',
    username: '',
    role: 'teacher' as AccountRole,
    phone: '',
    personalEmail: '',
    enableVirtualEmail: true,
    mustChangePassword: false,
  });
  const [logSearch, setLogSearch] = useState('');
  const [logEventFilter, setLogEventFilter] = useState<'ALL' | SecurityEventType>('ALL');
  const [logOutcomeFilter, setLogOutcomeFilter] = useState<'ALL' | 'Success' | 'Warning' | 'Blocked'>('ALL');
  const [showSecurityGuide, setShowSecurityGuide] = useState(false);
  const [teacherGenVirtualEmail, setTeacherGenVirtualEmail] = useState(identityConfig.autoGenerateVirtualEmail);
  const [studentGenVirtualEmail, setStudentGenVirtualEmail] = useState(identityConfig.autoGenerateVirtualEmail);

  // Teacher Profile Builder Modal State
  const [teacherModalOpen, setTeacherModalOpen] = useState(false);
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [teacherForm, setTeacherForm] = useState({
    name: '',
    email: '',
    phone: '',
    country: 'UK',
    city: 'London',
    title: '',
    photoUrl: '',
    bio: '',
    academicText: '',
    islamicText: '',
    exp: 5,
    langsText: 'English, Arabic',
    subjectsText: 'Alimiyyah Track',
    rate: 25,
    status: 'Approved',
  });

  // Student Profile & Course/Teacher Assignment Modal State
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [studentForm, setStudentForm] = useState({
    name: '',
    email: '',
    phone: '',
    country: 'UK',
    city: 'London',
    guardian: 'Adult Cohort',
    lang: 'en',
    status: 'Active',
    payStatus: 'Up to Date',
    courses: [] as string[],
    assignedTeacherIds: [] as string[],
  });

  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courseForm, setCourseForm] = useState({
    title: '',
    category: 'Alimiyyah Track',
    teacherId: teachers[0]?.id || 't1',
    level: 'Intermediate',
    classType: 'Group',
    language: 'Arabic / English',
    price: 89,
    schedule: 'Tue & Thu · Live Lecture Sessions',
    status: 'Published',
    featured: false,
    books: [] as CourseBook[],
  });
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newBookSchedule, setNewBookSchedule] = useState('Mon & Wed · 18:00');
  const [newBookTeacherId, setNewBookTeacherId] = useState(teachers[0]?.id || 't1');
  const [editingCategoryName, setEditingCategoryName] = useState<string | null>(null);
  const [categoryDraftName, setCategoryDraftName] = useState('');
  const [assignTeacherTarget, setAssignTeacherTarget] = useState<Teacher | null>(null);
  const [assignCourseId, setAssignCourseId] = useState(courses[0]?.id || 'c1');
  const [assignMode, setAssignMode] = useState<'book' | 'lead'>('book');
  const [assignBookTitle, setAssignBookTitle] = useState('');
  const [assignBookSchedule, setAssignBookSchedule] = useState('Tue & Thu · 18:00');
  const [inquiryFilter, setInquiryFilter] = useState<'ALL' | 'New' | 'Approved' | 'Replied' | 'Declined'>('ALL');
  const [broadcastTarget, setBroadcastTarget] = useState<'all' | 'teachers' | 'students'>('all');
  const [broadcastSubject, setBroadcastSubject] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [sendingBroadcast, setSendingBroadcast] = useState(false);
  const [sentBroadcasts, setSentBroadcasts] = useState<{ id: string; target: string; subject: string; body: string; count: number; time: string }[]>([]);
  const [commsPeerSearch, setCommsPeerSearch] = useState('');
  const [selectedCommsPeerUid, setSelectedCommsPeerUid] = useState<string>('');
  const [directMsgText, setDirectMsgText] = useState('');
  const [sendingDirectMsg, setSendingDirectMsg] = useState(false);
  const [calView, setCalView] = useState<'daily' | 'weekly' | 'monthly'>('weekly');

  const openCreateTeacherModal = () => {
    setEditingTeacherId(null);
    setTeacherForm({
      name: '',
      email: '',
      phone: '+44 7700 900100',
      country: 'UK',
      city: 'London',
      title: 'Senior Lecturer — Classical Islamic Sciences',
      photoUrl: SCHOLAR_PORTRAIT_PRESETS[0],
      bio: '',
      academicText: 'MA Islamic Studies',
      islamicText: 'Shahadat-ul-Alamiyyah',
      exp: 6,
      langsText: 'English, Arabic',
      subjectsText: 'Alimiyyah Track, Short Courses',
      rate: 25,
      status: 'Approved',
    });
    setTeacherModalOpen(true);
  };

  const openEditTeacherModal = (tr: Teacher) => {
    setEditingTeacherId(tr.id);
    setTeacherForm({
      name: tr.name,
      email: tr.email,
      phone: tr.phone,
      country: tr.country,
      city: tr.city,
      title: tr.title,
      photoUrl: tr.photoUrl || '',
      bio: tr.bio,
      academicText: tr.academic.join('\n'),
      islamicText: tr.islamic.join('\n'),
      exp: tr.exp,
      langsText: tr.langs.join(', '),
      subjectsText: tr.subjects.join(', '),
      rate: tr.rate,
      status: tr.status,
    });
    setTeacherModalOpen(true);
  };

  const handleTeacherPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setTeacherForm((p) => ({ ...p, photoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = teacherForm.name.trim();
    if (!cleanName) return;
    const initials =
      cleanName
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('') || 'TR';
    const academic = teacherForm.academicText.split('\n').map((s) => s.trim()).filter(Boolean);
    const islamic = teacherForm.islamicText.split('\n').map((s) => s.trim()).filter(Boolean);
    const langs = teacherForm.langsText.split(',').map((s) => s.trim()).filter(Boolean);
    const subjects = teacherForm.subjectsText.split(',').map((s) => s.trim()).filter(Boolean);

    if (editingTeacherId) {
      setTeachers((prev) =>
        prev.map((tr) =>
          tr.id === editingTeacherId
            ? {
                ...tr,
                name: cleanName,
                email: teacherForm.email.trim() || tr.email,
                phone: teacherForm.phone.trim() || tr.phone,
                country: teacherForm.country.trim() || tr.country,
                city: teacherForm.city.trim() || tr.city,
                initials,
                photoUrl: teacherForm.photoUrl.trim() || undefined,
                title: teacherForm.title.trim() || tr.title,
                bio: teacherForm.bio.trim() || tr.bio,
                academic: academic.length ? academic : tr.academic,
                islamic: islamic.length ? islamic : tr.islamic,
                exp: Number(teacherForm.exp) || tr.exp,
                langs: langs.length ? langs : tr.langs,
                subjects: subjects.length ? subjects : tr.subjects,
                specs: subjects.length ? subjects : tr.specs,
                rate: Number(teacherForm.rate) || tr.rate,
                status: teacherForm.status,
                verified: teacherForm.status === 'Approved',
              }
            : tr
        )
      );
      setCourses((prev) =>
        prev.map((c) => ({
          ...c,
          teacherName: c.teacherId === editingTeacherId ? cleanName : c.teacherName,
          books: (c.books || []).map((b) => (b.teacherId === editingTeacherId ? { ...b, teacherName: cleanName } : b)),
        }))
      );
      setClasses((prev) =>
        prev.map((cl) => (cl.teacherId === editingTeacherId ? { ...cl, teacher: cleanName } : cl))
      );
      addToast(`Updated scholar profile "${cleanName}" — synced across Faculty & Portals`);
    } else {
      const newId = `t${Date.now()}`;
      const newTeacher: Teacher = {
        id: newId,
        name: cleanName,
        email: teacherForm.email.trim() || `${cleanName.toLowerCase().replace(/\s+/g, '.')}@emahad.edu`,
        phone: teacherForm.phone.trim() || '+44 7700 900100',
        country: teacherForm.country.trim() || 'UK',
        city: teacherForm.city.trim() || 'London',
        initials,
        color: 'bg-brand-700',
        photoUrl: teacherForm.photoUrl.trim() || undefined,
        title: teacherForm.title.trim() || 'Lecturer — Islamic Sciences',
        bio: teacherForm.bio.trim() || 'Certified scholar teaching classical texts and structured Islamic courses at eMahad.',
        academic: academic.length ? academic : ['MA Islamic Sciences'],
        islamic: islamic.length ? islamic : ['Shahadat-ul-Alamiyyah'],
        exp: Number(teacherForm.exp) || 5,
        specs: subjects.length ? subjects : ['Islamic Sciences'],
        langs: langs.length ? langs : ['English', 'Arabic'],
        subjects: subjects.length ? subjects : ['Alimiyyah Track'],
        rating: 5.0,
        reviews: 0,
        rate: Number(teacherForm.rate) || 25,
        students: 0,
        classes: 0,
        status: teacherForm.status,
        verified: teacherForm.status === 'Approved',
        avail: ['Mon-Fri 16:00-21:00'],
        tz: 'GMT+0',
        earned: 0,
        pending: 0,
      };
      setTeachers((prev) => [newTeacher, ...prev]);
      const { account } = createAcademyAccount({
        role: 'teacher',
        name: cleanName,
        phone: newTeacher.phone,
        personalEmail: teacherForm.email.trim() || undefined,
        generateVirtualEmail: teacherGenVirtualEmail,
        mustChangePassword: true,
        profileId: newId,
        status: teacherForm.status === 'Suspended' ? 'Suspended' : 'Pending Activation',
      });
      addToast(`Created ${account.academyId} (${account.username}) for "${cleanName}" — credentials issued`);
    }
    setTeacherModalOpen(false);
    setEditingTeacherId(null);
  };

  const openCreateStudentModal = () => {
    setEditingStudentId(null);
    setStudentForm({
      name: '',
      email: '',
      phone: '+44 7700 900120',
      country: 'UK',
      city: 'London',
      guardian: 'Adult Cohort',
      lang: 'en',
      status: 'Active',
      payStatus: 'Up to Date',
      courses: ['c1'],
      assignedTeacherIds: ['t1'],
    });
    setStudentModalOpen(true);
  };

  const openEditStudentModal = (st: Student) => {
    setEditingStudentId(st.id);
    const courseTeacherIds = Array.from(
      new Set(
        courses
          .filter((c) => st.courses.includes(c.id))
          .flatMap((c) => [c.teacherId, ...(c.books || []).map((b) => b.teacherId)])
      )
    );
    setStudentForm({
      name: st.name,
      email: st.email,
      phone: st.phone,
      country: st.country,
      city: st.city,
      guardian: st.guardian,
      lang: st.lang,
      status: st.status,
      payStatus: st.payStatus,
      courses: [...st.courses],
      assignedTeacherIds: st.assignedTeacherIds?.length ? [...st.assignedTeacherIds] : courseTeacherIds,
    });
    setStudentModalOpen(true);
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = studentForm.name.trim();
    if (!cleanName) return;
    const initials =
      cleanName
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('') || 'ST';

    if (editingStudentId) {
      setStudents((prev) =>
        prev.map((st) =>
          st.id === editingStudentId
            ? {
                ...st,
                name: cleanName,
                email: studentForm.email.trim() || st.email,
                phone: studentForm.phone.trim() || st.phone,
                country: studentForm.country.trim() || st.country,
                city: studentForm.city.trim() || st.city,
                guardian: studentForm.guardian.trim() || st.guardian,
                initials,
                lang: studentForm.lang,
                status: studentForm.status,
                payStatus: studentForm.payStatus,
                courses: studentForm.courses,
                assignedTeacherIds: studentForm.assignedTeacherIds,
              }
            : st
        )
      );
      setClasses((prev) =>
        prev.map((cl) => {
          const enrolled = studentForm.courses.includes(cl.courseId) || studentForm.assignedTeacherIds.includes(cl.teacherId);
          if (enrolled && !cl.students.includes(cleanName)) {
            return { ...cl, students: [...cl.students, cleanName] };
          }
          if (!enrolled) {
            return { ...cl, students: cl.students.filter((nm) => nm !== cleanName) };
          }
          return cl;
        })
      );
      addToast(`Updated "${cleanName}" & synced courses/teachers to Student & Teacher portals`);
    } else {
      const newId = `s${Date.now()}`;
      const newStudent: Student = {
        id: newId,
        name: cleanName,
        email: studentForm.email.trim() || `${cleanName.toLowerCase().replace(/\s+/g, '.')}@student.edu`,
        phone: studentForm.phone.trim() || '+44 7700 900120',
        country: studentForm.country.trim() || 'UK',
        city: studentForm.city.trim() || 'London',
        guardian: studentForm.guardian.trim() || 'Adult Cohort',
        initials,
        color: 'bg-brand-700',
        lang: studentForm.lang,
        attendance: 100,
        progress: 0,
        status: studentForm.status,
        payStatus: studentForm.payStatus,
        courses: studentForm.courses,
        assignedTeacherIds: studentForm.assignedTeacherIds,
        joined: new Date().toISOString().slice(0, 10),
      };
      setStudents((prev) => [newStudent, ...prev]);
      setClasses((prev) =>
        prev.map((cl) =>
          (studentForm.courses.includes(cl.courseId) || studentForm.assignedTeacherIds.includes(cl.teacherId)) &&
          !cl.students.includes(cleanName)
            ? { ...cl, students: [...cl.students, cleanName] }
            : cl
        )
      );
      const { account } = createAcademyAccount({
        role: 'student',
        name: cleanName,
        phone: newStudent.phone,
        personalEmail: studentForm.email.trim() || undefined,
        generateVirtualEmail: studentGenVirtualEmail,
        mustChangePassword: identityConfig.requirePasswordChangeOnFirstLogin,
        profileId: newId,
        status: studentForm.status === 'Suspended' ? 'Suspended' : undefined,
      });
      addToast(`Created ${account.academyId} for "${cleanName}" — credentials issued`);
    }
    setStudentModalOpen(false);
    setEditingStudentId(null);
  };

  const handleBannerFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setHeroBanner((p) => ({ ...p, imageUrl: reader.result as string }));
        setCustomBannerUrl(reader.result as string);
        addToast('Academy homepage banner updated live');
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleUserOverride = (userId: string, role: 'manager' | 'teacher' | 'student', perm: keyof RoleModuleAccess) => {
    const current = getEffectiveAccess(role, userId)[perm];
    setUserAccessOverrides((prev) => ({
      ...prev,
      [userId]: { ...prev[userId], [perm]: !current },
    }));
    recordSecurityLog({
      academyId: currentUser?.academyId || 'ADM-0001',
      username: currentUser?.username || 'admin',
      actorName: currentUser?.name || 'Admin',
      role: currentUser?.role || 'admin',
      eventType: 'PERMISSION_UPDATED',
      status: 'Success',
      detail: `Toggled "${perm}" for ${role} (${userId})`,
    });
    addToast(`Updated "${perm}" access`);
  };

  const liveClasses = classes.filter((c) => c.status === 'Live');

  const inspectLiveClass = (cl: LiveClass) => {
    setActiveClassId(cl.id);
    setClassroomReturnPortal('admin');
    setPortal('classroom');
    addToast(`Entered "${cl.title}" in Admin Monitor Mode`);
  };

  const navItems: { key: string; label: string; icon: React.ReactNode }[] = [
    { key: 'overview', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
    { key: 'users', label: `Users & IDs (${accounts.length})`, icon: <KeyRound className="w-4 h-4 shrink-0" /> },
    { key: 'security', label: `Security Logs (${securityLogs.length})`, icon: <ShieldAlert className="w-4 h-4 shrink-0" /> },
    { key: 'live-monitor', label: `Live Monitor (${liveClasses.length})`, icon: <Radio className="w-4 h-4 shrink-0 text-[#F5A8A8]" /> },
    { key: 'attendance', label: `Attendance (${attendanceRecords.length})`, icon: <Clock className="w-4 h-4 shrink-0" /> },
    { key: 'teachers', label: `Scholars (${teachers.length})`, icon: <UserCheck className="w-4 h-4 shrink-0" /> },
    { key: 'students', label: `Students (${students.length})`, icon: <GraduationCap className="w-4 h-4 shrink-0" /> },
    { key: 'roles', label: 'Roles & Governance', icon: <ShieldCheck className="w-4 h-4 shrink-0" /> },
    { key: 'courses', label: `Courses (${courses.length})`, icon: <BookOpen className="w-4 h-4 shrink-0" /> },
    { key: 'classes', label: 'Live Classes', icon: <Video className="w-4 h-4 shrink-0" /> },
    { key: 'schedule', label: 'Scheduling', icon: <CalendarRange className="w-4 h-4 shrink-0" /> },
    { key: 'comms', label: `Student Requests (${inquiries.filter((i) => i.status === 'New').length})`, icon: <MessageSquare className="w-4 h-4 shrink-0" /> },
    { key: 'cms', label: 'Website CMS', icon: <LayoutTemplate className="w-4 h-4 shrink-0" /> },
    { key: 'settings', label: 'Academy Settings', icon: <Settings className="w-4 h-4 shrink-0" /> },
  ];

  const openCreateCourseModal = () => {
    const defaultTeacher = teachers[0];
    setEditingCourseId(null);
    setCourseForm({
      title: '',
      category: 'Alimiyyah Track',
      teacherId: defaultTeacher?.id || 't1',
      level: 'Intermediate',
      classType: 'Group',
      language: 'Arabic / English',
      price: 89,
      schedule: 'Tue & Thu · Live Lecture Sessions',
      status: 'Published',
      featured: false,
      books: [],
    });
    setNewBookTitle('');
    setNewBookSchedule('Mon & Wed · 18:00');
    setNewBookTeacherId(defaultTeacher?.id || 't1');
    setCourseModalOpen(true);
  };

  const openEditCourseModal = (c: Course) => {
    setEditingCourseId(c.id);
    setCourseForm({
      title: c.title,
      category: c.category,
      teacherId: c.teacherId,
      level: c.level,
      classType: c.classType,
      language: c.language,
      price: c.price,
      schedule: c.schedule,
      status: c.status,
      featured: c.featured,
      books: (c.books || []).map((b) => ({ ...b })),
    });
    setNewBookTitle('');
    setNewBookSchedule('Mon & Wed · 18:00');
    setNewBookTeacherId(c.teacherId || teachers[0]?.id || 't1');
    setCourseModalOpen(true);
  };

  const handleAddBookToCourseForm = () => {
    if (!newBookTitle.trim()) {
      addToast('Please enter a book title first');
      return;
    }
    const assignedTeacher = teachers.find((t) => t.id === newBookTeacherId) || teachers[0];
    const nextBook: CourseBook = {
      id: `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: newBookTitle.trim(),
      teacherId: assignedTeacher?.id || newBookTeacherId,
      teacherName: assignedTeacher?.name || 'Assigned Scholar',
      schedule: newBookSchedule.trim() || 'Scheduled Weekly',
    };
    setCourseForm((prev) => ({ ...prev, books: [...prev.books, nextBook] }));
    setNewBookTitle('');
  };

  const handleSaveCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseForm.title.trim()) return;
    const leadTeacher = teachers.find((t) => t.id === courseForm.teacherId) || teachers[0];
    const cleanedBooks = courseForm.books.map((b) => {
      const bt = teachers.find((t) => t.id === b.teacherId);
      return { ...b, teacherName: bt?.name || b.teacherName };
    });

    if (editingCourseId) {
      setCourses((prev) =>
        prev.map((c) =>
          c.id === editingCourseId
            ? {
                ...c,
                title: courseForm.title.trim(),
                category: courseForm.category,
                teacherId: leadTeacher.id,
                teacherName: leadTeacher.name,
                level: courseForm.level,
                classType: courseForm.classType,
                language: courseForm.language,
                price: Number(courseForm.price) || 0,
                schedule: courseForm.schedule.trim(),
                status: courseForm.status,
                featured: courseForm.featured,
                books: cleanedBooks,
              }
            : c
        )
      );
      setClasses((prev) =>
        prev.map((cl) =>
          cl.courseId === editingCourseId
            ? {
                ...cl,
                course: courseForm.title.trim(),
                bookTitle: cleanedBooks[0]?.title || cl.bookTitle,
              }
            : cl
        )
      );
      addToast(`Updated "${courseForm.title.trim()}" and book-teacher assignments`);
    } else {
      const newId = `c${Date.now()}`;
      const fallbackBooks: CourseBook[] = cleanedBooks.length
        ? cleanedBooks
        : [
            {
              id: `b-${newId}-1`,
              title: `${courseForm.title.trim()} Primary Kitab`,
              teacherId: leadTeacher.id,
              teacherName: leadTeacher.name,
              schedule: courseForm.schedule.trim(),
            },
          ];
      const newCourse: Course = {
        id: newId,
        title: courseForm.title.trim(),
        category: courseForm.category,
        teacherId: leadTeacher.id,
        teacherName: leadTeacher.name,
        level: courseForm.level,
        classType: courseForm.classType,
        language: courseForm.language,
        price: Number(courseForm.price) || 69,
        weeks: 12,
        sessions: 24,
        rating: 5.0,
        students: 0,
        featured: courseForm.featured,
        status: courseForm.status,
        gradient: 'from-brand-800 to-brand-600',
        schedule: courseForm.schedule.trim() || 'Tue & Thu · Live Lecture Sessions',
        desc: `${courseForm.title.trim()} — ${leadTeacher.name}`,
        objectives: [],
        outcomes: [],
        curriculum: [
          {
            title: 'Module 1: Core Text & Methodology',
            lessons: fallbackBooks.map((b) => `${b.title} — ${b.teacherName}`),
          },
        ],
        books: fallbackBooks,
      };
      setCourses((prev) => [newCourse, ...prev]);
      setClasses((prev) => [
        {
          id: `cl-${Date.now()}`,
          sessionCode: `CLS-2026-${120 + classes.length}`,
          title: `${newCourse.title}: Opening Lecture`,
          courseId: newId,
          course: newCourse.title,
          bookTitle: fallbackBooks[0]?.title,
          teacherId: leadTeacher.id,
          teacher: leadTeacher.name,
          students: [],
          type: newCourse.classType,
          status: 'Upcoming',
          date: '2026-12-08',
          time: '18:00',
          mins: 60,
          att: 0,
          allowStudentMics: true,
          roomLocked: false,
          liveActivity: `Kitab: ${fallbackBooks[0]?.title || newCourse.title}`,
        },
        ...prev,
      ]);
      addToast(`Created course "${newCourse.title}" with ${fallbackBooks.length} book(s) & classroom`);
    }
    setCourseModalOpen(false);
    setEditingCourseId(null);
  };

  const toggleTeacherStatus = (id: string, status: string) => {
    setTeachers((prev) => prev.map((t) => (t.id === id ? { ...t, status, verified: status === 'Approved' } : t)));
    addToast(`Teacher status updated to ${status}`);
  };

  const LiveTeachersGrid = () => (
    <div className="bg-white dark:bg-[#33312E] rounded-2xl border border-[#C3C6BF] dark:border-[#4D4A45] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-bold text-[#B83B3E] dark:text-[#F5B7B7] uppercase tracking-wider">
            <Radio className="w-3.5 h-3.5 text-[#E56B6F]" strokeWidth={1.75} />
            <span>Active Classroom Supervision</span>
          </div>
          <h2 className="text-lg font-bold text-[#33312E] dark:text-[#ECE6D9] mt-0.5">
            Live Classes Running Now ({liveClasses.length})
          </h2>
          <p className="text-xs text-[#66625C] dark:text-[#C3C6BF]">
            Click "Inspect" on any live room to observe whiteboard, Kitab Reader, or lecture slides.
          </p>
        </div>
        <Btn size="sm" variant="outline" onClick={() => setTab('live-monitor')}>
          Full Monitor View
        </Btn>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {liveClasses.map((cl) => {
          const teacherObj = teachers.find((t) => t.id === cl.teacherId);
          return (
            <div
              key={cl.id}
              className="rounded-2xl border border-[#C3C6BF] dark:border-[#4D4A45] bg-[#F5F2EB] dark:bg-[#3D3A36] p-4 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl ${
                        teacherObj?.color || 'bg-brand-600'
                      } text-white font-bold flex items-center justify-center text-xs shrink-0`}
                    >
                      {teacherObj?.initials || 'TR'}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-[#33312E] dark:text-[#ECE6D9]">{cl.teacher}</div>
                      <div className="text-xs text-brand-600 dark:text-[#DFC387] font-semibold">{cl.course}</div>
                    </div>
                  </div>
                  <Badge variant="red">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E56B6F]" />
                    Live · {cl.startedMinsAgo || 15}m
                  </Badge>
                </div>

                <div className="p-3 rounded-xl bg-white dark:bg-[#33312E] border border-[#C3C6BF]/80 dark:border-[#4D4A45] space-y-1.5 text-xs">
                  <div className="font-semibold text-[#33312E] dark:text-[#ECE6D9]">{cl.title}</div>
                  <div className="text-[#5A5752] dark:text-[#C3C6BF] flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5 text-brand-600 dark:text-[#DFC387]" strokeWidth={1.75} />
                      {cl.liveActivity || 'Interactive Teaching Session'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-brand-600 dark:text-[#DFC387]" strokeWidth={1.75} />
                      {cl.students.length} Student{cl.students.length > 1 ? 's' : ''} ({cl.type})
                    </span>
                  </div>
                  <div className="text-[11px] text-[#66625C] dark:text-[#C3C6BF] truncate">In room: {cl.students.join(', ')}</div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="inline-flex items-center gap-1 text-[11px] text-[#66625C] dark:text-[#C3C6BF]">
                  <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                  {cl.time} · {cl.mins}m
                </span>
                <div className="flex gap-2">
                  <Btn size="sm" variant="outline" onClick={() => setSelectedClass(cl)}>
                    Info
                  </Btn>
                  <Btn size="sm" variant="danger" onClick={() => endLiveClassSession(cl.id)}>
                    End
                  </Btn>
                  <Btn size="sm" variant="primary" onClick={() => inspectLiveClass(cl)}>
                    <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Inspect
                  </Btn>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[calc(100vh-64px)]">
      {/* Sidebar */}
      <aside
        className={`${
          collapsed ? 'w-16' : 'w-64'
        } bg-brand-shell text-[#ECE6D9] transition-all duration-200 shrink-0 hidden md:flex flex-col border-e border-white/10`}
      >
        <div className="p-4 flex items-center justify-between border-b border-white/15">
          {!collapsed && (
            <div className="min-w-0">
              <span className="text-xs font-extrabold tracking-widest uppercase text-[#DFC387] block truncate">
                {ROLE_LABELS[currentUser?.role || 'admin'][lang]}
              </span>
              {currentUser?.academyId && (
                <span className="text-[10px] font-mono text-[#ECE6D9]/75">{currentUser.academyId}</span>
              )}
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label="Toggle sidebar"
            className="p-1.5 rounded-lg hover:bg-white/10 text-[#ECE6D9]"
          >
            {collapsed ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
          </button>
        </div>
        <div className="p-2 space-y-1 flex-1 overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                tab === item.key ? 'bg-brand-400 text-[#FAF8F4] shadow-xs' : 'hover:bg-white/10 text-[#ECE6D9]/90'
              }`}
            >
              {item.icon}
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          ))}
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 p-4 md:p-6 space-y-6 overflow-x-hidden">
        <div className="flex md:hidden gap-2 overflow-x-auto pb-2">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap ${
                tab === item.key ? 'bg-brand-700 text-white' : 'bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold">Academy Command Overview</h1>
                <p className="text-xs text-stone-500">Live academy overview across students, scholars, courses, and live classes</p>
              </div>
              <div className="flex gap-2">
                <select className="px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-xs font-semibold">
                  <option>Last 30 Days</option>
                  <option>This Quarter</option>
                  <option>This Year</option>
                </select>
                <Btn size="sm" onClick={() => addToast('Executive PDF report exported')}>
                  <Download className="w-3.5 h-3.5" />
                  Export Report
                </Btn>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard label="Total Students" value={`${students.length} Enrolled`} delta={`${students.filter((s) => s.status === 'Active').length} Active accounts`} icon={<GraduationCap className="w-5 h-5" />} />
              <StatCard label="Verified Scholars" value={teachers.length} delta="Across Alimiyyah & Short Courses" icon={<UserCheck className="w-5 h-5" />} accent="gold" />
              <StatCard label="Live Teachers Right Now" value={`${liveClasses.length} Live`} delta="Internal rooms · No recording" icon={<Radio className="w-5 h-5" />} />
              <StatCard label="Courses & Books" value={`${courses.length} Courses`} delta={`${courses.reduce((a, c) => a + (c.books || []).length, 0)} assigned books`} icon={<BookOpen className="w-5 h-5" />} accent="navy" />
            </div>

            {inquiries.filter((i) => i.status === 'New').length > 0 && (
              <div className="rounded-2xl border-2 border-[#BC984E] bg-[#BC984E]/10 dark:bg-[#BC984E]/15 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand-700 text-white flex items-center justify-center shrink-0">
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-sm text-stone-900 dark:text-white">
                      {inquiries.filter((i) => i.status === 'New').length} New Student Request(s) Waiting for Review
                    </div>
                    <div className="text-xs text-stone-600 dark:text-stone-300">
                      Approve enrollment requests to issue their Student ID and Temporary Password.
                    </div>
                  </div>
                </div>
                <Btn size="sm" variant="gold" onClick={() => setTab('comms')}>
                  Review Student Requests
                </Btn>
              </div>
            )}

            {/* Live Teachers Active Now Panel */}
            <LiveTeachersGrid />

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-sm">Monthly Enrollment & Seminar Activity</h3>
                  <Badge variant="camel">+18.4% YoY</Badge>
                </div>
                <svg viewBox="0 0 400 130" className="w-full h-36">
                  {[35, 52, 48, 70, 82, 95, 118].map((h, i) => (
                    <g key={i}>
                      <rect x={20 + i * 52} y={115 - h} width="26" height={h} rx="6" fill={i === 6 ? 'var(--brand-400)' : 'var(--brand-700)'} />
                      <text x={33 + i * 52} y="128" fontSize="9" textAnchor="middle" fill="#78716C">
                        {['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i]}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
              <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
                <h3 className="font-bold text-sm">Course Category Popularity & Teacher Performance</h3>
                {(
                  [
                    ['Alimiyyah Track', 88],
                    ['Short Islamic Courses', 84],
                    ['Arabic & Nahw', 72],
                    ['Fiqh & Usul', 68],
                    ['Tafsir & Hadith', 64],
                  ] as const
                ).map(([lbl, pct]) => (
                  <div key={lbl} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span>{lbl}</span>
                      <span className="font-bold tabular-nums">{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-brand-700 to-brand-300" style={{ width: `${pct}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
                <h3 className="font-bold text-sm">Recent Enrolled Students</h3>
                {students.slice(0, 4).map((st) => (
                  <div key={st.id} className="flex items-center justify-between text-xs py-2 border-b last:border-0 border-stone-100 dark:border-stone-800">
                    <div>
                      <div className="font-bold">{st.name}</div>
                      <div className="text-stone-500">
                        {st.city}, {st.country} · {st.courses.length} Course(s)
                      </div>
                    </div>
                    <div className="text-end">
                      <Badge variant={st.status === 'Active' ? 'camel' : 'red'}>{st.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
              <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
                <h3 className="font-bold text-sm">Upcoming Scheduled Sessions</h3>
                {classes
                  .filter((c) => c.status === 'Upcoming')
                  .slice(0, 4)
                  .map((cl) => (
                    <div key={cl.id} className="flex items-center justify-between text-xs py-2 border-b last:border-0 border-stone-100 dark:border-stone-800">
                      <div>
                        <div className="font-bold">{cl.title}</div>
                        <div className="text-stone-500">
                          {cl.teacher} · {cl.time}
                        </div>
                      </div>
                      <Btn size="sm" variant="outline" onClick={() => inspectLiveClass(cl)}>
                        Preview Room
                      </Btn>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'users' && (() => {
          const needle = userSearch.trim().toLowerCase();
          const manageableAccounts = accounts.filter(
            (a) => a.role === 'manager' || a.role === 'teacher' || a.role === 'student'
          );
          const filteredAccounts = manageableAccounts
            .filter((a) => userRoleFilter === 'ALL' || a.role === userRoleFilter)
            .filter((a) => userStatusFilter === 'ALL' || a.status === userStatusFilter)
            .filter(
              (a) =>
                !needle ||
                a.academyId.toLowerCase().includes(needle) ||
                a.username.toLowerCase().includes(needle) ||
                a.name.toLowerCase().includes(needle) ||
                (a.virtualEmail || '').toLowerCase().includes(needle)
            );

          const openEditAccountModal = (acc: AcademyAccount) => {
            setEditingAccount(acc);
            setEditAccForm({
              name: acc.name,
              username: acc.username,
              role: acc.role,
              phone: acc.phone || '',
              personalEmail: acc.personalEmail || '',
              enableVirtualEmail: Boolean(acc.virtualEmail),
              mustChangePassword: acc.mustChangePassword,
            });
          };

          const managerCount = accounts.filter((a) => a.role === 'manager').length;

          const handleCreateAccountSubmit = (e: React.FormEvent) => {
            e.preventDefault();
            if (!newAccForm.name.trim()) return;
            if (newAccForm.role === 'manager' && managerCount >= 3) {
              addToast('Maximum 3 Manager accounts are allowed.');
              return;
            }
            const cleanName = newAccForm.name.trim();
            const initials =
              cleanName
                .split(' ')
                .slice(0, 2)
                .map((w) => w[0]?.toUpperCase() || '')
                .join('') || 'US';

            let linkedProfileId: string | undefined;
            if (newAccForm.role === 'teacher') {
              linkedProfileId = `t${Date.now()}`;
              const newTeacher: Teacher = {
                id: linkedProfileId,
                name: cleanName,
                email: newAccForm.personalEmail.trim() || `${cleanName.toLowerCase().replace(/\s+/g, '.')}@emahad.edu`,
                phone: newAccForm.phone.trim() || '+44 7700 900100',
                country: 'Online',
                city: 'Global',
                initials,
                color: 'bg-brand-700',
                photoUrl: SCHOLAR_PORTRAIT_PRESETS[0],
                title: 'Academy Lecturer',
                bio: 'Appointed faculty lecturer at eMahad International Islamic Seminary.',
                academic: ['MA Islamic Studies'],
                islamic: ['Shahadat-ul-Alamiyyah'],
                exp: 4,
                specs: ['Islamic Sciences'],
                langs: ['English', 'Arabic'],
                subjects: ['Alimiyyah Track'],
                rating: 5.0,
                reviews: 0,
                rate: 22,
                students: 0,
                classes: 0,
                status: 'Approved',
                verified: true,
                avail: ['Mon-Fri 16:00-21:00'],
                tz: 'GMT+0',
                earned: 0,
                pending: 0,
              };
              setTeachers((prev) => [newTeacher, ...prev]);
            } else if (newAccForm.role === 'student') {
              linkedProfileId = `s${Date.now()}`;
              const newStudent: Student = {
                id: linkedProfileId,
                name: cleanName,
                email: newAccForm.personalEmail.trim() || 'Not provided',
                phone: newAccForm.phone.trim() || '+44 7700 900120',
                country: 'International',
                city: 'Online',
                guardian: 'Academy Enrolled',
                initials,
                color: 'bg-brand-700',
                lang: 'en',
                attendance: 100,
                progress: 0,
                status: 'Active',
                payStatus: 'Up to Date',
                courses: courses[0] ? [courses[0].id] : [],
                assignedTeacherIds: teachers[0] ? [teachers[0].id] : [],
                joined: new Date().toISOString().slice(0, 10),
              };
              setStudents((prev) => [newStudent, ...prev]);
            }

            createAcademyAccount({
              role: newAccForm.role,
              name: cleanName,
              phone: newAccForm.phone.trim() || undefined,
              personalEmail: newAccForm.personalEmail.trim() || undefined,
              preferredUsername: newAccForm.preferredUsername.trim() || undefined,
              generateVirtualEmail: newAccForm.generateVirtualEmail,
              mustChangePassword: newAccForm.mustChangePassword,
              profileId: linkedProfileId,
            });
            setCreateAccountOpen(false);
            setNewAccForm({
              role: 'teacher',
              name: '',
              phone: '',
              personalEmail: '',
              preferredUsername: '',
              generateVirtualEmail: identityConfig.autoGenerateVirtualEmail,
              mustChangePassword: identityConfig.requirePasswordChangeOnFirstLogin,
            });
          };

          const handleEditAccountSubmit = (e: React.FormEvent) => {
            e.preventDefault();
            if (!editingAccount) return;
            const cleanName = editAccForm.name.trim();
            if (!cleanName) return;
            const otherAccounts = accounts.filter((a) => a.id !== editingAccount.id);
            const uniqueUsername = suggestUniqueUsername(
              cleanName,
              otherAccounts,
              editAccForm.username.trim() || editingAccount.username
            );
            const nextVirtualEmail = editAccForm.enableVirtualEmail
              ? buildVirtualAcademyEmail(uniqueUsername, identityConfig.academyDomain)
              : undefined;

            const updatedEdited: AcademyAccount = {
              ...editingAccount,
              name: cleanName,
              username: uniqueUsername,
              role: isAdminUser ? editAccForm.role : editingAccount.role,
              phone: editAccForm.phone.trim() || undefined,
              personalEmail: editAccForm.personalEmail.trim() || undefined,
              virtualEmail: nextVirtualEmail,
              mustChangePassword: editAccForm.mustChangePassword,
            };

            setAccounts((prev) =>
              prev.map((a) => (a.id === editingAccount.id ? updatedEdited : a))
            );
            syncAccountToCloud(updatedEdited, false);
            recordSecurityLog({
              academyId: editingAccount.academyId,
              username: uniqueUsername,
              actorName: cleanName,
              role: isAdminUser ? editAccForm.role : editingAccount.role,
              eventType: 'PERMISSION_UPDATED',
              status: 'Success',
              detail: `Account profile updated by ${currentUser?.academyId || 'Admin'}`,
            });
            setEditingAccount(null);
            addToast(`Updated account ${editingAccount.academyId}`);
          };

          return (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-extrabold">{authT.userMgmtTitle}</h1>
                  <p className="text-xs text-stone-500">
                    Sequential IDs for Teachers (TCH) and Students (STU) and up to 3 Managers with ID/Username login. Single Admin signs in via Gmail.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Btn
                    size="sm"
                    variant="outline"
                    disabled={!firebaseUserEmail}
                    onClick={() => void provisionPresetAccountsToCloud()}
                  >
                    <KeyRound className="w-4 h-4" />
                    Enable Cloud Logins
                  </Btn>
                  <Btn size="sm" onClick={() => setCreateAccountOpen(true)}>
                    <UserPlus className="w-4 h-4" />
                    Create Account
                  </Btn>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard label="Total Accounts" value={manageableAccounts.length} delta="Manager, Teacher & Student IDs" icon={<KeyRound className="w-5 h-5" />} />
                <StatCard
                  label="Active Accounts"
                  value={manageableAccounts.filter((a) => a.status === 'Active').length}
                  delta="Verified credentials"
                  icon={<UserCheck className="w-5 h-5" />}
                />
                <StatCard
                  label="Locked / Suspended"
                  value={manageableAccounts.filter((a) => a.status === 'Locked' || a.status === 'Suspended' || a.status === 'Deactivated').length}
                  delta="Protected & moderated"
                  icon={<Lock className="w-5 h-5" />}
                  accent="gold"
                />
                <StatCard
                  label="First-Login Reset Pending"
                  value={manageableAccounts.filter((a) => a.mustChangePassword).length}
                  delta="Temporary passwords"
                  icon={<ShieldAlert className="w-5 h-5" />}
                  accent="navy"
                />
              </div>

              <div className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800 flex flex-wrap gap-3 items-center text-xs">
                <div className="flex-1 min-w-[220px] flex items-center gap-2 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800">
                  <Search className="w-4 h-4 text-stone-400 shrink-0" />
                  <input
                    aria-label="Search accounts by ID, username, or name"
                    placeholder="Search by Name, ID, Username, or Email..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="w-full bg-transparent outline-none"
                  />
                </div>
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value as 'ALL' | AccountRole)}
                  className="px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 font-semibold"
                >
                  <option value="ALL">All Roles ({manageableAccounts.length})</option>
                  {(['manager', 'teacher', 'student'] as AccountRole[]).map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r][lang]} ({manageableAccounts.filter((a) => a.role === r).length})
                    </option>
                  ))}
                </select>
                <select
                  value={userStatusFilter}
                  onChange={(e) => setUserStatusFilter(e.target.value as 'ALL' | AccountStatus)}
                  className="px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 font-semibold"
                >
                  <option value="ALL">All Statuses</option>
                  {(['Active', 'Pending Activation', 'Locked', 'Suspended', 'Deactivated'] as AccountStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead className="bg-stone-50 dark:bg-stone-800 text-stone-500 uppercase">
                    <tr>
                      <th className="p-3 text-start">ID</th>
                      <th className="p-3 text-start">Name & Username</th>
                      <th className="p-3 text-start">Role</th>
                      <th className="p-3 text-start">Virtual Email</th>
                      <th className="p-3 text-start">Status & Security</th>
                      <th className="p-3 text-start">Last Login</th>
                      <th className="p-3 text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAccounts.map((acc) => {
                      const canManageTarget = acc.role !== 'manager' || isAdminUser;
                      return (
                        <tr key={acc.id} className="border-t border-stone-100 dark:border-stone-800 align-middle">
                          <td className="p-3 font-mono font-extrabold text-brand-700 dark:text-brand-300 tabular-nums whitespace-nowrap">
                            {acc.academyId}
                          </td>
                          <td className="p-3">
                            <div className="font-bold text-stone-900 dark:text-white">{acc.name}</div>
                            <div className="text-[11px] font-mono text-stone-500">@{acc.username}</div>
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <Badge variant={acc.role === 'manager' ? 'gold' : acc.role === 'teacher' ? 'camel' : 'neutral'}>
                              {ROLE_LABELS[acc.role][lang]}
                            </Badge>
                          </td>
                          <td className="p-3">
                            {acc.virtualEmail ? (
                              <div>
                                <div className="font-medium text-stone-700 dark:text-stone-200">{acc.virtualEmail}</div>
                                <div className="text-[10px] text-stone-400">Identity only · optional</div>
                              </div>
                            ) : (
                              <span className="text-stone-400">Not generated</span>
                            )}
                          </td>
                          <td className="p-3 space-y-1">
                            <Badge
                              variant={
                                acc.status === 'Active'
                                  ? 'camel'
                                  : acc.status === 'Pending Activation'
                                  ? 'gold'
                                  : 'red'
                              }
                            >
                              {acc.status}
                            </Badge>
                            {acc.mustChangePassword && (
                              <div className="text-[10px] font-bold text-[#8C6D32] dark:text-[#E7CF9B]">
                                Must change temp password
                              </div>
                            )}
                            {acc.failedAttempts > 0 && (
                              <div className="text-[10px] text-[#B83B3E] dark:text-[#F5B7B7] font-semibold tabular-nums">
                                Failed attempts: {acc.failedAttempts}/{identityConfig.maxLoginAttempts}
                              </div>
                            )}
                          </td>
                          <td className="p-3 text-[11px] text-stone-500 whitespace-nowrap">
                            <div>{acc.lastLoginAt || 'Never logged in'}</div>
                            {acc.lastLoginIp && <div className="font-mono text-[10px]">{acc.lastLoginIp}</div>}
                          </td>
                          <td className="p-3 text-end whitespace-nowrap space-x-1">
                            <Btn
                              size="sm"
                              variant="outline"
                              disabled={!canManageTarget}
                              onClick={() => openEditAccountModal(acc)}
                            >
                              <Pencil className="w-3 h-3" />
                              Edit
                            </Btn>
                            <Btn
                              size="sm"
                              variant="gold"
                              disabled={!canManageTarget}
                              onClick={() => resetAccountPassword(acc.id)}
                            >
                              <KeyRound className="w-3 h-3" />
                              Reset Pass
                            </Btn>
                            {acc.status === 'Locked' ? (
                              <Btn
                                size="sm"
                                disabled={!canManageTarget}
                                onClick={() => updateAccountStatus(acc.id, 'Active', `Unlocked account ${acc.academyId}`)}
                              >
                                <Unlock className="w-3 h-3" />
                                Unlock
                              </Btn>
                            ) : acc.status === 'Suspended' || acc.status === 'Deactivated' ? (
                              <Btn
                                size="sm"
                                disabled={!canManageTarget}
                                onClick={() => updateAccountStatus(acc.id, 'Active')}
                              >
                                Activate
                              </Btn>
                            ) : (
                              <>
                                <Btn
                                  size="sm"
                                  variant="danger"
                                  disabled={!canManageTarget || acc.id === currentUser?.id}
                                  onClick={() => updateAccountStatus(acc.id, 'Suspended')}
                                >
                                  Suspend
                                </Btn>
                                <Btn
                                  size="sm"
                                  variant="outline"
                                  disabled={!canManageTarget || acc.id === currentUser?.id}
                                  onClick={() => updateAccountStatus(acc.id, 'Deactivated')}
                                >
                                  Deactivate
                                </Btn>
                              </>
                            )}
                            {(acc.role === 'manager' || acc.role === 'teacher' || acc.role === 'student') && (
                              <Btn
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  setAccessTarget({
                                    role: acc.role as 'manager' | 'teacher' | 'student',
                                    id: acc.profileId || acc.id,
                                    name: acc.name,
                                  })
                                }
                              >
                                Access
                              </Btn>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <Modal
                open={createAccountOpen}
                onClose={() => setCreateAccountOpen(false)}
                title="Create New Account"
                maxWidth="max-w-xl"
              >
                <form onSubmit={handleCreateAccountSubmit} className="space-y-3.5 text-xs">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold block mb-1">Account Role *</label>
                      <select
                        value={newAccForm.role}
                        onChange={(e) => setNewAccForm((p) => ({ ...p, role: e.target.value as AccountRole }))}
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 font-semibold"
                      >
                        <option value="teacher">Teacher ({identityConfig.idPrefixes.teacher}-XXXX)</option>
                        <option value="student">Student ({identityConfig.idPrefixes.student}-XXXX)</option>
                        <option value="manager" disabled={managerCount >= 3}>
                          Manager (Username Login · {managerCount}/3)
                        </option>
                      </select>
                    </div>
                    <div>
                      <label className="font-bold block mb-1">Full Name *</label>
                      <input
                        required
                        value={newAccForm.name}
                        onChange={(e) => setNewAccForm((p) => ({ ...p, name: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                      />
                    </div>
                    <div>
                      <label className="font-bold block mb-1">Phone (Used for Recovery)</label>
                      <input
                        value={newAccForm.phone}
                        onChange={(e) => setNewAccForm((p) => ({ ...p, phone: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                      />
                    </div>
                    <div>
                      <label className="font-bold block mb-1">Username (Auto-generated if blank)</label>
                      <input
                        value={newAccForm.preferredUsername}
                        onChange={(e) => setNewAccForm((p) => ({ ...p, preferredUsername: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="font-bold block mb-1">Personal Email (Optional)</label>
                      <input
                        type="email"
                        value={newAccForm.personalEmail}
                        onChange={(e) => setNewAccForm((p) => ({ ...p, personalEmail: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 p-3 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700">
                    <label className="flex items-center justify-between gap-2 cursor-pointer">
                      <span>
                        <strong>Generate Optional Virtual Email</strong> (@{identityConfig.academyDomain})
                      </span>
                      <input
                        type="checkbox"
                        checked={newAccForm.generateVirtualEmail}
                        onChange={(e) => setNewAccForm((p) => ({ ...p, generateVirtualEmail: e.target.checked }))}
                        className="w-4 h-4 accent-brand-700"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 cursor-pointer">
                      <span>
                        <strong>Force Password Change on First Login</strong>
                      </span>
                      <input
                        type="checkbox"
                        checked={newAccForm.mustChangePassword}
                        onChange={(e) => setNewAccForm((p) => ({ ...p, mustChangePassword: e.target.checked }))}
                        className="w-4 h-4 accent-brand-700"
                      />
                    </label>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <Btn type="button" variant="outline" onClick={() => setCreateAccountOpen(false)}>
                      Cancel
                    </Btn>
                    <Btn type="submit">
                      {newAccForm.role === 'teacher' || newAccForm.role === 'student'
                        ? 'Generate ID & Issue Password'
                        : 'Create Manager Account'}
                    </Btn>
                  </div>
                </form>
              </Modal>

              <Modal
                open={!!editingAccount}
                onClose={() => setEditingAccount(null)}
                title={`Edit Account — ${editingAccount?.academyId || ''}`}
              >
                {editingAccount && (
                  <form onSubmit={handleEditAccountSubmit} className="space-y-3 text-xs">
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="font-bold block mb-1">Full Name *</label>
                        <input
                          required
                          value={editAccForm.name}
                          onChange={(e) => setEditAccForm((p) => ({ ...p, name: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                        />
                      </div>
                      <div>
                        <label className="font-bold block mb-1">Username *</label>
                        <input
                          required
                          value={editAccForm.username}
                          onChange={(e) => setEditAccForm((p) => ({ ...p, username: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 font-mono"
                        />
                      </div>
                      <div>
                        <label className="font-bold block mb-1">Role {isAdminUser ? '' : '(Admin controls role)'}</label>
                        <select
                          disabled={!isAdminUser}
                          value={editAccForm.role}
                          onChange={(e) => setEditAccForm((p) => ({ ...p, role: e.target.value as AccountRole }))}
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 disabled:opacity-60"
                        >
                          <option value="manager">Manager</option>
                          <option value="teacher">Teacher</option>
                          <option value="student">Student</option>
                        </select>
                      </div>
                      <div>
                        <label className="font-bold block mb-1">Phone</label>
                        <input
                          value={editAccForm.phone}
                          onChange={(e) => setEditAccForm((p) => ({ ...p, phone: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="font-bold block mb-1">Personal Email (Optional)</label>
                        <input
                          type="email"
                          value={editAccForm.personalEmail}
                          onChange={(e) => setEditAccForm((p) => ({ ...p, personalEmail: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 p-3 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700">
                      <label className="flex items-center justify-between cursor-pointer">
                        <span>Enable Virtual Email (@{identityConfig.academyDomain})</span>
                        <input
                          type="checkbox"
                          checked={editAccForm.enableVirtualEmail}
                          onChange={(e) => setEditAccForm((p) => ({ ...p, enableVirtualEmail: e.target.checked }))}
                          className="w-4 h-4 accent-brand-700"
                        />
                      </label>
                      <label className="flex items-center justify-between cursor-pointer">
                        <span>Require password change on next login</span>
                        <input
                          type="checkbox"
                          checked={editAccForm.mustChangePassword}
                          onChange={(e) => setEditAccForm((p) => ({ ...p, mustChangePassword: e.target.checked }))}
                          className="w-4 h-4 accent-brand-700"
                        />
                      </label>
                    </div>

                    <div className="flex justify-end gap-2">
                      <Btn type="button" variant="outline" onClick={() => setEditingAccount(null)}>
                        Cancel
                      </Btn>
                      <Btn type="submit">Save Account Changes</Btn>
                    </div>
                  </form>
                )}
              </Modal>
            </div>
          );
        })()}

        {tab === 'security' && (() => {
          const needle = logSearch.trim().toLowerCase();
          const filteredLogs = securityLogs
            .filter((l) => logEventFilter === 'ALL' || l.eventType === logEventFilter)
            .filter((l) => logOutcomeFilter === 'ALL' || l.status === logOutcomeFilter)
            .filter(
              (l) =>
                !needle ||
                l.academyId.toLowerCase().includes(needle) ||
                l.username.toLowerCase().includes(needle) ||
                l.actorName.toLowerCase().includes(needle) ||
                l.detail.toLowerCase().includes(needle) ||
                (SECURITY_EVENT_META[l.eventType]?.label || '').toLowerCase().includes(needle)
            );

          return (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-extrabold">{authT.securityLogsTitle}</h1>
                  <p className="text-xs text-stone-500">
                    Plain-language audit trail of logins, failed attempts, lockouts, password updates, and access changes.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Btn size="sm" variant="outline" onClick={() => setShowSecurityGuide((v) => !v)}>
                    <HelpCircle className="w-3.5 h-3.5" />
                    {showSecurityGuide ? 'Hide Events Guide' : 'What Do Events & Outcomes Mean?'}
                  </Btn>
                  <Badge variant="camel">
                    <Activity className="w-3.5 h-3.5" />
                    <span className="tabular-nums">{securityLogs.length}</span> Recorded Events
                  </Badge>
                </div>
              </div>

              {showSecurityGuide && (
                <div className="bg-white dark:bg-stone-900 p-4 rounded-xl border border-stone-200 dark:border-stone-800 space-y-4 text-xs">
                  <div className="grid md:grid-cols-3 gap-3">
                    {(['Success', 'Warning', 'Blocked'] as const).map((outKey) => {
                      const meta = SECURITY_OUTCOME_META[outKey];
                      return (
                        <div key={outKey} className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/70 border border-stone-200 dark:border-stone-700 space-y-1">
                          <div className={`inline-flex items-center gap-1.5 font-bold ${meta.text}`}>
                            <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                            {meta.label}
                          </div>
                          <p className="text-stone-600 dark:text-stone-300 text-[11px]">{meta.hint}</p>
                        </div>
                      );
                    })}
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                    {(Object.keys(SECURITY_EVENT_META) as SecurityEventType[]).map((ev) => (
                      <div key={ev} className="p-2.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-950/40 space-y-1">
                        <div className="font-bold text-stone-900 dark:text-stone-100">{SECURITY_EVENT_META[ev].label}</div>
                        <div className="text-[11px] text-stone-500 dark:text-stone-400">{SECURITY_EVENT_META[ev].hint}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-white dark:bg-stone-900 p-4 rounded-xl border border-stone-200 dark:border-stone-800 flex flex-wrap gap-3 items-center text-xs">
                <div className="flex-1 min-w-[220px] flex items-center gap-2 px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800">
                  <Search className="w-4 h-4 text-stone-400 shrink-0" />
                  <input
                    aria-label="Filter security logs"
                    placeholder="Search by user name, ID, event, or detail..."
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    className="w-full bg-transparent outline-none"
                  />
                </div>
                <select
                  value={logEventFilter}
                  onChange={(e) => setLogEventFilter(e.target.value as 'ALL' | SecurityEventType)}
                  className="px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 font-semibold"
                >
                  <option value="ALL">All Event Types</option>
                  {(Object.keys(SECURITY_EVENT_META) as SecurityEventType[]).map((ev) => (
                    <option key={ev} value={ev}>
                      {SECURITY_EVENT_META[ev].label}
                    </option>
                  ))}
                </select>
                <select
                  value={logOutcomeFilter}
                  onChange={(e) => setLogOutcomeFilter(e.target.value as 'ALL' | 'Success' | 'Warning' | 'Blocked')}
                  className="px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 font-semibold"
                >
                  <option value="ALL">All Outcomes</option>
                  <option value="Success">Success (Allowed)</option>
                  <option value="Warning">Warning (Attention)</option>
                  <option value="Blocked">Blocked (Stopped)</option>
                </select>
              </div>

              <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead className="bg-stone-50 dark:bg-stone-800/80 text-stone-500 uppercase text-[11px] tracking-wider">
                    <tr>
                      <th className="px-4 py-3 text-start">Timestamp</th>
                      <th className="px-4 py-3 text-start">ID</th>
                      <th className="px-4 py-3 text-start">Actor & Role</th>
                      <th className="px-4 py-3 text-start">What Happened (Event)</th>
                      <th className="px-4 py-3 text-start">Outcome</th>
                      <th className="px-4 py-3 text-start">IP / Device</th>
                      <th className="px-4 py-3 text-start">Detail</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLogs.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-stone-500">
                          No security events match your current search or filter.
                        </td>
                      </tr>
                    ) : (
                      filteredLogs.map((log) => {
                        const evMeta = SECURITY_EVENT_META[log.eventType] || { label: log.eventType, hint: '' };
                        const outMeta = SECURITY_OUTCOME_META[log.status];
                        return (
                          <tr key={log.id} className="border-t border-stone-100 dark:border-stone-800 align-top hover:bg-stone-50/70 dark:hover:bg-stone-800/40">
                            <td className="px-4 py-3 font-mono text-[11px] text-stone-500 whitespace-nowrap tabular-nums">{log.timestamp}</td>
                            <td className="px-4 py-3 font-mono font-bold text-brand-700 dark:text-brand-300 whitespace-nowrap">
                              {log.academyId}
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-bold text-stone-900 dark:text-white">{log.actorName}</div>
                              <div className="text-[11px] text-stone-500">
                                @{log.username} · {ROLE_LABELS[log.role][lang]}
                              </div>
                            </td>
                            <td className="px-4 py-3 min-w-[180px]">
                              <div className="font-semibold text-stone-900 dark:text-stone-100">{evMeta.label}</div>
                              <div className="text-[11px] text-stone-500 dark:text-stone-400">{evMeta.hint}</div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className={`inline-flex items-center gap-1.5 font-semibold ${outMeta.text}`}>
                                <span className={`w-2 h-2 rounded-full ${outMeta.dot}`} />
                                <span>{outMeta.label}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-[11px] text-stone-500 whitespace-nowrap">
                              <div className="font-mono">{log.ipAddress}</div>
                              <div>{log.device}</div>
                            </td>
                            <td className="px-4 py-3 text-stone-700 dark:text-stone-300 min-w-[210px]">{log.detail}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}

        {tab === 'live-monitor' && (
          <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div>
                <h1 className="text-2xl font-extrabold">Live Teachers Classroom Monitor</h1>
                <p className="text-xs text-stone-500">
                  Real-time view of active internal classrooms, participants, and attendance status. Recording is strictly disabled.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Btn size="sm" variant="outline" onClick={() => setTab('attendance')}>
                  <Clock className="w-3.5 h-3.5" />
                  View Attendance Log
                </Btn>
                <Badge variant="red">
                  <Radio className="w-3.5 h-3.5" />
                  {liveClasses.length} Live Classes Running Now
                </Badge>
              </div>
            </div>
            {liveClasses.length === 0 ? (
              <div className="bg-white dark:bg-stone-900 p-8 rounded-2xl border border-stone-200 dark:border-stone-800 text-center text-xs text-stone-500">
                No teachers are currently hosting a live classroom.
              </div>
            ) : (
              <LiveTeachersGrid />
            )}
          </div>
        )}

        {tab === 'attendance' && (() => {
          const needle = attendanceSearch.trim().toLowerCase();
          const filteredAttendance = attendanceRecords.filter((rec) => {
            const matchesStatus = attendanceStatusFilter === 'ALL' || rec.status === attendanceStatusFilter;
            const matchesCourse = attendanceCourseFilter === 'ALL' || rec.courseId === attendanceCourseFilter;
            const matchesSearch =
              !needle ||
              rec.studentName.toLowerCase().includes(needle) ||
              rec.studentAcademyId.toLowerCase().includes(needle) ||
              rec.teacherName.toLowerCase().includes(needle) ||
              rec.teacherAcademyId.toLowerCase().includes(needle) ||
              rec.courseTitle.toLowerCase().includes(needle) ||
              rec.sessionId.toLowerCase().includes(needle);
            return matchesStatus && matchesCourse && matchesSearch;
          });
          const activeInClass = attendanceRecords.filter((r) => r.status === 'In Class').length;
          const completedRecords = attendanceRecords.filter((r) => r.status === 'Completed');
          const uniqueStudents = new Set(attendanceRecords.map((r) => r.studentId)).size;
          const durations = completedRecords
            .map((r) => r.durationSeconds)
            .filter((n): n is number => typeof n === 'number' && n > 0);
          const avgDurationMins = durations.length
            ? Math.round(durations.reduce((acc, s) => acc + s, 0) / durations.length / 60)
            : null;

          const exportAttendanceCsv = () => {
            const header = ['Session ID', 'Course', 'Student Name', 'Student ID', 'Teacher Name', 'Teacher ID', 'Join Time', 'Leave Time', 'Duration', 'Mode', 'Status'];
            const rows = filteredAttendance.map((r) => [
              r.sessionId,
              r.courseTitle,
              r.studentName,
              r.studentAcademyId,
              r.teacherName,
              r.teacherAcademyId,
              r.joinTime,
              r.leaveTime || '',
              r.durationLabel,
              r.mode || 'Video',
              r.status,
            ]);
            const csv = [header, ...rows]
              .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
              .join('\n');
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `emahad-attendance-${new Date().toISOString().slice(0, 10)}.csv`;
            a.click();
            URL.revokeObjectURL(url);
            addToast(`Exported ${filteredAttendance.length} attendance record(s) to CSV`);
          };

          return (
            <div className="space-y-5">
              {/* Top Bar Contract: Title + Context on Left, Single Action on Right */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight">Classroom Attendance Ledger</h1>
                  <p className="text-xs text-stone-500">
                    Verified student join/leave timestamps and session durations across internal academy rooms.
                  </p>
                </div>
                <Btn size="sm" variant="outline" onClick={exportAttendanceCsv} className="whitespace-nowrap shrink-0">
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </Btn>
              </div>

              {/* Single-Elevation Hairline KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 divide-y lg:divide-y-0 lg:divide-x divide-stone-200 dark:divide-stone-800">
                <div className="p-4 space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${activeInClass > 0 ? 'bg-[#16A34A]' : 'bg-stone-300 dark:bg-stone-600'}`} />
                    In Live Class Now
                  </div>
                  <div className="text-2xl font-extrabold tabular-nums text-stone-900 dark:text-white">{activeInClass}</div>
                  <div className="text-[11px] text-stone-500">Active room attendees</div>
                </div>
                <div className="p-4 space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Completed Logs</div>
                  <div className="text-2xl font-extrabold tabular-nums text-stone-900 dark:text-white">{completedRecords.length}</div>
                  <div className="text-[11px] text-stone-500">With verified leave timestamp</div>
                </div>
                <div className="p-4 space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Unique Students</div>
                  <div className="text-2xl font-extrabold tabular-nums text-stone-900 dark:text-white">{uniqueStudents}</div>
                  <div className="text-[11px] text-stone-500">Attended via Academy ID</div>
                </div>
                <div className="p-4 space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Avg Session Length</div>
                  <div className="text-2xl font-extrabold tabular-nums text-stone-900 dark:text-white">
                    {avgDurationMins !== null ? `${avgDurationMins}m` : '—'}
                  </div>
                  <div className="text-[11px] text-stone-500">Completed classes average</div>
                </div>
              </div>

              {/* Filter & Search Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-stone-900 px-4 py-3 rounded-xl border border-stone-200 dark:border-stone-800 text-xs">
                <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-3.5 h-3.5 text-stone-400 absolute start-3 top-2.5" />
                    <input
                      aria-label="Search attendance ledger"
                      value={attendanceSearch}
                      onChange={(e) => setAttendanceSearch(e.target.value)}
                      className="w-full ps-8 pe-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 outline-none focus:border-brand-600"
                      placeholder="Search student, ID, teacher, or session..."
                    />
                  </div>
                  <select
                    aria-label="Filter attendance by course"
                    value={attendanceCourseFilter}
                    onChange={(e) => setAttendanceCourseFilter(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 font-semibold"
                  >
                    <option value="ALL">All Courses</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="inline-flex rounded-lg border border-stone-200 dark:border-stone-700 p-0.5 bg-stone-50 dark:bg-stone-800">
                  {(['ALL', 'In Class', 'Completed'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setAttendanceStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-md font-semibold transition whitespace-nowrap ${
                        attendanceStatusFilter === st
                          ? 'bg-brand-700 text-white'
                          : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                      }`}
                    >
                      {st === 'ALL' ? `All (${attendanceRecords.length})` : st}
                    </button>
                  ))}
                </div>
              </div>

              {/* High-Density Attendance Ledger Table */}
              <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 overflow-x-auto">
                {filteredAttendance.length === 0 ? (
                  <div className="py-12 px-6 text-center space-y-2 text-xs">
                    <div className="font-bold text-sm text-stone-800 dark:text-stone-200">No attendance logs match this view</div>
                    <p className="text-stone-500 max-w-md mx-auto">
                      Attendance entries appear automatically whenever a student joins or leaves an active classroom.
                    </p>
                    {(attendanceSearch || attendanceStatusFilter !== 'ALL' || attendanceCourseFilter !== 'ALL') && (
                      <div className="pt-2">
                        <Btn
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setAttendanceSearch('');
                            setAttendanceStatusFilter('ALL');
                            setAttendanceCourseFilter('ALL');
                          }}
                        >
                          Clear Filters
                        </Btn>
                      </div>
                    )}
                  </div>
                ) : (
                  <table className="w-full text-xs text-start">
                    <thead className="bg-stone-50 dark:bg-stone-800/80 text-stone-500 uppercase text-[11px] tracking-wider">
                      <tr>
                        <th className="px-4 py-3 text-start">Student</th>
                        <th className="px-4 py-3 text-start">Course & Session</th>
                        <th className="px-4 py-3 text-start">Teacher</th>
                        <th className="px-4 py-3 text-start">Join</th>
                        <th className="px-4 py-3 text-start">Leave</th>
                        <th className="px-4 py-3 text-end">Duration</th>
                        <th className="px-4 py-3 text-start">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAttendance.map((rec) => {
                        const isLive = rec.status === 'In Class';
                        return (
                          <tr
                            key={rec.id}
                            className="border-t border-stone-100 dark:border-stone-800 hover:bg-stone-50/70 dark:hover:bg-stone-800/40 transition-colors"
                          >
                            <td className="px-4 py-3">
                              <div className="font-bold text-stone-900 dark:text-white">{rec.studentName}</div>
                              <div className="text-[11px] font-mono text-stone-500 tabular-nums">{rec.studentAcademyId}</div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-semibold text-stone-800 dark:text-stone-200">{rec.courseTitle}</div>
                              <div className="text-[11px] font-mono text-stone-500 tabular-nums">{rec.sessionId}</div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-medium text-stone-800 dark:text-stone-200">{rec.teacherName}</div>
                              <div className="text-[11px] font-mono text-stone-500 tabular-nums">{rec.teacherAcademyId}</div>
                            </td>
                            <td className="px-4 py-3 font-mono text-[11px] text-stone-600 dark:text-stone-300 tabular-nums whitespace-nowrap">
                              {rec.joinTime}
                            </td>
                            <td className="px-4 py-3 font-mono text-[11px] text-stone-500 tabular-nums whitespace-nowrap">
                              {rec.leaveTime || 'Active'}
                            </td>
                            <td className="px-4 py-3 text-end font-mono font-bold tabular-nums whitespace-nowrap text-stone-900 dark:text-white">
                              {rec.durationLabel}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`w-2 h-2 rounded-full shrink-0 ${
                                    isLive ? 'bg-[#16A34A]' : 'bg-stone-400 dark:bg-stone-500'
                                  }`}
                                />
                                <span
                                  className={`font-semibold ${
                                    isLive
                                      ? 'text-[#15803D] dark:text-[#86EFAC]'
                                      : 'text-stone-700 dark:text-stone-300'
                                  }`}
                                >
                                  {rec.status}
                                </span>
                                <span className="text-[11px] text-stone-400">· {rec.mode || 'Video'}</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          );
        })()}

        {tab === 'teachers' && (() => {
          const tNeedle = teacherSearch.trim().toLowerCase();
          const filteredTeachers = teachers.filter((t) => {
            if (!tNeedle) return true;
            const acc = accounts.find((a) => a.profileId === t.id && a.role === 'teacher');
            const assignedCoursesText = courses
              .filter((c) => c.teacherId === t.id || (c.books || []).some((b) => b.teacherId === t.id))
              .map((c) => `${c.title} ${(c.books || []).filter((b) => b.teacherId === t.id).map((b) => b.title).join(' ')}`)
              .join(' ');
            return (
              t.name.toLowerCase().includes(tNeedle) ||
              (t.email || '').toLowerCase().includes(tNeedle) ||
              (t.phone || '').toLowerCase().includes(tNeedle) ||
              (t.city || '').toLowerCase().includes(tNeedle) ||
              (t.country || '').toLowerCase().includes(tNeedle) ||
              t.subjects.join(' ').toLowerCase().includes(tNeedle) ||
              assignedCoursesText.toLowerCase().includes(tNeedle) ||
              (acc?.academyId || '').toLowerCase().includes(tNeedle) ||
              (acc?.username || '').toLowerCase().includes(tNeedle)
            );
          });
          return (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div>
                <h1 className="text-2xl font-extrabold">Faculty & Teachers Management ({teachers.length} Scholars)</h1>
                <p className="text-xs text-stone-500">
                  Add new scholars with full profiles & portraits, or edit existing teachers — changes auto-sync to Public Faculty, Teacher Portal & Student Portals.
                </p>
              </div>
              <Btn size="sm" onClick={openCreateTeacherModal}>
                <Plus className="w-3.5 h-3.5" />
                Add New Teacher
              </Btn>
            </div>
            <div className="bg-white dark:bg-stone-900 p-3.5 rounded-2xl border border-stone-200 dark:border-stone-800 flex flex-wrap items-center gap-3 text-xs">
              <div className="flex-1 min-w-[220px] flex items-center gap-2 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800">
                <Search className="w-4 h-4 text-stone-400 shrink-0" />
                <input
                  aria-label="Search teachers"
                  value={teacherSearch}
                  onChange={(e) => setTeacherSearch(e.target.value)}
                  placeholder="Search teachers by Name, ID (TCH-...), Username, Email, Subject, Book, or City..."
                  className="w-full bg-transparent outline-none"
                />
                {teacherSearch && (
                  <button
                    type="button"
                    onClick={() => setTeacherSearch('')}
                    className="text-[11px] font-bold text-stone-500 hover:text-stone-800 dark:hover:text-white"
                  >
                    Clear
                  </button>
                )}
              </div>
              <Badge variant="camel">{filteredTeachers.length} of {teachers.length} Teachers</Badge>
            </div>
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-stone-50 dark:bg-stone-800 text-stone-500 uppercase">
                  <tr>
                    <th className="p-3 text-start">Scholar & Origin</th>
                    <th className="p-3 text-start">Live Status</th>
                    <th className="p-3 text-start">Assigned Courses & Books</th>
                    <th className="p-3 text-start">Students</th>
                    <th className="p-3 text-start">Status</th>
                    <th className="p-3 text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTeachers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-stone-500">
                        No teachers matched "{teacherSearch}".
                      </td>
                    </tr>
                  )}
                  {filteredTeachers.map((t) => {
                    const activeRoom = liveClasses.find((c) => c.teacherId === t.id);
                    const assignedBooks = courses.flatMap((c) =>
                      (c.books || [])
                        .filter((b) => b.teacherId === t.id)
                        .map((b) => ({ courseTitle: c.title, bookTitle: b.title }))
                    );
                    const leadCourses = courses.filter((c) => c.teacherId === t.id);
                    const assignedStudentCount = students.filter(
                      (s) =>
                        s.courses.some((cid) => leadCourses.some((lc) => lc.id === cid) || courses.some((c) => c.id === cid && (c.books || []).some((b) => b.teacherId === t.id))) ||
                        (s.assignedTeacherIds || []).includes(t.id)
                    ).length;
                    return (
                      <tr key={t.id} className="border-t border-stone-100 dark:border-stone-800">
                        <td className="p-3">
                          <div className="flex items-center gap-2.5">
                            {t.photoUrl ? (
                              <img src={resolveAssetUrl(t.photoUrl)} alt={t.name} className="w-9 h-9 rounded-xl object-cover shrink-0 border border-stone-200 dark:border-stone-700" />
                            ) : (
                              <div className={`w-9 h-9 rounded-xl ${t.color} text-white font-bold flex items-center justify-center shrink-0`}>
                                {t.initials}
                              </div>
                            )}
                            <div>
                              <div className="font-bold text-stone-900 dark:text-white flex flex-wrap items-center gap-1.5">
                                <span>{t.name}</span>
                                {(() => {
                                  const acc = accounts.find((a) => a.profileId === t.id && a.role === 'teacher');
                                  return acc ? (
                                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-brand-50 dark:bg-brand-900/50 text-brand-700 dark:text-brand-200 border border-brand-200 dark:border-brand-700">
                                      {acc.academyId} · @{acc.username}
                                    </span>
                                  ) : null;
                                })()}
                              </div>
                              <div className="text-[11px] font-normal text-stone-400">
                                {t.city}, {t.country} · {t.phone}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="p-3">
                          {activeRoom ? (
                            <button onClick={() => inspectLiveClass(activeRoom)} className="inline-flex items-center gap-1.5 text-brand-600 dark:text-brand-300 font-bold hover:underline">
                              <Radio className="w-3.5 h-3.5" />
                              In Live Class (Check)
                            </button>
                          ) : (
                            <span className="text-stone-400">Standby</span>
                          )}
                        </td>
                        <td className="p-3 max-w-[240px]">
                          <div className="font-semibold text-stone-800 dark:text-stone-200">
                            {leadCourses.length} Lead · {assignedBooks.length} Book{assignedBooks.length === 1 ? '' : 's'}
                          </div>
                          <div className="text-[11px] text-stone-500 line-clamp-2">
                            {assignedBooks.length
                              ? assignedBooks.map((ab) => ab.bookTitle).join(', ')
                              : t.subjects.join(', ')}
                          </div>
                        </td>
                        <td className="p-3 tabular-nums font-bold">{assignedStudentCount}</td>
                        <td className="p-3">
                          <Badge variant={t.status === 'Approved' ? 'camel' : t.status === 'Pending' ? 'gold' : 'red'}>{t.status}</Badge>
                        </td>
                        <td className="p-3 text-end space-x-1 whitespace-nowrap">
                          <Btn size="sm" variant="primary" onClick={() => openEditTeacherModal(t)}>
                            <Pencil className="w-3 h-3" />
                            Edit Profile
                          </Btn>
                          <Btn
                            size="sm"
                            variant="gold"
                            onClick={() => {
                              setAssignTeacherTarget(t);
                              setAssignCourseId(courses[0]?.id || 'c1');
                              setAssignMode('book');
                              setAssignBookTitle('');
                            }}
                          >
                            Assign Book
                          </Btn>
                          <Btn size="sm" variant="outline" onClick={() => setAccessTarget({ role: 'teacher', id: t.id, name: t.name })}>
                            Access
                          </Btn>
                          <Btn size="sm" variant="outline" onClick={() => setSelectedTeacher(t)}>
                            View
                          </Btn>
                          {t.status !== 'Approved' && (
                            <Btn size="sm" onClick={() => toggleTeacherStatus(t.id, 'Approved')}>
                              Approve
                            </Btn>
                          )}
                          {t.status === 'Approved' && (
                            <Btn size="sm" variant="danger" onClick={() => toggleTeacherStatus(t.id, 'Suspended')}>
                              Suspend
                            </Btn>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Full Create & Edit Teacher Profile Modal */}
            <Modal
              open={teacherModalOpen}
              onClose={() => {
                setTeacherModalOpen(false);
                setEditingTeacherId(null);
              }}
              title={editingTeacherId ? 'Edit Scholar / Teacher Profile' : 'Create New Faculty Scholar Profile'}
              maxWidth="max-w-3xl"
            >
              <form onSubmit={handleSaveTeacher} className="space-y-4 text-xs">
                <div className="flex flex-wrap items-center gap-4 p-3 rounded-2xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700">
                  {teacherForm.photoUrl ? (
                    <img src={resolveAssetUrl(teacherForm.photoUrl)} alt="Portrait Preview" className="w-16 h-16 rounded-2xl object-cover border border-brand-400" />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-brand-700 text-white font-bold text-xl flex items-center justify-center">TR</div>
                  )}
                  <div className="flex-1 min-w-[200px] space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Portrait Photo</span>
                        <input type="file" accept="image/*" onChange={handleTeacherPhotoUpload} className="hidden" />
                      </label>
                      {SCHOLAR_PORTRAIT_PRESETS.map((preset, pi) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setTeacherForm((p) => ({ ...p, photoUrl: preset }))}
                          className={`px-2 py-1 rounded-lg border font-semibold ${
                            teacherForm.photoUrl === preset ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/50' : 'border-stone-300 dark:border-stone-600'
                          }`}
                        >
                          Portrait {pi + 1}
                        </button>
                      ))}
                    </div>
                    <label className="font-bold block mb-1">Portrait Photo URL</label>
                    <input
                      value={teacherForm.photoUrl}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, photoUrl: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold block mb-1">Full Scholar Name *</label>
                    <input
                      required
                      value={teacherForm.name}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, name: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Faculty Academic Title *</label>
                    <input
                      required
                      value={teacherForm.title}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, title: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Personal Email (Optional)</label>
                    <input
                      type="email"
                      value={teacherForm.email}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, email: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  {!editingTeacherId && (
                    <div className="sm:col-span-2 p-3 rounded-xl bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-brand-800 dark:text-brand-200">
                          Auto-Provision Teacher ID ({identityConfig.idPrefixes.teacher}-XXXX), Username & Temp Password
                        </div>
                        <div className="text-[11px] text-stone-500">
                          Teacher must change temporary password on first sign-in.
                        </div>
                      </div>
                      <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={teacherGenVirtualEmail}
                          onChange={(e) => setTeacherGenVirtualEmail(e.target.checked)}
                          className="w-4 h-4 accent-brand-700"
                        />
                        <span>Generate @{identityConfig.academyDomain} email</span>
                      </label>
                    </div>
                  )}
                  <div>
                    <label className="font-bold block mb-1">Phone / WhatsApp</label>
                    <input
                      value={teacherForm.phone}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, phone: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Origin City</label>
                    <input
                      value={teacherForm.city}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, city: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Origin Country</label>
                    <input
                      value={teacherForm.country}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, country: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Years of Experience</label>
                    <input
                      type="number"
                      min={1}
                      value={teacherForm.exp}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, exp: Number(e.target.value) }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Account Status</label>
                    <select
                      value={teacherForm.status}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, status: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    >
                      <option>Approved</option>
                      <option>Pending</option>
                      <option>Suspended</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Languages (comma-separated)</label>
                    <input
                      value={teacherForm.langsText}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, langsText: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Specialties / Disciplines (comma-separated)</label>
                    <input
                      value={teacherForm.subjectsText}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, subjectsText: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="font-bold block mb-1">Scholar Biography</label>
                    <textarea
                      rows={2}
                      value={teacherForm.bio}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, bio: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Universities & Academic Degrees</label>
                    <textarea
                      rows={2}
                      value={teacherForm.academicText}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, academicText: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Islamic Sanad & Ijazah Credentials</label>
                    <textarea
                      rows={2}
                      value={teacherForm.islamicText}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, islamicText: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Btn type="button" variant="outline" onClick={() => setTeacherModalOpen(false)}>
                    Cancel
                  </Btn>
                  <Btn type="submit">{editingTeacherId ? 'Save & Auto-Sync Teacher Profile' : 'Create & Publish Teacher Profile'}</Btn>
                </div>
              </form>
            </Modal>
            <Modal open={!!selectedTeacher} onClose={() => setSelectedTeacher(null)} title={`Scholar Verification — ${selectedTeacher?.name}`}>
              {selectedTeacher && (
                <div className="space-y-3 text-xs">
                  <p>
                    <strong>Bio:</strong> {selectedTeacher.bio}
                  </p>
                  <p>
                    <strong>Academic:</strong> {selectedTeacher.academic.join(' · ')}
                  </p>
                  <p>
                    <strong>Islamic Sanad/Ijazah:</strong> {selectedTeacher.islamic.join(' · ')}
                  </p>
                  <p>
                    <strong>Availability ({selectedTeacher.tz}):</strong> {selectedTeacher.avail.join(', ')}
                  </p>
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800 space-y-1.5">
                    <div className="font-bold text-brand-700 dark:text-brand-300">Assigned Courses & Books</div>
                    {courses
                      .filter((c) => c.teacherId === selectedTeacher.id || (c.books || []).some((b) => b.teacherId === selectedTeacher.id))
                      .map((c) => (
                        <div key={c.id} className="text-[11px] border-t border-stone-200 dark:border-stone-700 pt-1.5 first:border-0 first:pt-0">
                          <div className="font-bold">
                            {c.title} {c.teacherId === selectedTeacher.id ? '(Lead Scholar)' : ''}
                          </div>
                          <div className="text-stone-500">
                            Books:{' '}
                            {(c.books || [])
                              .filter((b) => b.teacherId === selectedTeacher.id)
                              .map((b) => b.title)
                              .join(', ') || 'Course Coordination'}
                          </div>
                        </div>
                      ))}
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Btn
                      size="sm"
                      onClick={() => {
                        toggleTeacherStatus(selectedTeacher.id, 'Approved');
                        setSelectedTeacher(null);
                      }}
                    >
                      Approve & Verify
                    </Btn>
                    <Btn
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        toggleTeacherStatus(selectedTeacher.id, 'Rejected');
                        setSelectedTeacher(null);
                      }}
                    >
                      Reject
                    </Btn>
                  </div>
                </div>
              )}
            </Modal>

            {/* Direct Teacher Course / Book Assignment Modal */}
            <Modal
              open={!!assignTeacherTarget}
              onClose={() => setAssignTeacherTarget(null)}
              title={`Assign Course / Book — ${assignTeacherTarget?.name || ''}`}
            >
              {assignTeacherTarget && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const targetCourse = courses.find((c) => c.id === assignCourseId);
                    if (!targetCourse) return;
                    if (assignMode === 'lead') {
                      setCourses((prev) =>
                        prev.map((c) =>
                          c.id === assignCourseId
                            ? { ...c, teacherId: assignTeacherTarget.id, teacherName: assignTeacherTarget.name }
                            : c
                        )
                      );
                      addToast(`${assignTeacherTarget.name} set as Lead Scholar for "${targetCourse.title}"`);
                    } else {
                      if (!assignBookTitle.trim()) {
                        addToast('Please enter the Book title to assign');
                        return;
                      }
                      const newBk: CourseBook = {
                        id: `b-${Date.now()}`,
                        title: assignBookTitle.trim(),
                        teacherId: assignTeacherTarget.id,
                        teacherName: assignTeacherTarget.name,
                        schedule: assignBookSchedule.trim() || 'Tue & Thu · 18:00',
                      };
                      setCourses((prev) =>
                        prev.map((c) =>
                          c.id === assignCourseId ? { ...c, books: [...(c.books || []), newBk] } : c
                        )
                      );
                      addToast(`Assigned book "${newBk.title}" in "${targetCourse.title}" to ${assignTeacherTarget.name}`);
                    }
                    setAssignTeacherTarget(null);
                  }}
                  className="space-y-3 text-xs"
                >
                  <div>
                    <label className="font-bold block mb-1">Select Course</label>
                    <select
                      value={assignCourseId}
                      onChange={(e) => setAssignCourseId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title} ({(c.books || []).length} books)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Btn type="button" size="sm" variant={assignMode === 'book' ? 'primary' : 'outline'} onClick={() => setAssignMode('book')}>
                      Assign Specific Book
                    </Btn>
                    <Btn type="button" size="sm" variant={assignMode === 'lead' ? 'primary' : 'outline'} onClick={() => setAssignMode('lead')}>
                      Make Lead Instructor
                    </Btn>
                  </div>
                  {assignMode === 'book' && (
                    <div className="space-y-2.5 p-3 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700">
                      <div>
                        <label className="font-bold block mb-1">Book Name / Kitab Title</label>
                        <input
                          required
                          value={assignBookTitle}
                          onChange={(e) => setAssignBookTitle(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900"
                        />
                      </div>
                      <div>
                        <label className="font-bold block mb-1">Book Class Schedule</label>
                        <input
                          value={assignBookSchedule}
                          onChange={(e) => setAssignBookSchedule(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900"
                        />
                      </div>
                      <div className="text-[11px] text-stone-500">
                        You can also reassign existing books inside any course using the <strong>Edit</strong> button in the Courses tab.
                      </div>
                    </div>
                  )}
                  <Btn type="submit" className="w-full">
                    Confirm Assignment to {assignTeacherTarget.name}
                  </Btn>
                </form>
              )}
            </Modal>
          </div>
          );
        })()}

        {tab === 'students' && (() => {
          const activeCourseObj = selectedStudentCourseId === 'ALL' ? null : courses.find((c) => c.id === selectedStudentCourseId);
          const sNeedle = studentSearch.trim().toLowerCase();
          const baseStudents = sNeedle
            ? students
            : activeCourseObj
            ? students.filter((s) => s.courses.includes(activeCourseObj.id))
            : students;
          const displayedStudents = baseStudents.filter((s) => {
            if (!sNeedle) return true;
            const acc = accounts.find((a) => a.profileId === s.id && a.role === 'student');
            const teacherNames = teachers
              .filter((t) => (s.assignedTeacherIds || []).includes(t.id))
              .map((t) => t.name)
              .join(' ');
            return (
              s.name.toLowerCase().includes(sNeedle) ||
              (s.email || '').toLowerCase().includes(sNeedle) ||
              (s.phone || '').toLowerCase().includes(sNeedle) ||
              (s.city || '').toLowerCase().includes(sNeedle) ||
              (s.country || '').toLowerCase().includes(sNeedle) ||
              (s.guardian || '').toLowerCase().includes(sNeedle) ||
              teacherNames.toLowerCase().includes(sNeedle) ||
              (acc?.academyId || '').toLowerCase().includes(sNeedle) ||
              (acc?.username || '').toLowerCase().includes(sNeedle)
            );
          });

          const openStudentProfile = (st: Student) => {
            setSelectedStudent(st);
            setMoveFromCourseId(
              activeCourseObj?.id || st.courses[0] || courses[0]?.id || ''
            );
            setMoveToCourseId(
              courses.find((c) => !st.courses.includes(c.id))?.id || courses[0]?.id || ''
            );
            setMoveToTeacherId(
              teachers.find((t) => !(st.assignedTeacherIds || []).includes(t.id))?.id || teachers[0]?.id || ''
            );
          };

          return (
          <div className="space-y-5">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div>
                <h1 className="text-2xl font-extrabold">Students by Course ({students.length} Total Students)</h1>
                <p className="text-xs text-stone-500">
                  Search any student or click any course below, open their full profile, and move them to another course or teacher anytime.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Btn
                  size="sm"
                  variant={selectedStudentCourseId === 'ALL' ? 'primary' : 'outline'}
                  onClick={() => setSelectedStudentCourseId('ALL')}
                >
                  All Students ({students.length})
                </Btn>
                <Btn size="sm" variant="gold" onClick={openCreateStudentModal}>
                  <Plus className="w-3.5 h-3.5" />
                  Add New Student
                </Btn>
              </div>
            </div>

            <div className="bg-white dark:bg-stone-900 p-3.5 rounded-2xl border border-stone-200 dark:border-stone-800 flex flex-wrap items-center gap-3 text-xs">
              <div className="flex-1 min-w-[220px] flex items-center gap-2 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800">
                <Search className="w-4 h-4 text-stone-400 shrink-0" />
                <input
                  aria-label="Search students"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Search students by Name, ID (STU-...), Username, Email, Phone, Guardian, or City..."
                  className="w-full bg-transparent outline-none"
                />
                {studentSearch && (
                  <button
                    type="button"
                    onClick={() => setStudentSearch('')}
                    className="text-[11px] font-bold text-stone-500 hover:text-stone-800 dark:hover:text-white"
                  >
                    Clear
                  </button>
                )}
              </div>
              <Badge variant="camel">
                {displayedStudents.length} of {students.length} Students{sNeedle ? ' (All Courses)' : ''}
              </Badge>
            </div>

            {/* Interactive Course Directory Showing Student Counts */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {courses.map((c) => {
                const count = students.filter((s) => s.courses.includes(c.id)).length;
                const isSelected = selectedStudentCourseId === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedStudentCourseId(isSelected ? 'ALL' : c.id)}
                    className={`text-start p-4 rounded-2xl border transition flex flex-col justify-between gap-2 ${
                      isSelected
                        ? 'bg-brand-800 text-white border-brand-700 shadow-lg'
                        : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 hover:border-brand-500'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${isSelected ? 'bg-white/15 text-brand-glow' : 'bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300'}`}>
                        {c.category}
                      </span>
                      <span className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full tabular-nums ${isSelected ? 'bg-brand-glow text-brand-950' : 'bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-100'}`}>
                        {count} Student{count === 1 ? '' : 's'}
                      </span>
                    </div>
                    <div>
                      <div className="font-bold text-xs leading-snug line-clamp-2">{c.title}</div>
                      <div className={`text-[11px] mt-1 truncate ${isSelected ? 'text-brand-100' : 'text-stone-500'}`}>
                        Scholar: {c.teacherName}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Students Studying Inside Selected Course (or All Students) */}
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 dark:border-stone-800 pb-3">
                <div>
                  <h2 className="font-extrabold text-base">
                    {sNeedle
                      ? `Search Results — ${displayedStudents.length} Matching Student${displayedStudents.length === 1 ? '' : 's'}`
                      : activeCourseObj
                      ? `${activeCourseObj.title} — ${displayedStudents.length} Studying`
                      : `All Academy Students (${displayedStudents.length})`}
                  </h2>
                  <p className="text-[11px] text-stone-500">
                    Click any student row or "Full Profile & Move" to view complete profile and transfer to another course or teacher.
                  </p>
                </div>
                {activeCourseObj && !sNeedle && (
                  <Badge variant="camel">Lead: {activeCourseObj.teacherName}</Badge>
                )}
              </div>

              {displayedStudents.length === 0 ? (
                <div className="py-8 text-center text-xs text-stone-500 space-y-2">
                  <p>{sNeedle ? `No students matched "${studentSearch}".` : 'No students currently enrolled in this course.'}</p>
                  <Btn
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setStudentSearch('');
                      setSelectedStudentCourseId('ALL');
                    }}
                  >
                    Show All Students
                  </Btn>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {displayedStudents.map((s) => {
                    const directTeachers = teachers.filter((t) => (s.assignedTeacherIds || []).includes(t.id));
                    return (
                      <div
                        key={s.id}
                        onClick={() => openStudentProfile(s)}
                        className="p-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/50 hover:border-brand-600 cursor-pointer transition space-y-3 text-xs flex flex-col justify-between"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className={`w-10 h-10 rounded-xl ${s.color} text-white font-bold flex items-center justify-center shrink-0`}>
                                {s.initials}
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-sm truncate text-stone-900 dark:text-white">{s.name}</div>
                                <div className="text-[11px] text-stone-500 truncate">
                                  {(() => {
                                    const acc = accounts.find((a) => a.profileId === s.id && a.role === 'student');
                                    return acc ? `${acc.academyId} · @${acc.username}` : `${s.city}, ${s.country}`;
                                  })()}
                                </div>
                              </div>
                            </div>
                            <Badge variant={s.status === 'Active' ? 'camel' : 'red'}>{s.status}</Badge>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <Badge variant="neutral">{s.courses.length} Course(s)</Badge>
                            <Badge variant="camel">{s.lang.toUpperCase()}</Badge>
                          </div>
                          <div className="text-[11px] text-stone-600 dark:text-stone-300 truncate">
                            <strong>Teachers:</strong>{' '}
                            {directTeachers.length > 0 ? directTeachers.map((t) => t.name).join(', ') : s.guardian}
                          </div>
                        </div>

                        <div className="flex gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                          <Btn size="sm" variant="primary" className="flex-1" onClick={() => openStudentProfile(s)}>
                            Full Profile & Move
                          </Btn>
                          <Btn size="sm" variant="outline" onClick={() => setAccessTarget({ role: 'student', id: s.id, name: s.name })}>
                            Access
                          </Btn>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Full Add / Edit Student + Teacher Assignment Modal */}
            <Modal
              open={studentModalOpen}
              onClose={() => {
                setStudentModalOpen(false);
                setEditingStudentId(null);
              }}
              title={editingStudentId ? 'Edit Student, Courses & Assigned Teachers' : 'Add New Student & Assign Teachers'}
              maxWidth="max-w-3xl"
            >
              <form onSubmit={handleSaveStudent} className="space-y-4 text-xs">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold block mb-1">Student Full Name *</label>
                    <input
                      required
                      value={studentForm.name}
                      onChange={(e) => setStudentForm((p) => ({ ...p, name: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Personal Email (Optional)</label>
                    <input
                      type="email"
                      value={studentForm.email}
                      onChange={(e) => setStudentForm((p) => ({ ...p, email: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  {!editingStudentId && (
                    <div className="sm:col-span-2 p-2.5 rounded-xl bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-brand-800 dark:text-brand-200">
                        Auto-generates {identityConfig.idPrefixes.student}-XXXX ID, Username & Temp Password
                      </span>
                      <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={studentGenVirtualEmail}
                          onChange={(e) => setStudentGenVirtualEmail(e.target.checked)}
                          className="w-4 h-4 accent-brand-700"
                        />
                        <span>@{identityConfig.academyDomain} email</span>
                      </label>
                    </div>
                  )}
                  <div>
                    <label className="font-bold block mb-1">Phone / WhatsApp</label>
                    <input
                      value={studentForm.phone}
                      onChange={(e) => setStudentForm((p) => ({ ...p, phone: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Cohort / Guardian Label</label>
                    <input
                      value={studentForm.guardian}
                      onChange={(e) => setStudentForm((p) => ({ ...p, guardian: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">City</label>
                    <input
                      value={studentForm.city}
                      onChange={(e) => setStudentForm((p) => ({ ...p, city: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Country</label>
                    <input
                      value={studentForm.country}
                      onChange={(e) => setStudentForm((p) => ({ ...p, country: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-sm block">Assign Specific Teachers ({studentForm.assignedTeacherIds.length} Assigned)</label>
                  <p className="text-[11px] text-stone-500">
                    Assigned teachers will immediately see this student in their Teacher Portal, and this student will see them under My Teachers.
                  </p>
                  <div className="grid sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                    {teachers.map((tr) => {
                      const picked = studentForm.assignedTeacherIds.includes(tr.id);
                      return (
                        <label
                          key={tr.id}
                          className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer ${
                            picked ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/40' : 'border-stone-200 dark:border-stone-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={picked}
                            onChange={() =>
                              setStudentForm((p) => ({
                                ...p,
                                assignedTeacherIds: picked ? p.assignedTeacherIds.filter((id) => id !== tr.id) : [...p.assignedTeacherIds, tr.id],
                              }))
                            }
                            className="w-4 h-4 accent-brand-700"
                          />
                          <div className="min-w-0">
                            <div className="font-bold truncate">{tr.name}</div>
                            <div className="text-[10px] text-stone-500 truncate">{tr.subjects.join(', ')}</div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-sm block">Assign Enrolled Courses ({studentForm.courses.length} Selected)</label>
                  <div className="grid sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto">
                    {courses.map((c) => {
                      const picked = studentForm.courses.includes(c.id);
                      return (
                        <label
                          key={c.id}
                          className={`flex items-start gap-2 p-2 rounded-xl border cursor-pointer ${
                            picked ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/40' : 'border-stone-200 dark:border-stone-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={picked}
                            onChange={() =>
                              setStudentForm((p) => ({
                                ...p,
                                courses: picked ? p.courses.filter((id) => id !== c.id) : [...p.courses, c.id],
                              }))
                            }
                            className="w-4 h-4 accent-brand-700 mt-0.5 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold leading-snug">{c.title}</div>
                            <div className="text-[10px] text-stone-500">Lead: {c.teacherName}</div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Btn type="button" variant="outline" onClick={() => setStudentModalOpen(false)}>
                    Cancel
                  </Btn>
                  <Btn type="submit">{editingStudentId ? 'Save & Auto-Sync Portals' : 'Save Student & Auto-Sync Portals'}</Btn>
                </div>
              </form>
            </Modal>

            <Modal open={!!selectedStudent} onClose={() => setSelectedStudent(null)} title={`Full Student Profile & Transfer — ${selectedStudent?.name}`} maxWidth="max-w-3xl">
              {selectedStudent && (() => {
                const liveStudent = students.find((x) => x.id === selectedStudent.id) || selectedStudent;
                const syncStudentClasses = (stName: string, nextCourses: string[], nextTeachers: string[]) => {
                  setClasses((prev) =>
                    prev.map((cl) => {
                      const enrolled = nextCourses.includes(cl.courseId) || nextTeachers.includes(cl.teacherId);
                      if (enrolled && !cl.students.includes(stName)) {
                        return { ...cl, students: [...cl.students, stName] };
                      }
                      if (!enrolled) {
                        return { ...cl, students: cl.students.filter((nm) => nm !== stName) };
                      }
                      return cl;
                    })
                  );
                };

                const handleMoveCourse = () => {
                  if (!moveToCourseId) return;
                  const filtered = moveFromCourseId
                    ? liveStudent.courses.filter((cid) => cid !== moveFromCourseId)
                    : [...liveStudent.courses];
                  const nextCourses = filtered.includes(moveToCourseId) ? filtered : [...filtered, moveToCourseId];
                  const targetCourse = courses.find((c) => c.id === moveToCourseId);
                  setStudents((prev) =>
                    prev.map((x) => (x.id === liveStudent.id ? { ...x, courses: nextCourses } : x))
                  );
                  syncStudentClasses(liveStudent.name, nextCourses, liveStudent.assignedTeacherIds || []);
                  setMoveFromCourseId(moveToCourseId);
                  addToast(`Moved ${liveStudent.name} to "${targetCourse?.title || moveToCourseId}"`);
                };

                const handleMoveTeacher = () => {
                  if (!moveToTeacherId) return;
                  const nextTeachers = [moveToTeacherId];
                  const targetT = teachers.find((t) => t.id === moveToTeacherId);
                  setStudents((prev) =>
                    prev.map((x) => (x.id === liveStudent.id ? { ...x, assignedTeacherIds: nextTeachers } : x))
                  );
                  syncStudentClasses(liveStudent.name, liveStudent.courses, nextTeachers);
                  addToast(`Transferred ${liveStudent.name} to scholar ${targetT?.name || moveToTeacherId}`);
                };

                return (
                  <div className="space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800">
                      <div className="flex items-center gap-3">
                        <div className={`w-14 h-14 rounded-2xl ${liveStudent.color} text-white font-bold text-lg flex items-center justify-center shrink-0`}>
                          {liveStudent.initials}
                        </div>
                        <div>
                          <h3 className="text-lg font-extrabold">{liveStudent.name}</h3>
                          <div className="text-stone-500">{liveStudent.email} · {liveStudent.phone}</div>
                          <div className="text-stone-500">{liveStudent.city}, {liveStudent.country} · Cohort: {liveStudent.guardian}</div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={liveStudent.status === 'Active' ? 'camel' : 'red'}>{liveStudent.status}</Badge>
                        <Btn
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedStudent(null);
                            openEditStudentModal(liveStudent);
                          }}
                        >
                          <Pencil className="w-3 h-3" />
                          Edit Full Details
                        </Btn>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-3 rounded-xl bg-[#F5F2EB] dark:bg-[#3D3A36]">
                        <div className="text-[#66625C] dark:text-[#C3C6BF]">Enrolled Courses</div>
                        <div className="font-bold text-sm mt-0.5 text-[#33312E] dark:text-[#ECE6D9]">{liveStudent.courses.length} Course(s)</div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#F5F2EB] dark:bg-[#3D3A36]">
                        <div className="text-[#66625C] dark:text-[#C3C6BF]">Assigned Teachers</div>
                        <div className="font-bold text-sm mt-0.5 text-[#33312E] dark:text-[#ECE6D9]">{(liveStudent.assignedTeacherIds || []).length} Scholar(s)</div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#F5F2EB] dark:bg-[#3D3A36]">
                        <div className="text-[#66625C] dark:text-[#C3C6BF]">Joined Seminary</div>
                        <div className="font-bold text-sm mt-0.5 text-[#33312E] dark:text-[#ECE6D9]">{liveStudent.joined}</div>
                      </div>
                    </div>

                    {/* Quick Move Student to Another Course or Another Teacher */}
                    <div className="grid md:grid-cols-2 gap-3 p-4 rounded-2xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700">
                      <div className="space-y-2">
                        <div className="font-extrabold text-brand-700 dark:text-brand-300">Move Student to Another Course</div>
                        <select
                          value={moveFromCourseId}
                          onChange={(e) => setMoveFromCourseId(e.target.value)}
                          className="w-full px-2.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900"
                        >
                          <option value="">Keep existing & add new course</option>
                          {courses
                            .filter((c) => liveStudent.courses.includes(c.id))
                            .map((c) => (
                              <option key={c.id} value={c.id}>
                                Replace: {c.title}
                              </option>
                            ))}
                        </select>
                        <select
                          value={moveToCourseId}
                          onChange={(e) => setMoveToCourseId(e.target.value)}
                          className="w-full px-2.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 font-semibold"
                        >
                          {courses.map((c) => (
                            <option key={c.id} value={c.id}>
                              Destination: {c.title}
                            </option>
                          ))}
                        </select>
                        <Btn size="sm" variant="gold" className="w-full" onClick={handleMoveCourse}>
                          Move to Selected Course
                        </Btn>
                      </div>

                      <div className="space-y-2">
                        <div className="font-extrabold text-brand-700 dark:text-brand-300">Move Student to Another Teacher</div>
                        <p className="text-[11px] text-stone-500">
                          Assign a different scholar to supervise & teach this student (auto-syncs both portals).
                        </p>
                        <select
                          value={moveToTeacherId}
                          onChange={(e) => setMoveToTeacherId(e.target.value)}
                          className="w-full px-2.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 font-semibold"
                        >
                          {teachers.map((tr) => (
                            <option key={tr.id} value={tr.id}>
                              {tr.name} ({tr.subjects[0] || tr.title})
                            </option>
                          ))}
                        </select>
                        <Btn size="sm" variant="primary" className="w-full" onClick={handleMoveTeacher}>
                          Transfer to Selected Scholar
                        </Btn>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="font-bold text-sm">All Enrolled Courses ({liveStudent.courses.length} Active)</div>
                      <div className="grid sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                        {courses.map((c) => {
                          const enrolled = liveStudent.courses.includes(c.id);
                          return (
                            <label
                              key={c.id}
                              className={`flex items-start gap-2 p-2.5 rounded-xl border cursor-pointer ${
                                enrolled ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/40' : 'border-stone-200 dark:border-stone-700'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={enrolled}
                                onChange={() => {
                                  const nextCourses = enrolled
                                    ? liveStudent.courses.filter((cid) => cid !== c.id)
                                    : [...liveStudent.courses, c.id];
                                  setStudents((prev) =>
                                    prev.map((x) => (x.id === liveStudent.id ? { ...x, courses: nextCourses } : x))
                                  );
                                  syncStudentClasses(liveStudent.name, nextCourses, liveStudent.assignedTeacherIds || []);
                                  addToast(`${enrolled ? 'Removed' : 'Assigned'} "${c.title}" for ${liveStudent.name}`);
                                }}
                                className="w-4 h-4 accent-brand-700 mt-0.5 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="font-bold leading-snug">{c.title}</div>
                                <div className="text-[11px] text-stone-500">
                                  Lead: {c.teacherName} · {(c.books || []).length} book(s)
                                </div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="font-bold text-sm">All Assigned Teachers ({(liveStudent.assignedTeacherIds || []).length})</div>
                      <div className="grid sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto">
                        {teachers.map((tr) => {
                          const assigned = (liveStudent.assignedTeacherIds || []).includes(tr.id);
                          return (
                            <label
                              key={tr.id}
                              className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer ${
                                assigned ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/40' : 'border-stone-200 dark:border-stone-700'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={assigned}
                                onChange={() => {
                                  const cur = liveStudent.assignedTeacherIds || [];
                                  const nextT = assigned ? cur.filter((id) => id !== tr.id) : [...cur, tr.id];
                                  setStudents((prev) =>
                                    prev.map((x) => (x.id === liveStudent.id ? { ...x, assignedTeacherIds: nextT } : x))
                                  );
                                  syncStudentClasses(liveStudent.name, liveStudent.courses, nextT);
                                  addToast(`${assigned ? 'Unassigned' : 'Assigned'} ${tr.name} for ${liveStudent.name}`);
                                }}
                                className="w-4 h-4 accent-brand-700 shrink-0"
                              />
                              <span className="font-semibold truncate">{tr.name}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </Modal>
          </div>
          );
        })()}

        {tab === 'roles' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold">Roles, Permissions & Admin Governance</h1>
                <p className="text-xs text-stone-500 mt-1">
                  Control module access for Managers, Teachers, and Students, configure sequential IDs and password policies, and manage the single connected Admin Gmail.
                </p>
              </div>
              <Badge variant={isAdminUser ? 'gold' : 'neutral'}>
                {isAdminUser ? 'Governance Unlocked' : 'Governance Read-Only'}
              </Badge>
            </div>

            {isAdminUser && (
              <div className="bg-white dark:bg-stone-900 rounded-2xl border border-brand-200 dark:border-brand-800 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <div className="font-bold text-sm text-stone-900 dark:text-white flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-brand-700 dark:text-brand-300" />
                    <span>Show Manager Portal Option in Header & Workspace</span>
                  </div>
                  <p className="text-stone-500">
                    Only Admin controls whether signed-in Managers can see and open the Manager workspace. Guests, Teachers, and Students never see Admin or Manager options.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2.5 px-3 py-2 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 cursor-pointer font-bold">
                  <input
                    type="checkbox"
                    checked={managerPortalEnabled}
                    onChange={(e) => {
                      const nextVal = e.target.checked;
                      setManagerPortalEnabled(nextVal);
                      recordSecurityLog({
                        academyId: currentUser?.academyId || 'ADMIN',
                        username: currentUser?.username || activeAdminEmail,
                        actorName: currentUser?.name || 'Admin',
                        role: currentUser?.role || 'admin',
                        eventType: 'PERMISSION_UPDATED',
                        status: 'Success',
                        detail: nextVal
                          ? 'Enabled Manager portal access for Manager accounts'
                          : 'Disabled Manager portal option across navigation and workspace',
                      });
                      addToast(nextVal ? 'Manager portal enabled' : 'Manager portal hidden');
                    }}
                    className="w-4 h-4 accent-brand-700"
                  />
                  <span>{managerPortalEnabled ? 'Manager Visible' : 'Manager Hidden'}</span>
                </label>
              </div>
            )}

            {isAdminUser && (
              <div className="bg-white dark:bg-stone-900 rounded-2xl border border-brand-200 dark:border-brand-800 p-5 space-y-4 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h2 className="font-extrabold text-sm text-stone-900 dark:text-white flex items-center gap-2">
                      <Mail className="w-4 h-4 text-brand-700 dark:text-brand-300" />
                      <span>Single Connected Admin Gmail (Exclusive Admin Access)</span>
                    </h2>
                    <p className="text-stone-500 max-w-2xl leading-relaxed">
                      Only 1 real Gmail can connect as Admin in Firebase. When you change this Gmail, the previous Gmail immediately loses Admin access and only the new Gmail can sign in as Admin.
                    </p>
                  </div>
                  <Badge variant={firebaseUserEmail?.toLowerCase() === activeAdminEmail.toLowerCase() ? 'camel' : 'gold'}>
                    {firebaseUserEmail?.toLowerCase() === activeAdminEmail.toLowerCase()
                      ? 'Connected Live via Google'
                      : 'Sign in with Gmail to Manage'}
                  </Badge>
                </div>

                <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold text-stone-500">Current Authorized Admin Gmail</div>
                    <div className="font-mono font-extrabold text-sm text-brand-700 dark:text-brand-300">
                      {activeAdminEmail}
                    </div>
                  </div>
                  {!firebaseUserEmail && (
                    <Btn size="sm" onClick={() => void connectGoogleCloudSync(true)}>
                      Connect Admin Gmail
                    </Btn>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="email"
                    value={newAdminGmailInput}
                    onChange={(e) => {
                      setNewAdminGmailInput(e.target.value);
                      setAdminTransferError(null);
                      setConfirmAdminTransfer(false);
                    }}
                    placeholder="Enter new Admin Gmail address (e.g. newadmin@gmail.com)"
                    className="flex-1 min-w-[240px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 outline-none focus:border-brand-600"
                  />
                  {!confirmAdminTransfer ? (
                    <Btn
                      size="sm"
                      variant="gold"
                      disabled={!firebaseUserEmail || transferringAdminGmail}
                      onClick={() => {
                        const clean = newAdminGmailInput.trim().toLowerCase();
                        if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
                          setAdminTransferError('Please enter a valid Gmail address.');
                          return;
                        }
                        if (clean === activeAdminEmail.toLowerCase()) {
                          setAdminTransferError('Enter a different Gmail than the currently connected one.');
                          return;
                        }
                        setAdminTransferError(null);
                        setConfirmAdminTransfer(true);
                      }}
                    >
                      Change Admin Gmail
                    </Btn>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Btn
                        size="sm"
                        variant="danger"
                        disabled={transferringAdminGmail}
                        onClick={async () => {
                          setTransferringAdminGmail(true);
                          setAdminTransferError(null);
                          try {
                            const res = await transferAdminGmail(newAdminGmailInput);
                            if (!res.ok) {
                              setAdminTransferError(res.error || 'Could not update Admin Gmail.');
                            } else {
                              setNewAdminGmailInput('');
                              setConfirmAdminTransfer(false);
                            }
                          } finally {
                            setTransferringAdminGmail(false);
                          }
                        }}
                      >
                        {transferringAdminGmail ? 'Transferring...' : 'Confirm Transfer'}
                      </Btn>
                      <Btn
                        size="sm"
                        variant="outline"
                        disabled={transferringAdminGmail}
                        onClick={() => setConfirmAdminTransfer(false)}
                      >
                        Cancel
                      </Btn>
                    </div>
                  )}
                </div>

                {adminTransferError && (
                  <div className="p-2.5 rounded-xl bg-[#FDECEC] dark:bg-[#4A2626] border border-[#F4C4C4] dark:border-[#6E3838] text-[#B83B3E] dark:text-[#F5B7B7] font-semibold">
                    {adminTransferError}
                  </div>
                )}
              </div>
            )}

            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-x-auto p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-sm">Default Access by Role (Applies Live Across Header & Portals)</h2>
                <Badge variant="camel">Manager · Teacher · Student</Badge>
              </div>
              <table className="w-full text-xs">
                <thead className="text-stone-500 uppercase border-b border-stone-200 dark:border-stone-800">
                  <tr>
                    <th className="p-2.5 text-start">Role</th>
                    {ACCESS_MODULE_LABELS.map((m) => (
                      <th key={m.key} className="p-2 text-center whitespace-nowrap">
                        {m.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(['manager', 'teacher', 'student'] as const).map((r) => (
                    <tr key={r} className="border-t border-stone-100 dark:border-stone-800">
                      <td className="p-2.5 font-bold capitalize">{ROLE_LABELS[r][lang]}</td>
                      {ACCESS_MODULE_LABELS.map((m) => {
                        const na = (r === 'teacher' && m.scope === 'student') || (r === 'student' && m.scope === 'teacher');
                        return (
                          <td key={m.key} className="p-2 text-center">
                            {na ? (
                              <span className="text-stone-300">—</span>
                            ) : (
                              <input
                                type="checkbox"
                                checked={roleAccess[r][m.key]}
                                onChange={() => {
                                  setRoleAccess((prev) => ({
                                    ...prev,
                                    [r]: { ...prev[r], [m.key]: !prev[r][m.key] },
                                  }));
                                  recordSecurityLog({
                                    academyId: currentUser?.academyId || 'ADM-0001',
                                    username: currentUser?.username || 'admin',
                                    actorName: currentUser?.name || 'Admin',
                                    role: currentUser?.role || 'admin',
                                    eventType: 'PERMISSION_UPDATED',
                                    status: 'Success',
                                    detail: `Updated default "${m.label}" permission for ${r}`,
                                  });
                                  addToast(`${r.toUpperCase()} "${m.label}" updated`);
                                }}
                                className="w-4 h-4 accent-brand-700 cursor-pointer"
                              />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Admin Identity & Security Governance Panel */}
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-brand-200 dark:border-brand-800 p-5 space-y-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-extrabold text-base text-stone-900 dark:text-white">{authT.superAdminGovTitle}</h2>
                  <p className="text-[11px] text-stone-500">
                    Configure sequential ID prefixes for Teachers and Students, virtual domain, lockout protection, and first-login password policies.
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {(['teacher', 'student'] as AccountRole[]).map((roleKey) => (
                  <div key={roleKey} className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 space-y-1">
                    <label className="font-bold block text-[11px] text-stone-500 uppercase">
                      {ROLE_LABELS[roleKey][lang]} ID Prefix
                    </label>
                    <input
                      disabled={!isAdminUser}
                      maxLength={5}
                      value={identityConfig.idPrefixes[roleKey]}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
                        setIdentityConfig((prev) => ({
                          ...prev,
                          idPrefixes: { ...prev.idPrefixes, [roleKey]: val || 'USR' },
                          nextSequenceByPrefix: {
                            ...prev.nextSequenceByPrefix,
                            [val || 'USR']: prev.nextSequenceByPrefix[val || 'USR'] || 1,
                          },
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono font-bold disabled:opacity-60"
                    />
                  </div>
                ))}
                <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 space-y-1">
                  <label className="font-bold block text-[11px] text-stone-500 uppercase">ID Digit Padding</label>
                  <select
                    disabled={!isAdminUser}
                    value={identityConfig.idDigitPadding}
                    onChange={(e) => setIdentityConfig((p) => ({ ...p, idDigitPadding: Number(e.target.value) }))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono font-bold disabled:opacity-60"
                  >
                    <option value={3}>3 digits (001)</option>
                    <option value={4}>4 digits (0001)</option>
                    <option value={5}>5 digits (00001)</option>
                    <option value={6}>6 digits (000001)</option>
                  </select>
                </div>
                <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 space-y-1">
                  <label className="font-bold block text-[11px] text-stone-500 uppercase">
                    Virtual Email Domain
                  </label>
                  <input
                    disabled={!isAdminUser}
                    value={identityConfig.academyDomain}
                    onChange={(e) => setIdentityConfig((p) => ({ ...p, academyDomain: e.target.value.trim() }))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono disabled:opacity-60"
                  />
                </div>
              </div>

              {/* Read-only Sequence Counters for Teachers & Students */}
              <div className="p-3.5 rounded-xl bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800 space-y-2">
                <div className="font-bold text-brand-800 dark:text-brand-200">
                  Sequential ID Counters (Teachers & Students Only · Never Reused)
                </div>
                <div className="flex flex-wrap gap-2">
                  {[identityConfig.idPrefixes.teacher, identityConfig.idPrefixes.student].map((pref) => (
                    <div key={pref} className="px-3 py-1.5 rounded-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 font-mono tabular-nums">
                      <span className="font-bold text-brand-700 dark:text-brand-300">{pref}</span> → Next #{identityConfig.nextSequenceByPrefix[pref] || 1}
                    </div>
                  ))}
                </div>
              </div>

              {/* Security & Registration Policies */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="font-bold block mb-1">Max Failed Login Attempts</label>
                  <input
                    type="number"
                    min={2}
                    max={15}
                    disabled={!isAdminUser}
                    value={identityConfig.maxLoginAttempts}
                    onChange={(e) => setIdentityConfig((p) => ({ ...p, maxLoginAttempts: Math.max(2, Number(e.target.value)) }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Account Lockout (Minutes)</label>
                  <input
                    type="number"
                    min={1}
                    max={240}
                    disabled={!isAdminUser}
                    value={identityConfig.lockoutMinutes}
                    onChange={(e) => setIdentityConfig((p) => ({ ...p, lockoutMinutes: Math.max(1, Number(e.target.value)) }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Session Timeout (Minutes)</label>
                  <input
                    type="number"
                    min={5}
                    max={480}
                    disabled={!isAdminUser}
                    value={identityConfig.sessionTimeoutMinutes}
                    onChange={(e) => setIdentityConfig((p) => ({ ...p, sessionTimeoutMinutes: Math.max(5, Number(e.target.value)) }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Min Password Length</label>
                  <input
                    type="number"
                    min={6}
                    max={32}
                    disabled={!isAdminUser}
                    value={identityConfig.minPasswordLength}
                    onChange={(e) => setIdentityConfig((p) => ({ ...p, minPasswordLength: Math.max(6, Number(e.target.value)) }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 disabled:opacity-60"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                {[
                  ['autoGenerateVirtualEmail', 'Auto-generate optional virtual email'],
                  ['requirePasswordChangeOnFirstLogin', 'Force temp password change on first login'],
                  ['allowStudentSelfEnrollment', 'Allow student self-enrollment on website'],
                ].map(([field, lbl]) => {
                  const key = field as keyof Pick<
                    typeof identityConfig,
                    'autoGenerateVirtualEmail' | 'requirePasswordChangeOnFirstLogin' | 'allowStudentSelfEnrollment'
                  >;
                  return (
                    <label
                      key={field}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 cursor-pointer"
                    >
                      <span className="font-semibold">{lbl}</span>
                      <input
                        type="checkbox"
                        disabled={!isAdminUser}
                        checked={identityConfig[key]}
                        onChange={(e) => setIdentityConfig((p) => ({ ...p, [key]: e.target.checked }))}
                        className="w-4 h-4 accent-brand-700"
                      />
                    </label>
                  );
                })}
              </div>

              {isAdminUser && (
                <div className="flex justify-end">
                  <Btn
                    size="sm"
                    onClick={() => {
                      recordSecurityLog({
                        academyId: currentUser?.academyId || 'ADMIN',
                        username: currentUser?.username || activeAdminEmail,
                        actorName: currentUser?.name || 'Admin',
                        role: 'admin',
                        eventType: 'PERMISSION_UPDATED',
                        status: 'Success',
                        detail: 'Updated global ID & security governance policy',
                      });
                      addToast('Identity & security settings saved');
                    }}
                  >
                    Save Identity Governance Settings
                  </Btn>
                </div>
              )}
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              {(() => {
                const tNeedle = accessTeacherSearch.trim().toLowerCase();
                const filteredAccessTeachers = teachers.filter((tr) => {
                  if (!tNeedle) return true;
                  const acc = accounts.find((a) => a.profileId === tr.id && a.role === 'teacher');
                  return (
                    tr.name.toLowerCase().includes(tNeedle) ||
                    (tr.email || '').toLowerCase().includes(tNeedle) ||
                    (tr.city || '').toLowerCase().includes(tNeedle) ||
                    (tr.country || '').toLowerCase().includes(tNeedle) ||
                    (acc?.academyId || '').toLowerCase().includes(tNeedle) ||
                    (acc?.username || '').toLowerCase().includes(tNeedle)
                  );
                });
                return (
                  <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-sm">Individual Teacher Permissions</h3>
                      <Badge variant="neutral">{filteredAccessTeachers.length}</Badge>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs">
                      <Search className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                      <input
                        aria-label="Search teacher permissions"
                        value={accessTeacherSearch}
                        onChange={(e) => setAccessTeacherSearch(e.target.value)}
                        placeholder="Search teacher by Name, ID (TCH-...), Username..."
                        className="w-full bg-transparent outline-none"
                      />
                    </div>
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {filteredAccessTeachers.length === 0 ? (
                        <div className="p-4 text-center text-xs text-stone-500">
                          No teacher matched "{accessTeacherSearch}".
                        </div>
                      ) : (
                        filteredAccessTeachers.map((tr) => {
                          const hasCustom = !!userAccessOverrides[tr.id];
                          const acc = accounts.find((a) => a.profileId === tr.id && a.role === 'teacher');
                          return (
                            <div key={tr.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 text-xs">
                              <div className="min-w-0">
                                <div className="font-bold flex flex-wrap items-center gap-1.5">
                                  <span className="truncate">{tr.name}</span>
                                  {acc && (
                                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-brand-50 dark:bg-brand-900/50 text-brand-700 dark:text-brand-200">
                                      {acc.academyId}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-stone-500">
                                  {hasCustom ? 'Custom Access Override Active' : 'Using Teacher Role Default'}
                                </div>
                              </div>
                              <Btn size="sm" variant={hasCustom ? 'gold' : 'outline'} onClick={() => setAccessTarget({ role: 'teacher', id: tr.id, name: tr.name })}>
                                Configure
                              </Btn>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })()}

              {(() => {
                const sNeedle = accessStudentSearch.trim().toLowerCase();
                const filteredAccessStudents = students.filter((st) => {
                  if (!sNeedle) return true;
                  const acc = accounts.find((a) => a.profileId === st.id && a.role === 'student');
                  return (
                    st.name.toLowerCase().includes(sNeedle) ||
                    (st.email || '').toLowerCase().includes(sNeedle) ||
                    (st.city || '').toLowerCase().includes(sNeedle) ||
                    (st.country || '').toLowerCase().includes(sNeedle) ||
                    (st.guardian || '').toLowerCase().includes(sNeedle) ||
                    (acc?.academyId || '').toLowerCase().includes(sNeedle) ||
                    (acc?.username || '').toLowerCase().includes(sNeedle)
                  );
                });
                return (
                  <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-sm">Individual Student Permissions</h3>
                      <Badge variant="neutral">{filteredAccessStudents.length}</Badge>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs">
                      <Search className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                      <input
                        aria-label="Search student permissions"
                        value={accessStudentSearch}
                        onChange={(e) => setAccessStudentSearch(e.target.value)}
                        placeholder="Search student by Name, ID (STU-...), Username, Email..."
                        className="w-full bg-transparent outline-none"
                      />
                    </div>
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {filteredAccessStudents.length === 0 ? (
                        <div className="p-4 text-center text-xs text-stone-500">
                          No student matched "{accessStudentSearch}".
                        </div>
                      ) : (
                        filteredAccessStudents.map((st) => {
                          const hasCustom = !!userAccessOverrides[st.id];
                          const acc = accounts.find((a) => a.profileId === st.id && a.role === 'student');
                          return (
                            <div key={st.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 text-xs">
                              <div className="min-w-0">
                                <div className="font-bold flex flex-wrap items-center gap-1.5">
                                  <span className="truncate">{st.name}</span>
                                  {acc && (
                                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-brand-50 dark:bg-brand-900/50 text-brand-700 dark:text-brand-200">
                                      {acc.academyId}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-stone-500">
                                  {hasCustom ? 'Custom Access Override Active' : 'Using Student Role Default'}
                                </div>
                              </div>
                              <Btn size="sm" variant={hasCustom ? 'gold' : 'outline'} onClick={() => setAccessTarget({ role: 'student', id: st.id, name: st.name })}>
                                Configure
                              </Btn>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {tab === 'courses' && (() => {
          const uniqueCategories = Array.from(new Set(courses.map((c) => c.category))).filter(Boolean);
          return (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div>
                <h1 className="text-2xl font-extrabold">Course & Books Allocation ({courses.length} Courses)</h1>
                <p className="text-xs text-stone-500">
                  Create or edit any course, rename course categories, assign lead scholars, and map each book to its teacher.
                </p>
              </div>
              <Btn size="sm" onClick={openCreateCourseModal}>
                <Plus className="w-3.5 h-3.5" />
                Create Course
              </Btn>
            </div>

            {/* Editable Course Categories Manager */}
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-sm">Course Categories ({uniqueCategories.length})</div>
                  <div className="text-[11px] text-stone-500">Click Edit on any category to rename it across all courses and the public website.</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {uniqueCategories.map((cat) => {
                  const catCount = courses.filter((c) => c.category === cat).length;
                  const isEditing = editingCategoryName === cat;
                  return isEditing ? (
                    <form
                      key={cat}
                      onSubmit={(e) => {
                        e.preventDefault();
                        const nextName = categoryDraftName.trim();
                        if (!nextName) return;
                        setCourses((prev) =>
                          prev.map((c) => (c.category === cat ? { ...c, category: nextName } : c))
                        );
                        setEditingCategoryName(null);
                        setCategoryDraftName('');
                        addToast(`Renamed category "${cat}" → "${nextName}"`);
                      }}
                      className="flex items-center gap-1.5 bg-brand-50 dark:bg-brand-900/40 border border-brand-400 rounded-xl p-1"
                    >
                      <input
                        autoFocus
                        value={categoryDraftName}
                        onChange={(e) => setCategoryDraftName(e.target.value)}
                        className="px-2 py-1 rounded-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-xs font-semibold w-44"
                      />
                      <Btn size="sm" type="submit">
                        Save
                      </Btn>
                      <Btn
                        size="sm"
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setEditingCategoryName(null);
                          setCategoryDraftName('');
                        }}
                      >
                        Cancel
                      </Btn>
                    </form>
                  ) : (
                    <div
                      key={cat}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700"
                    >
                      <span className="font-bold">{cat}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-brand-100 dark:bg-brand-900 text-brand-700 dark:text-brand-200 font-bold">
                        {catCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCategoryName(cat);
                          setCategoryDraftName(cat);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-700 dark:text-brand-300 hover:underline"
                      >
                        <Pencil className="w-3 h-3" />
                        Edit
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-stone-50 dark:bg-stone-800 text-stone-500 uppercase">
                  <tr>
                    <th className="p-3 text-start">Course & Format</th>
                    <th className="p-3 text-start">Books & Assigned Teachers</th>
                    <th className="p-3 text-start">Lead Scholar</th>
                    <th className="p-3 text-start">Price</th>
                    <th className="p-3 text-start">Featured</th>
                    <th className="p-3 text-start">Status</th>
                    <th className="p-3 text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map((c) => (
                    <tr key={c.id} className="border-t border-stone-100 dark:border-stone-800 align-top">
                      <td className="p-3">
                        <div className="font-bold text-stone-900 dark:text-white">{c.title}</div>
                        <div className="text-[11px] text-stone-500 mt-0.5">
                          {c.category} · {c.level} · {c.classType}
                        </div>
                      </td>
                      <td className="p-3 max-w-[280px]">
                        {(c.books || []).length > 0 ? (
                          <div className="space-y-1">
                            {c.books.map((b) => (
                              <div key={b.id} className="text-[11px] leading-snug bg-stone-50 dark:bg-stone-800/80 px-2 py-1 rounded-lg">
                                <span className="font-bold text-stone-800 dark:text-stone-100">{b.title}</span>
                                <span className="text-brand-700 dark:text-brand-300 block">Teacher: {b.teacherName}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-stone-400">No books added yet</span>
                        )}
                      </td>
                      <td className="p-3 font-medium">{c.teacherName}</td>
                      <td className="p-3 font-bold tabular-nums">${c.price}/mo</td>
                      <td className="p-3">
                        <button
                          onClick={() => setCourses((p) => p.map((x) => (x.id === c.id ? { ...x, featured: !x.featured } : x)))}
                          className="inline-flex items-center gap-1 text-brand-600 dark:text-brand-300 font-bold"
                        >
                          <Star className={`w-3.5 h-3.5 ${c.featured ? 'fill-brand-400 text-brand-400' : 'text-stone-400'}`} />
                          <span>{c.featured ? 'Featured' : 'Standard'}</span>
                        </button>
                      </td>
                      <td className="p-3">
                        <Badge variant={c.status === 'Published' ? 'camel' : 'gold'}>{c.status}</Badge>
                      </td>
                      <td className="p-3 text-end whitespace-nowrap space-x-1">
                        <Btn size="sm" variant="gold" onClick={() => openEditCourseModal(c)}>
                          <Pencil className="w-3.5 h-3.5" />
                          Edit Mode
                        </Btn>
                        <Btn
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const nextStatus = c.status === 'Published' ? 'Draft' : 'Published';
                            setCourses((p) => p.map((x) => (x.id === c.id ? { ...x, status: nextStatus } : x)));
                            addToast(`Course marked ${nextStatus}`);
                          }}
                        >
                          {c.status === 'Published' ? 'Unpublish' : 'Publish'}
                        </Btn>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Full Create & Edit Course Modal (including Multi-Book Teacher Allocation) */}
            <Modal
              open={courseModalOpen}
              onClose={() => {
                setCourseModalOpen(false);
                setEditingCourseId(null);
              }}
              title={editingCourseId ? 'Edit Mode — Update Course, Books & Teachers' : 'Create New Course & Assign Books / Teachers'}
              maxWidth="max-w-3xl"
            >
              <form onSubmit={handleSaveCourse} className="space-y-4 text-xs">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="font-bold block mb-1">Course Title *</label>
                    <input
                      value={courseForm.title}
                      onChange={(e) => setCourseForm((p) => ({ ...p, title: e.target.value }))}
                      required
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Category (Editable)</label>
                    <input
                      list="course-category-options"
                      value={courseForm.category}
                      onChange={(e) => setCourseForm((p) => ({ ...p, category: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                    <datalist id="course-category-options">
                      {Array.from(
                        new Set([
                          'Alimiyyah Track',
                          'Short Courses',
                          'Tafsir & Quranic Sciences',
                          'Hadith Sciences',
                          'Fiqh & Usul',
                          'Arabic & Literature',
                          ...courses.map((c) => c.category),
                        ])
                      ).map((catName) => (
                        <option key={catName} value={catName} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Lead Teacher / Course Head</label>
                    <select
                      value={courseForm.teacherId}
                      onChange={(e) => setCourseForm((p) => ({ ...p, teacherId: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    >
                      {teachers.map((tr) => (
                        <option key={tr.id} value={tr.id}>
                          {tr.name} ({tr.subjects.join(', ')})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Academic Level</label>
                    <select
                      value={courseForm.level}
                      onChange={(e) => setCourseForm((p) => ({ ...p, level: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    >
                      <option>Beginner</option>
                      <option>Intermediate</option>
                      <option>Advanced</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Class Format</label>
                    <select
                      value={courseForm.classType}
                      onChange={(e) => setCourseForm((p) => ({ ...p, classType: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    >
                      <option>Group</option>
                      <option>One-to-One</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Instruction Language(s)</label>
                    <input
                      value={courseForm.language}
                      onChange={(e) => setCourseForm((p) => ({ ...p, language: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Weekly Schedule</label>
                    <input
                      value={courseForm.schedule}
                      onChange={(e) => setCourseForm((p) => ({ ...p, schedule: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Tuition ($/mo)</label>
                    <input
                      type="number"
                      min={0}
                      value={courseForm.price}
                      onChange={(e) => setCourseForm((p) => ({ ...p, price: Number(e.target.value) }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Course Status</label>
                    <select
                      value={courseForm.status}
                      onChange={(e) => setCourseForm((p) => ({ ...p, status: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    >
                      <option>Published</option>
                      <option>Pending Approval</option>
                      <option>Draft</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 cursor-pointer sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={courseForm.featured}
                      onChange={(e) => setCourseForm((p) => ({ ...p, featured: e.target.checked }))}
                      className="w-4 h-4 accent-brand-700"
                    />
                    <span className="font-bold">Feature on Public Homepage</span>
                  </label>
                </div>

                {/* Multi-Book Per-Teacher Allocation Builder */}
                <div className="p-4 rounded-2xl bg-brand-50/70 dark:bg-stone-800/70 border border-brand-200 dark:border-stone-700 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-sm text-brand-800 dark:text-brand-200">
                        Books Inside This Course & Assigned Teacher Per Book ({courseForm.books.length})
                      </div>
                      <p className="text-[11px] text-stone-500">
                        Add multiple books for this course and pick which scholar teaches each specific book.
                      </p>
                    </div>
                  </div>

                  {courseForm.books.length > 0 && (
                    <div className="space-y-2">
                      {courseForm.books.map((bk) => (
                        <div
                          key={bk.id}
                          className="grid sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700"
                        >
                          <div className="sm:col-span-4">
                            <label className="text-[10px] font-bold text-stone-500 block mb-0.5">Book Title</label>
                            <input
                              value={bk.title}
                              onChange={(e) =>
                                setCourseForm((p) => ({
                                  ...p,
                                  books: p.books.map((x) => (x.id === bk.id ? { ...x, title: e.target.value } : x)),
                                }))
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 font-semibold"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="text-[10px] font-bold text-stone-500 block mb-0.5">Schedule</label>
                            <input
                              value={bk.schedule || ''}
                              onChange={(e) =>
                                setCourseForm((p) => ({
                                  ...p,
                                  books: p.books.map((x) => (x.id === bk.id ? { ...x, schedule: e.target.value } : x)),
                                }))
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                            />
                          </div>
                          <div className="sm:col-span-4">
                            <label className="text-[10px] font-bold text-stone-500 block mb-0.5">Assigned Teacher</label>
                            <select
                              value={bk.teacherId}
                              onChange={(e) => {
                                const tr = teachers.find((t) => t.id === e.target.value);
                                setCourseForm((p) => ({
                                  ...p,
                                  books: p.books.map((x) =>
                                    x.id === bk.id ? { ...x, teacherId: e.target.value, teacherName: tr?.name || x.teacherName } : x
                                  ),
                                }));
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 font-semibold"
                            >
                              {teachers.map((tr) => (
                                <option key={tr.id} value={tr.id}>
                                  {tr.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="sm:col-span-1 text-end">
                            <button
                              type="button"
                              aria-label="Remove book"
                              onClick={() =>
                                setCourseForm((p) => ({ ...p, books: p.books.filter((x) => x.id !== bk.id) }))
                              }
                              className="p-1.5 rounded-lg text-[#66625C] hover:bg-[#ECE6D9] dark:hover:bg-[#3D3A36]"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid sm:grid-cols-12 gap-2 pt-2 border-t border-brand-200/70 dark:border-stone-700 items-end">
                    <div className="sm:col-span-4">
                      <label className="text-[11px] font-bold block mb-1">Add New Book Title</label>
                      <input
                        value={newBookTitle}
                        onChange={(e) => setNewBookTitle(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="text-[11px] font-bold block mb-1">Schedule</label>
                      <input
                        value={newBookSchedule}
                        onChange={(e) => setNewBookSchedule(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="text-[11px] font-bold block mb-1">Assign Teacher</label>
                      <select
                        value={newBookTeacherId}
                        onChange={(e) => setNewBookTeacherId(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                      >
                        {teachers.map((tr) => (
                          <option key={tr.id} value={tr.id}>
                            {tr.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <Btn type="button" size="sm" variant="gold" className="w-full" onClick={handleAddBookToCourseForm}>
                        <Plus className="w-3.5 h-3.5" />
                        Add Book
                      </Btn>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Btn
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setCourseModalOpen(false);
                      setEditingCourseId(null);
                    }}
                  >
                    Cancel
                  </Btn>
                  <Btn type="submit">{editingCourseId ? 'Save Course Changes' : 'Create & Save Course'}</Btn>
                </div>
              </form>
            </Modal>
          </div>
        );
        })()}

        {tab === 'classes' && (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div>
                <h1 className="text-2xl font-extrabold">
                  Internal Live Classrooms ({liveClasses.length} Live · {classes.filter((c) => c.status === 'Upcoming').length} Upcoming ·{' '}
                  {classes.filter((c) => c.status === 'Completed').length} Completed)
                </h1>
                <p className="text-xs text-stone-500">Private academy sessions only. External links and lecture recording are disabled.</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['All', 'Live', 'Upcoming', 'Completed'] as const).map((f) => (
                  <Btn key={f} size="sm" variant={classFilter === f ? 'primary' : 'outline'} onClick={() => setClassFilter(f)}>
                    {f}
                  </Btn>
                ))}
                <Btn size="sm" variant="gold" onClick={() => setScheduleModalOpen(true)}>
                  <Plus className="w-3.5 h-3.5" />
                  Schedule Class
                </Btn>
              </div>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {classes
                .filter((c) => classFilter === 'All' || c.status === classFilter)
                .map((cl) => (
                  <div key={cl.id} className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-2.5">
                    <div className="flex justify-between items-center">
                      <Badge variant={cl.status === 'Live' ? 'red' : cl.status === 'Upcoming' ? 'gold' : 'camel'}>{cl.status}</Badge>
                      <span className="text-[11px] font-mono text-stone-400">
                        {cl.sessionCode || cl.id} · {cl.type}
                      </span>
                    </div>
                    <div className="font-bold text-sm">{cl.title}</div>
                    <div className="text-xs text-stone-500">
                      {cl.teacher} · {cl.date} {cl.time} ({cl.students.length} students)
                    </div>
                    {cl.liveActivity && (
                      <div className="text-[11px] font-semibold text-brand-600 dark:text-brand-300">Now: {cl.liveActivity}</div>
                    )}
                    <div className="flex flex-wrap gap-2 pt-2">
                      <Btn size="sm" variant="outline" onClick={() => setSelectedClass(cl)}>
                        Participants & Info
                      </Btn>
                      {cl.status === 'Live' && (
                        <Btn size="sm" variant="danger" onClick={() => endLiveClassSession(cl.id)}>
                          End Session
                        </Btn>
                      )}
                      <Btn size="sm" onClick={() => inspectLiveClass(cl)}>
                        <Eye className="w-3.5 h-3.5" />
                        {cl.status === 'Live' ? 'Inspect Live' : 'Open Room'}
                      </Btn>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {tab === 'schedule' && (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <h1 className="text-2xl font-extrabold">Class Scheduling & Conflict Engine</h1>
              <div className="flex flex-wrap gap-1.5">
                {(['daily', 'weekly', 'monthly'] as const).map((v) => (
                  <Btn key={v} size="sm" variant={calView === v ? 'primary' : 'outline'} onClick={() => setCalView(v)}>
                    {v.toUpperCase()}
                  </Btn>
                ))}
                <Btn size="sm" variant="gold" onClick={() => setScheduleModalOpen(true)}>
                  <Plus className="w-3.5 h-3.5" />
                  Schedule New Class
                </Btn>
              </div>
            </div>
            <div className="bg-[#F3EBDA] dark:bg-[#BC984E]/20 border border-[#BC984E]/50 dark:border-[#BC984E]/40 rounded-xl p-3 text-xs flex justify-between items-center gap-3">
              <span className="inline-flex items-center gap-2 text-[#33312E] dark:text-[#ECE6D9]">
                <AlertTriangle className="w-4 h-4 text-[#BC984E] shrink-0" />
                <span>Schedule Conflict Check: 1 Reschedule Request (Ustadha Maryam → Dec 3, 17:00 GMT)</span>
              </span>
              <Btn size="sm" variant="gold" onClick={() => addToast('Reschedule request approved')}>
                Approve Slot
              </Btn>
            </div>
            <div className="grid grid-cols-7 gap-2 bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-x-auto">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => (
                <div key={d} className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800 min-h-[120px] space-y-1">
                  <div className="text-xs font-bold text-center border-b border-stone-200 dark:border-stone-700 pb-1">{d}</div>
                  {classes
                    .filter((_, idx) => idx % 7 === i)
                    .map((c) => (
                      <div key={c.id} className="p-1.5 rounded-lg bg-brand-700 text-white text-[10px]">
                        <div className="font-bold truncate">{c.time}</div>
                        <div className="truncate opacity-80">{c.title}</div>
                      </div>
                    ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'comms' && (() => {
          const filteredInquiries = inquiries.filter((i) => inquiryFilter === 'ALL' || i.status === inquiryFilter);
          const peerSearchNeedle = commsPeerSearch.trim().toLowerCase();
          const allPeers = [
            ...teachers.map((t) => ({
              uid: t.firebaseUid || t.id,
              name: t.name,
              role: 'Teacher' as const,
              cloudReady: Boolean(t.firebaseUid),
              sub: t.title,
            })),
            ...students.map((s) => ({
              uid: s.firebaseUid || s.id,
              name: s.name,
              role: 'Student' as const,
              cloudReady: Boolean(s.firebaseUid),
              sub: `${s.city}, ${s.country}`,
            })),
          ].filter(
            (p) =>
              !peerSearchNeedle ||
              p.name.toLowerCase().includes(peerSearchNeedle) ||
              p.role.toLowerCase().includes(peerSearchNeedle)
          );
          const activePeer = allPeers.find((p) => p.uid === selectedCommsPeerUid) || allPeers[0];
          const activeThread = activePeer
            ? portalMessages.filter(
                (m) =>
                  (m.senderUid === activePeer.uid && (m.recipientUid === (adminCloudUid || 'ADMIN') || m.recipientUid === 'ADMIN' || m.senderRole !== 'admin')) ||
                  (m.recipientUid === activePeer.uid && (m.senderUid === (adminCloudUid || 'ADMIN') || m.senderRole === 'admin'))
              )
            : [];

          const handleBroadcastSubmit = async (e: React.FormEvent) => {
            e.preventDefault();
            const subj = broadcastSubject.trim();
            const body = broadcastMessage.trim();
            if (!subj || !body || sendingBroadcast) return;
            const recipients = [
              ...(broadcastTarget === 'all' || broadcastTarget === 'teachers'
                ? teachers.map((t) => ({ uid: t.firebaseUid || t.id, name: t.name }))
                : []),
              ...(broadcastTarget === 'all' || broadcastTarget === 'students'
                ? students.map((s) => ({ uid: s.firebaseUid || s.id, name: s.name }))
                : []),
            ];
            if (recipients.length === 0) {
              addToast('No recipients found for the selected audience');
              return;
            }
            setSendingBroadcast(true);
            const fullText = `[Announcement: ${subj}] ${body}`;
            let delivered = 0;
            for (const r of recipients) {
              const ok = await sendPortalMessage({
                recipientUid: r.uid,
                recipientName: r.name,
                text: fullText,
              });
              if (ok) delivered += 1;
            }
            setSendingBroadcast(false);
            const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            setSentBroadcasts((prev) => [
              {
                id: `bc-${Date.now()}`,
                target: broadcastTarget === 'all' ? 'All Teachers & Students' : broadcastTarget === 'teachers' ? 'All Teachers' : 'All Students',
                subject: subj,
                body,
                count: delivered,
                time: nowLabel,
              },
              ...prev,
            ]);
            setBroadcastSubject('');
            setBroadcastMessage('');
            addToast(`Announcement delivered to ${delivered} ${broadcastTarget === 'all' ? 'members' : broadcastTarget}`);
          };

          const handleApproveEnrollmentRequest = (inq: PublicInquiry) => {
            if (inq.status === 'Approved' && inq.issuedAcademyId) {
              addToast(`Already approved (${inq.issuedAcademyId})`);
              return;
            }
            const cleanName = inq.name.trim() || 'New Student';
            const chosenCourses = (inq.courseIds || []).filter((cid) => courses.some((c) => c.id === cid));
            const derivedTeacherIds = Array.from(
              new Set(
                courses
                  .filter((c) => chosenCourses.includes(c.id))
                  .flatMap((c) => [c.teacherId, ...(c.books || []).map((b) => b.teacherId)])
              )
            );
            const initials =
              cleanName
                .split(' ')
                .slice(0, 2)
                .map((w) => w[0]?.toUpperCase() || '')
                .join('') || 'ST';
            const newStudentId = `s${Date.now()}`;
            const cleanPhone = inq.phone?.trim() || '+1 555 0100';
            const cleanEmail = inq.email?.trim() || '';

            const { account } = createAcademyAccount({
              role: 'student',
              name: cleanName,
              phone: cleanPhone,
              personalEmail: cleanEmail || undefined,
              generateVirtualEmail: studentGenVirtualEmail,
              mustChangePassword: identityConfig.requirePasswordChangeOnFirstLogin,
              profileId: newStudentId,
              status: 'Active',
            });

            const resolvedEmail =
              cleanEmail ||
              account.virtualEmail ||
              `${account.username}@${identityConfig.academyDomain}`;

            const newStudent: Student = {
              id: newStudentId,
              name: cleanName,
              email: resolvedEmail,
              phone: cleanPhone,
              country: inq.country?.trim() || 'International',
              city: inq.city?.trim() || 'Online',
              guardian: 'Approved Web Enrollment',
              initials,
              color: 'bg-brand-700',
              lang: inq.lang || 'en',
              attendance: 100,
              progress: 0,
              status: 'Active',
              payStatus: 'Pending',
              courses: chosenCourses,
              assignedTeacherIds: derivedTeacherIds,
              joined: new Date().toISOString().slice(0, 10),
            };

            setStudents((prev) => [newStudent, ...prev]);
            if (chosenCourses.length > 0) {
              setClasses((prev) =>
                prev.map((cl) =>
                  chosenCourses.includes(cl.courseId) && !cl.students.includes(cleanName)
                    ? { ...cl, students: [...cl.students, cleanName] }
                    : cl
                )
              );
            }
            setInquiries((prev) =>
              prev.map((x) =>
                x.id === inq.id
                  ? {
                      ...x,
                      status: 'Approved',
                      issuedAcademyId: account.academyId,
                      issuedStudentId: newStudentId,
                    }
                  : x
              )
            );
            addToast(`Approved ${cleanName}! Issued ID ${account.academyId} — copy credentials to send to student.`);
          };

          return (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-extrabold">Student Requests & Messaging</h1>
                  <p className="text-xs text-stone-500">
                    Review incoming student enrollment requests, approve IDs & passwords, respond to admissions messages, and message teachers or students directly.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <Badge variant="gold">{inquiries.filter((i) => i.status === 'New').length} Pending Requests</Badge>
                  <Badge variant="camel">{portalMessages.length} Portal Messages</Badge>
                </div>
              </div>

              {/* 1. Student Enrollment Requests & Admissions Inbox */}
              <div className="bg-white dark:bg-stone-900 p-5 rounded-xl border border-stone-200 dark:border-stone-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-bold text-base">Student Enrollment & Admission Requests ({filteredInquiries.length})</h2>
                    <p className="text-xs text-stone-500">
                      Students who submit Enroll Now, Trial Consultation, or Contact Us from any device appear here live.
                    </p>
                  </div>
                  <div className="inline-flex flex-wrap rounded-lg border border-stone-200 dark:border-stone-700 p-0.5 bg-stone-50 dark:bg-stone-800 text-xs">
                    {(['ALL', 'New', 'Approved', 'Replied', 'Declined'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setInquiryFilter(f)}
                        className={`px-3 py-1 rounded-md font-semibold transition ${
                          inquiryFilter === f ? 'bg-brand-700 text-white' : 'text-stone-600 dark:text-stone-300'
                        }`}
                      >
                        {f === 'New' ? 'Pending' : f}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-3">
                  {filteredInquiries.length === 0 ? (
                    <div className="p-6 text-center text-xs text-stone-500 border border-dashed border-stone-200 dark:border-stone-700 rounded-xl">
                      No student requests in this filter.
                    </div>
                  ) : (
                    filteredInquiries.map((inq) => {
                      const isEnrollmentReq =
                        inq.requestType === 'Enrollment' || (inq.courseIds && inq.courseIds.length > 0);
                      const isTrialReq = inq.requestType === 'Trial';
                      const statusBadgeVariant =
                        inq.status === 'New'
                          ? 'red'
                          : inq.status === 'Approved' || inq.status === 'Replied'
                          ? 'camel'
                          : 'neutral';
                      return (
                        <div
                          key={inq.id}
                          className="p-4 rounded-xl bg-stone-50 dark:bg-stone-800/70 border border-stone-200 dark:border-stone-700 flex flex-wrap justify-between items-start gap-4 text-xs"
                        >
                          <div className="space-y-1.5 flex-1 min-w-[240px]">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-sm">{inq.name}</span>
                              <Badge variant={isEnrollmentReq ? 'gold' : isTrialReq ? 'camel' : 'neutral'}>
                                {isEnrollmentReq ? 'Enrollment Request' : isTrialReq ? 'Trial Request' : 'Contact Inquiry'}
                              </Badge>
                              <Badge variant={statusBadgeVariant}>
                                {inq.status === 'New' ? 'Pending Review' : inq.status}
                              </Badge>
                              {inq.issuedAcademyId && (
                                <span className="px-2 py-0.5 rounded-md bg-brand-100 dark:bg-brand-900/50 text-brand-800 dark:text-brand-200 font-mono font-bold">
                                  ID: {inq.issuedAcademyId}
                                </span>
                              )}
                            </div>

                            <div className="text-stone-500 flex flex-wrap gap-3">
                              {inq.phone && (
                                <span className="inline-flex items-center gap-1 font-semibold text-stone-700 dark:text-stone-200">
                                  <Phone className="w-3.5 h-3.5 text-brand-700 dark:text-brand-300" />
                                  {inq.phone}
                                </span>
                              )}
                              {inq.email && (
                                <span className="inline-flex items-center gap-1">
                                  <Mail className="w-3.5 h-3.5" />
                                  {inq.email}
                                </span>
                              )}
                              {(inq.city || inq.country) && (
                                <span className="inline-flex items-center gap-1">
                                  <Globe className="w-3.5 h-3.5" />
                                  {[inq.city, inq.country].filter(Boolean).join(', ')}
                                </span>
                              )}
                              <span className="font-mono">{inq.date}</span>
                            </div>

                            {inq.courseTitles && inq.courseTitles.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-0.5">
                                {inq.courseTitles.map((ct) => (
                                  <span
                                    key={ct}
                                    className="px-2 py-0.5 rounded-md bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 font-semibold text-stone-700 dark:text-stone-200"
                                  >
                                    {ct}
                                  </span>
                                ))}
                              </div>
                            )}

                            {!inq.courseTitles?.length && inq.programInterest && (
                              <div className="text-stone-500 font-medium">Topic: {inq.programInterest}</div>
                            )}

                            <p className="text-stone-700 dark:text-stone-200 pt-0.5">{inq.message}</p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {inq.status === 'New' && (isEnrollmentReq || isTrialReq) && (
                              <Btn
                                size="sm"
                                variant="gold"
                                onClick={() => handleApproveEnrollmentRequest(inq)}
                              >
                                <Check className="w-3.5 h-3.5" />
                                Approve & Issue Student ID
                              </Btn>
                            )}

                            {inq.status === 'Approved' && (
                              <Btn
                                size="sm"
                                variant="outline"
                                onClick={() => setTab('students')}
                              >
                                View in Students
                              </Btn>
                            )}

                            {inq.status === 'New' && !isEnrollmentReq && (
                              <Btn
                                size="sm"
                                variant="primary"
                                onClick={() => {
                                  setInquiries((p) =>
                                    p.map((x) => (x.id === inq.id ? { ...x, status: 'Replied' } : x))
                                  );
                                  addToast(`Marked inquiry from ${inq.name} as Replied`);
                                }}
                              >
                                Mark Replied
                              </Btn>
                            )}

                            {inq.status === 'New' && isEnrollmentReq && (
                              <Btn
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setInquiries((p) =>
                                    p.map((x) => (x.id === inq.id ? { ...x, status: 'Declined' } : x))
                                  );
                                  addToast(`Marked request from ${inq.name} as Declined`);
                                }}
                              >
                                Decline
                              </Btn>
                            )}

                            {(inq.status === 'Replied' || inq.status === 'Declined') && (
                              <Btn
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setInquiries((p) =>
                                    p.map((x) => (x.id === inq.id ? { ...x, status: 'New' } : x))
                                  );
                                  addToast(`Reopened request from ${inq.name}`);
                                }}
                              >
                                Reopen
                              </Btn>
                            )}

                            <button
                              type="button"
                              aria-label={`Delete request from ${inq.name}`}
                              onClick={() => {
                                setInquiries((p) => p.filter((x) => x.id !== inq.id));
                                addToast(`Removed request from ${inq.name}`);
                              }}
                              className="p-2 rounded-lg border border-stone-200 dark:border-stone-700 text-stone-500 hover:text-red-600 hover:border-red-300 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* 2. Live Broadcast + Direct Portal Inbox */}
              <div className="grid lg:grid-cols-12 gap-5">
                <form
                  onSubmit={handleBroadcastSubmit}
                  className="lg:col-span-5 bg-white dark:bg-stone-900 p-5 rounded-xl border border-stone-200 dark:border-stone-800 space-y-3 text-xs flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div>
                      <h3 className="font-bold text-sm">Send Live Announcement</h3>
                      <p className="text-[11px] text-stone-500">
                        Sends an instant notice directly into Teachers’ and Students’ Portal Messages inbox.
                      </p>
                    </div>
                    <div>
                      <label className="font-bold block mb-1">Send To</label>
                      <select
                        value={broadcastTarget}
                        onChange={(e) => setBroadcastTarget(e.target.value as 'all' | 'teachers' | 'students')}
                        className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 font-semibold"
                      >
                        <option value="all">All Teachers & Students ({teachers.length + students.length})</option>
                        <option value="teachers">All Teachers Only ({teachers.length})</option>
                        <option value="students">All Students Only ({students.length})</option>
                      </select>
                    </div>
                    <div>
                      <label className="font-bold block mb-1">Subject</label>
                      <input
                        required
                        placeholder="e.g., Ramadan Class Timing Update"
                        value={broadcastSubject}
                        onChange={(e) => setBroadcastSubject(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                      />
                    </div>
                    <div>
                      <label className="font-bold block mb-1">Announcement Message</label>
                      <textarea
                        required
                        rows={3}
                        placeholder="Write the message for teachers and students..."
                        value={broadcastMessage}
                        onChange={(e) => setBroadcastMessage(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                      />
                    </div>
                    {sentBroadcasts.length > 0 && (
                      <div className="pt-2 border-t border-stone-100 dark:border-stone-800 space-y-1.5">
                        <div className="text-[11px] font-bold text-stone-500 uppercase">Sent This Session</div>
                        {sentBroadcasts.slice(0, 2).map((b) => (
                          <div key={b.id} className="p-2 rounded-lg bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700">
                            <div className="flex justify-between font-bold">
                              <span className="truncate">{b.subject}</span>
                              <span className="text-stone-400 font-mono">{b.time}</span>
                            </div>
                            <div className="text-[11px] text-stone-500">
                              {b.target} · Delivered to {b.count} inbox(es)
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="pt-2">
                    <Btn size="sm" type="submit" disabled={sendingBroadcast} className="w-full">
                      <Send className="w-3.5 h-3.5" />
                      {sendingBroadcast ? 'Sending...' : 'Send Announcement Now'}
                    </Btn>
                  </div>
                </form>

                {/* Direct 1-to-1 Portal Messaging Inbox */}
                <div className="lg:col-span-7 bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 grid sm:grid-cols-5 min-h-[380px] overflow-hidden text-xs">
                  <div className="sm:col-span-2 border-b sm:border-b-0 sm:border-e border-stone-200 dark:border-stone-800 p-3 space-y-2 max-h-[420px] overflow-y-auto">
                    <div className="font-bold text-xs px-1">Direct Portal Messages</div>
                    <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800">
                      <Search className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                      <input
                        placeholder="Search teacher or student..."
                        value={commsPeerSearch}
                        onChange={(e) => setCommsPeerSearch(e.target.value)}
                        className="w-full bg-transparent outline-none text-[11px]"
                      />
                    </div>
                    <div className="space-y-1">
                      {allPeers.map((peer) => {
                        const isSelected = activePeer?.uid === peer.uid;
                        const threadCount = portalMessages.filter(
                          (m) => m.senderUid === peer.uid || m.recipientUid === peer.uid
                        ).length;
                        return (
                          <button
                            key={peer.uid}
                            type="button"
                            onClick={() => setSelectedCommsPeerUid(peer.uid)}
                            className={`w-full text-start p-2.5 rounded-lg transition border ${
                              isSelected
                                ? 'bg-brand-50 dark:bg-brand-900/40 border-brand-200 dark:border-brand-700'
                                : 'border-transparent hover:bg-stone-50 dark:hover:bg-stone-800'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold truncate">{peer.name}</span>
                              <span className="text-[10px] text-stone-500 shrink-0">{peer.role}</span>
                            </div>
                            <div className="text-[11px] text-stone-500 truncate">
                              {threadCount > 0 ? `${threadCount} message(s)` : peer.sub}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="sm:col-span-3 flex flex-col justify-between p-4">
                    {activePeer ? (
                      <>
                        <div className="pb-2.5 mb-2.5 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between gap-2">
                          <div>
                            <div className="font-bold text-sm">{activePeer.name}</div>
                            <div className="text-[11px] text-stone-500">{activePeer.role} · {activePeer.sub}</div>
                          </div>
                          {!activePeer.cloudReady && (
                            <span className="text-[10px] text-amber-700 dark:text-amber-300 font-semibold">
                              Pending user’s first cloud login
                            </span>
                          )}
                        </div>
                        <div className="space-y-2 overflow-y-auto flex-1 max-h-60 pe-1">
                          {activeThread.length === 0 ? (
                            <div className="py-10 text-center text-stone-500">
                              No direct messages with {activePeer.name} yet.
                            </div>
                          ) : (
                            activeThread.map((m) => {
                              const fromAdmin = m.senderUid !== activePeer.uid;
                              return (
                                <div
                                  key={m.id}
                                  className={`max-w-[85%] p-2.5 rounded-xl space-y-0.5 ${
                                    fromAdmin
                                      ? 'ms-auto bg-brand-700 text-white'
                                      : 'bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200'
                                  }`}
                                >
                                  <div className={`flex justify-between gap-2 text-[10px] ${fromAdmin ? 'text-white/75' : 'text-stone-500'}`}>
                                    <span className="font-semibold">{fromAdmin ? 'Admin (You)' : m.senderName}</span>
                                    <span className="font-mono">{m.timeLabel}</span>
                                  </div>
                                  <div className="leading-relaxed">{m.text}</div>
                                </div>
                              );
                            })
                          )}
                        </div>
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const clean = directMsgText.trim();
                            if (!clean || sendingDirectMsg) return;
                            setSendingDirectMsg(true);
                            const ok = await sendPortalMessage({
                              recipientUid: activePeer.uid,
                              recipientName: activePeer.name,
                              text: clean,
                            });
                            setSendingDirectMsg(false);
                            if (ok) {
                              setDirectMsgText('');
                              addToast(`Message sent to ${activePeer.name}`);
                            } else {
                              addToast('Connect Admin Gmail to send live cloud messages.');
                            }
                          }}
                          className="flex gap-2 pt-3 mt-3 border-t border-stone-100 dark:border-stone-800"
                        >
                          <input
                            aria-label="Direct message"
                            placeholder={`Message ${activePeer.name}...`}
                            value={directMsgText}
                            onChange={(e) => setDirectMsgText(e.target.value)}
                            className="flex-1 px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                          />
                          <Btn size="sm" type="submit" disabled={sendingDirectMsg}>
                            <Send className="w-3.5 h-3.5" />
                            Send
                          </Btn>
                        </form>
                      </>
                    ) : (
                      <div className="py-12 text-center text-stone-500">Select a teacher or student to start messaging.</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {tab === 'cms' && (
          <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div>
                <h1 className="text-2xl font-extrabold">Website CMS & Contact Settings</h1>
                <p className="text-xs text-stone-500">Edit academy contact details, About & Vision, and homepage banner photo.</p>
              </div>
              <Btn size="sm" onClick={() => addToast('Website content & contact details saved live!')}>
                Save Website Content
              </Btn>
            </div>

            {/* Clean Website Contact, About & Vision Editor */}
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-brand-200 dark:border-brand-800 p-5 space-y-4 text-xs">
              <h2 className="font-bold text-base flex items-center gap-2">
                <Globe className="w-4 h-4 text-brand-700 dark:text-brand-300" />
                <span>Contact Details & About Page</span>
              </h2>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold block mb-1">Academy Name</label>
                  <input
                    value={siteConfig.academyName}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, academyName: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Official Contact Email</label>
                  <input
                    value={siteConfig.contactEmail}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, contactEmail: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">WhatsApp Number</label>
                  <input
                    value={siteConfig.whatsappNumber}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, whatsappNumber: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Contact Phone</label>
                  <input
                    value={siteConfig.contactPhone}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, contactPhone: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Location</label>
                  <input
                    value={siteConfig.campusLocation}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, campusLocation: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Office Hours</label>
                  <input
                    value={siteConfig.officeHours}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, officeHours: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="font-bold block mb-1">About Page Headline</label>
                  <input
                    value={siteConfig.aboutHeadline}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, aboutHeadline: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="font-bold block mb-1">About Our Academy</label>
                  <textarea
                    rows={2}
                    value={siteConfig.aboutBody}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, aboutBody: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="font-bold block mb-1">Our Vision</label>
                  <textarea
                    rows={2}
                    value={siteConfig.aboutVision}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, aboutVision: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
              </div>
            </div>

            {/* Academy Homepage Banner Photo Control */}
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-brand-200 dark:border-brand-800 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-base">Homepage Main Academy Banner Photo</h2>
                  <p className="text-xs text-stone-500">Upload a photograph, choose a preset, or paste an image link.</p>
                </div>
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer transition">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Banner Image</span>
                  <input type="file" accept="image/*" onChange={handleBannerFile} className="hidden" />
                </label>
              </div>

              <div className="grid md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-5 rounded-xl overflow-hidden border border-stone-200 dark:border-stone-700 h-40 bg-brand-950">
                  <img src={resolveAssetUrl(heroBanner.imageUrl)} alt="Academy Homepage Banner" className="w-full h-full object-cover" />
                </div>
                <div className="md:col-span-7 space-y-3 text-xs">
                  <div className="space-y-1">
                    <label className="font-bold block">Custom Image URL</label>
                    <div className="flex gap-2">
                      <input
                        value={customBannerUrl}
                        onChange={(e) => setCustomBannerUrl(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                      />
                      <Btn
                      size="sm"
                      onClick={() => {
                        if (!customBannerUrl.trim()) return;
                        setHeroBanner((p) => ({ ...p, imageUrl: customBannerUrl.trim() }));
                        addToast('Homepage banner URL updated');
                      }}
                    >
                      Apply URL
                    </Btn>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {HERO_BANNER_PRESETS.map((pr) => (
                      <button
                        key={pr.id}
                        type="button"
                        onClick={() => {
                          setHeroBanner((p) => ({ ...p, imageUrl: pr.url }));
                          setCustomBannerUrl(pr.url);
                          addToast(`Applied ${pr.label}`);
                        }}
                        className={`p-2 rounded-xl border text-start font-semibold transition ${
                          heroBanner.imageUrl === pr.url ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/40' : 'border-stone-200 dark:border-stone-700'
                        }`}
                      >
                        {pr.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="space-y-5">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div>
                <h1 className="text-2xl font-extrabold">Essential Academy Settings</h1>
                <p className="text-xs text-stone-500">
                  Core settings required to run eMahad — appearance, Admin Gmail cloud sync, contact defaults, and security rules.
                </p>
              </div>
              <div className="flex gap-2">
                <Btn size="sm" variant={theme === 'light' ? 'primary' : 'outline'} onClick={() => setTheme('light')}>
                  Light Mode
                </Btn>
                <Btn size="sm" variant={theme === 'dark' ? 'primary' : 'outline'} onClick={() => setTheme('dark')}>
                  Dark Mode
                </Btn>
              </div>
            </div>

            {/* 1. Theme & Visual Appearance */}
            <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-5 space-y-4">
              <ThemeColorPicker />
            </div>

            {/* 2. Single Admin Gmail & Cloud Backup */}
            <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <h3 className="font-extrabold text-sm text-stone-900 dark:text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-brand-700 dark:text-brand-300" />
                  Firebase Cloud Sync (Single Admin Gmail)
                </h3>
                <p className="text-stone-500">
                  {firebaseUserEmail
                    ? `Connected single Admin Gmail: ${firebaseUserEmail}`
                    : `Connect the authorized Admin Gmail (${activeAdminEmail}) to save and restore all academy data in Firestore.`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!firebaseUserEmail ? (
                  <Btn size="sm" onClick={() => void connectGoogleCloudSync(false)}>
                    Connect Admin Gmail
                  </Btn>
                ) : (
                  <>
                    <Btn size="sm" onClick={() => void saveCloudAcademyConfig()}>
                      Save to Cloud
                    </Btn>
                    <Btn size="sm" variant="outline" onClick={() => void loadCloudAcademyConfig()}>
                      Load from Cloud
                    </Btn>
                    <Btn size="sm" variant="ghost" onClick={() => void disconnectGoogleCloudSync()}>
                      Disconnect
                    </Btn>
                  </>
                )}
              </div>
            </div>

            {/* 3. Essential Seminary Identity & Security Controls */}
            <div className="grid lg:grid-cols-2 gap-5 text-xs">
              <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-5 space-y-4">
                <div>
                  <h2 className="font-bold text-sm text-stone-900 dark:text-white">Academy Details & Admissions</h2>
                  <p className="text-[11px] text-stone-500">Shown across the public website, contact page, and student portals.</p>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="font-bold block mb-1">Academy Name</label>
                    <input
                      value={siteConfig.academyName}
                      onChange={(e) => setSiteConfig((p) => ({ ...p, academyName: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold block mb-1">Support Contact Email</label>
                      <input
                        value={siteConfig.contactEmail}
                        onChange={(e) => setSiteConfig((p) => ({ ...p, contactEmail: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                      />
                    </div>
                    <div>
                      <label className="font-bold block mb-1">WhatsApp / Contact Number</label>
                      <input
                        value={siteConfig.whatsappNumber}
                        onChange={(e) => setSiteConfig((p) => ({ ...p, whatsappNumber: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                      />
                    </div>
                  </div>
                  <div className="space-y-2 pt-1">
                    <label className="flex items-center justify-between gap-2 p-3 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 cursor-pointer">
                      <div>
                        <div className="font-semibold">Allow Student Self-Registration</div>
                        <div className="text-[11px] text-stone-500">Let new students apply/register from the website login page</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={identityConfig.allowStudentSelfEnrollment}
                        onChange={(e) => setIdentityConfig((p) => ({ ...p, allowStudentSelfEnrollment: e.target.checked }))}
                        className="w-4 h-4 accent-brand-700"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 p-3 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 cursor-pointer">
                      <div>
                        <div className="font-semibold">Show Manager Portal Option</div>
                        <div className="text-[11px] text-stone-500">Allow Admin-created Manager accounts to sign in & open Manager view</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={managerPortalEnabled}
                        onChange={(e) => setManagerPortalEnabled(e.target.checked)}
                        className="w-4 h-4 accent-brand-700"
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-5 space-y-4">
                <div>
                  <h2 className="font-bold text-sm text-stone-900 dark:text-white">Login & Security Limits</h2>
                  <p className="text-[11px] text-stone-500">Protects teacher and student IDs from unauthorized password guessing.</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold block mb-1">Max Failed Logins</label>
                    <input
                      type="number"
                      min={2}
                      max={15}
                      value={identityConfig.maxLoginAttempts}
                      onChange={(e) => setIdentityConfig((p) => ({ ...p, maxLoginAttempts: Math.max(2, Number(e.target.value)) }))}
                      className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Lockout Duration (Mins)</label>
                    <input
                      type="number"
                      min={1}
                      max={240}
                      value={identityConfig.lockoutMinutes}
                      onChange={(e) => setIdentityConfig((p) => ({ ...p, lockoutMinutes: Math.max(1, Number(e.target.value)) }))}
                      className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Session Timeout (Mins)</label>
                    <input
                      type="number"
                      min={5}
                      max={480}
                      value={identityConfig.sessionTimeoutMinutes}
                      onChange={(e) => setIdentityConfig((p) => ({ ...p, sessionTimeoutMinutes: Math.max(5, Number(e.target.value)) }))}
                      className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Min Password Length</label>
                    <input
                      type="number"
                      min={6}
                      max={32}
                      value={identityConfig.minPasswordLength}
                      onChange={(e) => setIdentityConfig((p) => ({ ...p, minPasswordLength: Math.max(6, Number(e.target.value)) }))}
                      className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 tabular-nums"
                    />
                  </div>
                </div>
                <label className="flex items-center justify-between gap-2 p-3 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 cursor-pointer">
                  <div>
                    <div className="font-semibold">Force Password Change on First Login</div>
                    <div className="text-[11px] text-stone-500">New teachers & students must replace temporary passwords immediately</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={identityConfig.requirePasswordChangeOnFirstLogin}
                    onChange={(e) => setIdentityConfig((p) => ({ ...p, requirePasswordChangeOnFirstLogin: e.target.checked }))}
                    className="w-4 h-4 accent-brand-700"
                  />
                </label>
                <div className="flex justify-end pt-1">
                  <Btn
                    size="sm"
                    onClick={async () => {
                      recordSecurityLog({
                        academyId: currentUser?.academyId || 'ADMIN',
                        username: currentUser?.username || activeAdminEmail,
                        actorName: currentUser?.name || 'Admin',
                        role: 'admin',
                        eventType: 'PERMISSION_UPDATED',
                        status: 'Success',
                        detail: 'Saved essential academy & security settings',
                      });
                      if (firebaseUserEmail) {
                        await saveCloudAcademyConfig();
                      } else {
                        addToast('Essential academy settings saved');
                      }
                    }}
                  >
                    <Check className="w-3.5 h-3.5" />
                    Save Essential Settings
                  </Btn>
                </div>
              </div>
            </div>
          </div>
        )}

        <Modal open={!!selectedClass} onClose={() => setSelectedClass(null)} title={`Class Session Drawer — ${selectedClass?.title}`}>
          {selectedClass && (() => {
            const sessionAttendance = attendanceRecords.filter((r) => r.sessionId === selectedClass.id);
            return (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-stone-50 dark:bg-stone-800">
                  <div><strong>Session ID:</strong> <span className="font-mono">{selectedClass.sessionCode || selectedClass.id}</span></div>
                  <div><strong>Status:</strong> {selectedClass.status}</div>
                  <div><strong>Course:</strong> {selectedClass.course}</div>
                  <div><strong>Teacher:</strong> {selectedClass.teacher}</div>
                </div>
                <p>
                  <strong>Current Activity:</strong> {selectedClass.liveActivity || 'Internal Scheduled Session'}
                </p>
                <p>
                  <strong>Classroom Mode:</strong> Internal Academy Classroom (Recording Disabled)
                </p>
                <div>
                  <strong className="block mb-1">Participant List ({selectedClass.students.length} Students):</strong>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedClass.students.length === 0 ? (
                      <span className="text-stone-500">No students joined yet</span>
                    ) : (
                      selectedClass.students.map((st) => <Badge key={st} variant="camel">{st}</Badge>)
                    )}
                  </div>
                </div>
                {sessionAttendance.length > 0 && (
                  <div className="space-y-1">
                    <strong>Session Attendance ({sessionAttendance.length}):</strong>
                    {sessionAttendance.map((att) => (
                      <div key={att.id} className="p-2 rounded-lg bg-stone-50 dark:bg-stone-800 flex justify-between items-center">
                        <span>{att.studentName} ({att.studentAcademyId})</span>
                        <span className="font-mono text-[11px]">{att.durationLabel}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap gap-2 pt-2">
                  <Btn
                    className="flex-1"
                    onClick={() => {
                      const target = selectedClass;
                      setSelectedClass(null);
                      inspectLiveClass(target);
                    }}
                  >
                    <Eye className="w-4 h-4" />
                    Enter Room as Admin Monitor
                  </Btn>
                  {selectedClass.status === 'Live' && (
                    <Btn
                      variant="danger"
                      onClick={() => {
                        const sid = selectedClass.id;
                        setSelectedClass(null);
                        endLiveClassSession(sid);
                      }}
                    >
                      End Session
                    </Btn>
                  )}
                </div>
              </div>
            );
          })()}
        </Modal>

        {/* Admin Schedule New Class Modal */}
        <Modal open={scheduleModalOpen} onClose={() => setScheduleModalOpen(false)} title="Schedule Internal Classroom Session">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const crs = courses.find((c) => c.id === scheduleForm.courseId) || courses[0];
              const tch = teachers.find((t) => t.id === scheduleForm.teacherId) || teachers[0];
              if (!crs || !tch) return;
              const enrolledStudents = students.filter((s) => s.courses.includes(crs.id)).map((s) => s.name);
              const created: LiveClass = {
                id: `cl-${Date.now()}`,
                sessionCode: `CLS-2026-${130 + classes.length}`,
                title: scheduleForm.title.trim() || `${crs.title} Scheduled Lecture`,
                courseId: crs.id,
                course: crs.title,
                bookTitle: crs.books?.[0]?.title,
                teacherId: tch.id,
                teacher: tch.name,
                students: enrolledStudents,
                type: scheduleForm.type,
                status: 'Upcoming',
                date: scheduleForm.date,
                time: scheduleForm.time,
                mins: Number(scheduleForm.mins) || 60,
                att: 0,
                allowStudentMics: true,
                roomLocked: false,
                liveActivity: 'Scheduled Internal Lecture',
              };
              setClasses((prev) => [created, ...prev]);
              setScheduleModalOpen(false);
              addToast(`Scheduled "${created.title}" for ${tch.name}`);
            }}
            className="space-y-3 text-xs"
          >
            <div>
              <label className="font-bold block mb-1">Course</label>
              <select
                value={scheduleForm.courseId}
                onChange={(e) => {
                  const crs = courses.find((c) => c.id === e.target.value);
                  setScheduleForm((p) => ({
                    ...p,
                    courseId: e.target.value,
                    teacherId: crs?.teacherId || p.teacherId,
                  }));
                }}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-bold block mb-1">Assigned Teacher</label>
              <select
                value={scheduleForm.teacherId}
                onChange={(e) => setScheduleForm((p) => ({ ...p, teacherId: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-bold block mb-1">Lecture Title (Optional)</label>
              <input
                value={scheduleForm.title}
                onChange={(e) => setScheduleForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="font-bold block mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={scheduleForm.date}
                  onChange={(e) => setScheduleForm((p) => ({ ...p, date: e.target.value }))}
                  className="w-full px-2.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Time</label>
                <input
                  type="time"
                  required
                  value={scheduleForm.time}
                  onChange={(e) => setScheduleForm((p) => ({ ...p, time: e.target.value }))}
                  className="w-full px-2.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Minutes</label>
                <input
                  type="number"
                  min={15}
                  max={180}
                  value={scheduleForm.mins}
                  onChange={(e) => setScheduleForm((p) => ({ ...p, mins: Number(e.target.value) }))}
                  className="w-full px-2.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Btn type="button" variant="outline" onClick={() => setScheduleModalOpen(false)}>
                Cancel
              </Btn>
              <Btn type="submit" variant="gold">
                Save Scheduled Class
              </Btn>
            </div>
          </form>
        </Modal>

        {/* Per-User Granular Access Modal */}
        <Modal
          open={!!accessTarget}
          onClose={() => setAccessTarget(null)}
          title={`Manage Portal Access — ${accessTarget?.name || ''}`}
        >
          {accessTarget && (
            <div className="space-y-4 text-xs">
              <p className="text-stone-500">
                Choose exactly which eMahad modules this {accessTarget.role} can view when logged in. Changes take effect immediately.
              </p>
              <div className="flex flex-wrap gap-2">
                <Btn
                  size="sm"
                  variant="gold"
                  onClick={() => {
                    setUserAccessOverrides((p) => ({
                      ...p,
                      [accessTarget.id]: {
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
                      },
                    }));
                    addToast(`Granted full ${accessTarget.role} access to ${accessTarget.name}`);
                  }}
                >
                  Grant Full Access
                </Btn>
                <Btn
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setUserAccessOverrides((p) => ({
                      ...p,
                      [accessTarget.id]: {
                        classroom: false,
                        courses: false,
                        students: false,
                        assignments: false,
                        certificates: false,
                        calendar: false,
                        earnings: false,
                        payments: false,
                        messages: false,
                        profileEdit: false,
                      },
                    }));
                    addToast(`Restricted ${accessTarget.name} to Profile View Only`);
                  }}
                >
                  Profile Only
                </Btn>
                <Btn
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setUserAccessOverrides((p) => {
                      const next = { ...p };
                      delete next[accessTarget.id];
                      return next;
                    });
                    addToast(`Reset ${accessTarget.name} to role default`);
                  }}
                >
                  Reset to Default
                </Btn>
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {ACCESS_MODULE_LABELS.filter(
                  (m) => accessTarget.role === 'manager' || m.scope === 'both' || m.scope === accessTarget.role
                ).map((m) => {
                  const enabled = getEffectiveAccess(accessTarget.role, accessTarget.id)[m.key];
                  return (
                    <label key={m.key} className="flex items-center justify-between p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 cursor-pointer">
                      <span className="font-semibold">{m.label}</span>
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={() => toggleUserOverride(accessTarget.id, accessTarget.role, m.key)}
                        className="w-4 h-4 accent-brand-700"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </Modal>
      </main>
    </div>
  );
};
