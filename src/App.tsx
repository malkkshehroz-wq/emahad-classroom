import React, { useEffect, useState } from 'react';
import { Bell, CheckCircle2, LogIn, LogOut, Menu, Moon, Sparkles, Sun, UserCheck, Video, X } from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { PublicSite } from './components/PublicSite';
import { StudentPortal } from './components/StudentPortal';
import { TeacherPortal } from './components/TeacherPortal';
import { Btn, Logo, Modal } from './components/UI';
import { VirtualClassroom } from './components/VirtualClassroom';
import { AppCtx } from './context/AppContext';
import {
  I18N,
  INITIAL_ASSIGNMENTS,
  INITIAL_BLOGS,
  INITIAL_CHATS,
  INITIAL_CLASSES,
  INITIAL_COURSES,
  INITIAL_INQUIRIES,
  INITIAL_PAYMENTS,
  INITIAL_PROGRAMS,
  INITIAL_SITE_CONFIG,
  INITIAL_STUDENTS,
  INITIAL_TEACHERS,
} from './data';
import {
  AuthUser,
  ColorThemeId,
  HeroBannerConfig,
  LangCode,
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

export default function App() {
  const [portal, setPortal] = useState<PortalMode>('public');
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [heroBanner, setHeroBanner] = useState<HeroBannerConfig>({
    imageUrl: '/src/assets/images/hero_emahad_seminary_1796154652332.jpg',
    title: '',
    subtitle: '',
  });
  const [roleAccess, setRoleAccess] = useState<Record<'teacher' | 'student', RoleModuleAccess>>({
    teacher: { ...FULL_ACCESS },
    student: { ...FULL_ACCESS },
  });
  const [userAccessOverrides, setUserAccessOverrides] = useState<Record<string, Partial<RoleModuleAccess>>>({});

  const [route, setRoute] = useState('/');
  const [lang, setLang] = useState<LangCode>('en');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [colorTheme, setColorTheme] = useState<ColorThemeId>(() => {
    try {
      const saved = localStorage.getItem('emahad_color_theme') as ColorThemeId | null;
      return saved || 'camel';
    } catch {
      return 'camel';
    }
  });
  const [teachers, setTeachers] = useState(INITIAL_TEACHERS);
  const [students, setStudents] = useState(INITIAL_STUDENTS);
  const [courses, setCourses] = useState(INITIAL_COURSES);
  const [classes, setClasses] = useState(INITIAL_CLASSES);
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

  const addToast = (msg: string) => {
    const id = Date.now() + Math.random();
    setToasts((p) => [...p, { id, msg }]);
    setTimeout(() => setToasts((p) => p.filter((x) => x.id !== id)), 3200);
  };

  const getEffectiveAccess = (role: UserRole, profileId?: string): RoleModuleAccess => {
    if (role === 'admin') return FULL_ACCESS;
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
    const defaultPortal: PortalMode =
      targetPortal || (user.role === 'admin' ? 'admin' : user.role === 'teacher' ? 'teacher' : 'student');
    setPortal(defaultPortal);
    setRoute('/');
    setMobileMenu(false);
    addToast(`Signed in as ${user.name} (${user.role})`);
  };

  const logoutUser = () => {
    setCurrentUser(null);
    setPortal('public');
    setRoute('/');
    setNotifOpen(false);
    setMobileMenu(false);
    addToast('Signed out cleanly');
  };

  const switchPortal = (pk: PortalMode) => {
    if (pk !== 'public' && !currentUser) {
      navigate('/auth');
      addToast('Please sign in first to access academy portals and classroom');
      return;
    }
    if (currentUser && currentUser.role !== 'admin') {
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
      setClassroomReturnPortal(portal === 'classroom' ? (currentUser?.role || 'student') : portal);
    }
    setPortal(pk);
    setMobileMenu(false);
  };

  const availablePortals: [PortalMode, string][] = (() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin') {
      return [
        ['public', 'Website'],
        ['admin', 'Admin'],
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
            <div className="bg-brand-800 text-white text-[11px] md:text-xs py-2 px-4 text-center font-medium flex items-center justify-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-brand-glow shrink-0" />
                <span>{siteConfig.topBannerText}</span>
              </span>
              <button
                onClick={() => {
                  setPortal('public');
                  setEnrollDrawerOpen(true);
                }}
                className="underline text-brand-glow font-bold whitespace-nowrap"
              >
                {siteConfig.topBannerCta}
              </button>
            </div>
          )}

          {/* Header & Auth-Gated Portal Navigation */}
          <header className="sticky top-0 z-40 h-16 bg-white/95 dark:bg-stone-900/95 backdrop-blur border-b border-stone-200 dark:border-stone-800 px-4">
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
                        className={`px-2.5 py-2 rounded-xl transition whitespace-nowrap shrink-0 ${
                          route === r ? 'bg-brand-100 dark:bg-brand-900 text-brand-700 dark:text-brand-glow font-bold' : 'hover:bg-stone-100 dark:hover:bg-stone-800'
                        }`}
                      >
                        {l}
                      </button>
                    ))}
                  </nav>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {currentUser && (
                  <div className="hidden sm:flex items-center bg-stone-100 dark:bg-stone-800 p-1 rounded-xl text-[11px] font-bold">
                    {availablePortals.map(([pk, pl]) => (
                      <button
                        key={pk}
                        onClick={() => switchPortal(pk)}
                        className={`px-2.5 py-1 rounded-lg transition whitespace-nowrap ${
                          portal === pk ? 'bg-brand-700 text-white shadow' : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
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
                  className="px-2 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold"
                >
                  <option value="en">EN (LTR)</option>
                  <option value="ar">AR (RTL)</option>
                  <option value="ur">UR (RTL)</option>
                </select>

                <button
                  onClick={() => setTheme((th) => (th === 'light' ? 'dark' : 'light'))}
                  className="w-9 h-9 rounded-xl border border-stone-200 dark:border-stone-700 flex items-center justify-center text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
                  title="Toggle Light / Dark Mode"
                >
                  {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-brand-glow" />}
                </button>

                {currentUser ? (
                  <>
                    <div className="relative">
                      <button
                        onClick={() => setNotifOpen(!notifOpen)}
                        aria-label="Notifications"
                        className="w-9 h-9 rounded-xl border border-stone-200 dark:border-stone-700 flex items-center justify-center text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition relative"
                      >
                        <Bell className="w-4 h-4" />
                        <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-1.5 end-1.5"></span>
                      </button>
                      {notifOpen && (
                        <div className="absolute end-0 mt-2 w-72 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-2xl p-3 space-y-2 text-xs z-50">
                          <div className="font-bold flex justify-between items-center">
                            <span>Notifications</span>
                            <button onClick={() => setNotifOpen(false)} aria-label="Close notifications" className="p-1 rounded hover:bg-stone-100 dark:hover:bg-stone-800">
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="p-2.5 rounded-xl bg-brand-50 dark:bg-brand-900/40 flex items-center gap-2">
                            <Video className="w-4 h-4 text-brand-700 dark:text-brand-300 shrink-0" />
                            <span>4 Live Lectures active now across seminary</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 flex items-center gap-2">
                            <UserCheck className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>Signed in as {currentUser.name} ({currentUser.role})</span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="hidden md:flex items-center gap-2 ps-2 border-s border-stone-200 dark:border-stone-700">
                      <span className="text-xs font-semibold text-stone-700 dark:text-stone-200 max-w-[120px] truncate">{currentUser.name}</span>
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
                  className="sm:hidden p-2 rounded-lg border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200"
                >
                  <Menu className="w-4 h-4" />
                </button>
              </div>
            </div>

            {mobileMenu && (
              <div className="sm:hidden mt-2 p-3 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-xl space-y-2 text-xs">
                {currentUser ? (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-stone-500">
                        Signed in: {currentUser.name} ({currentUser.role})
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
                )}
                <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-stone-100 dark:border-stone-800">
                  {[
                    ['/', t.home],
                    ['/courses', t.courses],
                    ['/teachers', t.teachers],
                    ['/about', t.about],
                    ['/contact', t.contact],
                  ].map(([r, l]) => (
                    <button key={r} onClick={() => navigate(r)} className="p-2 rounded-lg bg-stone-50 dark:bg-stone-800 font-semibold">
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
            {portal === 'admin' && currentUser?.role === 'admin' && <AdminPanel />}
            {portal === 'teacher' && currentUser && <TeacherPortal />}
            {portal === 'student' && currentUser && <StudentPortal />}
          </div>

          {portal === 'public' && (
            <footer className="bg-brand-shell text-stone-300 border-t border-stone-800">
              <div className="max-w-7xl mx-auto px-4 py-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
                <div className="space-y-3">
                  <Logo dark />
                  <p className="text-stone-400 leading-relaxed">{siteConfig.footerTagline}</p>
                  <div className="text-[11px] text-stone-400 space-y-1">
                    <div>{siteConfig.contactEmail}</div>
                    <div>{siteConfig.contactPhone}</div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="font-bold text-white uppercase tracking-wider">Seminary & Courses</div>
                  {[
                    ['/courses', 'Programs & Courses'],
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
                  <div className="font-bold text-white uppercase tracking-wider">Account & Portals</div>
                  {currentUser ? (
                    <>
                      {availablePortals
                        .filter(([pk]) => pk !== 'public')
                        .map(([pk, pl]) => (
                          <button key={pk} onClick={() => switchPortal(pk)} className="block hover:text-brand-glow">
                            {pl}
                          </button>
                        ))}
                      <button onClick={logoutUser} className="block text-brand-glow hover:underline">
                        Sign Out ({currentUser.role})
                      </button>
                    </>
                  ) : (
                    <>
                      <button onClick={() => navigate('/auth')} className="block hover:text-brand-glow">
                        Student Portal Login
                      </button>
                      <button onClick={() => navigate('/auth')} className="block hover:text-brand-glow">
                        Scholar / Teacher Login
                      </button>
                      <button onClick={() => navigate('/auth')} className="block hover:text-brand-glow">
                        Administrator Sign In
                      </button>
                    </>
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
                    Student / Scholar Application
                  </button>
                </div>
              </div>
              <div className="border-t border-stone-800 py-4 text-center text-[11px] text-stone-500">
                © 2026 eMahad International Islamic Seminary
              </div>
            </footer>
          )}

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
              <input required placeholder="Student Full Name" className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800" />
              <input
                required
                type="email"
                placeholder="Student Email Address"
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
              />
              <select className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800">
                <option>Alim / Aalima Program (Full Track)</option>
                <option>Short Islamic Course (4–8 Weeks)</option>
                <option>Tafsir, Hadith & Fiqh Sciences</option>
                <option>Classical Arabic (Nahw & Sarf)</option>
              </select>
              <select className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800">
                <option>Prefer Male Scholar</option>
                <option>Prefer Female Aalima</option>
                <option>Either Available Scholar</option>
              </select>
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
