import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BadgeCheck,
  BookMarked,
  BookOpen,
  CalendarDays,
  Camera,
  Check,
  Clock,
  Compass,
  Globe,
  GraduationCap,
  HelpCircle,
  Image as ImageIcon,
  Languages,
  Layers,
  LayoutGrid,
  List,
  LogIn,
  Mail,
  MapPin,
  MessageCircle,
  Minus,
  MoonStar,
  Phone,
  Play,
  Plus,
  Scale,
  Search,
  Send,
  ShieldCheck,
  Star,
  Upload,
  UserCircle,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HERO_BANNER_PRESETS, INITIAL_FAQS } from '../data';
import { BlogPost, Course, PublicInquiry, Student, Teacher, UserRole } from '../types';
import { Badge, Btn, Modal } from './UI';

const TeacherAvatar: React.FC<{ teacher: Teacher; size?: 'sm' | 'md' | 'lg' | 'xl' }> = ({ teacher, size = 'md' }) => {
  const cls =
    size === 'xl'
      ? 'w-24 h-24 rounded-3xl text-3xl'
      : size === 'lg'
      ? 'w-16 h-16 rounded-2xl text-xl'
      : size === 'sm'
      ? 'w-10 h-10 rounded-xl text-xs'
      : 'w-14 h-14 rounded-2xl text-lg';

  if (teacher.photoUrl) {
    return (
      <img
        src={teacher.photoUrl}
        alt={teacher.name}
        className={`${cls} object-cover shrink-0 border border-stone-200 dark:border-stone-700 shadow-sm`}
      />
    );
  }
  return (
    <div className={`${cls} ${teacher.color} text-white font-extrabold flex items-center justify-center shrink-0 shadow-sm`}>
      {teacher.initials}
    </div>
  );
};

