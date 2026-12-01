import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Home,
  Image as ImageIcon,
  Lock,
  MessageSquare,
  Paperclip,
  Plus,
  Send,
  Settings,
  ShieldCheck,
  Upload,
  UserCircle,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ACCESS_MODULE_LABELS, INITIAL_CERTIFICATES } from '../data';
import { Assignment, Certificate, RoleModuleAccess } from '../types';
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
    assignments,
    setAssignments,
    chats,
    addToast,
    setPortal,
    setActiveClassId,
    setClassroomReturnPortal,
    toggleEnroll,
    theme,
    setTheme,
  } = useApp();

  const me = students.find((x) => x.id === currentUser?.profileId) || students[0];
  const isAdminViewer = currentUser?.role === 'admin';
  const effectiveAccess = getEffectiveAccess('student', me.id);
  const allowed = (k: keyof RoleModuleAccess) => isAdminViewer || effectiveAccess[k];

  const [tab, setTab] = useState('dashboard');
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizAns, setQuizAns] = useState<number | null>(null);
  const [certModal, setCertModal] = useState<Certificate | null>(null);
  const [chooseCoursesOpen, setChooseCoursesOpen] = useState(false);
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

  const joinStudentClass = (classId: string) => {
    if (!allowed('classroom')) {
      addToast('Classroom access is restricted by Admin');
      return;
    }
    const targetClass = classes.find((cl) => cl.id === classId);
    if (!targetClass || (!isAdminViewer && !me.courses.includes(targetClass.courseId))) {
      addToast('You can only join classrooms for your enrolled courses');
      return;
    }
    setActiveClassId(classId);
    setClassroomReturnPortal('student');
    setPortal('classroom');
  };

  return (
    <div className="flex min-h-[calc(100vh-64px)]">
      <aside className="w-60 bg-brand-shell text-white hidden md:flex flex-col p-3 space-y-1 shrink-0">
        <div className="p-3 mb-2 rounded-2xl bg-white/10">
          <div className="text-xs text-brand-glow font-bold">STUDENT PORTAL</div>
          <div className="font-bold text-sm mt-0.5">{me.name}</div>
          <div className="text-[11px] text-stone-300">
            {me.city}, {me.country}
          </div>
        </div>
        {nav.map((item) => (
          <button
            key={item.key}
            onClick={() => setTab(item.key)}
            className={`w-full flex items-center gap-2.5 text-start px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
              tab === item.key ? 'bg-brand-700 text-white' : 'hover:bg-white/10 text-stone-300'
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
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap ${
                tab === item.key ? 'bg-brand-700 text-white' : 'bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {tab === 'dashboard' && (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-brand-800 to-brand-shell text-white p-6 rounded-3xl flex flex-wrap justify-between items-center gap-4">
              <div>
                <Badge variant="gold">{nextJoinableClass ? `${nextJoinableClass.status} · Enrolled Course` : 'Select Your Course'}</Badge>
                <h1 className="text-2xl font-extrabold mt-2">Welcome back, {me.name}</h1>
                <p className="text-xs text-brand-100 mt-1">
                  {nextJoinableClass
                    ? `Your Classroom: ${nextJoinableClass.title} (${nextJoinableClass.teacher})`
                    : 'Choose your course in My Courses to unlock your dedicated classroom.'}
                </p>
              </div>
              {!allowed('classroom') ? (
                <Badge variant="neutral">
                  <Lock className="w-3.5 h-3.5" />
                  Classroom Restricted by Admin
                </Badge>
              ) : nextJoinableClass ? (
                <Btn variant="gold" size="lg" onClick={() => joinStudentClass(nextJoinableClass.id)}>
                  <span>Join My Classroom Now</span>
                  <ArrowRight className="w-4 h-4" />
                </Btn>
              ) : (
                <Btn variant="gold" size="lg" onClick={() => setTab('courses')}>
                  <span>Choose Your Course</span>
                  <ArrowRight className="w-4 h-4" />
                </Btn>
              )}
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard label="Enrolled Courses" value={`${me.courses.length} Active`} delta={`${myTeachers.length} assigned teachers`} icon={<BookOpen className="w-5 h-5" />} />
              <StatCard label="My Teachers" value={myTeachers.length} delta="Assigned by Academy & Courses" icon={<Users className="w-5 h-5" />} />
              <StatCard label="Attendance Rate" value={`${me.attendance}%`} delta="Top 5% in cohort" icon={<CheckCircle2 className="w-5 h-5" />} />
              <StatCard
                label="Pending Assignments"
                value={allowed('assignments') ? myAssignments.filter((a) => a.status === 'Pending').length : 'Restricted'}
                icon={<ClipboardCheck className="w-5 h-5" />}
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
                          <img src={teacher.photoUrl} alt={teacher.name} className="w-10 h-10 rounded-xl object-cover border border-stone-200 dark:border-stone-700 shrink-0" />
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
                      {isDirectAssigned && (
                        <Badge variant="gold">Assigned Faculty Mentor</Badge>
                      )}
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
                  <p className="text-brand-600 dark:text-brand-300 font-semibold">{me.email}</p>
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
              <p className="text-stone-500">Modules enabled for your account by eMahad Super Admin:</p>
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
                {myCourses.map((c, idx) => {
                  const courseClass =
                    myClasses.find((cl) => cl.courseId === c.id && cl.status === 'Live') ||
                    myClasses.find((cl) => cl.courseId === c.id);
                  return (
                    <div key={c.id} className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3 flex flex-col justify-between">
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <Badge variant="camel">{c.category}</Badge>
                          <span className="text-xs font-bold tabular-nums">{Math.max(40, 82 - idx * 8)}% Complete</span>
                        </div>
                        <div className="font-bold text-base">{c.title}</div>
                        <div className="h-2 bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden">
                          <div className="h-full bg-brand-700" style={{ width: `${Math.max(40, 82 - idx * 8)}%` }}></div>
                        </div>
                        <div className="text-xs text-stone-500 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-brand-600" />
                            Lead Scholar: <strong className="text-stone-700 dark:text-stone-200">{c.teacherName}</strong>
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
                        {allowed('classroom') && courseClass && (
                          <Btn size="sm" onClick={() => joinStudentClass(courseClass.id)}>
                            <Video className="w-3.5 h-3.5" />
                            Join Classroom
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
                          <img src={teacher.photoUrl} alt={teacher.name} className="w-9 h-9 rounded-xl object-cover shrink-0" />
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
              <h2 className="text-xl font-extrabold">My Enrolled Classrooms ({myClasses.length})</h2>
              <p className="text-xs text-stone-500">
                Only live, upcoming, and recorded classrooms for your decided courses appear here.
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
                    className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800 flex flex-wrap justify-between items-center gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-sm">{cl.title}</div>
                      <div className="text-stone-500">
                        {cl.course} {cl.bookTitle ? `· Book: ${cl.bookTitle}` : ''} · {cl.teacher} · {cl.date} {cl.time} ({cl.mins} mins)
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={cl.status === 'Live' ? 'red' : cl.status === 'Upcoming' ? 'gold' : 'camel'}>{cl.status}</Badge>
                      {cl.status !== 'Completed' ? (
                        <Btn size="sm" onClick={() => joinStudentClass(cl.id)}>
                          Join My Class
                        </Btn>
                      ) : (
                        <Btn size="sm" variant="outline" onClick={() => addToast('Recorded HD replay opened (Demo)')}>
                          Watch Recording
                        </Btn>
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
                    placeholder="e.g. Week 4 Irab Worksheet / Written Homework"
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
                  placeholder="Write any explanation or question for your scholar along with your file..."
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
                    addToast(quizAns === 1 ? 'Correct! 100% Score Recorded (Demo)' : 'Submitted — Correct answer is Quran, Sunnah, Ijma, and Qiyas');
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
            {INITIAL_CERTIFICATES.map((crt) => (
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
            ))}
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

        {tab === 'comms' && (
          <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
            <h2 className="font-bold text-lg">Messages & Support</h2>
            {chats.map((c) => (
              <div key={c.id} className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800 flex justify-between items-center text-xs">
                <div>
                  <div className="font-bold">
                    {c.name} ({c.role})
                  </div>
                  <div className="text-stone-500">{c.last}</div>
                </div>
                <Btn size="sm" onClick={() => addToast(`Opened conversation with ${c.name}`)}>
                  Reply
                </Btn>
              </div>
            ))}
          </div>
        )}

        {tab === 'settings' && (
          <div className="bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-200 dark:border-stone-800 max-w-3xl space-y-5 text-xs">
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
        )}
      </main>
    </div>
  );
};
