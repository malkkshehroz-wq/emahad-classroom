import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Globe,
  GraduationCap,
  HelpCircle,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Play,
  Plus,
  Search,
  Send,
  Upload,
  X,
} from 'lucide-react';
import { isAdminTierRole } from '../authData';
import { useApp } from '../context/AppContext';
import { HERO_BANNER_PRESETS, INITIAL_FAQS } from '../data';
import { resolveAssetUrl } from '../lib/assetUrl';
import { BlogPost, Course, PublicInquiry, Student, Teacher } from '../types';
import { AuthPortal } from './AuthPortal';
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
        src={resolveAssetUrl(teacher.photoUrl)}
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
    siteConfig,
    setInquiries,
    enrollDrawerOpen,
    setEnrollDrawerOpen,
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
    openTrialModal,
    enrolledIds,
    toggleEnroll,
    identityConfig,
    createAcademyAccount,
  } = useApp();

  const [searchQ, setSearchQ] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [levelFilter, setLevelFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [langFilter] = useState('All');
  const [maxPrice, setMaxPrice] = useState(150);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [tSubjFilter, setTSubjFilter] = useState('All');
  const [tLangFilter, setTLangFilter] = useState('All');
  const [tCountryFilter, setTCountryFilter] = useState('All');
  const [openFaq, setOpenFaq] = useState(0);
  const [activeBlog, setActiveBlog] = useState<BlogPost | null>(null);
  const [introVideoTeacher, setIntroVideoTeacher] = useState<Teacher | null>(null);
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
  const [enrollCourseIds, setEnrollCourseIds] = useState<string[]>([]);
  const [enrollCourseListOpen, setEnrollCourseListOpen] = useState(false);

  // Ask Me & Contact Inquiry Form State
  const [askForm, setAskForm] = useState({
    name: '',
    email: '',
    phone: '',
    programInterest: courses[0]?.title || 'General Inquiry',
    message: '',
  });
  const [contactForm, setContactForm] = useState({ name: '', email: '', phone: '', message: '' });

  const openEnrollDrawer = (preselectedCourseIds?: string[]) => {
    if (preselectedCourseIds && preselectedCourseIds.length > 0) {
      setEnrollCourseIds(preselectedCourseIds);
    } else {
      setEnrollCourseIds([]);
    }
    setEnrollCourseListOpen(false);
    setEnrollDrawerOpen(true);
  };

  const handleEnrollSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identityConfig.allowStudentSelfEnrollment) {
      addToast('Public self-enrollment is currently managed by Admissions. Please use Ask Me.');
      return;
    }
    const cleanName = enrollForm.name.trim();
    const cleanEmail = enrollForm.email.trim();
    if (!cleanName) return;
    if (enrollCourseIds.length === 0) {
      addToast('Please choose at least one course to enroll');
      return;
    }
    const chosenCourses = enrollCourseIds;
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
    const cleanPhone = enrollForm.phone.trim() || '+1 555 0100';
    const { account: issuedAccount } = createAcademyAccount({
      role: 'student',
      name: cleanName,
      phone: cleanPhone,
      personalEmail: cleanEmail || undefined,
      mustChangePassword: false,
      profileId: newId,
      status: 'Active',
    });
    const resolvedEmail =
      cleanEmail || issuedAccount.virtualEmail || `${issuedAccount.username}@${identityConfig.academyDomain}`;
    const newStudent: Student = {
      id: newId,
      name: cleanName,
      email: resolvedEmail,
      phone: cleanPhone,
      country: enrollForm.country.trim() || 'International',
      city: enrollForm.city.trim() || 'Online',
      guardian: 'Enrolled Online Student',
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
    addToast(`Enrolled in ${chosenCourses.length} course(s)! ID ${issuedAccount.academyId} issued.`);
    loginUser(
      {
        id: issuedAccount.id,
        academyId: issuedAccount.academyId,
        username: issuedAccount.username,
        role: 'student',
        name: cleanName,
        email: resolvedEmail,
        virtualEmail: issuedAccount.virtualEmail,
        profileId: newId,
        mustChangePassword: issuedAccount.mustChangePassword,
      },
      'student'
    );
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
      .sort((a, b) => b.students - a.students);
  }, [courses, searchQ, catFilter, levelFilter, typeFilter, langFilter, maxPrice]);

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
      onClick={() => {
        setSelectedCourseId(c.id);
        navigate('/course-details');
      }}
      className={`bg-white dark:bg-[#33312E] rounded-3xl border-2 border-[#BC984E] shadow-sm hover:shadow-lg transition p-7 cursor-pointer flex ${
        viewMode === 'list' && route === '/courses'
          ? 'flex-col md:flex-row items-center justify-between gap-6 text-center md:text-start'
          : 'flex-col justify-between items-center text-center gap-6'
      }`}
    >
      <div className="space-y-3 w-full">
        <h3 className="text-xl font-extrabold text-[#33312E] dark:text-[#ECE6D9] leading-snug">
          {c.title}
        </h3>
        <div className="space-y-1.5 text-sm text-[#5A5752] dark:text-[#C3C6BF]">
          <div>{c.teacherName}</div>
          <div>
            {(c.books || []).length} Book{(c.books || []).length === 1 ? '' : 's'}
          </div>
        </div>
      </div>

      <div
        className="flex flex-wrap items-center justify-center gap-2 pt-2"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => {
            setSelectedCourseId(c.id);
            navigate('/course-details');
          }}
          className="rounded-full border-2 border-[#BC984E] px-6 py-2 text-xs font-bold text-[#33312E] dark:text-[#ECE6D9] hover:bg-[#ECE6D9] dark:hover:bg-[#3D3A36] transition whitespace-nowrap"
        >
          View Books
        </button>
        <button
          type="button"
          onClick={() => {
            if (currentUser?.role === 'student') {
              toggleEnroll(c.id);
              addToast(`Enrollment updated for "${c.title}"`);
            } else {
              openEnrollDrawer([c.id]);
            }
          }}
          className="rounded-full bg-brand-600 hover:bg-brand-700 text-[#FAF8F4] px-5 py-2 text-xs font-bold transition whitespace-nowrap inline-flex items-center gap-1"
        >
          {currentUser?.role === 'student' && enrolledIds.includes(c.id) ? (
            <>
              <span>Enrolled</span>
              <Check className="w-3.5 h-3.5" />
            </>
          ) : (
            'Enroll Now'
          )}
        </button>
      </div>
    </div>
  );

  const renderPage = () => {
    // --- COURSE DETAILS PAGE ---
    if (route === '/course-details') {
      const c = courses.find((x) => x.id === selectedCourseId) || courses[0];
      const tObj = teachers.find((x) => x.id === c.teacherId) || teachers[0];
      const courseBooks = c.books || [];
      return (
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <button
          onClick={() => navigate('/courses')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 dark:text-brand-300 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Courses
        </button>

        {/* Pine Teal Header Band Matching Card Layout */}
        <div className="rounded-3xl bg-brand-600 text-white px-6 pt-12 pb-20 text-center shadow-xl space-y-4">
          <h1 className="text-3xl md:text-4xl font-extrabold text-white max-w-3xl mx-auto leading-tight">
            {c.title}
          </h1>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Btn
              variant="gold"
              size="lg"
              onClick={() => {
                if (currentUser?.role === 'student') {
                  toggleEnroll(c.id);
                  addToast(`Enrollment updated for ${c.title}`);
                } else {
                  openEnrollDrawer([c.id]);
                }
              }}
            >
              {currentUser?.role === 'student' && enrolledIds.includes(c.id) ? (
                <>
                  <span>Enrolled in Course</span>
                  <Check className="w-4 h-4" />
                </>
              ) : (
                'Enroll Now'
              )}
            </Btn>
            <Btn
              variant="outline"
              size="lg"
              className="!border-white/30 !text-white hover:!bg-white/10"
              onClick={() => {
                setSelectedTeacherId(tObj.id);
                navigate('/teacher-profile');
              }}
            >
              {tObj.name}
            </Btn>
          </div>
        </div>

        {/* Clean White Gold-Bordered Book Cards */}
        <div className="-mt-14 px-2 sm:px-6 relative z-10">
          {courseBooks.length === 0 ? (
            <div className="bg-white dark:bg-[#33312E] rounded-3xl border-2 border-[#BC984E] shadow-lg p-10 text-center space-y-3 max-w-xl mx-auto">
              <div className="text-xl font-extrabold text-[#33312E] dark:text-[#ECE6D9]">{c.title}</div>
              <p className="text-sm text-[#66625C] dark:text-[#C3C6BF]">Books for this course can be added from Admin Panel → Courses.</p>
              <button
                type="button"
                onClick={() => openEnrollDrawer([c.id])}
                className="rounded-full border-2 border-[#BC984E] px-6 py-2 text-xs font-bold text-[#33312E] dark:text-[#ECE6D9] hover:bg-[#ECE6D9] dark:hover:bg-[#3D3A36] transition"
              >
                Enroll Now
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {courseBooks.map((bk) => {
                const bookTeacher = teachers.find((t) => t.id === bk.teacherId);
                return (
                  <div
                    key={bk.id}
                    className="bg-white dark:bg-[#33312E] rounded-3xl border-2 border-[#BC984E] shadow-lg p-7 flex flex-col justify-between items-center text-center gap-6"
                  >
                    <div className="space-y-4 w-full">
                      <h3 className="text-xl font-extrabold text-[#33312E] dark:text-[#ECE6D9] leading-snug">
                        {bk.title}
                      </h3>
                      <div className="space-y-2 text-sm text-[#5A5752] dark:text-[#C3C6BF]">
                        <div className="font-semibold text-[#33312E] dark:text-[#ECE6D9]">{bk.teacherName}</div>
                        {bk.schedule && <div>{bk.schedule}</div>}
                        <div className="text-xs text-[#66625C] dark:text-[#C3C6BF]">{c.title}</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                      {bookTeacher && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTeacherId(bookTeacher.id);
                            navigate('/teacher-profile');
                          }}
                          className="rounded-full border-2 border-[#BC984E] px-6 py-2 text-xs font-bold text-[#33312E] dark:text-[#ECE6D9] hover:bg-[#ECE6D9] dark:hover:bg-[#3D3A36] transition"
                        >
                          Scholar Profile
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (currentUser?.role === 'student') {
                            toggleEnroll(c.id);
                            addToast(`Enrollment updated for "${c.title}"`);
                          } else {
                            openEnrollDrawer([c.id]);
                          }
                        }}
                        className="rounded-full bg-brand-700 hover:bg-brand-800 text-white px-5 py-2 text-xs font-bold transition"
                      >
                        Enroll Now
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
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
          Back to Scholars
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
                  <span>· {tObj.exp} Years Experience</span>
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
                <Btn size="sm" variant="outline" onClick={() => addToast(`Inquiry sent to ${tObj.name}`)}>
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

  // --- COURSES PAGE ---
  if (route === '/courses' || route === '/programs') {
    const categories = [
      'All',
      ...Array.from(
        new Set(courses.filter((c) => c.status === 'Published').map((c) => c.category))
      ).filter(Boolean),
    ];
    return (
      <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <Badge variant="gold">{filteredCourses.length} Available Courses</Badge>
            <h1 className="text-3xl font-extrabold mt-2">{siteConfig.academyName} Courses</h1>
            <p className="text-sm text-stone-500 mt-1 max-w-2xl">
              Explore all courses, books, and scholars below — click Enroll Now to choose whichever courses you want to study.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Btn variant="outline" onClick={() => setAskMeOpen(true)}>
              <HelpCircle className="w-4 h-4" />
              Ask Me
            </Btn>
            <Btn variant="gold" onClick={() => openEnrollDrawer()}>
              <GraduationCap className="w-4 h-4" />
              Enroll Now
            </Btn>
            <div className="flex gap-2">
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
        </div>

        <div className="grid lg:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-5 h-fit">
            <div>
              <label className="text-xs font-bold uppercase text-stone-500">Search</label>
              <div className="relative mt-1.5">
                <Search className="w-4 h-4 text-stone-400 absolute start-3 top-2.5" />
                <input
                  aria-label="Search courses"
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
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

  // --- SCHOLARS DIRECTORY ---
  if (route === '/teachers') {
    const uniqueCountries = Array.from(new Set(teachers.map((tr) => tr.country)));
    return (
      <div className="max-w-7xl mx-auto px-4 py-10 space-y-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold">{siteConfig.academyName} Scholars</h1>
            <p className="text-sm text-stone-500 mt-1">
              Click any scholar to open their full profile.
            </p>
          </div>
          <Btn variant="gold" onClick={() => openEnrollDrawer()}>
            <GraduationCap className="w-4 h-4" />
            Enroll Now
          </Btn>
        </div>

        <div className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800 grid sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="text-[11px] font-bold uppercase text-stone-500 block mb-1">Search Scholar</label>
            <input
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase text-stone-500 block mb-1">Discipline</label>
            <select
              value={tSubjFilter}
              onChange={(e) => setTSubjFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
            >
              <option value="All">All Disciplines</option>
              <option>Alimiyyah Track</option>
              <option>Short Courses</option>
              <option>Tafsir & Quranic Sciences</option>
              <option>Hadith Sciences</option>
              <option>Fiqh & Usul</option>
              <option>Arabic & Literature</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase text-stone-500 block mb-1">Language</label>
            <select
              value={tLangFilter}
              onChange={(e) => setTLangFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
            >
              <option value="All">All Languages</option>
              <option>English</option>
              <option>Arabic</option>
              <option>Urdu</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase text-stone-500 block mb-1">Country</label>
            <select
              value={tCountryFilter}
              onChange={(e) => setTCountryFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
            >
              <option value="All">All Countries</option>
              {uniqueCountries.map((country) => (
                <option key={country}>{country}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTeachers.map((x) => (
            <div
              key={x.id}
              onClick={() => {
                setSelectedTeacherId(x.id);
                navigate('/teacher-profile');
              }}
              className="bg-white dark:bg-stone-900 rounded-3xl overflow-hidden border border-stone-200 dark:border-stone-800 shadow-sm hover:shadow-xl hover:border-brand-500 cursor-pointer transition group"
            >
              <div className="aspect-[4/3] w-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                {x.photoUrl ? (
                  <img
                    src={resolveAssetUrl(x.photoUrl)}
                    alt={x.name}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition duration-300"
                  />
                ) : (
                  <div className={`w-full h-full ${x.color} text-white font-extrabold text-5xl flex items-center justify-center`}>
                    {x.initials}
                  </div>
                )}
              </div>
              <div className="p-6 text-center">
                <h3 className="text-xl font-extrabold text-stone-900 dark:text-white leading-snug">
                  {x.name}
                </h3>
              </div>
            </div>
          ))}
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
            className="space-y-3 text-xs"
          >
            <div>
              <label className="font-bold block mb-1">Full Name *</label>
              <input
                required
                value={contactForm.name}
                onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Contact Email *</label>
              <input
                required
                type="email"
                value={contactForm.email}
                onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Phone / WhatsApp</label>
              <input
                value={contactForm.phone}
                onChange={(e) => setContactForm((p) => ({ ...p, phone: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Message *</label>
              <textarea
                required
                rows={4}
                value={contactForm.message}
                onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
              />
            </div>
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

  // --- ACADEMY ID AUTH PORTAL ---
  if (route === '/auth') {
    return <AuthPortal />;
  }

  // --- HOMEPAGE ---
  const publishedCourses = courses.filter((c) => c.status === 'Published');
  const categoryItems = Array.from(new Set(publishedCourses.map((c) => c.category)))
    .filter(Boolean)
    .slice(0, 6)
    .map((cat) => {
      const cnt = publishedCourses.filter((c) => c.category === cat).length;
      return {
        title: cat,
        cnt: `${cnt} Course${cnt === 1 ? '' : 's'}`,
        filterVal: cat,
      };
    });

  return (
    <div className="space-y-16 pb-16">
      {/* Top Full-Bleed Campus Hero & Search Bar */}
      <div>
        <section className="relative overflow-hidden bg-brand-600 text-white min-h-[440px] md:min-h-[520px] flex items-end">
          {/* Campus / Academy Banner Image with Styled Fallback */}
          {!heroImgFailed && heroBanner.imageUrl ? (
            <img
              src={resolveAssetUrl(heroBanner.imageUrl)}
              alt="eMahad Campus"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#574E45] via-brand-600 to-[#BC984E] islamic-grid" />
          )}

          {/* Subtle Bottom Scrim for Clean CTA Contrast */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#3D3832]/85 via-[#3D3832]/25 to-transparent" />

          <div className="max-w-7xl mx-auto w-full px-4 py-10 md:py-14 relative z-10 flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <Btn variant="gold" size="lg" onClick={() => openEnrollDrawer()}>
                <GraduationCap className="w-4 h-4" />
                <span>Enroll Now</span>
              </Btn>
              <Btn
                variant="outline"
                size="lg"
                className="!border-white/40 !bg-[#3D3832]/70 !text-white hover:!bg-[#BC984E]/80 backdrop-blur-sm"
                onClick={() => navigate('/courses')}
              >
                <BookOpen className="w-4 h-4" />
                <span>Explore Courses</span>
              </Btn>
              <Btn
                variant="outline"
                size="lg"
                className="!border-white/40 !bg-[#3D3832]/70 !text-white hover:!bg-[#BC984E]/80 backdrop-blur-sm"
                onClick={() => setAskMeOpen(true)}
              >
                <MessageCircle className="w-4 h-4" />
                <span>Ask Me</span>
              </Btn>
            </div>

            {(!currentUser || isAdminTierRole(currentUser.role)) && (
              <div>
                <button
                  onClick={() => {
                    setCustomBannerUrl(heroBanner.imageUrl);
                    setBannerModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-shell/90 hover:bg-brand-shell border border-brand-400/50 text-xs font-bold text-brand-glow shadow-xl backdrop-blur-md transition whitespace-nowrap"
                >
                  <Camera className="w-4 h-4" />
                  <span>Change Banner Photo</span>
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
                aria-label="Search courses or scholars"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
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
      </div>

      {/* Admin Hero Banner Customizer Modal */}
      <Modal open={bannerModalOpen} onClose={() => setBannerModalOpen(false)} title="Customize Homepage Banner Photo" maxWidth="max-w-2xl">
        <div className="space-y-5 text-xs">
          <div className="rounded-2xl overflow-hidden border border-[#C3C6BF] dark:border-[#4D4A45] h-44 bg-brand-600 relative">
            <img src={resolveAssetUrl(heroBanner.imageUrl)} alt="Banner Preview" className="w-full h-full object-cover" />
          </div>

          <div className="grid sm:grid-cols-2 gap-3 items-end">
            <label className="flex items-center justify-center gap-2 p-3 rounded-xl border-2 border-dashed border-brand-400 bg-brand-50 dark:bg-brand-900/30 text-brand-800 dark:text-brand-200 font-bold cursor-pointer hover:bg-brand-100/80 transition">
              <Upload className="w-4 h-4" />
              <span>Upload Photo (JPG / PNG)</span>
              <input type="file" accept="image/*" onChange={handleBannerUpload} className="hidden" />
            </label>
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <label className="font-bold block mb-1">Image URL</label>
                <input
                  value={customBannerUrl}
                  onChange={(e) => setCustomBannerUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                />
              </div>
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
            <div className="font-bold text-stone-500 uppercase">Campus Presets</div>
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
                  <img src={resolveAssetUrl(pr.url)} alt={pr.label} className="w-full h-24 object-cover" />
                  <div className="p-2 font-bold flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-brand-600" />
                    <span className="truncate">{pr.label}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      {/* Popular Categories */}
      <section className="max-w-7xl mx-auto px-4 space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <Badge variant="camel">Subjects</Badge>
            <h2 className="text-2xl md:text-3xl font-extrabold mt-2">Course Categories</h2>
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
              className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 hover:border-brand-600 transition text-start shadow-sm"
            >
              <div className="font-bold text-sm">{cat.title}</div>
              <div className="text-xs text-stone-500 mt-1">{cat.cnt}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Courses */}
      <section className="max-w-7xl mx-auto px-4 space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl md:text-3xl font-extrabold">Courses</h2>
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

      {/* Meet Our Scholars (Clean Large Photo + Bold Name Only) */}
      <section className="max-w-7xl mx-auto px-4 space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl md:text-3xl font-extrabold">Meet Our Scholars</h2>
          </div>
          <Btn variant="outline" onClick={() => navigate('/teachers')}>
            View All Scholars ({teachers.length})
          </Btn>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {teachers.slice(0, 4).map((x) => (
            <div
              key={x.id}
              onClick={() => {
                setSelectedTeacherId(x.id);
                navigate('/teacher-profile');
              }}
              className="bg-white dark:bg-stone-900 rounded-3xl overflow-hidden border border-stone-200 dark:border-stone-800 cursor-pointer hover:shadow-xl hover:border-brand-500 transition group"
            >
              <div className="aspect-[4/3] w-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                {x.photoUrl ? (
                  <img
                    src={resolveAssetUrl(x.photoUrl)}
                    alt={x.name}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition duration-300"
                  />
                ) : (
                  <div className={`w-full h-full ${x.color} text-white font-extrabold text-4xl flex items-center justify-center`}>
                    {x.initials}
                  </div>
                )}
              </div>
              <div className="p-5 text-center">
                <div className="text-lg font-extrabold text-stone-900 dark:text-white leading-snug">
                  {x.name}
                </div>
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
              Enroll as a student in your chosen courses or ask our academic advisors directly via {siteConfig.contactEmail}.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Btn variant="gold" size="lg" onClick={() => openEnrollDrawer()}>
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
              <div>
                <label className="font-bold block mb-1">Full Name *</label>
                <input
                  required
                  value={askForm.name}
                  onChange={(e) => setAskForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Contact Email *</label>
                <input
                  required
                  type="email"
                  value={askForm.email}
                  onChange={(e) => setAskForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <div>
                <label className="font-bold block mb-1">WhatsApp / Contact Phone</label>
                <input
                  value={askForm.phone}
                  onChange={(e) => setAskForm((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Course</label>
                <select
                  value={askForm.programInterest}
                  onChange={(e) => setAskForm((p) => ({ ...p, programInterest: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                >
                  {courses
                    .filter((c) => c.status === 'Published')
                    .map((c) => (
                      <option key={c.id} value={c.title}>
                        {c.title}
                      </option>
                    ))}
                  <option value="General Inquiry">General Question</option>
                </select>
              </div>
            </div>
            <div>
              <label className="font-bold block mb-1">Your Question *</label>
              <textarea
                required
                rows={3}
                value={askForm.message}
                onChange={(e) => setAskForm((p) => ({ ...p, message: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
              />
            </div>
            <Btn type="submit" className="w-full">
              <Send className="w-3.5 h-3.5" />
              Send Question to {siteConfig.academyName}
            </Btn>
          </form>
        </div>
      </Modal>

      {/* Student-Only "Enroll Now" Slide-Over Drawer */}
      {enrollDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#33312E]/55 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white dark:bg-[#33312E] h-full shadow-2xl border-s border-[#C3C6BF] dark:border-[#4D4A45] flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
            <div className="p-5 bg-brand-600 text-[#ECE6D9] flex items-center justify-between gap-3">
              <div>
                <Badge variant="gold">Students Only</Badge>
                <h2 className="text-lg font-extrabold text-white mt-1">Enroll Now</h2>
                <p className="text-[11px] text-[#ECE6D9]/85">
                  Fill in your details and choose your course below.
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

            {!identityConfig.allowStudentSelfEnrollment ? (
              <div className="flex-1 p-6 flex flex-col justify-center items-center text-center space-y-4 text-xs">
                <GraduationCap className="w-10 h-10 text-brand-700 dark:text-brand-300" />
                <div className="space-y-1.5 max-w-sm">
                  <div className="font-extrabold text-base">Admissions-Managed Enrollment</div>
                  <p className="text-stone-500 leading-relaxed">
                    Direct online self-enrollment is currently managed by Admissions. Please send a message via Ask Me to receive your ID ({identityConfig.idPrefixes.student}-{String(identityConfig.nextSequenceByPrefix[identityConfig.idPrefixes.student] || 1).padStart(identityConfig.idDigitPadding, '0')}).
                  </p>
                </div>
                <div className="flex gap-2">
                  <Btn
                    size="sm"
                    variant="gold"
                    onClick={() => {
                      setEnrollDrawerOpen(false);
                      setAskMeOpen(true);
                    }}
                  >
                    Ask Admissions
                  </Btn>
                  <Btn
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEnrollDrawerOpen(false);
                      navigate('/auth');
                    }}
                  >
                    Sign In
                  </Btn>
                </div>
              </div>
            ) : (
            <form onSubmit={handleEnrollSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="font-bold block mb-1">Student Full Name *</label>
                  <input
                    required
                    value={enrollForm.name}
                    onChange={(e) => setEnrollForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Personal Email (Optional)</label>
                  <input
                    type="email"
                    value={enrollForm.email}
                    onChange={(e) => setEnrollForm((p) => ({ ...p, email: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Contact / WhatsApp *</label>
                  <input
                    required
                    value={enrollForm.phone}
                    onChange={(e) => setEnrollForm((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Country *</label>
                  <input
                    required
                    value={enrollForm.country}
                    onChange={(e) => setEnrollForm((p) => ({ ...p, country: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">City</label>
                  <input
                    value={enrollForm.city}
                    onChange={(e) => setEnrollForm((p) => ({ ...p, city: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setEnrollCourseListOpen((open) => !open)}
                  className="w-full flex items-center justify-between gap-2 px-4 py-3 rounded-xl border-2 border-brand-600 bg-brand-50 dark:bg-brand-950/40 font-bold text-stone-900 dark:text-white hover:bg-brand-100/70 dark:hover:bg-brand-900/50 transition"
                >
                  <span>
                    {enrollCourseIds.length > 0
                      ? `Choose Course (${enrollCourseIds.length} Selected)`
                      : 'Choose Course'}
                  </span>
                  {enrollCourseListOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>

                {enrollCourseListOpen && (
                  <div className="space-y-2 max-h-72 overflow-y-auto pe-1 pt-1">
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
                                {c.teacherName} · {(c.books || []).length} Book(s)
                              </div>
                            </div>
                          </label>
                        );
                      })}
                  </div>
                )}
              </div>

              <div className="pt-2 space-y-2">
                <Btn type="submit" size="lg" variant="gold" className="w-full">
                  <GraduationCap className="w-4 h-4" />
                  <span>Complete Student Enrollment</span>
                </Btn>
                <div className="text-center text-[11px] text-stone-500">
                  Already registered?{' '}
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
            )}
          </div>
        </div>
      )}
    </>
  );
};
