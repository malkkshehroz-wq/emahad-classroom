import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Download,
  Home,
  Lock,
  MessageSquare,
  Settings,
  ShieldCheck,
  UserCircle,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ACCESS_MODULE_LABELS, INITIAL_ASSIGNMENTS, INITIAL_CERTIFICATES } from '../data';
import { Certificate, RoleModuleAccess } from '../types';
import { Badge, Btn, Modal, StatCard, ThemeColorPicker } from './UI';

export const StudentPortal: React.FC = () => {
  const {
    currentUser,
    getEffectiveAccess,
    students,
    setStudents,
    courses,
    classes,
    payments,
    chats,
    addToast,
    setPortal,
    setActiveClassId,
    setClassroomReturnPortal,
    theme,
    setTheme,
  } = useApp();

  const me = students.find((x) => x.id === currentUser?.profileId) || students[0];
  const isAdminViewer = currentUser?.role === 'admin';
  const effectiveAccess = getEffectiveAccess('student', me.id);
  const allowed = (k: keyof RoleModuleAccess) => isAdminViewer || effectiveAccess[k];

  const [tab, setTab] = useState('dashboard');
  const [assignments, setAssignments] = useState(INITIAL_ASSIGNMENTS);
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizAns, setQuizAns] = useState<number | null>(null);
  const [certModal, setCertModal] = useState<Certificate | null>(null);
  const [profileForm, setProfileForm] = useState({
    name: me.name,
    guardian: me.guardian,
    city: me.city,
    country: me.country,
    lang: me.lang,
  });

  useEffect(() => {
    setProfileForm({ name: me.name, guardian: me.guardian, city: me.city, country: me.country, lang: me.lang });
  }, [me.id, me.name, me.guardian, me.city, me.country, me.lang]);

  const allNav: { key: string; label: string; icon: React.ReactNode; perm?: keyof RoleModuleAccess }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: <Home className="w-4 h-4 shrink-0" /> },
    { key: 'profile', label: 'My Profile', icon: <UserCircle className="w-4 h-4 shrink-0" /> },
    { key: 'courses', label: 'My Courses', icon: <BookOpen className="w-4 h-4 shrink-0" />, perm: 'courses' },
    { key: 'classes', label: 'Live Classes', icon: <Video className="w-4 h-4 shrink-0" />, perm: 'classroom' },
    { key: 'learning', label: 'Assignments & Exams', icon: <ClipboardCheck className="w-4 h-4 shrink-0" />, perm: 'assignments' },
    { key: 'certificates', label: 'Certificates', icon: <Award className="w-4 h-4 shrink-0" />, perm: 'certificates' },
    { key: 'payments', label: 'Payments', icon: <CreditCard className="w-4 h-4 shrink-0" />, perm: 'payments' },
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
                <Badge variant="gold">Lecture Starting Soon</Badge>
                <h1 className="text-2xl font-extrabold mt-2">Welcome back, {me.name}</h1>
                <p className="text-xs text-brand-100 mt-1">Next Live Lecture: Tafsir al-Jalalayn & I’rab Seminar · Live Now</p>
              </div>
              {allowed('classroom') ? (
                <Btn variant="gold" size="lg" onClick={() => joinStudentClass('cl1')}>
                  <span>Join Lecture Studio Now</span>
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
              <StatCard label="Enrolled Courses" value={`${me.courses.length} Active`} icon={<BookOpen className="w-5 h-5" />} />
              <StatCard label="Attendance Rate" value={`${me.attendance}%`} delta="Top 5% in cohort" icon={<CheckCircle2 className="w-5 h-5" />} />
              <StatCard
                label="Pending Assignments"
                value={allowed('assignments') ? assignments.filter((a) => a.status === 'Pending').length : 'Restricted'}
                icon={<ClipboardCheck className="w-5 h-5" />}
                accent="gold"
              />
              <StatCard
                label="Certificates Earned"
                value={allowed('certificates') ? '2 Verified' : 'Restricted'}
                icon={<Award className="w-5 h-5" />}
              />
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
          <div className="grid md:grid-cols-2 gap-5">
            {courses.slice(0, 4).map((c, idx) => (
              <div key={c.id} className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
                <div className="flex justify-between">
                  <Badge variant="camel">{c.category}</Badge>
                  <span className="text-xs font-bold tabular-nums">{72 - idx * 10}% Complete</span>
                </div>
                <div className="font-bold">{c.title}</div>
                <div className="h-2 bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-700" style={{ width: `${72 - idx * 10}%` }}></div>
                </div>
                <div className="text-xs text-stone-500">Instructor: {c.teacherName}</div>
              </div>
            ))}
          </div>
        )}

        {tab === 'classes' && (
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold">Upcoming, Today's & Recorded Classes</h2>
            <div className="space-y-3">
              {classes.slice(0, 8).map((cl) => (
                <div
                  key={cl.id}
                  className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800 flex flex-wrap justify-between items-center gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-sm">{cl.title}</div>
                    <div className="text-stone-500">
                      {cl.teacher} · {cl.date} {cl.time} ({cl.mins} mins)
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={cl.status === 'Live' ? 'red' : cl.status === 'Upcoming' ? 'gold' : 'camel'}>{cl.status}</Badge>
                    {cl.status !== 'Completed' ? (
                      <Btn size="sm" onClick={() => joinStudentClass(cl.id)}>
                        Join Class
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
          </div>
        )}

        {tab === 'learning' && (
          <div className="space-y-5">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-extrabold">Assignments & Interactive Quizzes</h2>
              <Btn variant="gold" size="sm" onClick={() => setQuizOpen(true)}>
                Take Usul & Hadith Quiz
              </Btn>
            </div>
            <div className="space-y-3">
              {assignments.map((a) => (
                <div
                  key={a.id}
                  className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800 flex flex-wrap justify-between items-center gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-sm">{a.title}</div>
                    <div className="text-stone-500">
                      {a.course} · Due: {a.due} {a.score && `· Score: ${a.score}`}
                    </div>
                    {a.feedback && <div className="text-brand-600 dark:text-brand-300 mt-1">Feedback: {a.feedback}</div>}
                  </div>
                  {a.status === 'Pending' ? (
                    <Btn
                      size="sm"
                      onClick={() => {
                        setAssignments((p) => p.map((x) => (x.id === a.id ? { ...x, status: 'Submitted' } : x)));
                        addToast('Assignment submitted (Demo)');
                      }}
                    >
                      Submit File
                    </Btn>
                  ) : (
                    <Badge variant={a.status === 'Graded' ? 'camel' : 'gold'}>{a.status}</Badge>
                  )}
                </div>
              ))}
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

        {tab === 'payments' && (
          <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-stone-50 dark:bg-stone-800 text-stone-500 uppercase">
                <tr>
                  <th className="p-3 text-start">Invoice</th>
                  <th className="p-3 text-start">Course</th>
                  <th className="p-3 text-start">Amount</th>
                  <th className="p-3 text-start">Status</th>
                  <th className="p-3 text-end">Receipt</th>
                </tr>
              </thead>
              <tbody>
                {payments.slice(0, 4).map((p) => (
                  <tr key={p.id} className="border-t border-stone-100 dark:border-stone-800">
                    <td className="p-3 font-mono font-bold">{p.inv}</td>
                    <td className="p-3">{p.course}</td>
                    <td className="p-3 font-bold tabular-nums">${p.amount}</td>
                    <td className="p-3">
                      <Badge variant={p.status === 'Completed' ? 'camel' : 'gold'}>{p.status}</Badge>
                    </td>
                    <td className="p-3 text-end">
                      <Btn size="sm" variant="outline" onClick={() => addToast(`Invoice ${p.inv} receipt downloaded (Demo)`)}>
                        <Download className="w-3.5 h-3.5" />
                        Download PDF
                      </Btn>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
