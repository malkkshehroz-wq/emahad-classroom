import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Paperclip,
  Phone,
  Plus,
  Settings,
  ShieldCheck,
  Star,
  UserCircle,
  Users,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ACCESS_MODULE_LABELS } from '../data';
import { RoleModuleAccess, Student } from '../types';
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
    chats,
    setChats,
    addToast,
    setPortal,
    setActiveClassId,
    setClassroomReturnPortal,
  } = useApp();

  const me = teachers.find((x) => x.id === currentUser?.profileId) || teachers[0];
  const isAdminViewer = currentUser?.role === 'admin';
  const effectiveAccess = getEffectiveAccess('teacher', me.id);
  const allowed = (k: keyof RoleModuleAccess) => isAdminViewer || effectiveAccess[k];

  const [tab, setTab] = useState('overview');
  const [activeChat, setActiveChat] = useState(chats[0]);
  const [msgText, setMsgText] = useState('');
  const [materials, setMaterials] = useState(['Tafsir_Al_Jalalayn_Notes.pdf', 'Hidayatun_Nahw_Irab_Slides.pptx']);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [gradeDrafts, setGradeDrafts] = useState<Record<string, { score: string; feedback: string }>>({});
  const [profileForm, setProfileForm] = useState({ name: me.name, tz: me.tz, city: me.city, country: me.country, bio: me.bio });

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

  return (
    <div className="flex min-h-[calc(100vh-64px)]">
      <aside className="w-60 bg-brand-800 text-white hidden md:flex flex-col p-3 space-y-1 shrink-0">
        <div className="p-3 mb-2 rounded-2xl bg-white/10">
          <div className="flex items-center gap-2.5">
            {me.photoUrl ? (
              <img src={me.photoUrl} alt={me.name} className="w-10 h-10 rounded-xl object-cover border border-white/20 shrink-0" />
            ) : (
              <div className={`w-10 h-10 rounded-xl ${me.color} text-white font-bold text-xs flex items-center justify-center shrink-0`}>
                {me.initials}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-[10px] text-brand-glow font-bold">TEACHER PORTAL</div>
              <div className="font-bold text-sm truncate">{me.name}</div>
            </div>
          </div>
          <div className="text-[11px] text-brand-100 mt-1.5 truncate">{me.title}</div>
          <div className="text-[11px] text-brand-100 mt-1">
            {myCourses.length} Courses · {myAssignedBooksCount} Books · {myStudents.length} Students
          </div>
        </div>
        {nav.map((item) => (
          <button
            key={item.key}
            onClick={() => setTab(item.key)}
            className={`w-full flex items-center gap-2.5 text-start px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
              tab === item.key ? 'bg-white text-brand-800 shadow' : 'hover:bg-white/10 text-brand-50'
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

        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div>
                <h1 className="text-2xl font-extrabold">As-salamu alaykum, {me.name}</h1>
                <p className="text-xs text-stone-500">
                  {me.city}, {me.country} · {me.subjects.join(' · ')}
                </p>
              </div>
              {allowed('classroom') ? (
                <Btn variant="gold" onClick={() => openTeacherRoom(myClasses[0]?.id || classes[0]?.id || 'cl1')}>
                  <span>Launch Live Classroom</span>
                  <ArrowRight className="w-4 h-4" />
                </Btn>
              ) : (
                <Badge variant="neutral">
                  <Lock className="w-3.5 h-3.5" />
                  Classroom Restricted by Admin
                </Badge>
              )}
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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
              <StatCard
                label="Scholar Rating"
                value={
                  <span className="inline-flex items-center gap-1.5">
                    <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                    {me.rating}
                  </span>
                }
                delta={`${me.reviews} student reviews`}
                icon={<Star className="w-5 h-5" />}
              />
            </div>
            {allowed('classroom') && (
              <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
                <h3 className="font-bold text-sm">Today's & Upcoming Classes ({myClasses.length})</h3>
                {myClasses.length === 0 ? (
                  <p className="text-xs text-stone-500">No live or scheduled classes assigned yet.</p>
                ) : (
                  myClasses.map((cl) => (
                    <div key={cl.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-stone-50 dark:bg-stone-800 text-xs">
                      <div>
                        <div className="font-bold">{cl.title}</div>
                        <div className="text-stone-500">
                          {cl.course} {cl.bookTitle ? `· Book: ${cl.bookTitle}` : ''} · {cl.date} {cl.time} · {cl.type}
                        </div>
                      </div>
                      <Btn size="sm" onClick={() => openTeacherRoom(cl.id)}>
                        Start / Join Class
                      </Btn>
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
                  <img src={me.photoUrl} alt={me.name} className="w-16 h-16 rounded-2xl object-cover border border-stone-200 dark:border-stone-700 shrink-0" />
                ) : (
                  <div className={`w-16 h-16 rounded-2xl ${me.color} text-white font-bold text-xl flex items-center justify-center shrink-0`}>
                    {me.initials}
                  </div>
                )}
                <div>
                  <h2 className="text-xl font-extrabold">{me.name}</h2>
                  <p className="text-brand-600 dark:text-brand-300 font-semibold">{me.title}</p>
                  <p className="text-stone-500">{me.email}</p>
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
              <p className="text-stone-500">Modules enabled for your account by eMahad Super Admin:</p>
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
                  const matchingClass = classes.find((cl) => cl.courseId === c.id && cl.teacherId === me.id) || classes.find((cl) => cl.courseId === c.id);
                  return (
                    <div key={c.id} className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
                      <div className="flex flex-wrap justify-between items-start gap-2">
                        <div>
                          <div className="flex flex-wrap gap-1.5 mb-1.5">
                            <Badge variant="camel">{c.category}</Badge>
                            {c.teacherId === me.id && <Badge variant="gold">Lead Instructor</Badge>}
                          </div>
                          <div className="font-bold text-base">{c.title}</div>
                        </div>
                      </div>
                      <div className="text-xs text-stone-500 flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-brand-600" />
                          {courseStudents.length} Active Students in Roster ({c.students} cohort)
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

                      {allowed('classroom') && matchingClass && (
                        <div className="pt-1 flex justify-end">
                          <Btn size="sm" onClick={() => openTeacherRoom(matchingClass.id)}>
                            <Video className="w-3.5 h-3.5" />
                            Launch Course Classroom
                          </Btn>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
            <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-sm">Uploaded Lesson PDFs & Slides</h3>
                <Btn
                  size="sm"
                  onClick={() => {
                    setMaterials((p) => [...p, `Alimiyyah_Kitab_Handout_${p.length + 1}.pdf`]);
                    addToast('Material uploaded (Demo)');
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Upload Material
                </Btn>
              </div>
              {materials.map((m) => (
                <div key={m} className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 text-xs flex justify-between items-center">
                  <span className="inline-flex items-center gap-2">
                    <FileText className="w-4 h-4 text-brand-700 dark:text-brand-300" />
                    {m}
                  </span>
                  <Badge variant="camel">Synced to Classroom</Badge>
                </div>
              ))}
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
                          <Badge variant="camel">Attendance {s.attendance}%</Badge>
                          <Badge variant="gold">Progress {s.progress}%</Badge>
                          <Badge variant={s.status === 'Active' ? 'neutral' : 'red'}>{s.status}</Badge>
                          {isDirectAssigned && <Badge variant="camel">Admin Assigned</Badge>}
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
                        <Btn size="sm" variant="outline" onClick={() => setTab('messages')}>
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

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800">
                        <div className="text-stone-500">Attendance</div>
                        <div className="font-extrabold text-base">{selectedStudent.attendance}%</div>
                      </div>
                      <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800">
                        <div className="text-stone-500">Avg Progress</div>
                        <div className="font-extrabold text-base">{selectedStudent.progress}%</div>
                      </div>
                      <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800">
                        <div className="text-stone-500">Cohort / Guardian</div>
                        <div className="font-bold mt-0.5">{selectedStudent.guardian}</div>
                      </div>
                      <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800">
                        <div className="text-stone-500">Language & Joined</div>
                        <div className="font-bold mt-0.5 uppercase">{selectedStudent.lang} · {selectedStudent.joined}</div>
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
                      <Btn size="sm" variant="outline" onClick={() => addToast(`Progress note saved for ${selectedStudent.name}`)}>
                        Save Academic Note
                      </Btn>
                      <Btn
                        size="sm"
                        onClick={() => {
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
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-extrabold">My Classrooms & Schedule ({myClasses.length})</h2>
              <Btn size="sm" onClick={() => addToast('New recurring class scheduled (Demo)')}>
                <Plus className="w-3.5 h-3.5" />
                Schedule Class
              </Btn>
            </div>
            <div className="space-y-2">
              {myClasses.map((cl) => (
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
                  <div className="flex gap-2">
                    <Badge variant={cl.status === 'Live' ? 'red' : 'camel'}>{cl.status}</Badge>
                    <Btn size="sm" onClick={() => openTeacherRoom(cl.id)}>
                      Launch Room
                    </Btn>
                  </div>
                </div>
              ))}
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

                      <div className="grid sm:grid-cols-4 gap-2 pt-1">
                        <input
                          value={draft.score}
                          onChange={(e) =>
                            setGradeDrafts((prev) => ({
                              ...prev,
                              [a.id]: { score: e.target.value, feedback: draft.feedback },
                            }))
                          }
                          placeholder="Score (e.g. 95/100)"
                          className="px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                        />
                        <input
                          value={draft.feedback}
                          onChange={(e) =>
                            setGradeDrafts((prev) => ({
                              ...prev,
                              [a.id]: { score: draft.score, feedback: e.target.value },
                            }))
                          }
                          placeholder="Scholar remarks / feedback for student..."
                          className="sm:col-span-2 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                        />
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

        {tab === 'messages' && (
          <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 grid md:grid-cols-3 min-h-[420px] overflow-hidden">
            <div className="border-e border-stone-200 dark:border-stone-800 p-3 space-y-2">
              {chats.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setActiveChat(c)}
                  className={`w-full text-start p-3 rounded-xl text-xs ${
                    activeChat.id === c.id
                      ? 'bg-brand-50 dark:bg-brand-900/50 border border-brand-200 dark:border-brand-700'
                      : 'hover:bg-stone-50 dark:hover:bg-stone-800'
                  }`}
                >
                  <div className="font-bold">{c.name}</div>
                  <div className="text-stone-500 truncate">{c.last}</div>
                </button>
              ))}
            </div>
            <div className="md:col-span-2 flex flex-col justify-between p-4">
              <div className="space-y-2 overflow-y-auto max-h-72">
                {activeChat.msgs.map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-xs p-3 rounded-2xl text-xs ${
                      m.who === 'me' ? 'ms-auto bg-brand-700 text-white' : 'bg-stone-100 dark:bg-stone-800'
                    }`}
                  >
                    {m.text}
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!msgText.trim()) return;
                  const nm = { id: Date.now(), who: 'me' as const, text: msgText, time: 'Now' };
                  setActiveChat((p) => ({ ...p, msgs: [...p.msgs, nm] }));
                  setChats((p) => p.map((x) => (x.id === activeChat.id ? { ...x, msgs: [...x.msgs, nm], last: msgText } : x)));
                  setMsgText('');
                }}
                className="flex gap-2 pt-3 border-t border-stone-100 dark:border-stone-800"
              >
                <input
                  value={msgText}
                  onChange={(e) => setMsgText(e.target.value)}
                  placeholder="Type message..."
                  className="flex-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs"
                />
                <Btn size="sm" type="submit">
                  Send
                </Btn>
              </form>
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-200 dark:border-stone-800 max-w-3xl space-y-5 text-xs">
            <h2 className="text-xl font-extrabold">Lecturer Portal Preferences</h2>
            <ThemeColorPicker />
            <div className="space-y-2">
              {['Public Faculty Directory Visibility', 'Email & Push Reminders 15 mins before lecture', 'Auto-Accept Academic Consultation Requests'].map((l) => (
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
        )}
      </main>
    </div>
  );
};
