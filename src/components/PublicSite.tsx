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
  Image as ImageIcon,
  Languages,
  LayoutGrid,
  List,
  LogIn,
  Mail,
  MapPin,
  Minus,
  MoonStar,
  Phone,
  Play,
  Plus,
  Scale,
  Search,
  ShieldCheck,
  Star,
  Upload,
  UserCircle,
  Users,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HERO_BANNER_PRESETS, INITIAL_FAQS } from '../data';
import { BlogPost, Course, Teacher, UserRole } from '../types';
import { Badge, Btn, Modal } from './UI';

export const PublicSite: React.FC = () => {
  const {
    route,
    navigate,
    t,
    teachers,
    setTeachers,
    students,
    setStudents,
    courses,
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
  const [authTab, setAuthTab] = useState<'login' | 'register' | 'forgot' | 'verify'>('login');
  const [regRole, setRegRole] = useState<'student' | 'teacher'>('student');
  const [loginRolePick, setLoginRolePick] = useState<UserRole>('student');
  const [loginEmail, setLoginEmail] = useState('');
  const [quickStudentId, setQuickStudentId] = useState(students[0]?.id || 's1');
  const [quickTeacherId, setQuickTeacherId] = useState(teachers[0]?.id || 't1');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regQual, setRegQual] = useState('');
  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [customBannerUrl, setCustomBannerUrl] = useState(heroBanner.imageUrl);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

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
    return courses
      .filter((c) => c.status === 'Published')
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
  }, [courses, searchQ, catFilter, levelFilter, typeFilter, langFilter, maxPrice, sortBy]);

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
                toggleEnroll(c.id);
                addToast(`Demo enrollment toggled for "${c.title}"`);
              }}
            >
              {enrolledIds.includes(c.id) ? (
                <>
                  <span>Enrolled</span>
                  <Check className="w-3.5 h-3.5" />
                </>
              ) : (
                'Enroll'
              )}
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );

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
                toggleEnroll(c.id);
                addToast(`Demo enrollment confirmed for ${c.title}`);
              }}
            >
              {enrolledIds.includes(c.id) ? (
                <>
                  <span>Enrolled in Portal</span>
                  <Check className="w-4 h-4" />
                </>
              ) : (
                'Enroll Now (Demo)'
              )}
            </Btn>
            <Btn className="w-full" variant="gold" onClick={() => openTrialModal(c.title)}>
              Book Free Trial Class
            </Btn>
            <p className="text-[11px] text-stone-500 text-center">Phase 1 Demo Flow — No payment processed</p>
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
                <div className={`w-14 h-14 rounded-2xl ${tObj.color} text-white font-bold flex items-center justify-center text-lg`}>
                  {tObj.initials}
                </div>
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

  // --- TEACHER PROFILE PAGE ---
  if (route === '/teacher-profile') {
    const tObj = teachers.find((x) => x.id === selectedTeacherId) || teachers[0];
    const tCourses = courses.filter((c) => c.teacherId === tObj.id);
    return (
      <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
        <button
          onClick={() => navigate('/teachers')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 dark:text-brand-300 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Teacher Directory
        </button>
        <div className="bg-white dark:bg-stone-900 rounded-3xl p-8 border border-stone-200 dark:border-stone-800 shadow-sm grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-5">
            <div className="flex flex-wrap items-center gap-5">
              <div
                className={`w-24 h-24 rounded-3xl ${tObj.color} text-white text-3xl font-extrabold flex items-center justify-center shadow-lg`}
              >
                {tObj.initials}
              </div>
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

  // --- COURSES MARKETPLACE PAGE ---
  if (route === '/courses') {
    const categories = ['All', 'Alimiyyah Track', 'Short Courses', 'Tafsir & Quranic Sciences', 'Hadith Sciences', 'Fiqh & Usul', 'Arabic & Literature'];
    return (
      <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <Badge variant="gold">15 Accredited Courses</Badge>
            <h1 className="text-3xl font-extrabold mt-2">Course Marketplace</h1>
            <p className="text-sm text-stone-500">Filter by category, level, class format, language, price, and rating.</p>
          </div>
          <div className="flex items-center gap-2">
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

  // --- TEACHER DIRECTORY ---
  if (route === '/teachers') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10 space-y-6">
        <div>
          <Badge variant="camel">Certified Global Faculty</Badge>
          <h1 className="text-3xl font-extrabold mt-2">Teacher Directory</h1>
          <p className="text-sm text-stone-500">Browse verified Al-Azhar, Madinah, and Ijazah-holding scholars.</p>
        </div>
        <div className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800 grid sm:grid-cols-4 gap-3">
          <input
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="Search scholar or specialty..."
            className="px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
          />
          <select
            value={tSubjFilter}
            onChange={(e) => setTSubjFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
          >
            <option value="All">All Subjects</option>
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
            <option>Egypt</option>
            <option>UK</option>
            <option>Saudi Arabia</option>
            <option>Pakistan</option>
            <option>Canada</option>
            <option>UAE</option>
          </select>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTeachers.map((x) => (
            <div
              key={x.id}
              className="bg-white dark:bg-stone-900 rounded-2xl p-6 border border-stone-200 dark:border-stone-800 shadow-sm flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center gap-3">
                  <div
                    className={`w-14 h-14 rounded-2xl ${x.color} text-white font-bold text-lg flex items-center justify-center shrink-0`}
                  >
                    {x.initials}
                  </div>
                  <div>
                    <div className="font-bold text-stone-900 dark:text-white">{x.name}</div>
                    <div className="text-xs text-brand-600 dark:text-brand-300 font-semibold">{x.title}</div>
                    <div className="text-[11px] text-stone-500 flex items-center gap-2 mt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {x.city}, {x.country}
                      </span>
                      <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {x.rating}
                      </span>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-stone-600 dark:text-stone-300 mt-3 line-clamp-2">{x.bio}</p>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {x.specs.map((s, i) => (
                    <Badge key={i} variant="neutral">
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between">
                <span className="font-extrabold text-brand-700 dark:text-brand-300 tabular-nums">${x.rate}/hr</span>
                <div className="flex gap-2">
                  <Btn
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelectedTeacherId(x.id);
                      navigate('/teacher-profile');
                    }}
                  >
                    Profile
                  </Btn>
                  <Btn size="sm" onClick={() => openTrialModal(`Trial with ${x.name}`)}>
                    Book Trial
                  </Btn>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // --- ABOUT PAGE ---
  if (route === '/about') {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 space-y-10">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <Badge variant="gold">Our Mission, Vision & Methodology</Badge>
          <h1 className="text-4xl font-extrabold">Bridging Classical Sanad with Modern EdTech</h1>
          <p className="text-stone-600 dark:text-stone-300">
            eMahad International Islamic Seminary preserves traditional chain-of-transmission (Sanad) scholarship while equipping students globally with a distraction-free virtual lecture studio.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            ['Our Mission', 'Deliver authentic, structured Alimiyyah and short Islamic courses to serious learners worldwide.'],
            ['Our Vision', 'Be the most trusted international Islamic academic institution combining scholarly rigor with modern educational technology.'],
            ['Teaching Methodology', 'Diagnostic academic placement, interactive I’rab whiteboard annotation, Kitab text reading, and continuous scholar feedback.'],
          ].map(([h, p], i) => (
            <div key={i} className="bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-2">
              <h3 className="font-bold text-lg text-brand-700 dark:text-brand-300">{h}</h3>
              <p className="text-sm text-stone-600 dark:text-stone-300">{p}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // --- PRICING PAGE ---
  if (route === '/pricing') {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 space-y-8">
        <div className="text-center space-y-2">
          <Badge variant="gold">Transparent Tuition Plans</Badge>
          <h1 className="text-3xl font-extrabold">Flexible Plans for Families & Serious Students</h1>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { name: 'Short Course Pass', price: 59, desc: 'Focused 4–8 week thematic Islamic courses', feats: ['2 Live Seminars / Week', 'Interactive Whiteboard & Kitab PDFs', 'Full Lecture Replay Library', 'Certificate of Completion'], pop: false },
            { name: 'Alim / Aalima Full Track', price: 89, desc: 'Structured Dars-e-Nizami multi-subject seminary', feats: ['4 Live Seminary Lectures / Week', 'Nahw, Sarf, Tafsir, Hadith & Fiqh', 'Academic Advising & Viva Exams', 'Official Seminary Transcript'], pop: true },
            { name: '1-on-1 Scholar Mentorship', price: 129, desc: 'Private classical text reading & Ijazah study', feats: ['5 Private Sessions / Week', 'Custom Kitab & Sanad Syllabus', 'Dedicated Al-Azhar / Madinah Scholar', 'Verified Ijazah Evaluation'], pop: false },
          ].map((p, i) => (
            <div
              key={i}
              className={`rounded-3xl p-7 border ${
                p.pop
                  ? 'bg-brand-800 text-white border-brand-400 shadow-xl scale-[1.02]'
                  : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800'
              } flex flex-col justify-between space-y-6`}
            >
              <div>
                {p.pop && <Badge variant="gold">Most Popular</Badge>}
                <h3 className="text-xl font-extrabold mt-2">{p.name}</h3>
                <p className={`text-xs mt-1 ${p.pop ? 'text-brand-100' : 'text-stone-500'}`}>{p.desc}</p>
                <div className="text-4xl font-extrabold mt-4 tabular-nums">
                  ${p.price}
                  <span className="text-sm font-normal opacity-75">/mo</span>
                </div>
                <ul className="mt-5 space-y-2 text-sm">
                  {p.feats.map((f, j) => (
                    <li key={j} className="flex items-center gap-2">
                      <Check className={`w-4 h-4 shrink-0 ${p.pop ? 'text-brand-glow' : 'text-brand-600'}`} />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Btn variant={p.pop ? 'gold' : 'primary'} onClick={() => openTrialModal(p.name)}>
                Start Free Trial
              </Btn>
            </div>
          ))}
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
            <h1 className="text-3xl font-extrabold">Contact Us</h1>
            <p className="text-sm text-stone-500">
              Questions about curriculum, family discounts, or female scholar availability? Reach our advisors 24/7.
            </p>
            <div className="text-sm space-y-2.5 pt-2">
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-brand-700 dark:text-brand-300" />
                <span>admissions@emahad.edu</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-brand-700 dark:text-brand-300" />
                <span>+44 20 7946 0192 (UK) · +1 312 555 0144 (US)</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-brand-700 dark:text-brand-300" />
                <span>Serving 42+ Countries across all time zones</span>
              </div>
            </div>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addToast('Inquiry submitted (Demo Preview)');
            }}
            className="space-y-3"
          >
            <input
              required
              placeholder="Full Name"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
            />
            <input
              required
              type="email"
              placeholder="Email Address"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
            />
            <textarea
              required
              rows={4}
              placeholder="How can our academic advisors help?"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
            />
            <Btn type="submit" className="w-full">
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

  // --- AUTH PAGE ---
  if (route === '/auth') {
    const signInSelectedStudent = () => {
      const s = students.find((x) => x.id === quickStudentId) || students[0];
      loginUser(
        { id: `u-${s.id}`, role: 'student', name: s.name, email: s.email, profileId: s.id },
        'student'
      );
    };

    const signInSelectedTeacher = () => {
      const tr = teachers.find((x) => x.id === quickTeacherId) || teachers[0];
      loginUser(
        { id: `u-${tr.id}`, role: 'teacher', name: tr.name, email: tr.email, profileId: tr.id },
        'teacher'
      );
    };

    const signInAdmin = () => {
      loginUser(
        { id: 'u-admin', role: 'admin', name: 'Seminary Principal', email: 'admin@emahad.edu' },
        'admin'
      );
    };

    const handleAuthSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (authTab === 'login') {
        const lower = loginEmail.trim().toLowerCase();
        if (loginRolePick === 'admin' || lower.includes('admin')) {
          signInAdmin();
          return;
        }
        if (loginRolePick === 'teacher') {
          const matchedT = teachers.find((x) => x.email.toLowerCase() === lower) || teachers.find((x) => x.id === quickTeacherId) || teachers[0];
          loginUser(
            { id: `u-${matchedT.id}`, role: 'teacher', name: matchedT.name, email: matchedT.email, profileId: matchedT.id },
            'teacher'
          );
          return;
        }
        const matchedS = students.find((x) => x.email.toLowerCase() === lower) || students.find((x) => x.id === quickStudentId) || students[0];
        loginUser(
          { id: `u-${matchedS.id}`, role: 'student', name: matchedS.name, email: matchedS.email, profileId: matchedS.id },
          'student'
        );
        return;
      }

      if (authTab === 'register') {
        const cleanName = regName.trim() || (regRole === 'teacher' ? 'New Scholar' : 'New Student');
        const cleanEmail = regEmail.trim() || `${cleanName.toLowerCase().replace(/\s+/g, '.')}@emahad.edu`;
        const initials = cleanName
          .split(' ')
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || '')
          .join('') || 'EM';
        if (regRole === 'teacher') {
          const newId = `t${Date.now()}`;
          const newTeacher: Teacher = {
            ...teachers[0],
            id: newId,
            name: cleanName,
            email: cleanEmail,
            initials,
            title: regQual.trim() || 'Visiting Lecturer — Islamic Sciences',
            status: 'Approved',
            verified: true,
            students: 0,
            classes: 0,
            earned: 0,
            pending: 0,
          };
          setTeachers((prev) => [newTeacher, ...prev]);
          loginUser({ id: `u-${newId}`, role: 'teacher', name: cleanName, email: cleanEmail, profileId: newId }, 'teacher');
        } else {
          const newId = `s${Date.now()}`;
          const newStudent = {
            ...students[0],
            id: newId,
            name: cleanName,
            email: cleanEmail,
            initials,
            attendance: 100,
            progress: 10,
            courses: ['c1'],
            joined: 'Dec 2026',
          };
          setStudents((prev) => [newStudent, ...prev]);
          loginUser({ id: `u-${newId}`, role: 'student', name: cleanName, email: cleanEmail, profileId: newId }, 'student');
        }
        return;
      }

      addToast(authTab === 'forgot' ? 'Password reset link sent to your email' : 'Email verification confirmed');
      setAuthTab('login');
    };

    return (
      <div className="max-w-4xl mx-auto px-4 py-12 grid md:grid-cols-12 gap-6 items-start">
        <div className="md:col-span-7 bg-white dark:bg-stone-900 rounded-3xl p-7 border border-stone-200 dark:border-stone-800 shadow-lg space-y-5">
          <div>
            <h1 className="text-2xl font-extrabold text-stone-900 dark:text-white">eMahad Portal Sign In</h1>
            <p className="text-xs text-stone-500 mt-1">
              Sign in as Student, Scholar/Teacher, or Administrator to access profiles, dashboards, and the live Virtual Classroom.
            </p>
          </div>

          <div className="flex gap-1.5 bg-stone-100 dark:bg-stone-800 p-1 rounded-xl text-xs font-bold">
            {(
              [
                ['login', 'Login'],
                ['register', 'Register'],
                ['forgot', 'Reset Password'],
                ['verify', 'Verify OTP'],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                onClick={() => setAuthTab(k)}
                className={`flex-1 py-2 rounded-lg transition ${
                  authTab === k ? 'bg-white dark:bg-stone-900 shadow text-brand-700 dark:text-brand-300' : 'text-stone-500'
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-3.5 text-sm">
            {authTab === 'login' && (
              <div>
                <label className="text-xs font-bold text-stone-500 block mb-1.5">Account Role</label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['student', 'Student'],
                      ['teacher', 'Teacher'],
                      ['admin', 'Admin'],
                    ] as [UserRole, string][]
                  ).map(([rk, rl]) => (
                    <button
                      key={rk}
                      type="button"
                      onClick={() => setLoginRolePick(rk)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                        loginRolePick === rk
                          ? 'bg-brand-700 text-white border-brand-700 shadow-sm'
                          : 'border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800'
                      }`}
                    >
                      {rl}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {authTab === 'register' && (
              <div className="grid grid-cols-2 gap-2">
                <Btn type="button" size="sm" variant={regRole === 'student' ? 'primary' : 'outline'} onClick={() => setRegRole('student')}>
                  Student Account
                </Btn>
                <Btn type="button" size="sm" variant={regRole === 'teacher' ? 'primary' : 'outline'} onClick={() => setRegRole('teacher')}>
                  Teacher Application
                </Btn>
              </div>
            )}

            {authTab === 'register' && (
              <input
                required
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="Full Legal Name"
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
              />
            )}

            {authTab !== 'verify' && (
              <input
                required={authTab !== 'login'}
                type="email"
                value={authTab === 'login' ? loginEmail : regEmail}
                onChange={(e) => (authTab === 'login' ? setLoginEmail(e.target.value) : setRegEmail(e.target.value))}
                placeholder={
                  loginRolePick === 'admin'
                    ? 'admin@emahad.edu'
                    : loginRolePick === 'teacher'
                    ? 'tariq.azhari@emahad.edu'
                    : 'zayd.omar@example.com'
                }
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
              />
            )}

            {(authTab === 'login' || authTab === 'register') && (
              <input
                required={authTab === 'register'}
                type="password"
                defaultValue={authTab === 'login' ? 'emahad2026' : ''}
                placeholder="Password"
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
              />
            )}

            {authTab === 'register' && regRole === 'teacher' && (
              <input
                value={regQual}
                onChange={(e) => setRegQual(e.target.value)}
                placeholder="Ijazah / University Qualification"
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
              />
            )}

            {authTab === 'verify' && (
              <input
                required
                placeholder="Enter 6-digit OTP Code (e.g. 482910)"
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm text-center font-mono tracking-widest"
              />
            )}

            <Btn type="submit" className="w-full">
              <LogIn className="w-4 h-4" />
              {authTab === 'login'
                ? `Sign In as ${loginRolePick === 'admin' ? 'Administrator' : loginRolePick === 'teacher' ? 'Teacher' : 'Student'}`
                : authTab === 'register'
                ? 'Create Account & Enter Portal'
                : authTab === 'forgot'
                ? 'Send Reset Link'
                : 'Verify Email'}
            </Btn>
          </form>
        </div>

        <div className="md:col-span-5 space-y-4">
          <div className="bg-brand-shell text-white rounded-3xl p-6 space-y-4 border border-brand-800 shadow-lg">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-brand-glow">Instant Account Access</div>
              <p className="text-xs text-stone-300 mt-1">
                Select any Student, Teacher, or Super Admin profile to test personalized dashboards and Admin permission controls.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="inline-flex items-center gap-1.5 text-brand-glow">
                  <GraduationCap className="w-4 h-4" />
                  Student Profile Login
                </span>
              </div>
              <select
                value={quickStudentId}
                onChange={(e) => setQuickStudentId(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-brand-stage border border-white/15 text-xs text-white"
              >
                {students.slice(0, 6).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.country})
                  </option>
                ))}
              </select>
              <Btn size="sm" variant="gold" className="w-full" onClick={signInSelectedStudent}>
                Enter as Student
              </Btn>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="inline-flex items-center gap-1.5 text-brand-300">
                  <UserCircle className="w-4 h-4" />
                  Teacher / Scholar Login
                </span>
              </div>
              <select
                value={quickTeacherId}
                onChange={(e) => setQuickTeacherId(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-brand-stage border border-white/15 text-xs text-white"
              >
                {teachers.slice(0, 6).map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.name}
                  </option>
                ))}
              </select>
              <Btn size="sm" variant="outline" className="w-full !border-white/25 !text-white hover:!bg-white/10" onClick={signInSelectedTeacher}>
                Enter as Teacher
              </Btn>
            </div>

            <div className="p-3.5 rounded-2xl bg-brand-900/70 border border-brand-500/40 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                <ShieldCheck className="w-4 h-4 text-brand-glow" />
                Super Admin (Full Academy Access)
              </div>
              <p className="text-[11px] text-brand-100">
                Inspect all portals, live classes, academy banner photo, and set exact access rights per Teacher or Student.
              </p>
              <Btn size="sm" variant="primary" className="w-full" onClick={signInAdmin}>
                Enter as Super Admin
              </Btn>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- HOMEPAGE ---
  const categoryItems: { icon: React.ReactNode; title: string; cnt: string; filterVal: string }[] = [
    { icon: <GraduationCap className="w-5 h-5 text-brand-700 dark:text-brand-300" />, title: 'Alimiyyah Track', cnt: '3 Programs', filterVal: 'Alimiyyah Track' },
    { icon: <BookMarked className="w-5 h-5 text-brand-600 dark:text-brand-glow" />, title: 'Short Courses', cnt: '4 Courses', filterVal: 'Short Courses' },
    { icon: <BookOpen className="w-5 h-5 text-brand-700 dark:text-brand-300" />, title: 'Tafsir & Ulum', cnt: '2 Courses', filterVal: 'Tafsir & Quranic Sciences' },
    { icon: <Scale className="w-5 h-5 text-brand-600 dark:text-brand-glow" />, title: 'Fiqh & Usul', cnt: '2 Courses', filterVal: 'Fiqh & Usul' },
    { icon: <MoonStar className="w-5 h-5 text-brand-700 dark:text-brand-300" />, title: 'Hadith Sciences', cnt: '2 Courses', filterVal: 'Hadith Sciences' },
    { icon: <Languages className="w-5 h-5 text-brand-600 dark:text-brand-glow" />, title: 'Arabic & Nahw', cnt: '2 Courses', filterVal: 'Arabic & Literature' },
  ];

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
                <span>Accredited Alimiyyah (Dars-e-Nizami) · Short Islamic Courses · Classical Sciences</span>
              </div>
              <h1 className="text-3xl md:text-5xl font-extrabold leading-tight [text-wrap:balance] text-white">
                {heroBanner.title || t.heroTitle}
              </h1>
              <p className="text-brand-100 text-base md:text-lg max-w-xl leading-relaxed">
                {heroBanner.subtitle || t.heroDesc}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Btn variant="gold" size="lg" onClick={() => openTrialModal('Free Assessment Class')}>
                  {t.trial}
                </Btn>
                {canEnterClassroom ? (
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
                ) : (
                  <Btn
                    variant="outline"
                    size="lg"
                    className="!border-white/35 !text-white hover:!bg-white/10 backdrop-blur-sm"
                    onClick={() => navigate(currentUser ? '/courses' : '/auth')}
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{currentUser ? t.explore : 'Portal & Classroom Sign In'}</span>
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

        {/* Warm Camel Bronze 3-Column Seminary Pillar Strip */}
        <section className="bg-gradient-to-r from-brand-800 via-brand-700 to-brand-600 text-white py-12 px-4">
          <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-8 text-center">
            {[
              {
                icon: <GraduationCap className="w-9 h-9 text-brand-glow mx-auto" strokeWidth={1.6} />,
                title: 'Alim & Aalima Scholarship',
                desc: 'Structured Dars-e-Nizami curriculum across Nahw, Sarf, Tafsir, Hadith, and Fiqh taught by Al-Azhar and Madinah graduates.',
              },
              {
                icon: <BookMarked className="w-9 h-9 text-brand-glow mx-auto" strokeWidth={1.6} />,
                title: 'Focused Short Islamic Courses',
                desc: 'Practical 4-to-8 week modular cohorts in Seerah, Inheritance Fiqh, Tajwid, and Classical Arabic grammar.',
              },
              {
                icon: <Video className="w-9 h-9 text-brand-glow mx-auto" strokeWidth={1.6} />,
                title: 'Integrated Lecture Studio',
                desc: 'Built-in whiteboard I’rab annotation, synchronized Kitab text reader, lecture slides, and HD session recordings.',
              },
            ].map((item) => (
              <div key={item.title} className="space-y-2.5 px-3">
                {item.icon}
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
            Explore 15 Courses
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

      {/* Curriculum Pillars */}
      <section className="bg-brand-shell text-white py-16">
        <div className="max-w-7xl mx-auto px-4 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <Badge variant="gold">Structured Curriculum Pillars</Badge>
            <h2 className="text-3xl font-extrabold">Three Core Sacred Disciplines</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              ['Alim & Aalima (Dars-e-Nizami)', 'Comprehensive multi-year seminary program covering Sarf, Nahw, Fiqh, Usul, Hadith, and Tafsir with connected Sanad.', 'bg-brand-900 border-brand-600'],
              ['Focused Short Islamic Courses', 'Structured 4-to-8 week modular tracks on Seerah, Islamic Finance & Mirath, Family Fiqh, and Practical Worship.', 'bg-stone-800/80 border-stone-700'],
              ['Classical Arabic & Sacred Texts', 'Master Hidayatun Nahw, Al-Ajurrumiyyah, Balagha, and direct engagement with primary classical scholarship.', 'bg-brand-950 border-brand-700'],
            ].map(([h, d, cls]) => (
              <div key={h} className={`p-7 rounded-3xl border ${cls} space-y-3`}>
                <h3 className="text-xl font-bold text-brand-glow">{h}</h3>
                <p className="text-sm text-stone-300 leading-relaxed">{d}</p>
              </div>
            ))}
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="p-7 rounded-3xl bg-white/5 border border-white/10 space-y-2">
              <h3 className="text-xl font-bold">1-on-1 Scholar Mentorship</h3>
              <p className="text-sm text-stone-300">
                Direct classical text reading, personalized thesis feedback, flexible global time zones, and private whiteboard I’rab instruction.
              </p>
            </div>
            <div className="p-7 rounded-3xl bg-white/5 border border-white/10 space-y-2">
              <h3 className="text-xl font-bold">Interactive Seminary Cohorts</h3>
              <p className="text-sm text-stone-300">
                Collegial discussion in curated cohorts with Kitab text annotations, lecture slide decks, and recorded revision archives.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Teachers */}
      <section className="max-w-7xl mx-auto px-4 space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <Badge variant="camel">Al-Azhar & Madinah Alumni</Badge>
            <h2 className="text-2xl md:text-3xl font-extrabold mt-2">Popular Scholars & Teachers</h2>
          </div>
          <Btn variant="outline" onClick={() => navigate('/teachers')}>
            All 10 Teachers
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
              <div className={`w-14 h-14 rounded-2xl ${x.color} text-white font-bold flex items-center justify-center text-lg`}>
                {x.initials}
              </div>
              <div>
                <div className="font-bold text-sm">{x.name}</div>
                <div className="text-xs text-brand-600 dark:text-brand-300">{x.title}</div>
              </div>
              <div className="text-xs text-stone-500 flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>
                  {x.rating} · {x.exp} yrs exp · {x.country}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works & Success Stats */}
      <section className="max-w-7xl mx-auto px-4 grid lg:grid-cols-2 gap-10 items-center">
        <div className="space-y-5">
          <Badge variant="gold">Seamless Onboarding</Badge>
          <h2 className="text-3xl font-extrabold">How Online Learning Works</h2>
          <div className="space-y-4">
          {[
            ['1. Book Academic Placement', 'Select Alimiyyah or a focused Short Course and meet a faculty advisor to confirm your level.'],
            ['2. Receive Your Kitab & Syllabus', 'Get matched with a male or female scholar and receive digital classical texts and lecture schedules.'],
            ['3. Attend Live Seminary Lectures', 'Learn inside our lecture studio with live whiteboard I’rab, Kitab reader, slides, and HD recordings.'],
          ].map(([h, p]) => (
            <div key={h} className="p-4 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
              <div className="font-bold text-sm text-brand-700 dark:text-brand-300">{h}</div>
              <p className="text-xs text-stone-600 dark:text-stone-300 mt-1">{p}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="bg-gradient-to-br from-brand-800 to-brand-shell text-white p-8 rounded-3xl space-y-6">
        <h3 className="text-2xl font-extrabold">Global Seminary Outcomes</h3>
        <div className="grid grid-cols-2 gap-4">
          {[
            ['12,400+', 'Enrolled & Alumni Students'],
            ['148,000+', 'Live Lectures Delivered'],
            ['340+', 'Alimiyyah & Short Certs'],
            ['4.95 / 5', 'Student Course Rating'],
          ].map(([n, l]) => (
            <div key={l} className="bg-white/10 rounded-2xl p-4">
              <div className="text-2xl font-extrabold text-brand-glow tabular-nums">{n}</div>
              <div className="text-xs text-stone-200 mt-1">{l}</div>
            </div>
          ))}
        </div>
        <div className="text-xs text-brand-100">
          Why serious students choose us: Accredited Alim & Aalima faculty · Modular Short Courses · Built-in Kitab Reader · Zero third-party Zoom links.
        </div>
      </div>
    </section>

    {/* Testimonials & FAQ */}
    <section className="max-w-7xl mx-auto px-4 grid lg:grid-cols-2 gap-10">
      <div className="space-y-4">
        <Badge variant="camel">Student & Scholar Reviews</Badge>
        <h2 className="text-2xl font-extrabold">Trusted by Students Worldwide</h2>
        {[
          ['Omar Al-Khattab · Chicago, USA', 'Completing Year 1 of the Alimiyyah track online while working full-time has been transformative. The Kitab reader and live Nahw whiteboard make complex texts clear.'],
          ['Dr. Salma Al-Mansoor · London, UK', 'The 8-week Short Course on Islamic Finance & Mirath gave me clarity on real-world legal rulings directly from Mufti Bilal.'],
        ].map(([who, quote]) => (
            <div key={who} className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-2">
              <div className="flex items-center gap-0.5 text-amber-500">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <p className="text-sm text-stone-700 dark:text-stone-200">"{quote}"</p>
              <div className="text-xs font-bold text-stone-500">{who}</div>
            </div>
          ))}
        </div>
        <div className="space-y-4">
          <Badge variant="gold">Help Center</Badge>
          <h2 className="text-2xl font-extrabold">Frequently Asked Questions</h2>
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
        </div>
      </section>

      {/* Free Trial CTA */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="bg-gradient-to-r from-brand-700 to-brand-500 rounded-3xl p-8 md:p-12 text-white flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-2xl md:text-3xl font-extrabold">Experience a Live Class Free of Charge</h2>
            <p className="text-sm text-brand-100">
              Meet your scholar, test the interactive virtual classroom, and receive a personalized curriculum plan.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Btn variant="gold" size="lg" onClick={() => openTrialModal('Free Trial Assessment')}>
              Book Free Trial
            </Btn>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addToast('Subscribed to Academy Newsletter!');
              }}
              className="flex bg-white/15 rounded-xl p-1"
            >
              <input
                required
                type="email"
                placeholder="Newsletter email..."
                className="bg-transparent px-3 text-xs placeholder:text-brand-100 outline-none w-44"
              />
              <Btn size="sm" variant="secondary" type="submit">
                Subscribe
              </Btn>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
};
