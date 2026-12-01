import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Banknote,
  BookOpen,
  Calendar,
  Clock,
  FileText,
  GraduationCap,
  Hourglass,
  Landmark,
  LayoutDashboard,
  Lock,
  MessageSquare,
  Plus,
  Settings,
  ShieldCheck,
  Star,
  UserCircle,
  Video,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ACCESS_MODULE_LABELS } from '../data';
import { RoleModuleAccess } from '../types';
import { Badge, Btn, StatCard, ThemeColorPicker } from './UI';

export const TeacherPortal: React.FC = () => {
  const {
    currentUser,
    getEffectiveAccess,
    teachers,
    setTeachers,
    courses,
    classes,
    students,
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
  const [profileForm, setProfileForm] = useState({ name: me.name, tz: me.tz, city: me.city, country: me.country, bio: me.bio });

  useEffect(() => {
    setProfileForm({ name: me.name, tz: me.tz, city: me.city, country: me.country, bio: me.bio });
  }, [me.id, me.name, me.tz, me.city, me.country, me.bio]);

  const allNav: { key: string; label: string; icon: React.ReactNode; perm?: keyof RoleModuleAccess }[] = [
    { key: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
    { key: 'profile', label: 'My Profile', icon: <UserCircle className="w-4 h-4 shrink-0" /> },
    { key: 'courses', label: 'My Courses', icon: <BookOpen className="w-4 h-4 shrink-0" />, perm: 'courses' },
    { key: 'students', label: 'My Students', icon: <GraduationCap className="w-4 h-4 shrink-0" />, perm: 'students' },
    { key: 'classes', label: 'Classes', icon: <Video className="w-4 h-4 shrink-0" />, perm: 'classroom' },
    { key: 'calendar', label: 'Calendar', icon: <Calendar className="w-4 h-4 shrink-0" />, perm: 'calendar' },
    { key: 'earnings', label: 'Earnings', icon: <Wallet className="w-4 h-4 shrink-0" />, perm: 'earnings' },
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
          <div className="text-xs text-brand-glow font-bold">TEACHER PORTAL</div>
          <div className="font-bold text-sm truncate mt-0.5">{me.name}</div>
          <div className="text-[11px] text-brand-100 mt-0.5 truncate">{me.title}</div>
          <div className="text-[11px] text-brand-100 mt-1">Profile Completion: 96%</div>
          <div className="h-1.5 bg-white/20 rounded-full mt-1 overflow-hidden">
            <div className="h-full bg-brand-400 w-[96%]"></div>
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
                <Btn variant="gold" onClick={() => openTeacherRoom('cl1')}>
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
              <StatCard label="My Active Students" value={me.students} delta="97% avg attendance" icon={<GraduationCap className="w-5 h-5" />} />
              <StatCard
                label="Monthly Earnings"
                value={allowed('earnings') ? `$${me.monthlyEarnings || me.earned}` : 'Restricted'}
                delta={allowed('earnings') ? `$${me.pending} pending` : 'Managed by Admin'}
                icon={<Wallet className="w-5 h-5" />}
                accent="gold"
              />
              <StatCard label="Teaching Hours (Month)" value="112 hrs" delta="Across 4 courses" icon={<Clock className="w-5 h-5" />} />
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
                <h3 className="font-bold text-sm">Today's & Upcoming Classes</h3>
                {classes
                  .filter((c) => c.teacherId === me.id || c.status === 'Live')
                  .map((cl) => (
                    <div key={cl.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-stone-50 dark:bg-stone-800 text-xs">
                      <div>
                        <div className="font-bold">{cl.title}</div>
                        <div className="text-stone-500">
                          {cl.date} · {cl.time} · {cl.type}
                        </div>
                      </div>
                      <Btn size="sm" onClick={() => openTeacherRoom(cl.id)}>
                        Start / Join Class
                      </Btn>
                    </div>
                  ))}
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
                <div className={`w-16 h-16 rounded-2xl ${me.color} text-white font-bold text-xl flex items-center justify-center shrink-0`}>
                  {me.initials}
                </div>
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
            <h2 className="text-xl font-extrabold">My Courses & Material Library</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {courses
                .filter((c) => c.teacherId === 't1')
                .map((c) => (
                  <div key={c.id} className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-2">
                    <div className="font-bold">{c.title}</div>
                    <div className="text-xs text-stone-500">
                      {c.students} Enrolled · ${c.price}/mo
                    </div>
                  </div>
                ))}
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
            <h2 className="text-xl font-extrabold">My Assigned Students</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {students.slice(0, 6).map((s) => (
                <div key={s.id} className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-2 text-xs">
                  <div className="font-bold text-sm">{s.name}</div>
                  <div className="text-stone-500">
                    {s.city}, {s.country} · Attendance: {s.attendance}%
                  </div>
                  <div className="flex gap-2 pt-1">
                    <Btn size="sm" variant="outline" onClick={() => addToast(`Progress note saved for ${s.name}`)}>
                      Add Note
                    </Btn>
                    <Btn size="sm" onClick={() => setTab('messages')}>
                      Message
                    </Btn>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'classes' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-extrabold">Class Management</h2>
              <Btn size="sm" onClick={() => addToast('New recurring class scheduled (Demo)')}>
                <Plus className="w-3.5 h-3.5" />
                Schedule Class
              </Btn>
            </div>
            <div className="space-y-2">
              {classes.slice(0, 8).map((cl) => (
                <div
                  key={cl.id}
                  className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800 flex flex-wrap justify-between items-center gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-sm">{cl.title}</div>
                    <div className="text-stone-500">
                      {cl.date} {cl.time} · {cl.type}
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

        {tab === 'earnings' && (
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold">Teacher Earnings & Payouts</h2>
            <div className="grid sm:grid-cols-3 gap-4">
              <StatCard label="Total Lifetime Earnings" value="$28,450" icon={<Landmark className="w-5 h-5" />} />
              <StatCard label="This Month" value={`$${me.earned}`} icon={<Banknote className="w-5 h-5" />} accent="gold" />
              <StatCard label="Available for Payout" value={`$${me.pending}`} icon={<Hourglass className="w-5 h-5" />} />
            </div>
            <Btn onClick={() => addToast(`Payout request for $${me.pending} submitted (Demo)`)}>Request Payout</Btn>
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