export const PublicSite: React.FC = () => {
  const {
    route,
    navigate,
    t,
    teachers,
    students,
    setStudents,
    courses,
    setClasses,
    programs,
    siteConfig,
    setInquiries,
    enrollDrawerOpen,
    setEnrollDrawerOpen,
    enrollProgramId,
    setEnrollProgramId,
    askMeOpen,
    setAskMeOpen,
    blogs,
    addToast,
    setSelectedCourseId,
    setSelectedTeacherId,
    selectedCourseId,
    selectedTeacherId,
    currentUser,
    loginUser,
    heroBanner,
    setHeroBanner,
    getEffectiveAccess,
    setPortal,
    setClassroomReturnPortal,
    openTrialModal,
    enrolledIds,
    toggleEnroll,
  } = useApp();

  const [searchQ, setSearchQ] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [programFilter, setProgramFilter] = useState('All');
  const [levelFilter, setLevelFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [langFilter] = useState('All');
  const [maxPrice, setMaxPrice] = useState(150);
  const [sortBy, setSortBy] = useState('popular');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [tSubjFilter, setTSubjFilter] = useState('All');
  const [tLangFilter, setTLangFilter] = useState('All');
  const [tCountryFilter, setTCountryFilter] = useState('All');
  const [openFaq, setOpenFaq] = useState(0);
  const [activeBlog, setActiveBlog] = useState<BlogPost | null>(null);
  const [introVideoTeacher, setIntroVideoTeacher] = useState<Teacher | null>(null);
  const [loginRolePick, setLoginRolePick] = useState<UserRole>('student');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [quickStudentId, setQuickStudentId] = useState(students[0]?.id || 's1');
  const [quickTeacherId, setQuickTeacherId] = useState(teachers[0]?.id || 't1');
  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [customBannerUrl, setCustomBannerUrl] = useState(heroBanner.imageUrl);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  // Student Enroll Now Slide-Over Drawer State
  const [enrollForm, setEnrollForm] = useState({
    name: '',
    email: '',
    phone: '',
    country: 'United Kingdom',
    city: 'London',
    lang: 'en',
  });
  const [enrollCourseIds, setEnrollCourseIds] = useState<string[]>(['c1']);

  // Ask Me & Contact Inquiry Form State
  const [askForm, setAskForm] = useState({
    name: '',
    email: '',
    phone: '',
    programInterest: programs[0]?.title || 'Alim / Alimiyyah Full Degree Track',
    message: '',
  });
  const [contactForm, setContactForm] = useState({ name: '', email: '', phone: '', message: '' });

  const openEnrollDrawerForProgram = (programId?: string) => {
    const targetProg = programs.find((p) => p.id === programId) || programs.find((p) => p.visible) || programs[0];
    if (targetProg) {
      setEnrollProgramId(targetProg.id);
      setEnrollCourseIds(targetProg.courseIds.length ? [...targetProg.courseIds] : ['c1']);
    }
    setEnrollDrawerOpen(true);
  };

  const openEnrollDrawerForCourse = (courseId: string) => {
    const matchingProg = programs.find((p) => p.visible && p.courseIds.includes(courseId)) || programs.find((p) => p.visible) || programs[0];
    if (matchingProg) {
      setEnrollProgramId(matchingProg.id);
    }
    setEnrollCourseIds([courseId]);
    setEnrollDrawerOpen(true);
  };

  const handleEnrollSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = enrollForm.name.trim();
    const cleanEmail = enrollForm.email.trim();
    if (!cleanName || !cleanEmail) return;
    const chosenCourses = enrollCourseIds.length ? enrollCourseIds : ['c1'];
    const selectedProg = programs.find((p) => p.id === enrollProgramId);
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
    const newId = `s${Date.now()}`;
    const newStudent: Student = {
      id: newId,
      name: cleanName,
      email: cleanEmail,
      phone: enrollForm.phone.trim() || '+1 555 0100',
      country: enrollForm.country.trim() || 'International',
      city: enrollForm.city.trim() || 'Online',
      guardian: selectedProg?.title || 'Enrolled Online Student',
      initials,
      color: 'bg-brand-700',
      lang: enrollForm.lang || 'en',
      attendance: 100,
      progress: 0,
      status: 'Active',
      payStatus: 'Pending',
      courses: chosenCourses,
      assignedTeacherIds: derivedTeacherIds,
      joined: new Date().toISOString().slice(0, 10),
    };
    setStudents((prev) => [newStudent, ...prev]);
    setClasses((prev) =>
      prev.map((cl) =>
        chosenCourses.includes(cl.courseId) && !cl.students.includes(cleanName)
          ? { ...cl, students: [...cl.students, cleanName] }
          : cl
      )
    );
    setEnrollDrawerOpen(false);
    setEnrollForm({ name: '', email: '', phone: '', country: 'United Kingdom', city: 'London', lang: 'en' });
    addToast(`Enrolled in ${chosenCourses.length} course(s)! Opening your Student Portal.`);
    loginUser({ id: `u-${newId}`, role: 'student', name: cleanName, email: cleanEmail, profileId: newId }, 'student');
  };

  const handleAskMeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!askForm.name.trim() || !askForm.email.trim() || !askForm.message.trim()) return;
    const newInq: PublicInquiry = {
      id: `inq-${Date.now()}`,
      name: askForm.name.trim(),
      email: askForm.email.trim(),
      phone: askForm.phone.trim() || undefined,
      programInterest: askForm.programInterest,
      message: askForm.message.trim(),
      date: new Date().toISOString().slice(0, 10),
      status: 'New',
    };
    setInquiries((prev) => [newInq, ...prev]);
    setAskForm((p) => ({ ...p, name: '', email: '', phone: '', message: '' }));
    setAskMeOpen(false);
    addToast(`Your question has been sent to ${siteConfig.contactEmail}!`);
  };

  const handleBannerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setHeroImgFailed(false);
        setHeroBanner((prev) => ({ ...prev, imageUrl: reader.result as string }));
        setCustomBannerUrl(reader.result as string);
        addToast('Academy homepage banner photograph updated');
      }
    };
    reader.readAsDataURL(file);
  };

  const filteredCourses = useMemo(() => {
    const selectedProgObj = programFilter === 'All' ? null : programs.find((p) => p.id === programFilter);
    return courses
      .filter((c) => c.status === 'Published')
      .filter((c) => !selectedProgObj || selectedProgObj.courseIds.includes(c.id))
      .filter(
        (c) =>
          !searchQ ||
          c.title.toLowerCase().includes(searchQ.toLowerCase()) ||
          c.teacherName.toLowerCase().includes(searchQ.toLowerCase()) ||
          c.category.toLowerCase().includes(searchQ.toLowerCase())
      )
      .filter((c) => catFilter === 'All' || c.category === catFilter)
      .filter((c) => levelFilter === 'All' || c.level === levelFilter)
      .filter((c) => typeFilter === 'All' || c.classType === typeFilter)
      .filter((c) => langFilter === 'All' || c.language.includes(langFilter))
      .filter((c) => c.price <= maxPrice)
      .sort((a, b) =>
        sortBy === 'price-asc'
          ? a.price - b.price
          : sortBy === 'price-desc'
          ? b.price - a.price
          : sortBy === 'rating'
          ? b.rating - a.rating
          : b.students - a.students
      );
  }, [courses, programs, programFilter, searchQ, catFilter, levelFilter, typeFilter, langFilter, maxPrice, sortBy]);

  const filteredTeachers = useMemo(() => {
    return teachers
      .filter((x) => x.status === 'Approved')
      .filter(
        (x) =>
          !searchQ ||
          x.name.toLowerCase().includes(searchQ.toLowerCase()) ||
          x.specs.join(' ').toLowerCase().includes(searchQ.toLowerCase())
      )
      .filter((x) => tSubjFilter === 'All' || x.subjects.includes(tSubjFilter))
      .filter((x) => tLangFilter === 'All' || x.langs.includes(tLangFilter))
      .filter((x) => tCountryFilter === 'All' || x.country === tCountryFilter);
  }, [teachers, searchQ, tSubjFilter, tLangFilter, tCountryFilter]);

  const CourseCard: React.FC<{ c: Course }> = ({ c }) => (
    <div
      className={`bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-hidden shadow-sm hover:shadow-lg transition flex ${
        viewMode === 'list' && route === '/courses' ? 'flex-col md:flex-row' : 'flex-col'
      }`}
    >
      <div
        className={`bg-gradient-to-br ${c.gradient} p-5 text-white relative ${
          viewMode === 'list' && route === '/courses' ? 'md:w-72 shrink-0' : 'h-40'
        } flex flex-col justify-between`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold bg-white/15 backdrop-blur px-2.5 py-0.5 rounded-full">
            {c.category}
          </span>
          <span className="text-[11px] font-bold bg-brand-glow text-brand-950 px-2 py-0.5 rounded-full">
            {c.level}
          </span>
        </div>
        <div>
          <div className="text-xs text-brand-glow font-medium">
            {c.classType} · {c.weeks} Weeks ({c.sessions} Sessions)
          </div>
          <div className="text-lg font-bold leading-snug line-clamp-1">{c.title}</div>
        </div>
      </div>
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-full bg-brand-700 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
              {c.teacherName
                .split(' ')
                .slice(0, 2)
                .map((w) => w[0])
                .join('')}
            </div>
            <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">{c.teacherName}</span>
          </div>
          <p className="text-xs text-stone-500 dark:text-stone-400 line-clamp-2 mb-3">{c.desc}</p>
          <div className="flex flex-wrap items-center gap-3 text-xs text-stone-600 dark:text-stone-300">
            <span className="inline-flex items-center gap-1 text-amber-600 font-bold">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {c.rating}
            </span>
            <span>· {(c.books || []).length} Book{(c.books || []).length === 1 ? '' : 's'}</span>
            <span>· {c.students} Students</span>
            <span>· {c.language}</span>
          </div>
        </div>
        <div className="mt-4 pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between gap-2">
          <div>
            <span className="text-xl font-extrabold text-brand-700 dark:text-brand-300 tabular-nums">${c.price}</span>
            <span className="text-xs text-stone-400">/mo</span>
          </div>
          <div className="flex gap-2">
            <Btn
              size="sm"
              variant="outline"
              onClick={() => {
                setSelectedCourseId(c.id);
                navigate('/course-details');
              }}
            >
              Details
            </Btn>
            <Btn
              size="sm"
              onClick={() => {
                if (currentUser?.role === 'student') {
                  toggleEnroll(c.id);
                  addToast(`Enrollment updated for "${c.title}"`);
                } else {
                  openEnrollDrawerForCourse(c.id);
                }
              }}
            >
              {currentUser?.role === 'student' && enrolledIds.includes(c.id) ? (
                <>
                  <span>Enrolled</span>
                  <Check className="w-3.5 h-3.5" />
                </>
              ) : (
                'Enroll Now'
              )}
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );

  const renderPage = () => {
    // --- COURSE DETAILS PAGE ---
    if (route === '/course-details') {
      const c = courses.find((x) => x.id === selectedCourseId) || courses[0];
      const tObj = teachers.find((x) => x.id === c.teacherId) || teachers[0];
      return (
      <div className="max-w-7xl mx-auto px-4 py-10 space-y-10">
        <button
          onClick={() => navigate('/courses')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 dark:text-brand-300 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Course Marketplace
        </button>
        <div
          className={`rounded-3xl bg-gradient-to-r ${c.gradient} p-8 md:p-12 text-white shadow-xl grid lg:grid-cols-3 gap-8 items-center`}
        >
          <div className="lg:col-span-2 space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant="gold">{c.category}</Badge>
              <Badge variant="camel">{c.level}</Badge>
              <Badge variant="neutral">{c.classType}</Badge>
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold">{c.title}</h1>
            <p className="text-stone-200 max-w-2xl">{c.desc}</p>
            <div className="flex flex-wrap gap-6 text-sm pt-2">
              <span className="inline-flex items-center gap-1.5">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                {c.rating} Rating
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-brand-glow" />
                {c.students} Enrolled Students
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="w-4 h-4 text-brand-glow" />
                {c.weeks} Weeks · {c.sessions} Live Sessions
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-stone-300" />
                {c.schedule}
              </span>
            </div>
          </div>
          <div className="bg-white dark:bg-stone-900 text-stone-900 dark:text-white rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-extrabold tabular-nums">
                ${c.price}
                <span className="text-sm font-normal text-stone-500">/month</span>
              </span>
              <Badge variant="camel">Trial Available</Badge>
            </div>
            <Btn
              className="w-full"
              size="lg"
              onClick={() => {
                if (currentUser?.role === 'student') {
                  toggleEnroll(c.id);
                  addToast(`Enrollment updated for ${c.title}`);
                } else {
                  openEnrollDrawerForCourse(c.id);
                }
              }}
            >
              {currentUser?.role === 'student' && enrolledIds.includes(c.id) ? (
                <>
                  <span>Enrolled in Portal</span>
                  <Check className="w-4 h-4" />
                </>
              ) : (
                'Choose & Enroll Now'
              )}
            </Btn>
            <Btn className="w-full" variant="gold" onClick={() => openTrialModal(c.title)}>
              Book Academic Consultation
            </Btn>
            <p className="text-[11px] text-stone-500 text-center">Instant enrollment opens your Student Portal</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white dark:bg-stone-900 rounded-2xl p-6 border border-stone-200 dark:border-stone-800 grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-bold text-lg mb-3">Course Objectives</h3>
                <ul className="space-y-2 text-sm text-stone-600 dark:text-stone-300">
                  {c.objectives.map((o, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                      <span>{o}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-3">Learning Outcomes</h3>
                <ul className="space-y-2 text-sm text-stone-600 dark:text-stone-300">
                  {c.outcomes.map((o, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Award className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>{o}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="bg-white dark:bg-stone-900 rounded-2xl p-6 border border-stone-200 dark:border-stone-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-xl">Course Books & Assigned Faculty</h3>
                <Badge variant="camel">{(c.books || []).length} Classical / Core Books</Badge>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {(c.books || []).map((bk) => (
                  <div key={bk.id} className="p-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/50 space-y-1.5">
                    <div className="flex items-start gap-2">
                      <BookOpen className="w-4 h-4 text-brand-700 dark:text-brand-300 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold text-sm text-stone-900 dark:text-white">{bk.title}</div>
                        {bk.author && <div className="text-[11px] text-stone-500">{bk.author}</div>}
                      </div>
                    </div>
                    <div className="text-xs font-semibold text-brand-700 dark:text-brand-300 pt-1">
                      Taught by: {bk.teacherName}
                    </div>
                    {bk.schedule && <div className="text-[11px] text-stone-500">{bk.schedule}</div>}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-stone-900 rounded-2xl p-6 border border-stone-200 dark:border-stone-800 space-y-4">
              <h3 className="font-bold text-xl">Structured Curriculum</h3>
              {c.curriculum.map((m, i) => (
                <div key={i} className="border border-stone-200 dark:border-stone-800 rounded-xl p-4">
                  <div className="font-bold text-sm text-brand-700 dark:text-brand-300 mb-2">{m.title}</div>
                  <ul className="space-y-1.5 text-sm text-stone-600 dark:text-stone-300">
                    {m.lessons.map((l, j) => (
                      <li key={j} className="flex justify-between items-center gap-2">
                        <span className="inline-flex items-center gap-2">
                          <Play className="w-3.5 h-3.5 text-brand-600" />
                          {l}
                        </span>
                        <span className="text-xs text-stone-400">Live + PDF</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white dark:bg-stone-900 rounded-2xl p-6 border border-stone-200 dark:border-stone-800 space-y-4">
              <h3 className="font-bold text-lg">Course Instructor</h3>
              <div className="flex items-center gap-3">
                <TeacherAvatar teacher={tObj} size="md" />
                <div>
                  <div className="font-bold">{tObj.name}</div>
                  <div className="text-xs text-stone-500">{tObj.title}</div>
                </div>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-300">{tObj.bio}</p>
              <div className="flex flex-wrap gap-1.5">
                {tObj.islamic.map((q, i) => (
                  <Badge key={i} variant="gold">
                    {q}
                  </Badge>
                ))}
              </div>
              <Btn
                variant="outline"
                className="w-full"
                onClick={() => {
                  setSelectedTeacherId(tObj.id);
                  navigate('/teacher-profile');
                }}
              >
                View Full Scholar Profile
              </Btn>
            </div>

            <div className="bg-white dark:bg-stone-900 rounded-2xl p-6 border border-stone-200 dark:border-stone-800 space-y-3">
              <h3 className="font-bold text-lg">Student Reviews</h3>
              <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-amber-600">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className="w-3 h-3 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <span>5.0 · Omar Al-Khattab (Parent)</span>
                </div>
                <p className="text-stone-600 dark:text-stone-300">
                  "The live I’rab whiteboard breakdowns and Tafsir discussions transformed my classical Arabic comprehension within weeks."
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- SCHOLAR PROFILE PAGE ---
  if (route === '/teacher-profile') {
    const tObj = teachers.find((x) => x.id === selectedTeacherId) || teachers[0];
    const tCourses = courses.filter(
      (c) => c.teacherId === tObj.id || (c.books || []).some((b) => b.teacherId === tObj.id)
    );
    return (
      <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
        <button
          onClick={() => navigate('/teachers')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 dark:text-brand-300 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Scholars Directory
        </button>
        <div className="bg-white dark:bg-stone-900 rounded-3xl p-8 border border-stone-200 dark:border-stone-800 shadow-sm grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-5">
            <div className="flex flex-wrap items-center gap-5">
              <TeacherAvatar teacher={tObj} size="xl" />
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl md:text-3xl font-extrabold">{tObj.name}</h1>
                  {tObj.verified && (
                    <Badge variant="camel">
                      <BadgeCheck className="w-3.5 h-3.5" />
                      Verified Scholar
                    </Badge>
                  )}
                </div>
                <p className="text-brand-600 dark:text-brand-300 font-semibold">{tObj.title}</p>
                <p className="text-xs text-stone-500 mt-1 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {tObj.city}, {tObj.country}
                  </span>
                  <span>· {tObj.exp} Years Experience ·</span>
                  <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {tObj.rating} ({tObj.reviews} Reviews)
                  </span>
                </p>
              </div>
            </div>
            <p className="text-stone-600 dark:text-stone-300 leading-relaxed">{tObj.bio}</p>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-800/70">
                <div className="font-bold text-sm mb-2">Islamic & Ijazah Credentials</div>
                <ul className="text-xs space-y-1 text-stone-600 dark:text-stone-300">
                  {tObj.islamic.map((q, i) => (
                    <li key={i}>· {q}</li>
                  ))}
                </ul>
              </div>
              <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-800/70">
                <div className="font-bold text-sm mb-2">Academic Qualifications</div>
                <ul className="text-xs space-y-1 text-stone-600 dark:text-stone-300">
                  {tObj.academic.map((q, i) => (
                    <li key={i}>· {q}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div>
              <div className="font-bold text-sm mb-2">Courses Taught by {tObj.name}</div>
              <div className="grid sm:grid-cols-2 gap-4">
                {tCourses.map((c) => (
                  <CourseCard key={c.id} c={c} />
                ))}
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <div className="p-5 rounded-2xl bg-brand-shell text-white space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-brand-glow font-semibold">Introduction Video</span>
                <span className="text-xs font-mono">02:45</span>
              </div>
              <div
                onClick={() => setIntroVideoTeacher(tObj)}
                className="h-36 rounded-xl bg-gradient-to-br from-brand-800 to-brand-shell border border-white/10 flex flex-col items-center justify-center cursor-pointer hover:brightness-110 transition"
              >
                <div className="w-12 h-12 rounded-full bg-brand-400 text-brand-950 flex items-center justify-center shadow-lg">
                  <Play className="w-5 h-5 fill-brand-950 ms-0.5" />
                </div>
                <span className="text-xs mt-2">Preview Scholar Introduction</span>
              </div>
            </div>
            <div className="p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
              <div className="flex justify-between items-center">
                <span className="font-bold">1-on-1 Hourly Rate</span>
                <span className="text-2xl font-extrabold text-brand-700 dark:text-brand-300 tabular-nums">${tObj.rate}/hr</span>
              </div>
              <div className="text-xs text-stone-500">Available Hours ({tObj.tz}):</div>
              <div className="flex flex-wrap gap-1.5">
                {tObj.avail.map((a, i) => (
                  <Badge key={i} variant="neutral">
                    {a}
                  </Badge>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Btn size="sm" onClick={() => openTrialModal(`1-on-1 Trial with ${tObj.name}`)}>
                  Request Trial
                </Btn>
                <Btn size="sm" variant="outline" onClick={() => addToast(`Demo inquiry sent to ${tObj.name}`)}>
                  Contact
                </Btn>
              </div>
            </div>
          </div>
        </div>
        <Modal
          open={!!introVideoTeacher}
          onClose={() => setIntroVideoTeacher(null)}
          title={`Scholar Intro — ${introVideoTeacher?.name}`}
        >
          <div className="aspect-video rounded-xl bg-brand-shell flex flex-col items-center justify-center text-white p-6 text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-brand-700 flex items-center justify-center">
              <GraduationCap className="w-8 h-8 text-white" />
            </div>
            <p className="font-bold">{introVideoTeacher?.name}</p>
            <p className="text-xs text-stone-400 max-w-sm">
              Preview UI player for Phase 1. In production, streams the teacher's verified introduction video in HD.
            </p>
          </div>
        </Modal>
      </div>
    );
  }

  // --- COURSES & PROGRAMS PAGE (MERGED) ---
  if (route === '/courses' || route === '/programs') {
    const categories = [
      'All',
      ...Array.from(
        new Set(courses.filter((c) => c.status === 'Published').map((c) => c.category))
      ).filter(Boolean),
    ];
    const visiblePrograms = programs.filter((p) => p.visible);
    return (
      <div className="max-w-7xl mx-auto px-4 py-10 space-y-10">
        {/* Academic Programs & Tracks Integrated Inside Courses */}
        <div className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <Badge variant="gold">Structured Programs & Accredited Courses</Badge>
              <h1 className="text-3xl font-extrabold mt-2">{siteConfig.academyName} Programs & Courses</h1>
              <p className="text-sm text-stone-500 mt-1 max-w-2xl">
                Browse our complete Alim & Aalima degree tracks, Tafsir & Hadith specializations, and Short Islamic Courses — choose any program or course below to enroll immediately.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Btn variant="outline" onClick={() => setAskMeOpen(true)}>
                <HelpCircle className="w-4 h-4" />
                Ask Me
              </Btn>
              <Btn variant="gold" onClick={() => openEnrollDrawerForProgram(visiblePrograms[0]?.id)}>
                <GraduationCap className="w-4 h-4" />
                Enroll Now
              </Btn>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visiblePrograms.map((prog) => {
              const isSelected = programFilter === prog.id;
              return (
                <div
                  key={prog.id}
                  className={`bg-white dark:bg-stone-900 rounded-2xl border p-5 flex flex-col justify-between space-y-3 transition ${
                    isSelected ? 'border-brand-700 ring-2 ring-brand-500/25 shadow-md' : 'border-stone-200 dark:border-stone-800'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <Badge variant="camel">{prog.level}</Badge>
                      <span className="text-[11px] font-semibold text-stone-500">{prog.duration}</span>
                    </div>
                    <h2 className="font-extrabold text-base text-stone-900 dark:text-white leading-snug">{prog.title}</h2>
                    <div className="text-[11px] font-semibold text-brand-700 dark:text-brand-300">{prog.subtitle}</div>
                    <p className="text-xs text-stone-600 dark:text-stone-300 line-clamp-2">{prog.description}</p>
                    <div className="text-[11px] text-stone-500 font-medium">
                      {prog.courseIds.length} Included Course(s) · {prog.format}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-100 dark:border-stone-800">
                    <Btn
                      size="sm"
                      variant={isSelected ? 'primary' : 'outline'}
                      onClick={() => setProgramFilter(isSelected ? 'All' : prog.id)}
                    >
                      {isSelected ? 'Showing Track' : 'Filter Track'}
                    </Btn>
                    <Btn size="sm" variant="gold" className="ms-auto" onClick={() => openEnrollDrawerForProgram(prog.id)}>
                      Choose & Enroll
                    </Btn>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pt-2 border-t border-stone-200 dark:border-stone-800">
          <div>
            <Badge variant="camel">{filteredCourses.length} Available Courses</Badge>
            <h2 className="text-2xl font-extrabold mt-1">
              {programFilter === 'All'
                ? 'All Accredited Courses'
                : `${programs.find((p) => p.id === programFilter)?.title || 'Program'} Courses`}
            </h2>
            <p className="text-xs text-stone-500">Pick any individual course below to view syllabus & books or click Enroll Now.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {programFilter !== 'All' && (
              <Btn size="sm" variant="outline" onClick={() => setProgramFilter('All')}>
                Show All Courses
              </Btn>
            )}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm"
            >
              <option value="popular">Sort: Popularity</option>
              <option value="rating">Sort: Highest Rated</option>
              <option value="price-asc">Sort: Price Low → High</option>
              <option value="price-desc">Sort: Price High → Low</option>
            </select>
            <Btn size="sm" variant={viewMode === 'grid' ? 'primary' : 'outline'} onClick={() => setViewMode('grid')}>
              <LayoutGrid className="w-3.5 h-3.5" />
              Grid
            </Btn>
            <Btn size="sm" variant={viewMode === 'list' ? 'primary' : 'outline'} onClick={() => setViewMode('list')}>
              <List className="w-3.5 h-3.5" />
              List
            </Btn>
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-5 h-fit">
            <div>
              <label className="text-xs font-bold uppercase text-stone-500">Search</label>
              <div className="relative mt-1.5">
                <Search className="w-4 h-4 text-stone-400 absolute start-3 top-2.5" />
                <input
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Search course or scholar..."
                  className="w-full ps-9 pe-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-stone-500">Category</label>
              <div className="mt-2 space-y-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCatFilter(cat)}
                    className={`w-full text-start px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      catFilter === cat ? 'bg-brand-700 text-white' : 'hover:bg-stone-100 dark:hover:bg-stone-800'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-stone-500">Level</label>
              <select
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value)}
                className="w-full mt-1.5 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
              >
                <option value="All">All Levels</option>
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-stone-500">Class Format</label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full mt-1.5 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
              >
                <option value="All">All Formats</option>
                <option>One-to-One</option>
                <option>Group</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-stone-500">Max Price: ${maxPrice}/mo</label>
              <input
                type="range"
                min="40"
                max="150"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full mt-2 accent-brand-700"
              />
            </div>
            <Btn
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => {
                setSearchQ('');
                setCatFilter('All');
                setProgramFilter('All');
                setLevelFilter('All');
                setTypeFilter('All');
                setMaxPrice(150);
              }}
            >
              Reset Filters
            </Btn>
          </div>
          <div className={`lg:col-span-3 grid gap-5 ${viewMode === 'grid' ? 'md:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1'}`}>
            {filteredCourses.map((c) => (
              <CourseCard key={c.id} c={c} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // --- SCHOLARS DIRECTORY ---
  if (route === '/teachers') {
    const uniqueCountries = Array.from(new Set(teachers.map((tr) => tr.country)));
    return (
      <div className="max-w-7xl mx-auto px-4 py-10 space-y-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <Badge variant="camel">Al-Azhar · Madinah · Darul Uloom Scholars</Badge>
            <h1 className="text-3xl font-extrabold mt-2">{siteConfig.academyName} Certified Scholars</h1>
            <p className="text-sm text-stone-500 mt-1 max-w-2xl">
              Meet our verified scholars, Muhaddithin, and Aalima lecturers — where they studied, their classical Sanad & Ijazah credentials, and the exact books they teach.
            </p>
          </div>
          <Btn variant="gold" onClick={() => openEnrollDrawerForProgram()}>
            <GraduationCap className="w-4 h-4" />
            Enroll with Our Scholars
          </Btn>
        </div>

        <div className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800 grid sm:grid-cols-4 gap-3">
          <input
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="Search scholar, degree, or specialty..."
            className="px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
          />
          <select
            value={tSubjFilter}
            onChange={(e) => setTSubjFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
          >
            <option value="All">All Disciplines</option>
            <option>Alimiyyah Track</option>
            <option>Short Courses</option>
            <option>Tafsir & Quranic Sciences</option>
            <option>Hadith Sciences</option>
            <option>Fiqh & Usul</option>
            <option>Arabic & Literature</option>
          </select>
          <select
            value={tLangFilter}
            onChange={(e) => setTLangFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
          >
            <option value="All">All Languages</option>
            <option>English</option>
            <option>Arabic</option>
            <option>Urdu</option>
          </select>
          <select
            value={tCountryFilter}
            onChange={(e) => setTCountryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
          >
            <option value="All">All Countries</option>
            {uniqueCountries.map((country) => (
              <option key={country}>{country}</option>
            ))}
          </select>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTeachers.map((x) => {
            const taughtBooks = courses.flatMap((c) =>
              (c.books || []).filter((b) => b.teacherId === x.id).map((b) => b.title)
            );
            return (
              <div
                key={x.id}
                className="bg-white dark:bg-stone-900 rounded-3xl overflow-hidden border border-stone-200 dark:border-stone-800 shadow-sm hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <div className="p-5 bg-gradient-to-br from-brand-50 to-stone-50 dark:from-brand-950/60 dark:to-stone-900 border-b border-stone-100 dark:border-stone-800 flex items-center gap-4">
                    <TeacherAvatar teacher={x} size="lg" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-extrabold text-sm text-stone-900 dark:text-white truncate">{x.name}</h3>
                        {x.verified && <BadgeCheck className="w-4 h-4 text-brand-600 shrink-0" />}
                      </div>
                      <div className="text-xs text-brand-700 dark:text-brand-300 font-semibold line-clamp-1 mt-0.5">{x.title}</div>
                      <div className="text-[11px] text-stone-500 flex flex-wrap items-center gap-2 mt-1">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          From {x.city}, {x.country}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          {x.rating}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 space-y-3 text-xs">
                    <p className="text-stone-600 dark:text-stone-300 leading-relaxed line-clamp-3">{x.bio}</p>

                    <div className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-800/70 space-y-1.5">
                      <div className="font-bold text-[11px] uppercase tracking-wider text-stone-500">Education & Sanad</div>
                      <div className="text-stone-700 dark:text-stone-200 font-medium">
                        {x.academic[0] || x.islamic[0]}
                      </div>
                      {x.islamic[0] && (
                        <div className="text-[11px] text-brand-700 dark:text-brand-300 font-semibold">
                          Ijazah: {x.islamic.join(' · ')}
                        </div>
                      )}
                    </div>

                    {taughtBooks.length > 0 && (
                      <div>
                        <div className="text-[11px] font-bold text-stone-500 mb-1">Books & Texts Taught:</div>
                        <div className="text-[11px] text-stone-700 dark:text-stone-300 line-clamp-2">
                          {taughtBooks.join(' · ')}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {x.langs.map((lng) => (
                        <Badge key={lng} variant="neutral">
                          {lng}
                        </Badge>
                      ))}
                      <Badge variant="camel">{x.exp} yrs exp</Badge>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between gap-2">
                  <Btn
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelectedTeacherId(x.id);
                      navigate('/teacher-profile');
                    }}
                  >
                    Full Profile
                  </Btn>
                  <Btn size="sm" onClick={() => openEnrollDrawerForProgram()}>
                    Enroll / Trial
                  </Btn>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // --- ABOUT & VISION PAGE ---
  if (route === '/about') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-14 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <Badge variant="gold">{siteConfig.aboutBadge}</Badge>
          <h1 className="text-3xl md:text-4xl font-extrabold">{siteConfig.aboutHeadline}</h1>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-stone-900 p-7 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-brand-700 dark:text-brand-300">
              <BookOpen className="w-4 h-4" />
              <span>About Our Seminary</span>
            </div>
            <h2 className="text-xl font-extrabold text-stone-900 dark:text-white">{siteConfig.academyName}</h2>
            <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">{siteConfig.aboutBody}</p>
          </div>
          <div className="bg-white dark:bg-stone-900 p-7 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-brand-700 dark:text-brand-300">
              <Compass className="w-4 h-4" />
              <span>Our Vision</span>
            </div>
            <h2 className="text-xl font-extrabold text-stone-900 dark:text-white">Looking Ahead</h2>
            <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">{siteConfig.aboutVision}</p>
          </div>
        </div>
      </div>
    );
  }

  // --- BLOG PAGE ---
  if (route === '/blog') {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 space-y-8">
        <h1 className="text-3xl font-extrabold">Academy Journal & Reflections</h1>
        <div className="grid md:grid-cols-3 gap-6">
          {blogs.map((b) => (
            <div key={b.id} className="bg-white dark:bg-stone-900 rounded-2xl p-6 border border-stone-200 dark:border-stone-800 flex flex-col justify-between space-y-4">
              <div>
                <Badge variant="camel">{b.cat}</Badge>
                <h3 className="font-bold text-lg mt-3">{b.title}</h3>
                <p className="text-xs text-stone-500 mt-1">
                  {b.author} · {b.date} · {b.read}
                </p>
                <p className="text-sm text-stone-600 dark:text-stone-300 mt-3 line-clamp-3">{b.body}</p>
              </div>
              <Btn variant="outline" size="sm" onClick={() => setActiveBlog(b)}>
                Read Full Article
              </Btn>
            </div>
          ))}
        </div>
        <Modal open={!!activeBlog} onClose={() => setActiveBlog(null)} title={activeBlog?.title || ''}>
          <div className="space-y-3 text-sm text-stone-600 dark:text-stone-300">
            <div className="text-xs text-stone-400">
              By {activeBlog?.author} · {activeBlog?.date}
            </div>
            <p className="leading-relaxed">{activeBlog?.body}</p>
            <p className="leading-relaxed">
              Join our upcoming live sessions to apply these methods directly with certified eMahad faculty.
            </p>
          </div>
        </Modal>
      </div>
    );
  }

  // --- CONTACT PAGE ---
  if (route === '/contact') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-white dark:bg-stone-900 rounded-3xl p-8 border border-stone-200 dark:border-stone-800 grid md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <Badge variant="camel">Global Admissions Desk</Badge>
            <h1 className="text-3xl font-extrabold">Contact {siteConfig.academyName}</h1>
            <p className="text-sm text-stone-500">
              Questions about Alimiyyah curriculum, Short Courses, female faculty availability, or admissions? Reach us directly.
            </p>
            <div className="text-sm space-y-3 pt-2">
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-brand-700 dark:text-brand-300 shrink-0" />
                <span>{siteConfig.contactEmail}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-brand-700 dark:text-brand-300 shrink-0" />
                <span>{siteConfig.contactPhone}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <MessageCircle className="w-4 h-4 text-brand-700 dark:text-brand-300 shrink-0" />
                <span>WhatsApp: {siteConfig.whatsappNumber}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-brand-700 dark:text-brand-300 shrink-0" />
                <span>{siteConfig.campusLocation} · {siteConfig.officeHours}</span>
              </div>
            </div>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) return;
              const entry: PublicInquiry = {
                id: `inq-${Date.now()}`,
                name: contactForm.name.trim(),
                email: contactForm.email.trim(),
                phone: contactForm.phone.trim() || undefined,
                programInterest: 'General Contact',
                message: contactForm.message.trim(),
                date: new Date().toISOString().slice(0, 10),
                status: 'New',
              };
              setInquiries((prev) => [entry, ...prev]);
              setContactForm({ name: '', email: '', phone: '', message: '' });
              addToast(`Message sent to ${siteConfig.contactEmail}!`);
            }}
            className="space-y-3"
          >
            <input
              required
              value={contactForm.name}
              onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Full Name"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
            />
            <input
              required
              type="email"
              value={contactForm.email}
              onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="Email Address (Gmail / Personal)"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
            />
            <input
              value={contactForm.phone}
              onChange={(e) => setContactForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="Phone / WhatsApp Number"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
            />
            <textarea
              required
              rows={4}
              value={contactForm.message}
              onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
              placeholder="How can our academic advisors help?"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
            />
            <Btn type="submit" className="w-full">
              <Send className="w-4 h-4" />
              Send Message
            </Btn>
          </form>
        </div>
      </div>
    );
  }

  // --- LEGAL PAGE ---
  if (route === '/legal') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-6">
        <h1 className="text-3xl font-extrabold">Privacy Policy, Terms & Refund Policy</h1>
        {[
          ['Privacy & Child Safety Policy', 'All live classes are encrypted and moderated. Female-only and youth sessions follow strict safeguarding protocols with optional parent observer access.'],
          ['Terms & Academic Conduct', 'Students and teachers agree to uphold Islamic adab, punctuality, and academic integrity inside virtual classrooms.'],
          ['100% Satisfaction & Refund Policy', 'Unused monthly sessions may be rescheduled up to 6 hours prior or refunded within 14 days of initial enrollment.'],
        ].map(([h, p], i) => (
          <div key={i} className="bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-200 dark:border-stone-800">
            <h3 className="font-bold text-lg mb-1">{h}</h3>
            <p className="text-sm text-stone-600 dark:text-stone-300">{p}</p>
          </div>
        ))}
      </div>
    );
  }

  // --- CLEAN ROLE-TOGGLE AUTH PAGE ---
  if (route === '/auth') {
    const handleRoleSignIn = (e: React.FormEvent) => {
      e.preventDefault();
      const lower = loginEmail.trim().toLowerCase();
      if (loginRolePick === 'admin') {
        loginUser(
          { id: 'u-admin', role: 'admin', name: 'Seminary Principal', email: lower || 'admin@emahad.edu' },
          'admin'
        );
        return;
      }
      if (loginRolePick === 'teacher') {
        const matchedT =
          teachers.find((x) => x.email.toLowerCase() === lower) ||
          teachers.find((x) => x.id === quickTeacherId) ||
          teachers[0];
        loginUser(
          { id: `u-${matchedT.id}`, role: 'teacher', name: matchedT.name, email: matchedT.email, profileId: matchedT.id },
          'teacher'
        );
        return;
      }
      const matchedS =
        students.find((x) => x.email.toLowerCase() === lower) ||
        students.find((x) => x.id === quickStudentId) ||
        students[0];
      loginUser(
        { id: `u-${matchedS.id}`, role: 'student', name: matchedS.name, email: matchedS.email, profileId: matchedS.id },
        'student'
      );
    };

    const roleTabs: { id: UserRole; label: string; icon: React.ReactNode }[] = [
      { id: 'student', label: 'Student', icon: <GraduationCap className="w-4 h-4" /> },
      { id: 'teacher', label: 'Teacher', icon: <UserCircle className="w-4 h-4" /> },
      { id: 'admin', label: 'Admin', icon: <ShieldCheck className="w-4 h-4" /> },
    ];

    const emailPlaceholder =
      loginRolePick === 'student'
        ? 'student@emahad.edu'
        : loginRolePick === 'teacher'
        ? 'scholar@emahad.edu'
        : 'admin@emahad.edu';

    return (
      <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-xl p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-1.5">
            <h1 className="text-2xl font-extrabold text-stone-900 dark:text-white">
              Sign in to {siteConfig.academyName}
            </h1>
            <p className="text-xs text-stone-500">
              Select your portal role above, then enter your account credentials.
            </p>
          </div>

          {/* Clean Top Role Selector Buttons */}
          <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-stone-100 dark:bg-stone-800">
            {roleTabs.map((rt) => {
              const active = loginRolePick === rt.id;
              return (
                <button
                  key={rt.id}
                  type="button"
                  onClick={() => {
                    setLoginRolePick(rt.id);
                    setLoginEmail('');
                    setLoginPassword('');
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold transition ${
                    active
                      ? 'bg-brand-700 text-white shadow-sm'
                      : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  {rt.icon}
                  <span>{rt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Single Clean Form for Selected Role */}
          <form onSubmit={handleRoleSignIn} className="space-y-4 text-xs">
            <div>
              <label className="font-bold block mb-1.5 text-stone-700 dark:text-stone-200">
                {loginRolePick === 'student'
                  ? 'Student Email'
                  : loginRolePick === 'teacher'
                  ? 'Teacher / Scholar Email'
                  : 'Admin Email'}
              </label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder={emailPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm outline-none focus:border-brand-600"
              />
            </div>

            <div>
              <label className="font-bold block mb-1.5 text-stone-700 dark:text-stone-200">Password</label>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm outline-none focus:border-brand-600"
              />
            </div>

            {loginRolePick === 'student' && (
              <div>
                <label className="font-bold block mb-1.5 text-stone-500">Quick Student Profile (Optional)</label>
                <select
                  value={quickStudentId}
                  onChange={(e) => setQuickStudentId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — {s.email}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {loginRolePick === 'teacher' && (
              <div>
                <label className="font-bold block mb-1.5 text-stone-500">Quick Teacher Profile (Optional)</label>
                <select
                  value={quickTeacherId}
                  onChange={(e) => setQuickTeacherId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs"
                >
                  {teachers.map((tr) => (
                    <option key={tr.id} value={tr.id}>
                      {tr.name} — {tr.email}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <Btn type="submit" size="lg" className="w-full">
              <LogIn className="w-4 h-4" />
              <span>
                Sign In as {loginRolePick === 'student' ? 'Student' : loginRolePick === 'teacher' ? 'Teacher' : 'Admin'}
              </span>
            </Btn>
          </form>

          {loginRolePick === 'student' && (
            <div className="pt-3 border-t border-stone-100 dark:border-stone-800 text-center space-y-2">
              <p className="text-[11px] text-stone-500">New to {siteConfig.academyName}?</p>
              <Btn variant="gold" size="sm" className="w-full" onClick={() => openEnrollDrawerForProgram()}>
                Enroll as a New Student
              </Btn>
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- HOMEPAGE ---
  const getCategoryIcon = (catName: string) => {
    const low = catName.toLowerCase();
    if (low.includes('alim')) return <GraduationCap className="w-5 h-5 text-brand-700 dark:text-brand-300" />;
    if (low.includes('short')) return <BookMarked className="w-5 h-5 text-brand-600 dark:text-brand-glow" />;
    if (low.includes('tafsir') || low.includes('quran')) return <BookOpen className="w-5 h-5 text-brand-700 dark:text-brand-300" />;
    if (low.includes('fiqh') || low.includes('usul')) return <Scale className="w-5 h-5 text-brand-600 dark:text-brand-glow" />;
    if (low.includes('hadith')) return <MoonStar className="w-5 h-5 text-brand-700 dark:text-brand-300" />;
    return <Languages className="w-5 h-5 text-brand-600 dark:text-brand-glow" />;
  };

  const publishedCourses = courses.filter((c) => c.status === 'Published');
  const categoryItems = Array.from(new Set(publishedCourses.map((c) => c.category)))
    .filter(Boolean)
    .slice(0, 6)
    .map((cat) => {
      const cnt = publishedCourses.filter((c) => c.category === cat).length;
      return {
        icon: getCategoryIcon(cat),
        title: cat,
        cnt: `${cnt} Course${cnt === 1 ? '' : 's'}`,
        filterVal: cat,
      };
    });

  const canEnterClassroom =
    currentUser &&
    (currentUser.role === 'admin' || getEffectiveAccess(currentUser.role, currentUser.profileId).classroom);

  return (
    <div className="space-y-16 pb-16">
      {/* Top Full-Bleed Campus Hero, Search Bar & Camel Bronze Pillar Strip */}
      <div>
        <section className="relative overflow-hidden bg-brand-950 text-white min-h-[470px] md:min-h-[540px] flex items-center">
          {/* Campus / Academy Banner Image with Styled Fallback */}
          {!heroImgFailed && heroBanner.imageUrl ? (
            <img
              src={heroBanner.imageUrl}
              alt="eMahad International Islamic Seminary Campus"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-brand-950 via-brand-800 to-brand-shell islamic-grid" />
          )}

          {/* Directional Dark Contrast Scrim for Crisp Text Readability */}
          <div className="absolute inset-0 bg-gradient-to-r from-brand-950/92 via-brand-900/75 to-brand-950/35" />

          <div className="max-w-7xl mx-auto w-full px-4 py-16 md:py-24 relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-2xl space-y-5">
              <div className="inline-flex items-center gap-2 text-brand-glow text-xs font-semibold tracking-wide">
                <Compass className="w-4 h-4 shrink-0" />
                <span>{siteConfig.badgeLine}</span>
              </div>
              <h1 className="text-3xl md:text-5xl font-extrabold leading-tight [text-wrap:balance] text-white">
                {heroBanner.title || t.heroTitle}
              </h1>
              <p className="text-brand-100 text-base md:text-lg max-w-xl leading-relaxed">
                {heroBanner.subtitle || t.heroDesc}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Btn variant="gold" size="lg" onClick={() => openEnrollDrawerForProgram()}>
                  <GraduationCap className="w-4 h-4" />
                  <span>Enroll Now</span>
                </Btn>
                <Btn
                  variant="outline"
                  size="lg"
                  className="!border-white/35 !text-white hover:!bg-white/10 backdrop-blur-sm"
                  onClick={() => navigate('/courses')}
                >
                  <Layers className="w-4 h-4" />
                  <span>Explore Courses & Programs</span>
                </Btn>
                <Btn
                  variant="outline"
                  size="lg"
                  className="!border-white/35 !text-white hover:!bg-white/10 backdrop-blur-sm"
                  onClick={() => setAskMeOpen(true)}
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Ask Me</span>
                </Btn>
                {canEnterClassroom && (
                  <Btn
                    variant="outline"
                    size="lg"
                    className="!border-white/35 !text-white hover:!bg-white/10 backdrop-blur-sm"
                    onClick={() => {
                      setClassroomReturnPortal('public');
                      setPortal('classroom');
                    }}
                  >
                    <Video className="w-4 h-4" />
                    <span>Enter Lecture Studio</span>
                  </Btn>
                )}
              </div>
            </div>

            {currentUser?.role === 'admin' && (
              <div className="self-start lg:self-end">
                <button
                  onClick={() => {
                    setCustomBannerUrl(heroBanner.imageUrl);
                    setBannerModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-shell/90 hover:bg-brand-shell border border-brand-400/50 text-xs font-bold text-brand-glow shadow-xl backdrop-blur-md transition whitespace-nowrap"
                >
                  <Camera className="w-4 h-4" />
                  <span>Change Academy Banner Photo</span>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Full-Width Course Search Bar Strip (Directly Below Hero Photo) */}
        <section className="bg-brand-shell border-y border-stone-800 py-5 px-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigate('/courses');
            }}
            className="max-w-2xl mx-auto flex bg-white dark:bg-stone-900 rounded-xl overflow-hidden shadow-md border border-stone-200 dark:border-stone-700"
          >
            <div className="flex-1 flex items-center px-3.5 gap-2.5">
              <Search className="w-4 h-4 text-stone-400 shrink-0" />
              <input
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder={t.searchPh}
                className="w-full py-2.5 text-sm text-stone-900 dark:text-white bg-transparent outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-5 bg-brand-700 hover:bg-brand-600 text-white text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search</span>
            </button>
          </form>
        </section>

        {/* Warm Brand 3-Column Seminary Pillar Strip */}
        <section className="bg-gradient-to-r from-brand-800 via-brand-700 to-brand-600 text-white py-12 px-4">
          <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-8 text-center">
            {siteConfig.pillars.map((item, idx) => (
              <div key={item.title} className="space-y-2.5 px-3">
                {idx === 0 ? (
                  <GraduationCap className="w-9 h-9 text-brand-glow mx-auto" strokeWidth={1.6} />
                ) : idx === 1 ? (
                  <BookMarked className="w-9 h-9 text-brand-glow mx-auto" strokeWidth={1.6} />
                ) : (
                  <Video className="w-9 h-9 text-brand-glow mx-auto" strokeWidth={1.6} />
                )}
                <h3 className="font-bold text-base text-white">{item.title}</h3>
                <p className="text-xs text-brand-100/95 leading-relaxed max-w-xs mx-auto">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Admin Hero Banner Customizer Modal */}
      <Modal open={bannerModalOpen} onClose={() => setBannerModalOpen(false)} title="Customize Academy Homepage Banner" maxWidth="max-w-2xl">
        <div className="space-y-5 text-xs">
          <div className="rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-700 h-44 bg-brand-950 relative">
            <img src={heroBanner.imageUrl} alt="Banner Preview" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent flex items-end p-4 text-white">
              <div className="font-bold text-sm">{heroBanner.title || t.heroTitle}</div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="flex items-center justify-center gap-2 p-3 rounded-xl border-2 border-dashed border-brand-400 bg-brand-50 dark:bg-brand-900/30 text-brand-800 dark:text-brand-200 font-bold cursor-pointer hover:bg-brand-100/80 transition">
              <Upload className="w-4 h-4" />
              <span>Upload Academy Photo (JPG / PNG)</span>
              <input type="file" accept="image/*" onChange={handleBannerUpload} className="hidden" />
            </label>
            <div className="flex gap-2">
              <input
                value={customBannerUrl}
                onChange={(e) => setCustomBannerUrl(e.target.value)}
                placeholder="Or paste image URL..."
                className="flex-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
              />
              <Btn
                size="sm"
                onClick={() => {
                  if (!customBannerUrl.trim()) return;
                  setHeroImgFailed(false);
                  setHeroBanner((p) => ({ ...p, imageUrl: customBannerUrl.trim() }));
                  addToast('Custom banner URL applied');
                }}
              >
                Apply
              </Btn>
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-bold text-stone-500 uppercase">Theme-Matched eMahad Campus Presets</div>
            <div className="grid grid-cols-2 gap-3">
              {HERO_BANNER_PRESETS.map((pr) => (
                <button
                  key={pr.id}
                  onClick={() => {
                    setHeroImgFailed(false);
                    setHeroBanner((p) => ({ ...p, imageUrl: pr.url }));
                    setCustomBannerUrl(pr.url);
                    addToast(`Applied preset: ${pr.label}`);
                  }}
                  className={`rounded-xl overflow-hidden border text-start transition ${
                    heroBanner.imageUrl === pr.url ? 'border-brand-600 ring-2 ring-brand-500/40' : 'border-stone-200 dark:border-stone-700'
                  }`}
                >
                  <img src={pr.url} alt={pr.label} className="w-full h-24 object-cover" />
                  <div className="p-2 font-bold flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-brand-600" />
                    <span className="truncate">{pr.label}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold block mb-1">Banner Headline</label>
              <input
                value={heroBanner.title}
                onChange={(e) => setHeroBanner((p) => ({ ...p, title: e.target.value }))}
                placeholder={t.heroTitle}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Banner Subtitle</label>
              <input
                value={heroBanner.subtitle}
                onChange={(e) => setHeroBanner((p) => ({ ...p, subtitle: e.target.value }))}
                placeholder="Leave blank for multilingual default..."
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
              />
            </div>
          </div>
        </div>
      </Modal>

      {/* Popular Categories */}
      <section className="max-w-7xl mx-auto px-4 space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <Badge variant="camel">Academic Tracks</Badge>
            <h2 className="text-2xl md:text-3xl font-extrabold mt-2">Popular Course Categories</h2>
          </div>
          <Btn variant="ghost" onClick={() => navigate('/courses')}>
            <span>View All</span>
            <ArrowRight className="w-4 h-4" />
          </Btn>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {categoryItems.map((cat) => (
            <button
              key={cat.title}
              onClick={() => {
                setCatFilter(cat.filterVal);
                navigate('/courses');
              }}
              className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 hover:border-brand-600 transition text-start space-y-3 shadow-sm"
            >
              <div className="w-10 h-10 rounded-xl bg-brand-100 dark:bg-brand-900 flex items-center justify-center">
                {cat.icon}
              </div>
              <div>
                <div className="font-bold text-sm">{cat.title}</div>
                <div className="text-xs text-stone-500 mt-0.5">{cat.cnt}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Courses */}
      <section className="max-w-7xl mx-auto px-4 space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <Badge variant="gold">Top Rated Programs</Badge>
            <h2 className="text-2xl md:text-3xl font-extrabold mt-2">Featured Courses</h2>
          </div>
          <Btn variant="outline" onClick={() => navigate('/courses')}>
            Explore All Courses ({publishedCourses.length})
          </Btn>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses
            .filter((c) => c.featured)
            .slice(0, 6)
            .map((c) => (
              <CourseCard key={c.id} c={c} />
            ))}
        </div>
      </section>

      {/* Popular Scholars Preview */}
      <section className="max-w-7xl mx-auto px-4 space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <Badge variant="camel">Al-Azhar & Madinah Alumni</Badge>
            <h2 className="text-2xl md:text-3xl font-extrabold mt-2">Meet Our Certified Scholars</h2>
          </div>
          <Btn variant="outline" onClick={() => navigate('/teachers')}>
            View All Scholars ({teachers.length})
          </Btn>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {teachers.slice(0, 4).map((x) => (
            <div
              key={x.id}
              onClick={() => {
                setSelectedTeacherId(x.id);
                navigate('/teacher-profile');
              }}
              className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 cursor-pointer hover:shadow-md transition space-y-3"
            >
              <TeacherAvatar teacher={x} size="md" />
              <div>
                <div className="font-bold text-sm">{x.name}</div>
                <div className="text-xs text-brand-600 dark:text-brand-300">{x.title}</div>
                <div className="text-[11px] text-stone-500 mt-0.5">{x.academic[0] || x.islamic[0]}</div>
              </div>
              <div className="text-xs text-stone-500 flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>
                  {x.rating} · {x.exp} yrs · From {x.city}, {x.country}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className="max-w-4xl mx-auto px-4 space-y-4">
        <div className="text-center space-y-1.5">
          <Badge variant="gold">Help Center</Badge>
          <h2 className="text-2xl font-extrabold">Frequently Asked Questions</h2>
        </div>
        <div className="space-y-2">
          {INITIAL_FAQS.map((f, i) => (
            <div key={i} className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-hidden">
              <button
                onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                className="w-full px-5 py-3.5 text-start font-bold text-sm flex justify-between items-center gap-2"
              >
                <span>{f.q}</span>
                {openFaq === i ? <Minus className="w-4 h-4 shrink-0 text-stone-500" /> : <Plus className="w-4 h-4 shrink-0 text-stone-500" />}
              </button>
              {openFaq === i && <div className="px-5 pb-4 text-xs text-stone-600 dark:text-stone-300">{f.a}</div>}
            </div>
          ))}
        </div>
      </section>

      {/* Enroll & Ask Me CTA */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="bg-gradient-to-r from-brand-700 to-brand-500 rounded-3xl p-8 md:p-12 text-white flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-2xl md:text-3xl font-extrabold">Ready to Begin Your Structured Study?</h2>
            <p className="text-sm text-brand-100">
              Enroll as a student in your chosen Program or ask our academic advisors directly via {siteConfig.contactEmail}.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Btn variant="gold" size="lg" onClick={() => openEnrollDrawerForProgram()}>
              Enroll Now (Student)
            </Btn>
            <Btn variant="secondary" size="lg" onClick={() => setAskMeOpen(true)}>
              <MessageCircle className="w-4 h-4" />
              Ask Me
            </Btn>
          </div>
        </div>
      </section>
    </div>
    );
  };

  return (
    <>
      {renderPage()}

      {/* Persistent Floating "Ask Me" Button for Public Visitors */}
      <button
        onClick={() => setAskMeOpen(true)}
        className="fixed bottom-6 end-6 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-brand-700 hover:bg-brand-800 text-white text-xs font-extrabold shadow-2xl border border-brand-400/50 transition"
      >
        <MessageCircle className="w-4 h-4 text-brand-glow" />
        <span>Ask Me · Admissions</span>
      </button>

      {/* "Ask Me" Direct Viewer Inquiry Modal */}
      <Modal open={askMeOpen} onClose={() => setAskMeOpen(false)} title={`Ask ${siteConfig.academyName} Academic Desk`} maxWidth="max-w-lg">
        <div className="space-y-4 text-xs">
          <div className="p-3.5 rounded-2xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800 space-y-1.5">
            <div className="font-bold text-brand-800 dark:text-brand-200">Direct Contact Details (Editable in Admin Website CMS)</div>
            <div className="flex flex-wrap gap-3 text-stone-700 dark:text-stone-300">
              <span className="inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5 text-brand-700" /> {siteConfig.contactEmail}</span>
              <span className="inline-flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5 text-brand-700" /> {siteConfig.whatsappNumber}</span>
              <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-brand-700" /> {siteConfig.contactPhone}</span>
            </div>
          </div>

          <form onSubmit={handleAskMeSubmit} className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-2.5">
              <input
                required
                value={askForm.name}
                onChange={(e) => setAskForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Your Full Name *"
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
              />
              <input
                required
                type="email"
                value={askForm.email}
                onChange={(e) => setAskForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="Your Email / Gmail *"
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <input
                value={askForm.phone}
                onChange={(e) => setAskForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="WhatsApp / Contact Phone"
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
              />
              <select
                value={askForm.programInterest}
                onChange={(e) => setAskForm((p) => ({ ...p, programInterest: e.target.value }))}
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
              >
                {programs.map((p) => (
                  <option key={p.id} value={p.title}>
                    {p.title}
                  </option>
                ))}
                <option value="General Inquiry">General Question</option>
              </select>
            </div>
            <textarea
              required
              rows={3}
              value={askForm.message}
              onChange={(e) => setAskForm((p) => ({ ...p, message: e.target.value }))}
              placeholder="Write your question about timings, books, courses, or admissions..."
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
            />
            <Btn type="submit" className="w-full">
              <Send className="w-3.5 h-3.5" />
              Send Question to {siteConfig.academyName}
            </Btn>
          </form>
        </div>
      </Modal>

      {/* Student-Only "Enroll Now" Slide-Over Drawer */}
      {enrollDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white dark:bg-stone-900 h-full shadow-2xl border-s border-stone-200 dark:border-stone-800 flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
            <div className="p-5 bg-brand-800 text-white flex items-center justify-between gap-3">
              <div>
                <Badge variant="gold">Students Only · Instant Onboarding</Badge>
                <h2 className="text-lg font-extrabold mt-1">Enroll Now — Choose Your Program</h2>
                <p className="text-[11px] text-brand-100">
                  Teachers & Admin sign in separately via the Login page.
                </p>
              </div>
              <button
                onClick={() => setEnrollDrawerOpen(false)}
                aria-label="Close enrollment drawer"
                className="p-2 rounded-xl hover:bg-white/15 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEnrollSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="font-bold block mb-1">Student Full Name *</label>
                  <input
                    required
                    value={enrollForm.name}
                    onChange={(e) => setEnrollForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. Ayesha Siddiqa"
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Email / Gmail Address *</label>
                  <input
                    required
                    type="email"
                    value={enrollForm.email}
                    onChange={(e) => setEnrollForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="student@gmail.com"
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Contact / WhatsApp *</label>
                  <input
                    required
                    value={enrollForm.phone}
                    onChange={(e) => setEnrollForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="+44 7700 900123"
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Country *</label>
                  <input
                    required
                    value={enrollForm.country}
                    onChange={(e) => setEnrollForm((p) => ({ ...p, country: e.target.value }))}
                    placeholder="Pakistan / UK / USA / UAE..."
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">City</label>
                  <input
                    value={enrollForm.city}
                    onChange={(e) => setEnrollForm((p) => ({ ...p, city: e.target.value }))}
                    placeholder="London / Lahore / Chicago..."
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold block mb-1">Select Academic Program *</label>
                <select
                  value={enrollProgramId}
                  onChange={(e) => {
                    const pid = e.target.value;
                    setEnrollProgramId(pid);
                    const prog = programs.find((p) => p.id === pid);
                    if (prog && prog.courseIds.length > 0) {
                      setEnrollCourseIds([...prog.courseIds]);
                    }
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-brand-400 dark:border-brand-700 bg-brand-50/60 dark:bg-stone-800 font-bold"
                >
                  {programs
                    .filter((p) => p.visible)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.duration})
                      </option>
                    ))}
                </select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold">Select Your Courses & Books ({enrollCourseIds.length} Selected)</label>
                  <span className="text-[11px] text-stone-500">Unlocks matching classrooms</span>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto pe-1">
                  {courses
                    .filter((c) => c.status === 'Published')
                    .map((c) => {
                      const picked = enrollCourseIds.includes(c.id);
                      return (
                        <label
                          key={c.id}
                          className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition ${
                            picked ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/40' : 'border-stone-200 dark:border-stone-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={picked}
                            onChange={() =>
                              setEnrollCourseIds((prev) =>
                                prev.includes(c.id) ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                              )
                            }
                            className="w-4 h-4 accent-brand-700 mt-0.5 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-stone-900 dark:text-white">{c.title}</div>
                            <div className="text-[11px] text-stone-500">
                              Lead: {c.teacherName} · {(c.books || []).length} Book(s) · ${c.price}/mo
                            </div>
                          </div>
                        </label>
                      );
                    })}
                </div>
              </div>

              <div className="pt-2 space-y-2">
                <Btn type="submit" size="lg" variant="gold" className="w-full">
                  <GraduationCap className="w-4 h-4" />
                  <span>Complete Student Enrollment & Enter Portal</span>
                </Btn>
                <div className="text-center text-[11px] text-stone-500">
                  Already registered or logging in as Teacher / Admin?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setEnrollDrawerOpen(false);
                      navigate('/auth');
                    }}
                    className="font-bold text-brand-700 dark:text-brand-300 underline"
                  >
                    Go to Login
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
