import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  CalendarRange,
  Check,
  ClipboardCheck,
  Clock,
  CreditCard,
  Download,
  Eye,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  LayoutTemplate,
  MessageSquare,
  Plus,
  Radio,
  Settings,
  ShieldCheck,
  Star,
  Upload,
  UserCheck,
  Users,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ACCESS_MODULE_LABELS, ADMIN_30_SETTINGS, HERO_BANNER_PRESETS } from '../data';
import { LiveClass, RoleModuleAccess, Student, Teacher } from '../types';
import { Badge, BadgeVariant, Btn, Modal, StatCard, ThemeColorPicker } from './UI';

export const AdminPanel: React.FC = () => {
  const {
    teachers,
    setTeachers,
    students,
    setStudents,
    courses,
    setCourses,
    classes,
    payments,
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
    getEffectiveAccess,
    heroBanner,
    setHeroBanner,
  } = useApp();

  const [tab, setTab] = useState('overview');
  const [collapsed, setCollapsed] = useState(false);
  const [classFilter, setClassFilter] = useState<'All' | 'Live' | 'Upcoming' | 'Completed'>('All');
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [selectedClass, setSelectedClass] = useState<LiveClass | null>(null);
  const [accessTarget, setAccessTarget] = useState<{ role: 'teacher' | 'student'; id: string; name: string } | null>(null);
  const [customBannerUrl, setCustomBannerUrl] = useState(heroBanner.imageUrl);
  const [addCourseOpen, setAddCourseOpen] = useState(false);
  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [settingIdx, setSettingIdx] = useState(0);
  const [settingsSaved, setSettingsSaved] = useState<Record<number, boolean>>({});
  const [calView, setCalView] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [cmsPreview, setCmsPreview] = useState(false);
  const [cmsSections, setCmsSections] = useState([
    { id: 'cms1', name: 'Hero Banner & Islamic Calligraphy Stage', visible: true, headline: 'Authentic Islamic & Quranic Education' },
    { id: 'cms2', name: 'Popular Categories & Academic Tracks', visible: true, headline: '6 Core Academy Disciplines' },
    { id: 'cms3', name: 'Featured Courses Marketplace Grid', visible: true, headline: 'Top Accredited Courses' },
    { id: 'cms4', name: 'Verified Scholars Showcase', visible: true, headline: 'Al-Azhar & Madinah Faculty' },
    { id: 'cms5', name: 'Free Trial & Family Tuition Banner', visible: true, headline: 'Book Your Free Trial Today' },
  ]);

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

  const toggleUserOverride = (userId: string, role: 'teacher' | 'student', perm: keyof RoleModuleAccess) => {
    const current = getEffectiveAccess(role, userId)[perm];
    setUserAccessOverrides((prev) => ({
      ...prev,
      [userId]: { ...prev[userId], [perm]: !current },
    }));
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
    { key: 'live-monitor', label: `Live Monitor (${liveClasses.length})`, icon: <Radio className="w-4 h-4 shrink-0 text-rose-400" /> },
    { key: 'teachers', label: 'Teachers (10)', icon: <UserCheck className="w-4 h-4 shrink-0" /> },
    { key: 'students', label: 'Students (20)', icon: <GraduationCap className="w-4 h-4 shrink-0" /> },
    { key: 'roles', label: 'Admins & Roles', icon: <ShieldCheck className="w-4 h-4 shrink-0" /> },
    { key: 'courses', label: 'Courses (15)', icon: <BookOpen className="w-4 h-4 shrink-0" /> },
    { key: 'classes', label: 'Live Classes', icon: <Video className="w-4 h-4 shrink-0" /> },
    { key: 'schedule', label: 'Scheduling', icon: <CalendarRange className="w-4 h-4 shrink-0" /> },
    { key: 'finance', label: 'Financials', icon: <CreditCard className="w-4 h-4 shrink-0" /> },
    { key: 'academics', label: 'Academics', icon: <ClipboardCheck className="w-4 h-4 shrink-0" /> },
    { key: 'comms', label: 'Communications', icon: <MessageSquare className="w-4 h-4 shrink-0" /> },
    { key: 'cms', label: 'Website CMS', icon: <LayoutTemplate className="w-4 h-4 shrink-0" /> },
    { key: 'settings', label: '30 Settings', icon: <Settings className="w-4 h-4 shrink-0" /> },
  ];

  const toggleTeacherStatus = (id: string, status: string) => {
    setTeachers((prev) => prev.map((t) => (t.id === id ? { ...t, status, verified: status === 'Approved' } : t)));
    addToast(`Teacher status updated to ${status}`);
  };

  const LiveTeachersGrid = () => (
    <div className="bg-white dark:bg-stone-900 rounded-2xl border border-brand-200 dark:border-brand-800 p-5 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
            <Radio className="w-4 h-4" />
            <span>Active Classroom Supervision</span>
          </div>
          <h2 className="text-lg font-extrabold text-stone-900 dark:text-white mt-0.5">
            Teachers Currently Teaching in Live Classes ({liveClasses.length} Active)
          </h2>
          <p className="text-xs text-stone-500">
            Click "Join & Inspect" on any teacher's live room to see what is being taught on their whiteboard, slides, or recitation.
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
              className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-brand-50 dark:bg-stone-950/60 p-4 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-11 h-11 rounded-xl ${
                        teacherObj?.color || 'bg-brand-700'
                      } text-white font-bold flex items-center justify-center text-sm shrink-0`}
                    >
                      {teacherObj?.initials || 'TR'}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-stone-900 dark:text-white">{cl.teacher}</div>
                      <div className="text-xs text-brand-600 dark:text-brand-300 font-semibold">{cl.course}</div>
                    </div>
                  </div>
                  <Badge variant="red">
                    <Radio className="w-3 h-3" />
                    Live · {cl.startedMinsAgo || 15}m
                  </Badge>
                </div>

                <div className="p-3 rounded-xl bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 space-y-1.5 text-xs">
                  <div className="font-bold text-stone-900 dark:text-white">Topic: {cl.title}</div>
                  <div className="text-stone-600 dark:text-stone-300 flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5 text-brand-600" />
                      {cl.liveActivity || 'Interactive Teaching Session'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-brand-600" />
                      {cl.students.length} Student{cl.students.length > 1 ? 's' : ''} ({cl.type})
                    </span>
                  </div>
                  <div className="text-[11px] text-stone-500 truncate">Students in room: {cl.students.join(', ')}</div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="inline-flex items-center gap-1 text-[11px] text-stone-500">
                  <Clock className="w-3.5 h-3.5" />
                  Started {cl.time} · {cl.mins} min slot
                </span>
                <div className="flex gap-2">
                  <Btn size="sm" variant="outline" onClick={() => setSelectedClass(cl)}>
                    Info
                  </Btn>
                  <Btn size="sm" variant="primary" onClick={() => inspectLiveClass(cl)}>
                    <Eye className="w-3.5 h-3.5" />
                    Join & Inspect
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
        } bg-brand-shell text-stone-200 transition-all duration-200 shrink-0 hidden md:flex flex-col border-e border-stone-800`}
      >
        <div className="p-4 flex items-center justify-between border-b border-stone-800">
          {!collapsed && <span className="text-xs font-extrabold tracking-widest uppercase text-brand-300">Super Admin</span>}
          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label="Toggle sidebar"
            className="p-1.5 rounded-lg hover:bg-stone-800 text-stone-300"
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
                tab === item.key ? 'bg-brand-700 text-white shadow' : 'hover:bg-stone-800/80 text-stone-300'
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
                <h1 className="text-2xl font-extrabold">Super Admin Command Overview</h1>
                <p className="text-xs text-stone-500">Live academy telemetry across students, scholars, live classes & tuition</p>
              </div>
              <div className="flex gap-2">
                <select className="px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-xs font-semibold">
                  <option>Last 30 Days</option>
                  <option>This Quarter</option>
                  <option>This Year</option>
                </select>
                <Btn size="sm" onClick={() => addToast('Executive PDF report exported (Demo)')}>
                  <Download className="w-3.5 h-3.5" />
                  Export Report
                </Btn>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard label="Total Students (Active)" value={`${students.length} (19 Active)`} delta="+14% new registrations" icon={<GraduationCap className="w-5 h-5" />} />
              <StatCard label="Teachers (Approved / Pending)" value={`${teachers.length} (8 / 2)`} delta="2 awaiting Ijazah review" icon={<UserCheck className="w-5 h-5" />} accent="gold" />
              <StatCard label="Live Teachers Right Now" value={`${liveClasses.length} Live · 6 Up`} delta="All rooms recorded & monitored" icon={<Radio className="w-5 h-5" />} />
              <StatCard label="Monthly Revenue (Outstanding)" value="$48,920 ($1,420 due)" delta="$21,460 teacher payouts" icon={<CreditCard className="w-5 h-5" />} accent="navy" />
            </div>

            {/* Live Teachers Active Now Panel */}
            <LiveTeachersGrid />

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-sm">Monthly Revenue & Student Growth</h3>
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
                <h3 className="font-bold text-sm">Recent Registrations & Payments</h3>
                {payments.slice(0, 4).map((p) => (
                  <div key={p.id} className="flex items-center justify-between text-xs py-2 border-b last:border-0 border-stone-100 dark:border-stone-800">
                    <div>
                      <div className="font-bold">{p.student}</div>
                      <div className="text-stone-500">
                        {p.course} · {p.method}
                      </div>
                    </div>
                    <div className="text-end">
                      <div className="font-bold tabular-nums">${p.amount}</div>
                      <Badge variant={p.status === 'Completed' ? 'camel' : p.status === 'Pending' ? 'gold' : 'red'}>{p.status}</Badge>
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

        {tab === 'live-monitor' && (
          <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div>
                <h1 className="text-2xl font-extrabold">Live Teachers Classroom Monitor</h1>
                <p className="text-xs text-stone-500">
                  Real-time view of every scholar currently conducting a class. Click "Join & Inspect" to enter any room and verify instruction.
                </p>
              </div>
              <Badge variant="red">
                <Radio className="w-3.5 h-3.5" />
                {liveClasses.length} Live Classes Running Now
              </Badge>
            </div>
            <LiveTeachersGrid />
          </div>
        )}

        {tab === 'teachers' && (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <h1 className="text-2xl font-extrabold">Teachers Management (10 Scholars)</h1>
              <Btn size="sm" onClick={() => addToast('Add Teacher Wizard triggered (Demo)')}>
                <Plus className="w-3.5 h-3.5" />
                Add New Teacher
              </Btn>
            </div>
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-stone-50 dark:bg-stone-800 text-stone-500 uppercase">
                  <tr>
                    <th className="p-3 text-start">Scholar</th>
                    <th className="p-3 text-start">Live Status</th>
                    <th className="p-3 text-start">Country</th>
                    <th className="p-3 text-start">Subjects</th>
                    <th className="p-3 text-start">Students</th>
                    <th className="p-3 text-start">Earnings</th>
                    <th className="p-3 text-start">Status</th>
                    <th className="p-3 text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {teachers.map((t) => {
                    const activeRoom = liveClasses.find((c) => c.teacherId === t.id);
                    return (
                      <tr key={t.id} className="border-t border-stone-100 dark:border-stone-800">
                        <td className="p-3 font-bold">
                          {t.name}
                          <div className="text-[11px] font-normal text-stone-400">{t.email}</div>
                        </td>
                        <td className="p-3">
                          {activeRoom ? (
                            <button onClick={() => inspectLiveClass(activeRoom)} className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-bold hover:underline">
                              <Radio className="w-3.5 h-3.5" />
                              In Live Class (Check)
                            </button>
                          ) : (
                            <span className="text-stone-400">Standby</span>
                          )}
                        </td>
                        <td className="p-3">{t.country}</td>
                        <td className="p-3">{t.subjects.join(', ')}</td>
                        <td className="p-3 tabular-nums">{t.students}</td>
                        <td className="p-3 font-bold tabular-nums">${t.earned}</td>
                        <td className="p-3">
                          <Badge variant={t.status === 'Approved' ? 'camel' : t.status === 'Pending' ? 'gold' : 'red'}>{t.status}</Badge>
                        </td>
                        <td className="p-3 text-end space-x-1 whitespace-nowrap">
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
          </div>
        )}

        {tab === 'students' && (
          <div className="space-y-4">
            <h1 className="text-2xl font-extrabold">Students Management (20 Global Students)</h1>
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-stone-50 dark:bg-stone-800 text-stone-500 uppercase">
                  <tr>
                    <th className="p-3 text-start">Student</th>
                    <th className="p-3 text-start">Location</th>
                    <th className="p-3 text-start">Guardian</th>
                    <th className="p-3 text-start">Attendance</th>
                    <th className="p-3 text-start">Payment</th>
                    <th className="p-3 text-start">Status</th>
                    <th className="p-3 text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s.id} className="border-t border-stone-100 dark:border-stone-800">
                      <td className="p-3 font-bold">
                        {s.name}
                        <div className="text-[11px] font-normal text-stone-400">{s.email}</div>
                      </td>
                      <td className="p-3">
                        {s.city}, {s.country}
                      </td>
                      <td className="p-3">{s.guardian}</td>
                      <td className="p-3 font-bold text-brand-600 dark:text-brand-300 tabular-nums">{s.attendance}%</td>
                      <td className="p-3">
                        <Badge variant={s.payStatus === 'Up to Date' ? 'camel' : 'gold'}>{s.payStatus}</Badge>
                      </td>
                      <td className="p-3">
                        <Badge variant={s.status === 'Active' ? 'camel' : 'red'}>{s.status}</Badge>
                      </td>
                      <td className="p-3 text-end space-x-1 whitespace-nowrap">
                        <Btn size="sm" variant="outline" onClick={() => setAccessTarget({ role: 'student', id: s.id, name: s.name })}>
                          Access
                        </Btn>
                        <Btn size="sm" variant="outline" onClick={() => setSelectedStudent(s)}>
                          History
                        </Btn>
                        <Btn
                          size="sm"
                          variant={s.status === 'Active' ? 'danger' : 'primary'}
                          onClick={() => {
                            setStudents((p) => p.map((x) => (x.id === s.id ? { ...x, status: x.status === 'Active' ? 'Suspended' : 'Active' } : x)));
                            addToast('Student account status updated');
                          }}
                        >
                          {s.status === 'Active' ? 'Suspend' : 'Activate'}
                        </Btn>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Modal open={!!selectedStudent} onClose={() => setSelectedStudent(null)} title={`Student Academic Dossier — ${selectedStudent?.name}`}>
              {selectedStudent && (
                <div className="space-y-2 text-xs">
                  <div>
                    <strong>Guardian:</strong> {selectedStudent.guardian}
                  </div>
                  <div>
                    <strong>Enrolled Courses:</strong> {selectedStudent.courses.length} Active Tracks
                  </div>
                  <div>
                    <strong>Attendance Rate:</strong> {selectedStudent.attendance}% · <strong>Avg Grade:</strong> {selectedStudent.progress}%
                  </div>
                  <div>
                    <strong>Joined:</strong> {selectedStudent.joined}
                  </div>
                  <Badge variant="camel">1 Certificate Issued (Viewable in Academics)</Badge>
                </div>
              )}
            </Modal>
          </div>
        )}

        {tab === 'roles' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-extrabold">Live Role & Individual User Access Control</h1>
              <p className="text-xs text-stone-500 mt-1">
                Super Admin retains full access across every portal. Toggle what Teachers or Students can access globally or customize access per individual account.
              </p>
            </div>

            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-x-auto p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-sm">Default Access by Role (Applies Live Across Header & Portals)</h2>
                <Badge variant="camel">Super Admin: Unlocks All</Badge>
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
                  <tr className="border-t border-stone-100 dark:border-stone-800 bg-brand-50/50 dark:bg-brand-950/30">
                    <td className="p-2.5 font-bold text-brand-700 dark:text-brand-300">Super Admin</td>
                    {ACCESS_MODULE_LABELS.map((m) => (
                      <td key={m.key} className="p-2 text-center">
                        <input type="checkbox" checked readOnly className="w-4 h-4 accent-brand-700 opacity-70" />
                      </td>
                    ))}
                  </tr>
                  {(['teacher', 'student'] as const).map((r) => (
                    <tr key={r} className="border-t border-stone-100 dark:border-stone-800">
                      <td className="p-2.5 font-bold capitalize">{r}</td>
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

            <div className="grid md:grid-cols-2 gap-5">
              <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-4 space-y-3">
                <h3 className="font-bold text-sm">Individual Teacher Permissions</h3>
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {teachers.slice(0, 6).map((tr) => {
                    const hasCustom = !!userAccessOverrides[tr.id];
                    return (
                      <div key={tr.id} className="flex items-center justify-between p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 text-xs">
                        <div>
                          <div className="font-bold">{tr.name}</div>
                          <div className="text-[11px] text-stone-500">{hasCustom ? 'Custom Access Override Active' : 'Using Teacher Role Default'}</div>
                        </div>
                        <Btn size="sm" variant={hasCustom ? 'gold' : 'outline'} onClick={() => setAccessTarget({ role: 'teacher', id: tr.id, name: tr.name })}>
                          Configure
                        </Btn>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-4 space-y-3">
                <h3 className="font-bold text-sm">Individual Student Permissions</h3>
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {students.slice(0, 6).map((st) => {
                    const hasCustom = !!userAccessOverrides[st.id];
                    return (
                      <div key={st.id} className="flex items-center justify-between p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 text-xs">
                        <div>
                          <div className="font-bold">{st.name}</div>
                          <div className="text-[11px] text-stone-500">{hasCustom ? 'Custom Access Override Active' : 'Using Student Role Default'}</div>
                        </div>
                        <Btn size="sm" variant={hasCustom ? 'gold' : 'outline'} onClick={() => setAccessTarget({ role: 'student', id: st.id, name: st.name })}>
                          Configure
                        </Btn>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'courses' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h1 className="text-2xl font-extrabold">Course Management (15 Courses)</h1>
              <Btn size="sm" onClick={() => setAddCourseOpen(true)}>
                <Plus className="w-3.5 h-3.5" />
                Create Course
              </Btn>
            </div>
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-stone-50 dark:bg-stone-800 text-stone-500 uppercase">
                  <tr>
                    <th className="p-3 text-start">Course</th>
                    <th className="p-3 text-start">Category</th>
                    <th className="p-3 text-start">Instructor</th>
                    <th className="p-3 text-start">Price</th>
                    <th className="p-3 text-start">Featured</th>
                    <th className="p-3 text-start">Status</th>
                    <th className="p-3 text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map((c) => (
                    <tr key={c.id} className="border-t border-stone-100 dark:border-stone-800">
                      <td className="p-3 font-bold">{c.title}</td>
                      <td className="p-3">{c.category}</td>
                      <td className="p-3">{c.teacherName}</td>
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
                      <td className="p-3 text-end">
                        <Btn
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setCourses((p) => p.map((x) => (x.id === c.id ? { ...x, status: 'Published' } : x)));
                            addToast('Course published');
                          }}
                        >
                          Publish
                        </Btn>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Modal open={addCourseOpen} onClose={() => setAddCourseOpen(false)} title="Create New Academy Course">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newCourseTitle) return;
                  setCourses((p) => [{ ...p[0], id: `c${Date.now()}`, title: newCourseTitle, status: 'Published' }, ...p]);
                  setNewCourseTitle('');
                  setAddCourseOpen(false);
                  addToast('New course created in catalog');
                }}
                className="space-y-3"
              >
                <input
                  value={newCourseTitle}
                  onChange={(e) => setNewCourseTitle(e.target.value)}
                  required
                  placeholder="Course Title (e.g. Advanced Qira’at Shu’bah)"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
                />
                <Btn type="submit" className="w-full">
                  Save & Publish Course
                </Btn>
              </form>
            </Modal>
          </div>
        )}

        {tab === 'classes' && (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <h1 className="text-2xl font-extrabold">Live Class Management ({liveClasses.length} Live · 6 Upcoming · 5 Completed)</h1>
              <div className="flex gap-1.5">
                {(['All', 'Live', 'Upcoming', 'Completed'] as const).map((f) => (
                  <Btn key={f} size="sm" variant={classFilter === f ? 'primary' : 'outline'} onClick={() => setClassFilter(f)}>
                    {f}
                  </Btn>
                ))}
              </div>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {classes
                .filter((c) => classFilter === 'All' || c.status === classFilter)
                .map((cl) => (
                  <div key={cl.id} className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-2.5">
                    <div className="flex justify-between items-center">
                      <Badge variant={cl.status === 'Live' ? 'red' : cl.status === 'Upcoming' ? 'gold' : 'camel'}>{cl.status}</Badge>
                      <span className="text-[11px] font-mono text-stone-400">{cl.type}</span>
                    </div>
                    <div className="font-bold text-sm">{cl.title}</div>
                    <div className="text-xs text-stone-500">
                      {cl.teacher} · {cl.date} {cl.time}
                    </div>
                    {cl.liveActivity && (
                      <div className="text-[11px] font-semibold text-brand-600 dark:text-brand-300">Now: {cl.liveActivity}</div>
                    )}
                    <div className="flex gap-2 pt-2">
                      <Btn size="sm" variant="outline" onClick={() => setSelectedClass(cl)}>
                        Details
                      </Btn>
                      <Btn size="sm" onClick={() => inspectLiveClass(cl)}>
                        <Eye className="w-3.5 h-3.5" />
                        {cl.status === 'Live' ? 'Check Live Class' : 'Open Classroom'}
                      </Btn>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {tab === 'schedule' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h1 className="text-2xl font-extrabold">Scheduling & Conflict Engine</h1>
              <div className="flex gap-1">
                {(['daily', 'weekly', 'monthly'] as const).map((v) => (
                  <Btn key={v} size="sm" variant={calView === v ? 'primary' : 'outline'} onClick={() => setCalView(v)}>
                    {v.toUpperCase()}
                  </Btn>
                ))}
              </div>
            </div>
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-xl p-3 text-xs flex justify-between items-center gap-3">
              <span className="inline-flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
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

        {tab === 'finance' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-extrabold">Financial Management & Payment Gateways UI</h1>
            <div className="grid sm:grid-cols-5 gap-3">
              {(
                [
                  ['Stripe', 'Connected UI', 'camel'],
                  ['PayPal', 'Connected UI', 'camel'],
                  ['JazzCash', 'PKR Visual Ready', 'gold'],
                  ['Easypaisa', 'PKR Visual Ready', 'gold'],
                  ['Bank Transfer', 'IBAN Config', 'blue'],
                ] as [string, string, BadgeVariant][]
              ).map(([gw, st, v]) => (
                <div key={gw} className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-2">
                  <div className="font-bold text-sm">{gw}</div>
                  <Badge variant={v}>{st}</Badge>
                  <Btn size="sm" variant="outline" className="w-full" onClick={() => addToast(`${gw} visual configuration modal opened (Phase 1 inactive)`)}>
                    Configure
                  </Btn>
                </div>
              ))}
            </div>
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-stone-50 dark:bg-stone-800 text-stone-500 uppercase">
                  <tr>
                    <th className="p-3 text-start">Invoice</th>
                    <th className="p-3 text-start">Student</th>
                    <th className="p-3 text-start">Course</th>
                    <th className="p-3 text-start">Gateway</th>
                    <th className="p-3 text-start">Amount</th>
                    <th className="p-3 text-start">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id} className="border-t border-stone-100 dark:border-stone-800">
                      <td className="p-3 font-mono font-bold">{p.inv}</td>
                      <td className="p-3">{p.student}</td>
                      <td className="p-3">{p.course}</td>
                      <td className="p-3">
                        {p.method} ({p.plan})
                      </td>
                      <td className="p-3 font-bold tabular-nums">${p.amount}</td>
                      <td className="p-3">
                        <Badge variant={p.status === 'Completed' ? 'camel' : p.status === 'Pending' ? 'gold' : 'red'}>{p.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'academics' && (
          <div className="space-y-4">
            <h1 className="text-2xl font-extrabold">Academics, Exams, Question Bank & Certificates</h1>
            <div className="grid md:grid-cols-3 gap-4">
              <StatCard label="Pending Grading" value="14 Submissions" icon={<ClipboardCheck className="w-5 h-5" />} />
              <StatCard label="Question Bank" value="420 Verified MCQs" icon={<HelpCircle className="w-5 h-5" />} accent="gold" />
              <StatCard label="Verified Certificates" value="340 Issued" icon={<Award className="w-5 h-5" />} />
            </div>
            <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
              <h3 className="font-bold text-sm">Certificate Serial Verification Tool</h3>
              <div className="flex gap-2 max-w-md">
                <input
                  defaultValue="DH-ALM-2026-0412"
                  className="flex-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs font-mono"
                />
                <Btn size="sm" onClick={() => addToast('Verified Authentic: Zayd Ibn Omar — Alimiyyah Year 1 Distinction')}>
                  Verify Serial
                </Btn>
              </div>
            </div>
          </div>
        )}

        {tab === 'comms' && (
          <div className="space-y-4">
            <h1 className="text-2xl font-extrabold">Communications, Email Templates & Support Tickets</h1>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
                <h3 className="font-bold text-sm">Broadcast Announcement</h3>
                <input
                  placeholder="Subject (e.g. Ramadan Schedule Adjustments)"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs"
                />
                <textarea
                  rows={3}
                  placeholder="Message to all Teachers & Students..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs"
                />
                <Btn size="sm" onClick={() => addToast('Announcement queued (Demo)')}>
                  Send Broadcast
                </Btn>
              </div>
              <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-2">
                <h3 className="font-bold text-sm">Support Tickets & Review Moderation</h3>
                <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800 text-xs flex justify-between items-center">
                  <span>#TK-204: Timezone shift request (UK → EST)</span>
                  <Badge variant="gold">Open</Badge>
                </div>
                <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800 text-xs flex justify-between items-center">
                  <span>#RV-911: 5-Star Parent Review awaiting publish</span>
                  <Btn size="sm" onClick={() => addToast('Review approved')}>
                    Approve
                  </Btn>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'cms' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h1 className="text-2xl font-extrabold">Website Visual CMS & Homepage Banner</h1>
              <div className="flex gap-2">
                <Btn
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setCmsSections((p) => [...p, { id: `cms${Date.now()}`, name: 'Custom Promotional Block', visible: true, headline: 'New Ramadan Intensive' }])
                  }
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Section
                </Btn>
                <Btn size="sm" variant="gold" onClick={() => setCmsPreview(true)}>
                  Live Preview
                </Btn>
              </div>
            </div>

            {/* Academy Homepage Banner Photo Control */}
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-brand-200 dark:border-brand-800 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-base">Homepage Main Academy Banner Photo</h2>
                  <p className="text-xs text-stone-500">Upload your academy campus photograph, choose a preset, or paste an image link.</p>
                </div>
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer transition">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Banner Image</span>
                  <input type="file" accept="image/*" onChange={handleBannerFile} className="hidden" />
                </label>
              </div>

              <div className="grid md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-5 rounded-xl overflow-hidden border border-stone-200 dark:border-stone-700 h-40 bg-brand-950">
                  <img src={heroBanner.imageUrl} alt="Academy Homepage Banner" className="w-full h-full object-cover" />
                </div>
                <div className="md:col-span-7 space-y-3 text-xs">
                  <div className="flex gap-2">
                    <input
                      value={customBannerUrl}
                      onChange={(e) => setCustomBannerUrl(e.target.value)}
                      placeholder="Paste custom image URL..."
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
                  <div className="grid sm:grid-cols-2 gap-2">
                    <input
                      value={heroBanner.title}
                      onChange={(e) => setHeroBanner((p) => ({ ...p, title: e.target.value }))}
                      placeholder="Custom hero headline (optional)..."
                      className="px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                    <input
                      value={heroBanner.subtitle}
                      onChange={(e) => setHeroBanner((p) => ({ ...p, subtitle: e.target.value }))}
                      placeholder="Custom hero subtitle (optional)..."
                      className="px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {cmsSections.map((sec, idx) => (
                <div key={sec.id} className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1 flex-1 min-w-[200px]">
                    <div className="text-xs font-bold text-brand-600 dark:text-brand-300">{sec.name}</div>
                    <input
                      value={sec.headline}
                      onChange={(e) => setCmsSections((p) => p.map((x) => (x.id === sec.id ? { ...x, headline: e.target.value } : x)))}
                      className="w-full px-2.5 py-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs font-semibold"
                    />
                  </div>
                  <div className="flex gap-1.5">
                    <Btn
                      size="sm"
                      variant="outline"
                      disabled={idx === 0}
                      onClick={() =>
                        setCmsSections((p) => {
                          const n = [...p];
                          [n[idx - 1], n[idx]] = [n[idx], n[idx - 1]];
                          return n;
                        })
                      }
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </Btn>
                    <Btn
                      size="sm"
                      variant="outline"
                      disabled={idx === cmsSections.length - 1}
                      onClick={() =>
                        setCmsSections((p) => {
                          const n = [...p];
                          [n[idx + 1], n[idx]] = [n[idx], n[idx + 1]];
                          return n;
                        })
                      }
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </Btn>
                    <Btn
                      size="sm"
                      variant={sec.visible ? 'primary' : 'outline'}
                      onClick={() => setCmsSections((p) => p.map((x) => (x.id === sec.id ? { ...x, visible: !x.visible } : x)))}
                    >
                      {sec.visible ? 'Visible' : 'Hidden'}
                    </Btn>
                    <Btn size="sm" variant="danger" onClick={() => setCmsSections((p) => p.filter((x) => x.id !== sec.id))}>
                      Delete
                    </Btn>
                  </div>
                </div>
              ))}
            </div>
            <Modal open={cmsPreview} onClose={() => setCmsPreview(false)} title="CMS Layout Preview">
              <div className="space-y-2">
                {cmsSections
                  .filter((s) => s.visible)
                  .map((s, i) => (
                    <div key={s.id} className="p-3 rounded-xl bg-brand-50 dark:bg-brand-900/40 border border-brand-200 dark:border-brand-700 text-xs">
                      <strong>
                        {i + 1}. {s.name}:
                      </strong>{' '}
                      {s.headline}
                    </div>
                  ))}
              </div>
            </Modal>
          </div>
        )}

        {tab === 'settings' && (
          <div className="space-y-5">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div>
                <h1 className="text-2xl font-extrabold">Advanced Platform Settings (All 30 Modules)</h1>
                <p className="text-xs text-stone-500">Configure seminary policies, lecture studio defaults, and display mode across portals.</p>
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

            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-4">
              <ThemeColorPicker />
            </div>

            <div className="grid lg:grid-cols-12 gap-5">
              <div className="lg:col-span-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-2 max-h-[540px] overflow-y-auto space-y-0.5">
                {ADMIN_30_SETTINGS.map((s, idx) => (
                  <button
                    key={s}
                    onClick={() => setSettingIdx(idx)}
                    className={`w-full text-start px-3 py-2 rounded-xl text-xs font-semibold transition flex justify-between items-center ${
                      settingIdx === idx ? 'bg-brand-700 text-white' : 'hover:bg-stone-100 dark:hover:bg-stone-800'
                    }`}
                  >
                    <span>{s}</span>
                    {settingsSaved[idx] && <Check className="w-3.5 h-3.5 text-brand-glow" />}
                  </button>
                ))}
              </div>
              <div className="lg:col-span-8 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-6 space-y-5">
                <div className="flex justify-between items-center border-b border-stone-100 dark:border-stone-800 pb-3">
                  <h2 className="font-bold text-lg">{ADMIN_30_SETTINGS[settingIdx]}</h2>
                  <Badge variant="camel">Editable Visual Form</Badge>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setSettingsSaved((p) => ({ ...p, [settingIdx]: true }));
                    addToast(`${ADMIN_30_SETTINGS[settingIdx]} saved`);
                  }}
                  className="space-y-4 text-xs"
                >
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="font-bold block mb-1">Primary Configuration Label</label>
                      <input
                        defaultValue={`eMahad — ${ADMIN_30_SETTINGS[settingIdx].split('. ')[1]}`}
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                      />
                    </div>
                    <div>
                      <label className="font-bold block mb-1">Execution Mode / Policy</label>
                      <select className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800">
                        <option>Strict Academy Standard</option>
                        <option>Flexible Global Cohort</option>
                        <option>Custom Policy</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-2 pt-2">
                    {[
                      'Enable automated telemetry & audit logging for this module',
                      'Apply changes across Web, Teacher & Student Portals immediately',
                      'Enforce RTL & Multilingual compliance',
                    ].map((chk, ci) => (
                      <label key={ci} className="flex items-center justify-between p-3 rounded-xl bg-stone-50 dark:bg-stone-800 cursor-pointer">
                        <span className="font-medium">{chk}</span>
                        <input type="checkbox" defaultChecked={ci !== 2} className="w-4 h-4 accent-brand-700" />
                      </label>
                    ))}
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <Btn type="submit">Save {ADMIN_30_SETTINGS[settingIdx].split('. ')[1]}</Btn>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        <Modal open={!!selectedClass} onClose={() => setSelectedClass(null)} title={`Class Moderation Drawer — ${selectedClass?.title}`}>
          {selectedClass && (
            <div className="space-y-2.5 text-xs">
              <p>
                <strong>Course:</strong> {selectedClass.course}
              </p>
              <p>
                <strong>Teacher:</strong> {selectedClass.teacher}
              </p>
              <p>
                <strong>Current Activity:</strong> {selectedClass.liveActivity || 'Scheduled Session'}
              </p>
              <p>
                <strong>Students ({selectedClass.students.length}):</strong> {selectedClass.students.join(', ')}
              </p>
              <p>
                <strong>Recording Status:</strong> {selectedClass.rec}
              </p>
              <Btn
                className="w-full mt-3"
                onClick={() => {
                  const target = selectedClass;
                  setSelectedClass(null);
                  inspectLiveClass(target);
                }}
              >
                <Eye className="w-4 h-4" />
                Enter Room as Admin Monitor
              </Btn>
            </div>
          )}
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
                {ACCESS_MODULE_LABELS.filter((m) => m.scope === 'both' || m.scope === accessTarget.role).map((m) => {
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
