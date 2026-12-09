import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  ClipboardCheck,
  Eye,
  EyeOff,
  FileText,
  Headphones,
  Home,
  Image as ImageIcon,
  KeyRound,
  Lock,
  MessageSquare,
  Paperclip,
  Plus,
  Radio,
  Send,
  Settings,
  ShieldCheck,
  Upload,
  UserCircle,
  Users,
  Video,
  X,
} from 'lucide-react';
import { evaluatePasswordStrength, isAdminTierRole } from '../authData';
import { useApp } from '../context/AppContext';
import { ACCESS_MODULE_LABELS } from '../data';
import { resolveAssetUrl } from '../lib/assetUrl';
import { auth } from '../lib/firebase';
import { Assignment, Certificate, RoleModuleAccess, Student } from '../types';
import { Badge, Btn, Modal, StatCard, ThemeColorPicker } from './UI';

export const StudentPortal: React.FC = () => {
  const {
    currentUser,
    getEffectiveAccess,
    students,
    setStudents,
    teachers,
    courses,
    classes,
    liveNotifications,
    dismissLiveNotification,
    joinLiveClassSession,
    assignments,
    setAssignments,
    certificates,
    portalMessages,
    sendPortalMessage,
    adminCloudUid,
    addToast,
    toggleEnroll,
    theme,
    setTheme,
    accounts,
    changeOwnPassword,
    identityConfig,
  } = useApp();

  const fbUid = auth.currentUser?.uid || null;
  const matchedStudent =
    students.find((x) => x.id === currentUser?.profileId || (fbUid && x.firebaseUid === fbUid)) ||
    (!currentUser ? students[0] : undefined);
  const me: Student = matchedStudent || {
    id: '',
    name: currentUser?.name || 'Student',
    email: currentUser?.email || '',
    phone: '',
    country: '',
    city: '',
    guardian: 'Adult Cohort',
    initials: (currentUser?.name || 'ST').slice(0, 2).toUpperCase(),
    color: 'bg-brand-700',
    lang: 'en',
    attendance: 100,
    progress: 0,
    status: 'Active',
    payStatus: 'Active',
    courses: [],
    joined: '',
  };
  const myAccount = matchedStudent
    ? accounts.find((a) => a.profileId === me.id && a.role === 'student')
    : undefined;
  const isAdminViewer = isAdminTierRole(currentUser?.role);
  const effectiveAccess = getEffectiveAccess('student', me.id);
  const allowed = (k: keyof RoleModuleAccess) => isAdminViewer || effectiveAccess[k];

  const [tab, setTab] = useState('dashboard');
  const [selectedPeerUid, setSelectedPeerUid] = useState<string>('');
  const [msgText, setMsgText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizAns, setQuizAns] = useState<number | null>(null);
  const [certModal, setCertModal] = useState<Certificate | null>(null);
  const [chooseCoursesOpen, setChooseCoursesOpen] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPw: '', newPw: '', confirmPw: '' });
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const pwStrength = evaluatePasswordStrength(pwForm.newPw, identityConfig.minPasswordLength);
  const pwBarClass =
    pwStrength.score <= 1 ? 'bg-[#C8C1B4]' : pwStrength.score === 2 ? 'bg-[#DFC387]' : pwStrength.score === 3 ? 'bg-[#BC984E]' : 'bg-brand-600';
  const [profileForm, setProfileForm] = useState({
    name: me.name,
    guardian: me.guardian,
    city: me.city,
    country: me.country,
    lang: me.lang,
  });

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const computerInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadForm, setUploadForm] = useState({
    targetAssignmentId: '',
    title: '',
    course: '',
    teacherId: '',
    studentNote: '',
    fileName: '',
    fileUrl: '',
    fileType: '',
  });

  const myCourses = courses.filter((c) => me.courses.includes(c.id));
  const myClasses = classes.filter((cl) => me.courses.includes(cl.courseId));
  const myTeacherIds = Array.from(
    new Set([
      ...myCourses.map((c) => c.teacherId),
      ...myCourses.flatMap((c) => (c.books || []).map((b) => b.teacherId)),
      ...(me.assignedTeacherIds || []),
    ])
  ).filter(Boolean);
  const myTeachers = myTeacherIds
    .map((tid) => {
      const teacher = teachers.find((t) => t.id === tid);
      if (!teacher) return null;
      const leadCourses = myCourses.filter((c) => c.teacherId === tid);
      const books = myCourses.flatMap((c) =>
        (c.books || [])
          .filter((b) => b.teacherId === tid)
          .map((b) => ({ courseTitle: c.title, bookTitle: b.title, schedule: b.schedule }))
      );
      const isDirectAssigned = (me.assignedTeacherIds || []).includes(tid);
      return { teacher, leadCourses, books, isDirectAssigned };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const nextJoinableClass =
    myClasses.find((cl) => cl.status === 'Live') ||
    myClasses.find((cl) => cl.status === 'Upcoming') ||
    myClasses[0];

  const myAssignments = assignments.filter((a) => !a.studentId || a.studentId === me.id);

  useEffect(() => {
    setProfileForm({ name: me.name, guardian: me.guardian, city: me.city, country: me.country, lang: me.lang });
    setUploadForm((prev) => ({
      ...prev,
      course: prev.course || myCourses[0]?.title || courses[0]?.title || '',
      teacherId: prev.teacherId || myTeachers[0]?.teacher.id || teachers[0]?.id || '',
    }));
  }, [me.id, me.name, me.guardian, me.city, me.country, me.lang, myCourses.length, myTeachers.length]);

  const handleAssignmentFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      addToast('File size must be under 8 MB');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setUploadForm((prev) => ({
        ...prev,
        fileName: file.name,
        fileUrl: result,
        fileType: file.type || 'application/octet-stream',
      }));
      addToast(`Selected "${file.name}" — ready to send to your teacher`);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmitAssignmentToTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    const targetTeacher =
      teachers.find((t) => t.id === uploadForm.teacherId) ||
      myTeachers[0]?.teacher ||
      teachers[0];
    const chosenCourse = uploadForm.course || myCourses[0]?.title || courses[0]?.title || 'Islamic Studies';
    const cleanTitle = uploadForm.title.trim();

    if (!cleanTitle) {
      addToast('Please enter an assignment title');
      return;
    }
    if (!uploadForm.fileName) {
      addToast('Please select a file or photo from Gallery or Computer');
      return;
    }

    const submittedStamp = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    if (uploadForm.targetAssignmentId) {
      setAssignments((prev) =>
        prev.map((a) =>
          a.id === uploadForm.targetAssignmentId
            ? {
                ...a,
                title: cleanTitle,
                course: chosenCourse,
                teacherId: targetTeacher?.id,
                teacher: targetTeacher?.name || a.teacher,
                studentId: me.id,
                studentName: me.name,
                status: 'Submitted',
                fileName: uploadForm.fileName,
                fileUrl: uploadForm.fileUrl,
                fileType: uploadForm.fileType,
                studentNote: uploadForm.studentNote.trim() || undefined,
                submittedAt: submittedStamp,
              }
            : a
        )
      );
    } else {
      const newAssignment: Assignment = {
        id: `a-${Date.now()}`,
        title: cleanTitle,
        course: chosenCourse,
        teacher: targetTeacher?.name || 'eMahad Scholar',
        teacherId: targetTeacher?.id,
        studentId: me.id,
        studentName: me.name,
        due: 'Submitted',
        status: 'Submitted',
        score: '',
        feedback: '',
        fileName: uploadForm.fileName,
        fileUrl: uploadForm.fileUrl,
        fileType: uploadForm.fileType,
        studentNote: uploadForm.studentNote.trim() || undefined,
        submittedAt: submittedStamp,
      };
      setAssignments((prev) => [newAssignment, ...prev]);
    }

    addToast(`Assignment sent to ${targetTeacher?.name || 'your teacher'}!`);
    setUploadForm({
      targetAssignmentId: '',
      title: '',
      course: chosenCourse,
      teacherId: targetTeacher?.id || '',
      studentNote: '',
      fileName: '',
      fileUrl: '',
      fileType: '',
    });
  };

  const allNav: { key: string; label: string; icon: React.ReactNode; perm?: keyof RoleModuleAccess }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: <Home className="w-4 h-4 shrink-0" /> },
    { key: 'profile', label: 'My Profile', icon: <UserCircle className="w-4 h-4 shrink-0" /> },
    { key: 'courses', label: 'My Courses', icon: <BookOpen className="w-4 h-4 shrink-0" />, perm: 'courses' },
    { key: 'classes', label: 'Live Classes', icon: <Video className="w-4 h-4 shrink-0" />, perm: 'classroom' },
    { key: 'learning', label: 'Assignments & Upload', icon: <ClipboardCheck className="w-4 h-4 shrink-0" />, perm: 'assignments' },
    { key: 'certificates', label: 'Certificates', icon: <Award className="w-4 h-4 shrink-0" />, perm: 'certificates' },
    { key: 'comms', label: 'Messages & Support', icon: <MessageSquare className="w-4 h-4 shrink-0" />, perm: 'messages' },
    { key: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4 shrink-0" /> },
  ];

  const nav = allNav.filter((item) => !item.perm || allowed(item.perm));

  useEffect(() => {
    if (!nav.some((n) => n.key === tab)) {
      setTab('dashboard');
    }
  }, [nav, tab]);

  const joinStudentClass = (classId: string, audioOnly = false) => {
    if (!allowed('classroom')) {
      addToast('Classroom access is restricted by Admin');
      return;
    }
    const res = joinLiveClassSession(classId, { audioOnly });
    if (!res.ok && res.error) {
      addToast(res.error);
    }
  };

  const myLiveClasses = myClasses.filter((cl) => cl.status === 'Live');
  const myLiveNotifications = liveNotifications.filter(
    (n) => me.courses.includes(n.courseId) || isAdminViewer
  );

  if (!matchedStudent) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-[#33312E] border border-[#C3C6BF] dark:border-[#4D4A45] rounded-2xl p-6 text-center space-y-3">
          <Users className="w-8 h-8 text-brand-600 mx-auto" />
          <h2 className="text-lg font-bold">Student Profile Pending Sync</h2>
          <p className="text-xs text-[#66625C] dark:text-[#C3C6BF]">
            Your student record is still syncing or waiting for Admin enrollment approval.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-64px)]">
      <aside className="w-60 bg-brand-shell text-[#ECE6D9] hidden md:flex flex-col p-3 space-y-1 shrink-0 border-e border-white/10">
        <div className="p-3.5 mb-2 rounded-2xl bg-white/10 border border-white/10">
          <div className="text-[10px] tracking-wider uppercase text-[#DFC387] font-bold">Student Portal</div>
          <div className="font-bold text-sm mt-0.5 text-white">{me.name}</div>
          <div className="text-[11px] text-[#ECE6D9]/75">
            {me.city}, {me.country}
          </div>
          {myAccount && (
            <div className="mt-2.5 pt-2 border-t border-white/15 flex flex-wrap items-center gap-1.5 text-[10px]">
              <span className="px-2 py-0.5 rounded-md bg-white/15 font-mono font-semibold text-[#DFC387]">
                {myAccount.academyId}
              </span>
              <span className="text-[#ECE6D9]/75 truncate">@{myAccount.username}</span>
            </div>
          )}
        </div>
        {nav.map((item) => (
          <button
            key={item.key}
            onClick={() => setTab(item.key)}
            className={`w-full flex items-center gap-2.5 text-start px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
              tab === item.key ? 'bg-brand-400 text-[#FAF8F4] shadow-xs' : 'hover:bg-white/10 text-[#ECE6D9]/90'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </aside>

      <main className="flex-1 p-4 md:p-6 space-y-6">
        <div className="flex md:hidden gap-2 overflow-x-auto pb-2">
          {nav.map((item) => (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap ${
                tab === item.key ? 'bg-brand-600 text-white' : 'bg-white dark:bg-[#33312E] border border-[#C3C6BF] dark:border-[#4D4A45]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {allowed('classroom') && (myLiveClasses.length > 0 || myLiveNotifications.length > 0) && (
          <div className="space-y-2">
            {myLiveClasses.map((cl) => {
              const matchingNotif = myLiveNotifications.find((n) => n.sessionId === cl.id);
              return (
                <div
                  key={cl.id}
                  className="bg-[#FFF6F6] dark:bg-[#3E2727] text-[#33312E] dark:text-[#ECE6D9] border border-[#F2C6C6] dark:border-[#6E3D3D] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs shadow-sm"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[#FDECEC] dark:bg-[#523030] border border-[#F2BCBC] dark:border-[#7B4444] text-[#C64545] dark:text-[#F5A8A8] flex items-center justify-center shrink-0">
                      <Radio className="w-4 h-4" strokeWidth={1.75} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#FDECEC] dark:bg-[#523030] text-[10px] font-bold tracking-wider uppercase text-[#B83B3E] dark:text-[#F7B5B5]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#E56B6F]" />
                          Live Now
                        </span>
                        <span className="text-[#C3C6BF]">·</span>
                        <span className="font-bold text-sm text-[#33312E] dark:text-white truncate">{cl.course}</span>
                      </div>
                      <div className="text-[#66625C] dark:text-[#C3C6BF] truncate mt-0.5">
                        {matchingNotif?.message || `${cl.teacher} is conducting a live classroom session.`}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => joinStudentClass(cl.id, true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#ECE6D9] dark:bg-[#33312E] dark:hover:bg-[#3D3A36] border border-[#C3C6BF] dark:border-[#524E49] text-[#33312E] dark:text-[#ECE6D9] font-semibold transition"
                    >
                      <Headphones className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>Audio</span>
                    </button>
                    <Btn size="sm" variant="primary" onClick={() => joinStudentClass(cl.id)}>
                      <Video className="w-3.5 h-3.5" strokeWidth={1.75} />
                      JOIN NOW
                    </Btn>
                    {matchingNotif && (
                      <button
                        type="button"
                        onClick={() => dismissLiveNotification(matchingNotif.id)}
                        aria-label="Dismiss notification"
                        className="p-1.5 rounded-lg text-[#66625C] hover:text-[#33312E] hover:bg-[#FDECEC] dark:text-[#C3C6BF] dark:hover:text-white transition"
                      >
                        <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'dashboard' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#33312E] border border-[#C3C6BF] dark:border-[#4D4A45] p-6 rounded-2xl flex flex-wrap justify-between items-center gap-4">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-600 dark:text-[#DFC387]">
                  {nextJoinableClass
                    ? nextJoinableClass.status === 'Live'
                      ? 'Active Classroom Ready'
                      : `${nextJoinableClass.status} · Enrolled Course`
                    : 'Course Selection'}
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-[#33312E] dark:text-[#ECE6D9] mt-1">
                  Welcome back, {me.name}
                </h1>
                <p className="text-xs text-[#66625C] dark:text-[#C3C6BF] mt-1">
                  {nextJoinableClass
                    ? `${nextJoinableClass.title} · ${nextJoinableClass.teacher}`
                    : 'Choose your course in My Courses to unlock your dedicated classroom.'}
                </p>
              </div>
              {!allowed('classroom') ? (
                <Badge variant="neutral">
                  <Lock className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Classroom Restricted by Admin
                </Badge>
              ) : nextJoinableClass ? (
                <Btn variant="primary" size="lg" onClick={() => joinStudentClass(nextJoinableClass.id)}>
                  <span>{nextJoinableClass.status === 'Live' ? 'JOIN NOW' : 'Join Study Lobby'}</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </Btn>
              ) : (
                <Btn variant="primary" size="lg" onClick={() => setTab('courses')}>
                  <span>Choose Your Course</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </Btn>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatCard label="Enrolled Courses" value={`${me.courses.length} Active`} delta={`${myTeachers.length} assigned teachers`} icon={<BookOpen className="w-4 h-4" strokeWidth={1.75} />} />
              <StatCard label="My Teachers" value={myTeachers.length} delta="Assigned by Academy & Courses" icon={<Users className="w-4 h-4" strokeWidth={1.75} />} />
              <StatCard
                label="Pending Assignments"
                value={allowed('assignments') ? myAssignments.filter((a) => a.status === 'Pending').length : 'Restricted'}
                delta="Submitted work & reviews"
                icon={<ClipboardCheck className="w-4 h-4" strokeWidth={1.75} />}
                accent="gold"
              />
            </div>

            <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div>
                  <h3 className="font-bold text-sm">My Assigned Teachers & What They Teach ({myTeachers.length})</h3>
                  <p className="text-[11px] text-stone-500">
                    Every scholar assigned to your courses, individual books, or personal mentorship by eMahad Admin.
                  </p>
                </div>
                <Badge variant="camel">{myCourses.length} Courses Active</Badge>
              </div>
              {myTeachers.length === 0 ? (
                <p className="text-xs text-stone-500">No teachers assigned yet. Enroll in a course or contact Admin.</p>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {myTeachers.map(({ teacher, leadCourses, books, isDirectAssigned }) => (
                    <div key={teacher.id} className="p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200/80 dark:border-stone-700 space-y-2 text-xs">
                      <div className="flex items-center gap-2.5">
                        {teacher.photoUrl ? (
                          <img src={resolveAssetUrl(teacher.photoUrl)} alt={teacher.name} className="w-10 h-10 rounded-xl object-cover border border-stone-200 dark:border-stone-700 shrink-0" />
                        ) : (
                          <div className={`w-10 h-10 rounded-xl ${teacher.color} text-white font-bold flex items-center justify-center shrink-0`}>
                            {teacher.initials}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-bold truncate">{teacher.name}</div>
                          <div className="text-[11px] text-brand-700 dark:text-brand-300 truncate">{teacher.title}</div>
                        </div>
                      </div>
                      {books.length > 0 && (
                        <div className="space-y-1">
                          <div className="text-[10px] font-bold uppercase text-stone-500">Books Taught</div>
                          {books.map((bk) => (
                            <div key={`${bk.courseTitle}-${bk.bookTitle}`} className="text-[11px] text-stone-700 dark:text-stone-200">
                              • <strong>{bk.bookTitle}</strong> <span className="text-stone-500">({bk.courseTitle})</span>
                            </div>
                          ))}
                        </div>
                      )}
                      {leadCourses.length > 0 && (
                        <div className="text-[11px] text-stone-600 dark:text-stone-300">
                          Lead Instructor: {leadCourses.map((c) => c.title).join(', ')}
                        </div>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        {isDirectAssigned ? <Badge variant="gold">Assigned Faculty Mentor</Badge> : <span />}
                        <Btn
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedPeerUid(teacher.firebaseUid || teacher.id);
                            setTab('comms');
                          }}
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          Message
                        </Btn>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'profile' && (
          <div className="grid lg:grid-cols-3 gap-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!allowed('profileEdit')) {
                  addToast('Profile editing is restricted by Admin');
                  return;
                }
                setStudents((prev) =>
                  prev.map((x) =>
                    x.id === me.id
                      ? { ...x, name: profileForm.name, guardian: profileForm.guardian, city: profileForm.city, country: profileForm.country, lang: profileForm.lang }
                      : x
                  )
                );
                addToast('Student profile updated');
              }}
              className="lg:col-span-2 bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-4 text-xs"
            >
              <div className="flex items-center gap-4">
                <div className={`w-16 h-16 rounded-2xl ${me.color} text-white font-bold text-xl flex items-center justify-center shrink-0`}>
                  {me.initials}
                </div>
                <div>
                  <h2 className="text-xl font-extrabold">{me.name}</h2>
                  {myAccount && (
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <Badge variant="camel">
                        <span className="font-mono">{myAccount.academyId}</span>
                      </Badge>
                      <span className="text-[11px] text-stone-500 font-mono">@{myAccount.username}</span>
                      {myAccount.virtualEmail && (
                        <span className="text-[11px] text-stone-500">{myAccount.virtualEmail} (Identity address)</span>
                      )}
                    </div>
                  )}
                  <p className="text-brand-600 dark:text-brand-300 font-semibold mt-0.5">
                    {me.email || 'No personal email required'}
                  </p>
                  <p className="text-stone-500">Joined {me.joined} · Status: {me.status}</p>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-bold">Student Name</label>
                  <input
                    disabled={!allowed('profileEdit')}
                    value={profileForm.name}
                    onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="font-bold">Guardian / Advisor</label>
                  <input
                    disabled={!allowed('profileEdit')}
                    value={profileForm.guardian}
                    onChange={(e) => setProfileForm((p) => ({ ...p, guardian: e.target.value }))}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="font-bold">City</label>
                  <input
                    disabled={!allowed('profileEdit')}
                    value={profileForm.city}
                    onChange={(e) => setProfileForm((p) => ({ ...p, city: e.target.value }))}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="font-bold">Country</label>
                  <input
                    disabled={!allowed('profileEdit')}
                    value={profileForm.country}
                    onChange={(e) => setProfileForm((p) => ({ ...p, country: e.target.value }))}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 disabled:opacity-60"
                  />
                </div>
              </div>
              {allowed('profileEdit') ? (
                <Btn type="submit">Save My Profile</Btn>
              ) : (
                <Badge variant="neutral">Profile editing locked by Administrator</Badge>
              )}
            </form>

            <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3 text-xs h-fit">
              <div className="flex items-center gap-2 font-bold text-sm text-brand-700 dark:text-brand-300">
                <ShieldCheck className="w-4 h-4" />
                <span>My Portal Permissions</span>
              </div>
              <p className="text-stone-500">Modules enabled for your account by eMahad Admin:</p>
              <div className="space-y-2">
                {ACCESS_MODULE_LABELS.filter((m) => m.scope !== 'teacher').map((m) => (
                  <div key={m.key} className="flex items-center justify-between p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800">
                    <span className="font-medium">{m.label}</span>
                    <Badge variant={allowed(m.key) ? 'camel' : 'neutral'}>{allowed(m.key) ? 'Allowed' : 'Restricted'}</Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'courses' && (
          <div className="space-y-5">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div>
                <h2 className="text-xl font-extrabold">My Decided Courses & Books ({myCourses.length})</h2>
                <p className="text-xs text-stone-500">
                  Every course you are enrolled in, the books inside it, and the exact teacher assigned to each book.
                </p>
              </div>
              <Btn size="sm" variant="gold" onClick={() => setChooseCoursesOpen(true)}>
                <Plus className="w-3.5 h-3.5" />
                Choose / Update My Courses
              </Btn>
            </div>

            {myCourses.length === 0 ? (
              <div className="bg-white dark:bg-stone-900 p-8 rounded-2xl border border-stone-200 dark:border-stone-800 text-center space-y-3 text-xs">
                <p className="text-stone-500">You have not selected any courses yet. Decide your course below to unlock your books and classroom.</p>
                <Btn size="sm" onClick={() => setChooseCoursesOpen(true)}>
                  Choose Courses Now
                </Btn>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-5">
                {myCourses.map((c) => {
                  const courseClass =
                    myClasses.find((cl) => cl.courseId === c.id && cl.status === 'Live') ||
                    myClasses.find((cl) => cl.courseId === c.id);
                  return (
                    <div key={c.id} className="bg-white dark:bg-[#33312E] p-5 rounded-2xl border border-[#C3C6BF] dark:border-[#4D4A45] space-y-3 flex flex-col justify-between">
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <Badge variant="camel">{c.category}</Badge>
                          <span className="text-[11px] text-[#66625C] dark:text-[#C3C6BF] font-medium">{(c.books || []).length} Books</span>
                        </div>
                        <div className="font-bold text-base text-[#33312E] dark:text-[#ECE6D9]">{c.title}</div>
                        <div className="text-xs text-[#66625C] dark:text-[#C3C6BF] flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-brand-600" strokeWidth={1.75} />
                            Lead Scholar: <strong className="text-[#33312E] dark:text-[#ECE6D9]">{c.teacherName}</strong>
                          </span>
                          <span>· {c.schedule}</span>
                        </div>

                        <div className="space-y-1.5 pt-1">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                            Course Books & Your Teachers ({(c.books || []).length})
                          </div>
                          {(c.books || []).map((bk) => (
                            <div
                              key={bk.id}
                              className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200/80 dark:border-stone-700 text-xs flex flex-wrap items-center justify-between gap-2"
                            >
                              <div>
                                <div className="font-bold text-stone-900 dark:text-white">{bk.title}</div>
                                <div className="text-[11px] text-brand-700 dark:text-brand-300 font-semibold">
                                  Teacher: {bk.teacherName}
                                </div>
                              </div>
                              {bk.schedule && <span className="text-[11px] text-stone-500">{bk.schedule}</span>}
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100 dark:border-stone-800">
                        <Btn
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            toggleEnroll(c.id);
                            addToast(`Removed "${c.title}" from your courses`);
                          }}
                        >
                          Remove Course
                        </Btn>
                        {allowed('classroom') && courseClass && courseClass.status !== 'Completed' && (
                          <Btn
                            size="sm"
                            variant={courseClass.status === 'Live' ? 'primary' : 'outline'}
                            onClick={() => joinStudentClass(courseClass.id)}
                          >
                            {courseClass.status === 'Live' ? <Radio className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
                            {courseClass.status === 'Live' ? 'JOIN NOW' : 'Join Study Lobby'}
                          </Btn>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {myTeachers.length > 0 && (
              <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
                <h3 className="font-bold text-sm">My Assigned Teachers & Mentors ({myTeachers.length})</h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  {myTeachers.map(({ teacher, leadCourses, books, isDirectAssigned }) => (
                    <div key={teacher.id} className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 space-y-1.5">
                      <div className="flex items-center gap-2.5">
                        {teacher.photoUrl ? (
                          <img src={resolveAssetUrl(teacher.photoUrl)} alt={teacher.name} className="w-9 h-9 rounded-xl object-cover shrink-0" />
                        ) : (
                          <div className={`w-9 h-9 rounded-xl ${teacher.color} text-white font-bold flex items-center justify-center shrink-0`}>
                            {teacher.initials}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-bold truncate">{teacher.name}</div>
                          <div className="text-[11px] text-stone-500 truncate">{teacher.city}, {teacher.country}</div>
                        </div>
                      </div>
                      <div className="text-[11px] text-stone-600 dark:text-stone-300">
                        {books.length > 0
                          ? `Teaches: ${books.map((b) => b.bookTitle).join(', ')}`
                          : leadCourses.length > 0
                          ? `Lead: ${leadCourses.map((c) => c.title).join(', ')}`
                          : 'Assigned Faculty Mentor'}
                      </div>
                      {isDirectAssigned && <Badge variant="gold">Direct Mentorship</Badge>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Modal open={chooseCoursesOpen} onClose={() => setChooseCoursesOpen(false)} title="Choose Your Academy Courses" maxWidth="max-w-3xl">
              <div className="space-y-3 text-xs">
                <p className="text-stone-500">
                  Decide which courses you want to study. Once enrolled, only your chosen courses and their classrooms will appear in your portal.
                </p>
                <div className="grid sm:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto">
                  {courses
                    .filter((c) => c.status === 'Published')
                    .map((c) => {
                      const enrolled = me.courses.includes(c.id);
                      return (
                        <div
                          key={c.id}
                          className={`p-3.5 rounded-2xl border space-y-2 flex flex-col justify-between ${
                            enrolled ? 'border-brand-600 bg-brand-50/70 dark:bg-brand-900/30' : 'border-stone-200 dark:border-stone-700'
                          }`}
                        >
                          <div className="space-y-1.5">
                            <div className="flex justify-between items-center gap-2">
                              <Badge variant="camel">{c.category}</Badge>
                              <span className="font-bold">${c.price}/mo</span>
                            </div>
                            <div className="font-bold text-sm">{c.title}</div>
                            <div className="text-[11px] text-stone-500">Lead: {c.teacherName}</div>
                            <div className="text-[11px] text-stone-600 dark:text-stone-300 space-y-0.5">
                              {(c.books || []).map((bk) => (
                                <div key={bk.id}>
                                  • <strong>{bk.title}</strong> ({bk.teacherName})
                                </div>
                              ))}
                            </div>
                          </div>
                          <Btn
                            size="sm"
                            variant={enrolled ? 'outline' : 'primary'}
                            className="w-full"
                            onClick={() => {
                              toggleEnroll(c.id);
                              addToast(enrolled ? `Removed "${c.title}"` : `Enrolled in "${c.title}" — classroom unlocked!`);
                            }}
                          >
                            {enrolled ? 'Enrolled (Click to Drop)' : 'Select & Enroll Course'}
                          </Btn>
                        </div>
                      );
                    })}
                </div>
              </div>
            </Modal>
          </div>
        )}

        {tab === 'classes' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-extrabold">My Classes ({myClasses.length})</h2>
              <p className="text-xs text-stone-500">
                Enrolled courses and assigned teachers. When your teacher starts a live class, JOIN NOW appears automatically.
              </p>
            </div>
            {myClasses.length === 0 ? (
              <div className="bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-200 dark:border-stone-800 text-xs space-y-3">
                <p className="text-stone-500">No classrooms available because you are not enrolled in any course yet.</p>
                <Btn size="sm" onClick={() => setTab('courses')}>
                  Choose Your Courses
                </Btn>
              </div>
            ) : (
              <div className="space-y-3">
                {myClasses.map((cl) => (
                  <div
                    key={cl.id}
                    className={`bg-white dark:bg-[#33312E] p-4 rounded-2xl border flex flex-wrap justify-between items-center gap-3 text-xs ${
                      cl.status === 'Live'
                        ? 'border-[#F2BCBC] dark:border-[#6E3838]'
                        : 'border-[#C3C6BF] dark:border-[#4D4A45]'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-sm text-[#33312E] dark:text-[#ECE6D9]">{cl.title}</div>
                      <div className="text-[#66625C] dark:text-[#C3C6BF]">
                        {cl.course} {cl.bookTitle ? `· Book: ${cl.bookTitle}` : ''} · Teacher: {cl.teacher} · {cl.date} {cl.time} ({cl.mins} mins)
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={cl.status === 'Live' ? 'red' : cl.status === 'Upcoming' ? 'gold' : 'neutral'}>{cl.status}</Badge>
                      {cl.status === 'Live' ? (
                        <>
                          <Btn size="sm" variant="outline" onClick={() => joinStudentClass(cl.id, true)}>
                            <Headphones className="w-3.5 h-3.5" strokeWidth={1.75} />
                            Audio-Only
                          </Btn>
                          <Btn size="sm" onClick={() => joinStudentClass(cl.id)}>
                            <Video className="w-3.5 h-3.5" strokeWidth={1.75} />
                            JOIN NOW
                          </Btn>
                        </>
                      ) : cl.status === 'Upcoming' ? (
                        <Btn size="sm" variant="outline" onClick={() => joinStudentClass(cl.id)}>
                          <Users className="w-3.5 h-3.5" strokeWidth={1.75} />
                          Join Group Lobby
                        </Btn>
                      ) : (
                        <Badge variant="neutral">Session Ended</Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'learning' && (
          <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div>
                <h2 className="text-xl font-extrabold">Assignments — Send Files to Your Teacher</h2>
                <p className="text-xs text-stone-500">
                  Choose a photo from your Gallery or a document/PDF from your Computer and send it directly to your scholar.
                </p>
              </div>
              <Btn variant="gold" size="sm" onClick={() => setQuizOpen(true)}>
                Take Usul & Hadith Quiz
              </Btn>
            </div>

            <form
              onSubmit={handleSubmitAssignmentToTeacher}
              className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-brand-200 dark:border-brand-800 space-y-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-extrabold text-sm flex items-center gap-2 text-brand-700 dark:text-brand-300">
                  <Upload className="w-4 h-4" />
                  <span>
                    {uploadForm.targetAssignmentId
                      ? 'Attach File & Submit Selected Assignment'
                      : 'Upload & Send New Assignment to Teacher'}
                  </span>
                </div>
                {uploadForm.targetAssignmentId && (
                  <button
                    type="button"
                    onClick={() =>
                      setUploadForm((prev) => ({
                        ...prev,
                        targetAssignmentId: '',
                        title: '',
                      }))
                    }
                    className="text-[11px] font-bold text-stone-500 hover:text-stone-800"
                  >
                    Clear Selection
                  </button>
                )}
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold">Send to Teacher / Scholar</label>
                  <select
                    value={uploadForm.teacherId}
                    onChange={(e) => setUploadForm((prev) => ({ ...prev, teacherId: e.target.value }))}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  >
                    {myTeachers.length > 0 && (
                      <optgroup label="My Assigned Teachers">
                        {myTeachers.map(({ teacher }) => (
                          <option key={teacher.id} value={teacher.id}>
                            {teacher.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="All Academy Scholars">
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                <div>
                  <label className="font-bold">Course</label>
                  <select
                    value={uploadForm.course}
                    onChange={(e) => setUploadForm((prev) => ({ ...prev, course: e.target.value }))}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  >
                    {(myCourses.length > 0 ? myCourses : courses).map((c) => (
                      <option key={c.id} value={c.title}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold">Assignment Title *</label>
                  <input
                    value={uploadForm.title}
                    onChange={(e) => setUploadForm((prev) => ({ ...prev, title: e.target.value }))}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold">Note / Message for Teacher (Optional)</label>
                <textarea
                  rows={2}
                  value={uploadForm.studentNote}
                  onChange={(e) => setUploadForm((prev) => ({ ...prev, studentNote: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                />
              </div>

              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                onChange={handleAssignmentFileSelect}
                className="hidden"
              />
              <input
                ref={computerInputRef}
                type="file"
                accept="image/*,.pdf,.doc,.docx,.ppt,.pptx,.txt"
                onChange={handleAssignmentFileSelect}
                className="hidden"
              />

              <div className="p-4 rounded-2xl border border-dashed border-brand-300 dark:border-brand-700 bg-brand-50/40 dark:bg-brand-950/20 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold">Attach Assignment from Gallery or Computer *</div>
                    <div className="text-[11px] text-stone-500">Supports images (JPG, PNG), PDFs, Word docs, or slides (max 8 MB).</div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Btn type="button" size="sm" variant="outline" onClick={() => galleryInputRef.current?.click()}>
                      <ImageIcon className="w-3.5 h-3.5" />
                      Choose from Gallery
                    </Btn>
                    <Btn type="button" size="sm" variant="outline" onClick={() => computerInputRef.current?.click()}>
                      <FileText className="w-3.5 h-3.5" />
                      Choose from Computer
                    </Btn>
                  </div>
                </div>

                {uploadForm.fileName && (
                  <div className="p-3 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {uploadForm.fileType.startsWith('image/') && uploadForm.fileUrl ? (
                        <img
                          src={uploadForm.fileUrl}
                          alt={uploadForm.fileName}
                          className="w-14 h-14 rounded-xl object-cover border border-stone-200 dark:border-stone-700 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-brand-100 dark:bg-brand-900 flex items-center justify-center shrink-0">
                          <Paperclip className="w-4 h-4 text-brand-700 dark:text-brand-300" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-bold truncate">{uploadForm.fileName}</div>
                        <div className="text-[11px] text-stone-500">{uploadForm.fileType || 'Ready to send'}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setUploadForm((prev) => ({ ...prev, fileName: '', fileUrl: '', fileType: '' }))
                      }
                      className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500"
                      aria-label="Remove attached file"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <Btn type="submit" size="sm">
                  <Send className="w-3.5 h-3.5" />
                  Send Assignment to Teacher
                </Btn>
              </div>
            </form>

            <div className="space-y-3">
              <div className="font-bold text-sm">My Assignments & Submitted Work ({myAssignments.length})</div>
              {myAssignments.map((a) => {
                const isImg = Boolean(a.fileUrl && a.fileType?.startsWith('image/'));
                return (
                  <div
                    key={a.id}
                    className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800 flex flex-wrap justify-between items-center gap-3 text-xs"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      {isImg && a.fileUrl && (
                        <img
                          src={a.fileUrl}
                          alt={a.fileName || a.title}
                          className="w-14 h-14 rounded-xl object-cover border border-stone-200 dark:border-stone-700 shrink-0"
                        />
                      )}
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-bold text-sm">{a.title}</div>
                        <div className="text-stone-500">
                          {a.course} · Teacher: <strong className="text-stone-700 dark:text-stone-200">{a.teacher}</strong> ·{' '}
                          {a.submittedAt ? `Sent: ${a.submittedAt}` : `Due: ${a.due}`} {a.score && `· Score: ${a.score}`}
                        </div>
                        {a.fileName && (
                          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-brand-700 dark:text-brand-300">
                            <Paperclip className="w-3 h-3" />
                            <span>{a.fileName}</span>
                          </div>
                        )}
                        {a.studentNote && <div className="text-[11px] text-stone-500">Note: {a.studentNote}</div>}
                        {a.feedback && <div className="text-brand-600 dark:text-brand-300 mt-1">Teacher Feedback: {a.feedback}</div>}
                      </div>
                    </div>
                    {a.status === 'Pending' ? (
                      <Btn
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setUploadForm((prev) => ({
                            ...prev,
                            targetAssignmentId: a.id,
                            title: a.title,
                            course: a.course,
                            teacherId: a.teacherId || prev.teacherId,
                          }));
                          addToast(`Selected "${a.title}" — choose your file from Gallery or Computer above`);
                        }}
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Attach File to Submit
                      </Btn>
                    ) : (
                      <Badge variant={a.status === 'Graded' ? 'camel' : 'gold'}>{a.status}</Badge>
                    )}
                  </div>
                );
              })}
            </div>
            <Modal open={quizOpen} onClose={() => setQuizOpen(false)} title="Online Assessment — Usul al-Fiqh & Hadith">
              <div className="space-y-4 text-sm">
                <p className="font-bold">Q1: In Usul al-Fiqh, what are the four agreed primary sources of Islamic rulings?</p>
                {[
                  'Quran & Personal Opinion only',
                  'Quran, Sunnah, Ijma (Consensus), and Qiyas (Analogy)',
                  'Customs, History, and Philosophy',
                ].map((opt, idx) => (
                  <button
                    key={opt}
                    onClick={() => setQuizAns(idx)}
                    className={`w-full text-start p-3 rounded-xl border text-xs font-semibold ${
                      quizAns === idx ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/40' : 'border-stone-200 dark:border-stone-700'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
                <Btn
                  className="w-full"
                  onClick={() => {
                    addToast(quizAns === 1 ? 'Correct! 100% Score Recorded' : 'Submitted — Correct answer is Quran, Sunnah, Ijma, and Qiyas');
                    setQuizOpen(false);
                  }}
                >
                  Submit Quiz
                </Btn>
              </div>
            </Modal>
          </div>
        )}

        {tab === 'certificates' && (
          <div className="grid md:grid-cols-2 gap-4">
            {(() => {
              const myCerts = certificates.filter(
                (crt) =>
                  (crt.studentId ? crt.studentId === me.id : crt.student === me.name) ||
                  isAdminViewer
              );
              if (myCerts.length === 0) {
                return (
                  <div className="md:col-span-2 bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-200 dark:border-stone-800 text-xs text-stone-500">
                    No academy certificates issued for {me.name} yet.
                  </div>
                );
              }
              return myCerts.map((crt) => (
                <div key={crt.id} className="bg-white dark:bg-stone-900 p-6 rounded-2xl border-2 border-brand-400/60 space-y-2">
                  <Badge variant="gold">{crt.ijazah}</Badge>
                  <h3 className="font-extrabold text-lg">{crt.course}</h3>
                  <div className="text-xs text-stone-500">
                    Serial: <span className="font-mono">{crt.serial}</span> · {crt.grade}
                  </div>
                  <Btn size="sm" onClick={() => setCertModal(crt)}>
                    Preview & Print Certificate
                  </Btn>
                </div>
              ));
            })()}
            <Modal open={!!certModal} onClose={() => setCertModal(null)} title="Official Academy Certificate">
              {certModal && (
                <div className="border-4 border-double border-brand-500 p-6 rounded-2xl text-center space-y-3 bg-[#FAF9F6] text-stone-900">
                  <div className="text-xs font-bold tracking-widest uppercase text-brand-700">eMahad International Islamic Seminary</div>
                  <h2 className="text-2xl font-extrabold font-serif">Certificate of Excellence</h2>
                  <p className="text-xs">This certifies that</p>
                  <div className="text-xl font-extrabold text-brand-700">{certModal.student}</div>
                  <p className="text-xs">
                    has successfully completed <strong>{certModal.course}</strong> ({certModal.grade})
                  </p>
                  <div className="text-[11px] font-mono text-stone-500 pt-2">
                    Serial: {certModal.serial} · Issued: {certModal.date}
                  </div>
                </div>
              )}
            </Modal>
          </div>
        )}

        {tab === 'comms' && (() => {
          const contacts = [
            ...myTeachers.map(({ teacher }) => ({
              uid: teacher.firebaseUid || teacher.id,
              name: teacher.name,
              roleLabel: teacher.title || 'Faculty Scholar',
              cloudReady: Boolean(teacher.firebaseUid),
            })),
            {
              uid: adminCloudUid || 'ADMIN',
              name: 'eMahad Administration',
              roleLabel: 'Seminary Admin & Support',
              cloudReady: Boolean(adminCloudUid),
            },
          ];
          const activeContact = contacts.find((c) => c.uid === selectedPeerUid) || contacts[0];
          const activeThread = activeContact
            ? portalMessages.filter(
                (m) => m.senderUid === activeContact.uid || m.recipientUid === activeContact.uid
              )
            : [];

          return (
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 grid md:grid-cols-3 min-h-[460px] overflow-hidden">
              <div className="border-e border-stone-200 dark:border-stone-800 p-3 space-y-2 max-h-[520px] overflow-y-auto">
                <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  Teachers & Support ({contacts.length})
                </div>
                {contacts.map((c) => {
                  const threadMsgs = portalMessages.filter(
                    (m) => m.senderUid === c.uid || m.recipientUid === c.uid
                  );
                  const lastMsg = threadMsgs[threadMsgs.length - 1];
                  const isActive = activeContact?.uid === c.uid;
                  return (
                    <button
                      key={c.uid}
                      onClick={() => setSelectedPeerUid(c.uid)}
                      className={`w-full text-start p-3 rounded-xl text-xs transition ${
                        isActive
                          ? 'bg-brand-50 dark:bg-brand-900/50 border border-brand-200 dark:border-brand-700'
                          : 'hover:bg-stone-50 dark:hover:bg-stone-800 border border-transparent'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold truncate">{c.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-100 dark:bg-stone-800 text-stone-500 shrink-0">
                          {c.uid === (adminCloudUid || 'ADMIN') ? 'Admin' : 'Scholar'}
                        </span>
                      </div>
                      <div className="text-stone-500 truncate mt-0.5">
                        {lastMsg ? lastMsg.text : c.cloudReady ? 'Start conversation' : 'Waiting first sign-in'}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="md:col-span-2 flex flex-col justify-between p-4">
                {activeContact ? (
                  <>
                    <div className="pb-3 mb-3 border-b border-stone-100 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm">{activeContact.name}</div>
                        <div className="text-[11px] text-stone-500">{activeContact.roleLabel}</div>
                      </div>
                      {!activeContact.cloudReady && (
                        <Badge variant="gold">Reaches inbox when recipient signs in</Badge>
                      )}
                    </div>
                    <div className="space-y-2.5 overflow-y-auto flex-1 max-h-80 pe-1">
                      {activeThread.length === 0 ? (
                        <div className="text-center py-12 text-xs text-stone-500">
                          No messages with {activeContact.name} yet. Send your question below.
                        </div>
                      ) : (
                        activeThread.map((m) => {
                          const isMine = m.senderUid !== activeContact.uid;
                          return (
                            <div
                              key={m.id}
                              className={`max-w-xs sm:max-w-sm p-3 rounded-2xl text-xs space-y-1 ${
                                isMine ? 'ms-auto bg-brand-700 text-white' : 'bg-stone-100 dark:bg-stone-800'
                              }`}
                            >
                              <div className={`flex items-center justify-between gap-3 text-[10px] ${isMine ? 'text-white/75' : 'text-stone-500'}`}>
                                <span className="font-semibold">{isMine ? 'You' : m.senderName}</span>
                                <span>{m.timeLabel}</span>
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
                        const clean = msgText.trim();
                        if (!clean || sendingMsg) return;
                        setSendingMsg(true);
                        const ok = await sendPortalMessage({
                          recipientUid: activeContact.uid,
                          recipientName: activeContact.name,
                          text: clean,
                        });
                        setSendingMsg(false);
                        if (ok) {
                          setMsgText('');
                        } else {
                          addToast('Sign in with your Academy Cloud ID to deliver messages live.');
                        }
                      }}
                      className="flex gap-2 pt-3 mt-3 border-t border-stone-100 dark:border-stone-800"
                    >
                      <input
                        aria-label="Message"
                        placeholder={`Message ${activeContact.name}...`}
                        value={msgText}
                        onChange={(e) => setMsgText(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs"
                      />
                      <Btn size="sm" type="submit" disabled={sendingMsg}>
                        <Send className="w-3.5 h-3.5" />
                        Send
                      </Btn>
                    </form>
                  </>
                ) : (
                  <div className="text-xs text-stone-500 p-6">Select a scholar or academy support to message.</div>
                )}
              </div>
            </div>
          );
        })()}

        {tab === 'settings' && (
          <div className="space-y-6 max-w-3xl">
            <div className="bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-brand-700 dark:text-brand-300" />
                  <h2 className="text-lg font-extrabold">ID & Password Security</h2>
                </div>
                {myAccount && (
                  <Badge variant="camel">
                    <span className="font-mono">{myAccount.academyId}</span>
                  </Badge>
                )}
              </div>

              {myAccount && (
                <div className="grid sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800">
                  <div>
                    <div className="text-stone-500">Username</div>
                    <div className="font-mono font-bold mt-0.5">@{myAccount.username}</div>
                  </div>
                  <div>
                    <div className="text-stone-500">Virtual Email</div>
                    <div className="font-bold mt-0.5 truncate">{myAccount.virtualEmail || 'Not assigned'}</div>
                  </div>
                  <div>
                    <div className="text-stone-500">Session Timeout / Last Login</div>
                    <div className="font-bold mt-0.5">
                      {identityConfig.sessionTimeoutMinutes} mins · {myAccount.lastLoginAt ? new Date(myAccount.lastLoginAt).toLocaleDateString() : 'Active'}
                    </div>
                  </div>
                </div>
              )}

              {isAdminViewer && currentUser?.profileId !== me.id ? (
                <div className="p-3 rounded-xl bg-brand-50 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800 text-stone-600 dark:text-stone-300">
                  Viewing as Academy Administrator. Reset or suspend this student's credentials from Admin Panel → Users & IDs.
                </div>
              ) : myAccount ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (pwForm.newPw !== pwForm.confirmPw) {
                      addToast('New password and confirmation do not match');
                      return;
                    }
                    const res = await changeOwnPassword(myAccount.id, pwForm.currentPw, pwForm.newPw);
                    addToast(res.ok ? 'Password updated securely' : res.error || 'Could not update password');
                    if (res.ok) {
                      setPwForm({ currentPw: '', newPw: '', confirmPw: '' });
                    }
                  }}
                  className="space-y-3"
                >
                  <div className="grid sm:grid-cols-3 gap-3">
                    <div>
                      <label className="font-bold block mb-1">Current Password</label>
                      <div className="relative">
                        <input
                          required
                          type={showCurrentPw ? 'text' : 'password'}
                          value={pwForm.currentPw}
                          onChange={(e) => setPwForm((p) => ({ ...p, currentPw: e.target.value }))}
                          className="w-full pe-9 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPw((v) => !v)}
                          aria-label="Toggle current password"
                          className="absolute end-2.5 top-2.5 text-stone-400 hover:text-stone-700"
                        >
                          {showCurrentPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="font-bold block mb-1">New Password (min {identityConfig.minPasswordLength} chars)</label>
                      <div className="relative">
                        <input
                          required
                          type={showNewPw ? 'text' : 'password'}
                          value={pwForm.newPw}
                          onChange={(e) => setPwForm((p) => ({ ...p, newPw: e.target.value }))}
                          className="w-full pe-9 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPw((v) => !v)}
                          aria-label="Toggle new password"
                          className="absolute end-2.5 top-2.5 text-stone-400 hover:text-stone-700"
                        >
                          {showNewPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="font-bold block mb-1">Confirm New Password</label>
                      <input
                        required
                        type={showNewPw ? 'text' : 'password'}
                        value={pwForm.confirmPw}
                        onChange={(e) => setPwForm((p) => ({ ...p, confirmPw: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                      />
                    </div>
                  </div>
                  {pwForm.newPw && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-stone-500">
                        <span>Password Strength</span>
                        <span className="font-bold">{pwStrength.label}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-stone-200 dark:bg-stone-700 overflow-hidden">
                        <div className={`h-full transition-all ${pwBarClass}`} style={{ width: `${(pwStrength.score / 4) * 100}%` }} />
                      </div>
                    </div>
                  )}
                  <Btn type="submit" size="sm">
                    <Lock className="w-3.5 h-3.5" />
                    Update My Password
                  </Btn>
                </form>
              ) : null}
            </div>

            <div className="bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-5 text-xs">
              <h2 className="text-xl font-extrabold">Student Display & Portal Preferences</h2>
              <div className="flex items-center justify-between p-3 rounded-xl bg-stone-50 dark:bg-stone-800">
                <span className="font-semibold">Display Mode (Light / Dark)</span>
                <div className="flex gap-2">
                  <Btn size="sm" variant={theme === 'light' ? 'primary' : 'outline'} onClick={() => setTheme('light')}>
                    Light
                  </Btn>
                  <Btn size="sm" variant={theme === 'dark' ? 'primary' : 'outline'} onClick={() => setTheme('dark')}>
                    Dark
                  </Btn>
                </div>
              </div>
              <ThemeColorPicker />
              <div className="space-y-2">
                {['Send lecture reminders 15 mins before session', 'Notify when graded assignment feedback is posted'].map((l) => (
                  <label key={l} className="flex justify-between p-3 rounded-xl bg-stone-50 dark:bg-stone-800">
                    <span>{l}</span>
                    <input type="checkbox" defaultChecked className="accent-brand-700" />
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
