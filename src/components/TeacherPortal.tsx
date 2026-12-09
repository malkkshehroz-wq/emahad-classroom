import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Paperclip,
  Phone,
  Plus,
  Radio,
  Send,
  Settings,
  ShieldCheck,
  Square,
  UserCircle,
  Users,
  Video,
} from 'lucide-react';
import { evaluatePasswordStrength, isAdminTierRole } from '../authData';
import { useApp } from '../context/AppContext';
import { ACCESS_MODULE_LABELS } from '../data';
import { resolveAssetUrl } from '../lib/assetUrl';
import { auth } from '../lib/firebase';
import { LiveClass, RoleModuleAccess, Student, Teacher } from '../types';
import { Badge, Btn, Modal, StatCard, ThemeColorPicker } from './UI';

export const TeacherPortal: React.FC = () => {
  const {
    currentUser,
    getEffectiveAccess,
    teachers,
    setTeachers,
    courses,
    classes,
    students,
    assignments,
    setAssignments,
    portalMessages,
    sendPortalMessage,
    adminCloudUid,
    addToast,
    setPortal,
    setActiveClassId,
    setClassroomReturnPortal,
    startLiveClassSession,
    endLiveClassSession,
    accounts,
    changeOwnPassword,
    identityConfig,
  } = useApp();

  const fbUid = auth.currentUser?.uid || null;
  const isAdminViewer = isAdminTierRole(currentUser?.role);
  const matchedTeacher =
    teachers.find((x) => x.id === currentUser?.profileId || (fbUid && x.firebaseUid === fbUid)) ||
    (isAdminViewer ? teachers[0] : null) ||
    null;
  const me: Teacher = matchedTeacher || {
    id: '',
    name: currentUser?.name || 'Faculty Scholar',
    email: currentUser?.email || '',
    phone: '',
    country: '',
    city: '',
    initials: (currentUser?.name || 'FS').slice(0, 2).toUpperCase(),
    color: 'bg-brand-700',
    title: 'Academy Lecturer',
    bio: '',
    academic: [],
    islamic: [],
    exp: 0,
    specs: [],
    langs: [],
    subjects: [],
    rating: 5,
    reviews: 0,
    rate: 0,
    students: 0,
    classes: 0,
    status: 'Approved',
    verified: true,
    avail: [],
    tz: 'UTC',
    earned: 0,
    pending: 0,
  };
  const myAccount = matchedTeacher
    ? accounts.find((a) => a.profileId === me.id && a.role === 'teacher')
    : undefined;
  const effectiveAccess = getEffectiveAccess('teacher', me.id);
  const allowed = (k: keyof RoleModuleAccess) => isAdminViewer || effectiveAccess[k];
  const [duplicateSessionPrompt, setDuplicateSessionPrompt] = useState<{ courseId: string; courseTitle: string; existingSession: LiveClass } | null>(null);
  const [selectedStartCourseId, setSelectedStartCourseId] = useState<string>('');

  const [tab, setTab] = useState('overview');
  const [selectedPeerUid, setSelectedPeerUid] = useState<string>('');
  const [msgText, setMsgText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [materials, setMaterials] = useState<{ id: string; name: string; size: string; type: string; url: string }[]>([]);
  const materialInputRef = React.useRef<HTMLInputElement | null>(null);
  const materialUrlsRef = React.useRef<string[]>([]);
  materialUrlsRef.current = materials.map((m) => m.url).filter((u) => u.startsWith('blob:'));
  useEffect(() => {
    return () => {
      materialUrlsRef.current.forEach((url) => {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // ignore
        }
      });
    };
  }, []);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [gradeDrafts, setGradeDrafts] = useState<Record<string, { score: string; feedback: string }>>({});
  const [profileForm, setProfileForm] = useState({ name: me.name, tz: me.tz, city: me.city, country: me.country, bio: me.bio });
  const [pwForm, setPwForm] = useState({ currentPw: '', newPw: '', confirmPw: '' });
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const pwStrength = evaluatePasswordStrength(pwForm.newPw, identityConfig.minPasswordLength);
  const pwBarClass =
    pwStrength.score <= 1 ? 'bg-[#C8C1B4]' : pwStrength.score === 2 ? 'bg-[#DFC387]' : pwStrength.score === 3 ? 'bg-[#BC984E]' : 'bg-brand-600';

  const myCourses = courses.filter(
    (c) => c.teacherId === me.id || (c.books || []).some((b) => b.teacherId === me.id)
  );
  const myCourseIds = myCourses.map((c) => c.id);
  const myAssignedBooksCount = myCourses.reduce(
    (acc, c) => acc + (c.books || []).filter((b) => b.teacherId === me.id).length,
    0
  );
  const myStudents = students.filter(
    (s) => s.courses.some((cid) => myCourseIds.includes(cid)) || (s.assignedTeacherIds || []).includes(me.id)
  );
  const myClasses = classes.filter((cl) => cl.teacherId === me.id || myCourseIds.includes(cl.courseId));
  const myAssignments = assignments.filter(
    (a) =>
      a.teacherId === me.id ||
      a.teacher === me.name ||
      myCourses.some(
        (c) =>
          c.title.toLowerCase().includes(a.course.toLowerCase()) ||
          a.course.toLowerCase().includes(c.title.toLowerCase())
      )
  );

  useEffect(() => {
    setProfileForm({ name: me.name, tz: me.tz, city: me.city, country: me.country, bio: me.bio });
  }, [me.id, me.name, me.tz, me.city, me.country, me.bio]);

  const allNav: { key: string; label: string; icon: React.ReactNode; perm?: keyof RoleModuleAccess }[] = [
    { key: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
    { key: 'profile', label: 'My Profile', icon: <UserCircle className="w-4 h-4 shrink-0" /> },
    { key: 'courses', label: 'My Courses', icon: <BookOpen className="w-4 h-4 shrink-0" />, perm: 'courses' },
    { key: 'students', label: 'My Students', icon: <GraduationCap className="w-4 h-4 shrink-0" />, perm: 'students' },
    { key: 'assignments', label: `Assignments (${myAssignments.length})`, icon: <ClipboardCheck className="w-4 h-4 shrink-0" />, perm: 'assignments' },
    { key: 'classes', label: 'Classes', icon: <Video className="w-4 h-4 shrink-0" />, perm: 'classroom' },
    { key: 'calendar', label: 'Calendar', icon: <Calendar className="w-4 h-4 shrink-0" />, perm: 'calendar' },
    { key: 'messages', label: 'Messages', icon: <MessageSquare className="w-4 h-4 shrink-0" />, perm: 'messages' },
    { key: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4 shrink-0" /> },
  ];

  const nav = allNav.filter((item) => !item.perm || allowed(item.perm));

  useEffect(() => {
    if (!nav.some((n) => n.key === tab)) {
      setTab('overview');
    }
  }, [nav, tab]);

  const openTeacherRoom = (classId: string) => {
    if (!allowed('classroom')) {
      addToast('Classroom access is restricted by Admin');
      return;
    }
    setActiveClassId(classId);
    setClassroomReturnPortal('teacher');
    setPortal('classroom');
  };

  const handleStartLiveForCourse = (courseId: string, courseTitle: string, bookTitle?: string) => {
    if (!allowed('classroom')) {
      addToast('Classroom access is restricted by Admin');
      return;
    }
    const res = startLiveClassSession(courseId, me.id, bookTitle, false);
    if (!res.ok && res.existingSession) {
      setDuplicateSessionPrompt({
        courseId,
        courseTitle,
        existingSession: res.existingSession,
      });
    } else if (!res.ok && res.error) {
      addToast(res.error);
    }
  };

  const selectedStartCourse = myCourses.find((c) => c.id === selectedStartCourseId) || myCourses[0] || null;
  const activeLiveForSelectedStart = selectedStartCourse
    ? classes.find((cl) => cl.courseId === selectedStartCourse.id && cl.status === 'Live')
    : undefined;

  if (!matchedTeacher) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-[#33312E] border border-[#C3C6BF] dark:border-[#4D4A45] rounded-2xl p-6 text-center space-y-3">
          <GraduationCap className="w-8 h-8 text-brand-600 mx-auto" />
          <h2 className="text-lg font-bold">Teacher Profile Pending Assignment</h2>
          <p className="text-xs text-[#66625C] dark:text-[#C3C6BF]">
            Your instructor profile is being synced or has not been assigned by the Academy Admin yet.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-64px)]">
      <aside className="w-60 bg-brand-shell text-[#ECE6D9] hidden md:flex flex-col p-3 space-y-1 shrink-0 border-e border-white/10">
        <div className="p-3.5 mb-2 rounded-2xl bg-white/10 border border-white/10">
          <div className="flex items-center gap-2.5">
            {me.photoUrl ? (
              <img src={resolveAssetUrl(me.photoUrl)} alt={me.name} className="w-10 h-10 rounded-xl object-cover border border-white/15 shrink-0" />
            ) : (
              <div className={`w-10 h-10 rounded-xl ${me.color} text-white font-bold text-xs flex items-center justify-center shrink-0`}>
                {me.initials}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-[10px] tracking-wider uppercase text-[#DFC387] font-bold">Teacher Portal</div>
              <div className="font-bold text-sm truncate text-white">{me.name}</div>
            </div>
          </div>
          <div className="text-[11px] text-[#ECE6D9]/75 mt-1.5 truncate">{me.title}</div>
          {myAccount && (
            <div className="mt-2.5 pt-2 border-t border-white/15 flex flex-wrap items-center gap-1.5 text-[10px]">
              <span className="px-2 py-0.5 rounded-md bg-white/15 font-mono font-semibold text-[#DFC387]">
                {myAccount.academyId}
              </span>
              <span className="text-[#ECE6D9]/75 truncate">@{myAccount.username}</span>
            </div>
          )}
          <div className="text-[11px] text-[#ECE6D9]/75 mt-1.5">
            {myCourses.length} Courses · {myAssignedBooksCount} Books · {myStudents.length} Students
          </div>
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

        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#33312E] border border-[#C3C6BF] dark:border-[#4D4A45] p-6 rounded-2xl flex flex-wrap justify-between items-center gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-600 dark:text-[#DFC387]">
                  Faculty Workspace
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-[#33312E] dark:text-[#ECE6D9] mt-0.5">
                  As-salamu alaykum, {me.name}
                </h1>
                <p className="text-xs text-[#66625C] dark:text-[#C3C6BF] mt-1">
                  {me.city}, {me.country} · {me.subjects.join(' · ')}
                </p>
              </div>
              {allowed('classroom') ? (
                selectedStartCourse ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {myCourses.length > 1 && (
                      <select
                        aria-label="Select course to start live class"
                        value={selectedStartCourse.id}
                        onChange={(e) => setSelectedStartCourseId(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-[#C3C6BF] dark:border-[#4D4A45] bg-[#F7F4ED] dark:bg-[#2B2926] text-xs font-semibold outline-none max-w-[220px]"
                      >
                        {myCourses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                    )}
                    {activeLiveForSelectedStart ? (
                      <>
                        <Btn variant="primary" size="lg" onClick={() => openTeacherRoom(activeLiveForSelectedStart.id)}>
                          <Radio className="w-4 h-4" strokeWidth={1.75} />
                          <span>ENTER LIVE CLASS</span>
                        </Btn>
                        <Btn variant="danger" size="sm" onClick={() => endLiveClassSession(activeLiveForSelectedStart.id)}>
                          <Square className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>END</span>
                        </Btn>
                      </>
                    ) : (
                      <Btn
                        variant="primary"
                        size="lg"
                        onClick={() => handleStartLiveForCourse(selectedStartCourse.id, selectedStartCourse.title)}
                      >
                        <Radio className="w-4 h-4" strokeWidth={1.75} />
                        <span>START LIVE CLASS</span>
                      </Btn>
                    )}
                  </div>
                ) : (
                  <Btn variant="primary" size="lg" onClick={() => setTab('courses')}>
                    <span>View My Courses</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                  </Btn>
                )
              ) : (
                <Badge variant="neutral">
                  <Lock className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Classroom Restricted by Admin
                </Badge>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatCard label="My Enrolled Students" value={myStudents.length} delta={`Across ${myCourses.length} active courses`} icon={<GraduationCap className="w-5 h-5" />} />
              <StatCard
                label="Courses & Books Taught"
                value={`${myCourses.length} / ${myAssignedBooksCount}`}
                delta="Courses & books assigned"
                icon={<BookOpen className="w-5 h-5" />}
              />
              <StatCard
                label="Student Assignments"
                value={myAssignments.filter((a) => a.status === 'Submitted').length}
                delta={`${myAssignments.length} total submissions · ${myClasses.length} classes`}
                icon={<ClipboardCheck className="w-5 h-5" />}
                accent="gold"
              />
            </div>
            {allowed('classroom') && (
              <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-sm">Internal Live Classrooms & Schedule ({myClasses.length})</h3>
                  <span className="text-[11px] text-stone-500">Private internal rooms only · Recording disabled</span>
                </div>
                {myClasses.length === 0 ? (
                  <p className="text-xs text-stone-500">No live or scheduled classes assigned yet.</p>
                ) : (
                  myClasses.map((cl) => (
                    <div key={cl.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-stone-50 dark:bg-stone-800 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold">{cl.title}</span>
                          <Badge variant={cl.status === 'Live' ? 'red' : cl.status === 'Upcoming' ? 'gold' : 'neutral'}>{cl.status}</Badge>
                        </div>
                        <div className="text-stone-500">
                          {cl.course} {cl.bookTitle ? `· Book: ${cl.bookTitle}` : ''} · {cl.date} {cl.time} · {cl.type}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {cl.status === 'Live' ? (
                          <>
                            <Btn size="sm" variant="primary" onClick={() => openTeacherRoom(cl.id)}>
                              <Radio className="w-3.5 h-3.5" />
                              JOIN ACTIVE CLASS
                            </Btn>
                            <Btn size="sm" variant="danger" onClick={() => endLiveClassSession(cl.id)}>
                              <Square className="w-3 h-3" />
                              END CLASS
                            </Btn>
                          </>
                        ) : (
                          <Btn size="sm" variant="gold" onClick={() => handleStartLiveForCourse(cl.courseId, cl.course, cl.bookTitle)}>
                            <Radio className="w-3.5 h-3.5" />
                            START LIVE CLASS
                          </Btn>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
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
                setTeachers((prev) =>
                  prev.map((x) =>
                    x.id === me.id
                      ? { ...x, name: profileForm.name, tz: profileForm.tz, city: profileForm.city, country: profileForm.country, bio: profileForm.bio }
                      : x
                  )
                );
                addToast('Scholar profile updated');
              }}
              className="lg:col-span-2 bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-4 text-xs"
            >
              <div className="flex items-center gap-4">
                {me.photoUrl ? (
                  <img src={resolveAssetUrl(me.photoUrl)} alt={me.name} className="w-16 h-16 rounded-2xl object-cover border border-stone-200 dark:border-stone-700 shrink-0" />
                ) : (
                  <div className={`w-16 h-16 rounded-2xl ${me.color} text-white font-bold text-xl flex items-center justify-center shrink-0`}>
                    {me.initials}
                  </div>
                )}
                <div>
                  <h2 className="text-xl font-extrabold">{me.name}</h2>
                  <p className="text-brand-600 dark:text-brand-300 font-semibold">{me.title}</p>
                  {myAccount ? (
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <Badge variant="camel">
                        <span className="font-mono">{myAccount.academyId}</span>
                      </Badge>
                      <span className="text-[11px] text-stone-500 font-mono">@{myAccount.username}</span>
                      {myAccount.virtualEmail && (
                        <span className="text-[11px] text-stone-500">{myAccount.virtualEmail} (Identity address)</span>
                      )}
                    </div>
                  ) : (
                    <p className="text-stone-500">{me.email || 'No personal email required'}</p>
                  )}
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-bold">Full Name</label>
                  <input
                    disabled={!allowed('profileEdit')}
                    value={profileForm.name}
                    onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="font-bold">Time Zone</label>
                  <input
                    disabled={!allowed('profileEdit')}
                    value={profileForm.tz}
                    onChange={(e) => setProfileForm((p) => ({ ...p, tz: e.target.value }))}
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
              <div>
                <label className="font-bold">Biography</label>
                <textarea
                  disabled={!allowed('profileEdit')}
                  rows={3}
                  value={profileForm.bio}
                  onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 disabled:opacity-60"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {me.islamic.map((q) => (
                  <Badge key={q} variant="gold">
                    {q}
                  </Badge>
                ))}
              </div>
              {allowed('profileEdit') ? (
                <Btn type="submit">Save Profile Changes</Btn>
              ) : (
                <Badge variant="neutral">Profile editing locked by Administrator</Badge>
              )}
            </form>

            <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3 text-xs h-fit">
              <div className="flex items-center gap-2 font-bold text-sm text-brand-700 dark:text-brand-300">
                <ShieldCheck className="w-4 h-4" />
                <span>My Assigned Access Rights</span>
              </div>
              <p className="text-stone-500">Modules enabled for your account by eMahad Admin:</p>
              <div className="space-y-2">
                {ACCESS_MODULE_LABELS.filter((m) => m.scope !== 'student').map((m) => (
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
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-extrabold">My Assigned Courses & Books ({myCourses.length})</h2>
              <p className="text-xs text-stone-500">
                Courses you lead or books specifically assigned to you by the Seminary Admin.
              </p>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {myCourses.length === 0 ? (
                <div className="md:col-span-2 bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-200 dark:border-stone-800 text-xs text-stone-500">
                  No courses or books have been assigned to you yet. Ask Admin to assign a course or book.
                </div>
              ) : (
                myCourses.map((c) => {
                  const myBooksInCourse = (c.books || []).filter((b) => b.teacherId === me.id);
                  const courseStudents = students.filter((s) => s.courses.includes(c.id));
                  const activeLiveForCourse = classes.find((cl) => cl.courseId === c.id && cl.status === 'Live');
                  return (
                    <div key={c.id} className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
                      <div className="flex flex-wrap justify-between items-start gap-2">
                        <div>
                          <div className="flex flex-wrap gap-1.5 mb-1.5">
                            <Badge variant="camel">{c.category}</Badge>
                            {c.teacherId === me.id && <Badge variant="gold">Lead Instructor</Badge>}
                            {activeLiveForCourse && (
                              <Badge variant="red">
                                <Radio className="w-3 h-3" />
                                LIVE NOW
                              </Badge>
                            )}
                          </div>
                          <div className="font-bold text-base">{c.title}</div>
                        </div>
                      </div>
                      <div className="text-xs text-stone-500 flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-brand-600" />
                          {courseStudents.length} Enrolled Students notified automatically on class start
                        </span>
                        <span>· {c.schedule}</span>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                          Books in This Course ({(c.books || []).length})
                        </div>
                        {(c.books || []).map((bk) => {
                          const isMine = bk.teacherId === me.id;
                          return (
                            <div
                              key={bk.id}
                              className={`p-2.5 rounded-xl text-xs border flex flex-wrap items-center justify-between gap-2 ${
                                isMine
                                  ? 'bg-brand-50 dark:bg-brand-900/40 border-brand-300 dark:border-brand-700'
                                  : 'bg-stone-50 dark:bg-stone-800/60 border-stone-200 dark:border-stone-800'
                              }`}
                            >
                              <div>
                                <div className="font-bold">{bk.title}</div>
                                <div className="text-[11px] text-stone-500">
                                  {isMine ? 'Assigned to You' : `Taught by: ${bk.teacherName}`} {bk.schedule ? `· ${bk.schedule}` : ''}
                                </div>
                              </div>
                              {isMine && <Badge variant="camel">Your Book</Badge>}
                            </div>
                          );
                        })}
                        {myBooksInCourse.length === 0 && (
                          <div className="text-[11px] text-stone-500">You coordinate this course overall.</div>
                        )}
                      </div>

                      {allowed('classroom') && (
                        <div className="pt-2 border-t border-stone-100 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] text-stone-500">Internal eMahad Classroom · No External Links</span>
                          {activeLiveForCourse ? (
                            <div className="flex flex-wrap gap-2">
                              <Btn size="sm" variant="primary" onClick={() => openTeacherRoom(activeLiveForCourse.id)}>
                                <Radio className="w-3.5 h-3.5" />
                                JOIN ACTIVE CLASS
                              </Btn>
                              <Btn size="sm" variant="danger" onClick={() => endLiveClassSession(activeLiveForCourse.id)}>
                                <Square className="w-3 h-3" />
                                END CLASS
                              </Btn>
                            </div>
                          ) : (
                            <Btn
                              size="sm"
                              variant="gold"
                              onClick={() => handleStartLiveForCourse(c.id, c.title, myBooksInCourse[0]?.title)}
                            >
                              <Radio className="w-3.5 h-3.5" />
                              START LIVE CLASS
                            </Btn>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
            <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div>
                  <h3 className="font-bold text-sm">Course Books & Lesson Files</h3>
                  <p className="text-[11px] text-stone-500">Choose PDFs, images, or slides from your gallery or computer.</p>
                </div>
                <input
                  ref={materialInputRef}
                  type="file"
                  multiple
                  accept="image/*,.pdf,.ppt,.pptx,.doc,.docx,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    if (files.length === 0) return;
                    const added = files.map((file, idx) => ({
                      id: `mat-${Date.now()}-${idx}`,
                      name: file.name,
                      size: file.size >= 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`,
                      type: file.type.includes('pdf') ? 'PDF' : file.type.startsWith('image/') ? 'Image' : 'Document',
                      url: URL.createObjectURL(file),
                    }));
                    setMaterials((prev) => [...prev, ...added]);
                    addToast(`Added ${added.length} file(s) from device`);
                    e.target.value = '';
                  }}
                />
                <Btn size="sm" onClick={() => materialInputRef.current?.click()}>
                  <Plus className="w-3.5 h-3.5" />
                  Choose from Gallery / Computer
                </Btn>
              </div>
              {materials.length === 0 ? (
                <div className="p-4 rounded-xl bg-stone-50 dark:bg-stone-800/70 border border-dashed border-stone-300 dark:border-stone-700 text-xs text-stone-500 text-center">
                  No files selected yet. Upload books or slides from your gallery or computer when preparing a lesson.
                </div>
              ) : (
                materials.map((m) => (
                  <div key={m.id} className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 text-xs flex justify-between items-center gap-2">
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 text-brand-700 dark:text-brand-300 shrink-0" />
                      <span className="truncate font-medium">{m.name}</span>
                      <span className="text-[10px] text-stone-500 shrink-0">({m.type} · {m.size})</span>
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={m.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-brand-700 dark:text-brand-300 font-semibold hover:underline"
                      >
                        Open
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          URL.revokeObjectURL(m.url);
                          setMaterials((prev) => prev.filter((x) => x.id !== m.id));
                        }}
                        className="text-[#B83B3E] hover:underline font-semibold"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'students' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-extrabold">My Students ({myStudents.length})</h2>
              <p className="text-xs text-stone-500">
                Students enrolled in the courses and books you teach. Click "View Profile" to inspect any student's full dossier.
              </p>
            </div>
            {myStudents.length === 0 ? (
              <div className="bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-200 dark:border-stone-800 text-xs text-stone-500">
                No students are currently enrolled in your assigned courses.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {myStudents.map((s) => {
                  const sharedCourses = myCourses.filter((c) => s.courses.includes(c.id));
                  const booksWithMe = sharedCourses.flatMap((c) =>
                    (c.books || []).filter((b) => b.teacherId === me.id).map((b) => b.title)
                  );
                  const isDirectAssigned = (s.assignedTeacherIds || []).includes(me.id);
                  return (
                    <div key={s.id} className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3 text-xs flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl ${s.color} text-white font-bold flex items-center justify-center shrink-0`}>
                            {s.initials}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-sm truncate">{s.name}</div>
                            <div className="text-[11px] text-stone-500 truncate">
                              {s.city}, {s.country} · {s.guardian}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <Badge variant={s.status === 'Active' ? 'camel' : 'red'}>{s.status}</Badge>
                          <Badge variant="neutral">{sharedCourses.length} Course(s)</Badge>
                          {isDirectAssigned && <Badge variant="gold">Admin Assigned</Badge>}
                        </div>
                        <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 space-y-1">
                          <div className="font-bold text-[11px] text-brand-700 dark:text-brand-300">Studying With You:</div>
                          <div className="text-[11px] text-stone-600 dark:text-stone-300">
                            {sharedCourses.length > 0
                              ? sharedCourses.map((c) => c.title).join(', ')
                              : 'Assigned directly to your mentorship by Admin'}
                          </div>
                          {booksWithMe.length > 0 && (
                            <div className="text-[11px] text-stone-500">
                              Books: {booksWithMe.join(', ')}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2 pt-1">
                        <Btn size="sm" variant="primary" className="flex-1" onClick={() => setSelectedStudent(s)}>
                          View Profile
                        </Btn>
                        <Btn
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedPeerUid(s.firebaseUid || s.id);
                            setTab('messages');
                          }}
                        >
                          Message
                        </Btn>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Full Student Profile Modal for Teacher */}
            <Modal open={!!selectedStudent} onClose={() => setSelectedStudent(null)} title={`Student Profile — ${selectedStudent?.name || ''}`} maxWidth="max-w-2xl">
              {selectedStudent && (() => {
                const sharedCourses = courses.filter(
                  (c) => selectedStudent.courses.includes(c.id) && myCourseIds.includes(c.id)
                );
                const otherEnrolledCourses = courses.filter(
                  (c) => selectedStudent.courses.includes(c.id) && !myCourseIds.includes(c.id)
                );
                return (
                  <div className="space-y-4 text-xs">
                    <div className="flex items-center gap-4 p-4 rounded-2xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800">
                      <div className={`w-14 h-14 rounded-2xl ${selectedStudent.color} text-white font-bold text-lg flex items-center justify-center shrink-0`}>
                        {selectedStudent.initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-lg font-extrabold">{selectedStudent.name}</h3>
                        <div className="text-stone-500 flex flex-wrap gap-3 mt-0.5">
                          <span className="inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{selectedStudent.email}</span>
                          <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{selectedStudent.phone}</span>
                          <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{selectedStudent.city}, {selectedStudent.country}</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <Badge variant={selectedStudent.status === 'Active' ? 'camel' : 'red'}>{selectedStudent.status}</Badge>
                        {(selectedStudent.assignedTeacherIds || []).includes(me.id) && (
                          <Badge variant="gold">Direct Mentorship</Badge>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="p-3 rounded-xl bg-[#F5F2EB] dark:bg-[#3D3A36]">
                        <div className="text-[#66625C] dark:text-[#C3C6BF]">Courses With You</div>
                        <div className="font-bold text-sm mt-0.5 text-[#33312E] dark:text-[#ECE6D9]">{sharedCourses.length} Active</div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#F5F2EB] dark:bg-[#3D3A36]">
                        <div className="text-[#66625C] dark:text-[#C3C6BF]">Cohort / Guardian</div>
                        <div className="font-bold mt-0.5 text-[#33312E] dark:text-[#ECE6D9]">{selectedStudent.guardian}</div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#F5F2EB] dark:bg-[#3D3A36]">
                        <div className="text-[#66625C] dark:text-[#C3C6BF]">Language & Joined</div>
                        <div className="font-bold mt-0.5 uppercase text-[#33312E] dark:text-[#ECE6D9]">{selectedStudent.lang} · {selectedStudent.joined}</div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="font-bold text-sm text-brand-700 dark:text-brand-300">
                        Courses & Books Studying With You ({sharedCourses.length})
                      </div>
                      {sharedCourses.length === 0 ? (
                        <div className="p-3 rounded-xl border border-brand-200 dark:border-brand-800 bg-white dark:bg-stone-900 text-stone-500">
                          Directly assigned to your faculty supervision by Admin.
                        </div>
                      ) : (
                        sharedCourses.map((c) => (
                          <div key={c.id} className="p-3 rounded-xl border border-brand-200 dark:border-brand-800 bg-white dark:bg-stone-900 space-y-1.5">
                            <div className="font-bold">{c.title}</div>
                            <div className="flex flex-wrap gap-1.5">
                              {(c.books || [])
                                .filter((b) => b.teacherId === me.id)
                                .map((b) => (
                                  <Badge key={b.id} variant="camel">
                                    Book: {b.title}
                                  </Badge>
                                ))}
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {otherEnrolledCourses.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="font-bold text-stone-500">Other Academy Courses Enrolled ({otherEnrolledCourses.length})</div>
                        <div className="flex flex-wrap gap-1.5">
                          {otherEnrolledCourses.map((c) => (
                            <Badge key={c.id} variant="neutral">{c.title}</Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end gap-2 pt-2">
                      <Btn size="sm" variant="outline" onClick={() => addToast(`Academic note saved for ${selectedStudent.name}`)}>
                        Save Academic Note
                      </Btn>
                      <Btn
                        size="sm"
                        onClick={() => {
                          setSelectedPeerUid(selectedStudent.firebaseUid || selectedStudent.id);
                          setSelectedStudent(null);
                          setTab('messages');
                        }}
                      >
                        Message Student
                      </Btn>
                    </div>
                  </div>
                );
              })()}
            </Modal>
          </div>
        )}

        {tab === 'classes' && (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <div>
                <h2 className="text-xl font-extrabold">My Internal Classrooms & Schedule ({myClasses.length})</h2>
                <p className="text-xs text-stone-500">Start or manage live internal classrooms. Lectures are strictly live and never recorded.</p>
              </div>
              {selectedStartCourse && (
                <div className="flex flex-wrap items-center gap-2">
                  {myCourses.length > 1 && (
                    <select
                      aria-label="Course for new class"
                      value={selectedStartCourse.id}
                      onChange={(e) => setSelectedStartCourseId(e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-xs font-semibold outline-none max-w-[200px]"
                    >
                      {myCourses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  )}
                  <Btn
                    size="sm"
                    variant="gold"
                    onClick={() => handleStartLiveForCourse(selectedStartCourse.id, selectedStartCourse.title)}
                  >
                    <Radio className="w-3.5 h-3.5" />
                    START LIVE CLASS
                  </Btn>
                </div>
              )}
            </div>
            <div className="space-y-2">
              {myClasses.length === 0 ? (
                <div className="bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-200 dark:border-stone-800 text-center space-y-3 text-xs text-stone-500">
                  <div>No scheduled or completed class sessions yet.</div>
                  {selectedStartCourse && (
                    <Btn
                      size="sm"
                      variant="primary"
                      onClick={() => handleStartLiveForCourse(selectedStartCourse.id, selectedStartCourse.title)}
                    >
                      <Radio className="w-3.5 h-3.5" />
                      Start Live Class for {selectedStartCourse.title}
                    </Btn>
                  )}
                </div>
              ) : (
                myClasses.map((cl) => (
                  <div
                    key={cl.id}
                    className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800 flex flex-wrap justify-between items-center gap-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-sm">{cl.title}</div>
                      <div className="text-stone-500">
                        {cl.course} {cl.bookTitle ? `· Book: ${cl.bookTitle}` : ''} · {cl.date} {cl.time} · {cl.type}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={cl.status === 'Live' ? 'red' : cl.status === 'Upcoming' ? 'gold' : 'camel'}>{cl.status}</Badge>
                      {cl.status === 'Live' ? (
                        <>
                          <Btn size="sm" onClick={() => openTeacherRoom(cl.id)}>
                            JOIN ACTIVE CLASS
                          </Btn>
                          <Btn size="sm" variant="danger" onClick={() => endLiveClassSession(cl.id)}>
                            END CLASS
                          </Btn>
                        </>
                      ) : (
                        <Btn size="sm" variant="gold" onClick={() => handleStartLiveForCourse(cl.courseId, cl.course, cl.bookTitle)}>
                          <Radio className="w-3.5 h-3.5" />
                          {cl.status === 'Upcoming' ? 'START LIVE CLASS' : 'START NEW CLASS'}
                        </Btn>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'calendar' && (
          <div className="bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-4">
            <h2 className="text-xl font-extrabold">Weekly Teaching Availability & Leave Blocking</h2>
            <div className="grid sm:grid-cols-3 gap-3 text-xs">
              {me.avail.map((a) => (
                <div key={a} className="p-3 rounded-xl bg-brand-50 dark:bg-brand-900/40 border border-brand-200 dark:border-brand-700 font-semibold">
                  {a}
                </div>
              ))}
            </div>
            <Btn size="sm" variant="outline" onClick={() => addToast('Unavailable time block added')}>
              <Plus className="w-3.5 h-3.5" />
              Block Leave / Break Time
            </Btn>
          </div>
        )}

        {tab === 'assignments' && (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div>
                <h2 className="text-xl font-extrabold">Student Assignments & Submissions ({myAssignments.length})</h2>
                <p className="text-xs text-stone-500">
                  Review homework, photos, PDFs, and notes uploaded by your students and post grades directly.
                </p>
              </div>
              <Badge variant="gold">
                {myAssignments.filter((a) => a.status === 'Submitted').length} Awaiting Review
              </Badge>
            </div>

            {myAssignments.length === 0 ? (
              <div className="bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-200 dark:border-stone-800 text-xs text-stone-500">
                No student assignment submissions assigned to you yet.
              </div>
            ) : (
              <div className="space-y-4">
                {myAssignments.map((a) => {
                  const draft = gradeDrafts[a.id] ?? { score: a.score || '', feedback: a.feedback || '' };
                  const isImageAttachment = Boolean(a.fileUrl && a.fileType?.startsWith('image/'));
                  return (
                    <div
                      key={a.id}
                      className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3 text-xs"
                    >
                      <div className="flex flex-wrap justify-between items-start gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-extrabold text-sm">{a.title}</span>
                            <Badge variant={a.status === 'Graded' ? 'camel' : a.status === 'Submitted' ? 'gold' : 'neutral'}>
                              {a.status}
                            </Badge>
                          </div>
                          <div className="text-stone-500">
                            Student: <strong className="text-stone-800 dark:text-stone-200">{a.studentName || 'Enrolled Student'}</strong> · Course: {a.course} ·{' '}
                            {a.submittedAt ? `Submitted: ${a.submittedAt}` : `Due: ${a.due}`}
                          </div>
                          {a.studentNote && (
                            <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 text-stone-700 dark:text-stone-200 mt-1">
                              <strong>Student Note:</strong> {a.studentNote}
                            </div>
                          )}
                        </div>
                        {a.score && (
                          <Badge variant="camel">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Score: {a.score}
                          </Badge>
                        )}
                      </div>

                      {a.fileName && (
                        <div className="p-3 rounded-xl bg-brand-50/60 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            {isImageAttachment && a.fileUrl ? (
                              <img
                                src={a.fileUrl}
                                alt={a.fileName}
                                className="w-16 h-16 rounded-xl object-cover border border-brand-200 dark:border-brand-700 shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-xl bg-brand-100 dark:bg-brand-900 flex items-center justify-center shrink-0">
                                <Paperclip className="w-4 h-4 text-brand-700 dark:text-brand-300" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-bold truncate">{a.fileName}</div>
                              <div className="text-[11px] text-stone-500">{a.fileType || 'Attached Assignment File'}</div>
                            </div>
                          </div>
                          {a.fileUrl ? (
                            <a
                              href={a.fileUrl}
                              download={a.fileName}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 font-bold text-brand-700 dark:text-brand-300 hover:bg-stone-50"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download File
                            </a>
                          ) : (
                            <Badge variant="neutral">Attached: {a.fileName}</Badge>
                          )}
                        </div>
                      )}

                      <div className="grid sm:grid-cols-4 gap-2 pt-1 items-end">
                        <div>
                          <label className="text-[10px] font-bold text-stone-500 block mb-1">Score</label>
                          <input
                            value={draft.score}
                            onChange={(e) =>
                              setGradeDrafts((prev) => ({
                                ...prev,
                                [a.id]: { score: e.target.value, feedback: draft.feedback },
                              }))
                            }
                            className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-[10px] font-bold text-stone-500 block mb-1">Scholar Feedback</label>
                          <input
                            value={draft.feedback}
                            onChange={(e) =>
                              setGradeDrafts((prev) => ({
                                ...prev,
                                [a.id]: { score: draft.score, feedback: e.target.value },
                              }))
                            }
                            className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                          />
                        </div>
                        <Btn
                          size="sm"
                          onClick={() => {
                            if (!draft.score.trim() && !draft.feedback.trim()) {
                              addToast('Enter a score or feedback before saving');
                              return;
                            }
                            setAssignments((prev) =>
                              prev.map((item) =>
                                item.id === a.id
                                  ? {
                                      ...item,
                                      status: 'Graded',
                                      score: draft.score.trim() || item.score || 'Reviewed',
                                      feedback: draft.feedback.trim() || item.feedback || 'Reviewed by scholar',
                                    }
                                  : item
                              )
                            );
                            addToast(`Grade & feedback sent to ${a.studentName || 'student'}`);
                          }}
                        >
                          Save Grade & Feedback
                        </Btn>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'messages' && (() => {
          const contacts = [
            ...myStudents.map((s) => ({
              uid: s.firebaseUid || s.id,
              name: s.name,
              roleLabel: 'Assigned Student',
              cloudReady: Boolean(s.firebaseUid),
            })),
            {
              uid: adminCloudUid || 'ADMIN',
              name: 'eMahad Administration',
              roleLabel: 'Seminary Admin',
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
                  Students & Admin ({contacts.length})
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
                          {c.roleLabel === 'Seminary Admin' ? 'Admin' : 'Student'}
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
                        <Badge variant="gold">Reaches inbox when user activates Cloud ID</Badge>
                      )}
                    </div>
                    <div className="space-y-2.5 overflow-y-auto flex-1 max-h-80 pe-1">
                      {activeThread.length === 0 ? (
                        <div className="text-center py-12 text-xs text-stone-500">
                          No messages with {activeContact.name} yet. Send a message below.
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
                  <div className="text-xs text-stone-500 p-6">Select a student or admin to message.</div>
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
                  Viewing as Academy Administrator. Reset or suspend this teacher's credentials from Admin Panel → Users & IDs.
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
              <h2 className="text-xl font-extrabold">Lecturer Portal Preferences</h2>
              <ThemeColorPicker />
              <div className="space-y-2">
                {['Public Faculty Directory Visibility', 'Lecture Reminders 15 mins before session', 'Auto-Accept Academic Consultation Requests'].map((l) => (
                  <label key={l} className="flex justify-between p-3 rounded-xl bg-stone-50 dark:bg-stone-800">
                    <span>{l}</span>
                    <input type="checkbox" defaultChecked className="accent-brand-700" />
                  </label>
                ))}
              </div>
              <Btn size="sm" onClick={() => addToast('Teacher preferences saved')}>
                Save Settings
              </Btn>
            </div>
          </div>
        )}

        <Modal
          open={!!duplicateSessionPrompt}
          onClose={() => setDuplicateSessionPrompt(null)}
          title="Active Live Classroom Already Running"
        >
          {duplicateSessionPrompt && (
            <div className="space-y-4 text-xs">
              <p className="text-stone-600 dark:text-stone-300">
                A live session is already active for <strong>{duplicateSessionPrompt.courseTitle}</strong> (led by{' '}
                <strong>{duplicateSessionPrompt.existingSession.teacher}</strong>). Duplicate sessions are prevented unless explicitly permitted.
              </p>
              <div className="flex flex-wrap justify-end gap-2">
                <Btn
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const existing = duplicateSessionPrompt.existingSession;
                    setDuplicateSessionPrompt(null);
                    openTeacherRoom(existing.id);
                  }}
                >
                  Join Existing Class
                </Btn>
                <Btn
                  size="sm"
                  variant="gold"
                  onClick={() => {
                    const { courseId } = duplicateSessionPrompt;
                    setDuplicateSessionPrompt(null);
                    startLiveClassSession(courseId, me.id, undefined, true);
                  }}
                >
                  Permit & Start Separate Session
                </Btn>
              </div>
            </div>
          )}
        </Modal>
      </main>
    </div>
  );
};
