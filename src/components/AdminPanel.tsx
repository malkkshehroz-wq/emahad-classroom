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
  Download,
  Eye,
  Globe,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  LayoutTemplate,
  Mail,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  Radio,
  Settings,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  UserCheck,
  Users,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ACCESS_MODULE_LABELS, ADMIN_30_SETTINGS, HERO_BANNER_PRESETS } from '../data';
import { AcademicProgram, Course, CourseBook, LiveClass, RoleModuleAccess, Student, Teacher } from '../types';
import { Badge, Btn, Modal, StatCard, ThemeColorPicker } from './UI';

const SCHOLAR_PORTRAIT_PRESETS = [
  '/src/assets/images/scholar_portrait_1_1796158989312.jpg',
  '/src/assets/images/scholar_portrait_2_1796158989028.jpg',
  '/src/assets/images/scholar_portrait_3_1796158989917.jpg',
  '/src/assets/images/scholar_portrait_4_1796158991090.jpg',
];

export const AdminPanel: React.FC = () => {
  const {
    teachers,
    setTeachers,
    students,
    setStudents,
    courses,
    setCourses,
    classes,
    setClasses,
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
    siteConfig,
    setSiteConfig,
    programs,
    setPrograms,
    inquiries,
    setInquiries,
  } = useApp();

  const [tab, setTab] = useState('overview');
  const [collapsed, setCollapsed] = useState(false);
  const [classFilter, setClassFilter] = useState<'All' | 'Live' | 'Upcoming' | 'Completed'>('All');
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [selectedStudentCourseId, setSelectedStudentCourseId] = useState<string>(courses[0]?.id || 'ALL');
  const [moveFromCourseId, setMoveFromCourseId] = useState<string>('');
  const [moveToCourseId, setMoveToCourseId] = useState<string>(courses[0]?.id || 'c1');
  const [moveToTeacherId, setMoveToTeacherId] = useState<string>(teachers[0]?.id || 't1');
  const [selectedClass, setSelectedClass] = useState<LiveClass | null>(null);
  const [accessTarget, setAccessTarget] = useState<{ role: 'teacher' | 'student'; id: string; name: string } | null>(null);
  const [customBannerUrl, setCustomBannerUrl] = useState(heroBanner.imageUrl);

  // Teacher Profile Builder Modal State
  const [teacherModalOpen, setTeacherModalOpen] = useState(false);
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [teacherForm, setTeacherForm] = useState({
    name: '',
    email: '',
    phone: '',
    country: 'UK',
    city: 'London',
    title: '',
    photoUrl: '',
    bio: '',
    academicText: '',
    islamicText: '',
    exp: 5,
    langsText: 'English, Arabic',
    subjectsText: 'Alimiyyah Track',
    rate: 25,
    status: 'Approved',
  });

  // Student Profile & Course/Teacher Assignment Modal State
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [studentForm, setStudentForm] = useState({
    name: '',
    email: '',
    phone: '',
    country: 'UK',
    city: 'London',
    guardian: 'Adult Cohort',
    lang: 'en',
    status: 'Active',
    payStatus: 'Up to Date',
    courses: [] as string[],
    assignedTeacherIds: [] as string[],
  });

  // Academic Program Builder Modal State
  const [programModalOpen, setProgramModalOpen] = useState(false);
  const [editingProgramId, setEditingProgramId] = useState<string | null>(null);
  const [programForm, setProgramForm] = useState({
    title: '',
    subtitle: '',
    duration: '12 Weeks · Evening Cohort',
    level: 'Intermediate',
    format: 'Live Group & Faculty Tutorials',
    description: '',
    highlightsText: '',
    courseIds: [] as string[],
    featured: true,
    visible: true,
  });

  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courseForm, setCourseForm] = useState({
    title: '',
    category: 'Alimiyyah Track',
    teacherId: teachers[0]?.id || 't1',
    level: 'Intermediate',
    classType: 'Group',
    language: 'Arabic / English',
    price: 89,
    weeks: 16,
    sessions: 32,
    schedule: 'Tue & Thu · Live Lecture Sessions',
    status: 'Published',
    featured: false,
    desc: '',
    objectivesText: '',
    outcomesText: '',
    books: [] as CourseBook[],
  });
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newBookAuthor, setNewBookAuthor] = useState('');
  const [newBookSchedule, setNewBookSchedule] = useState('Mon & Wed · 18:00');
  const [newBookTeacherId, setNewBookTeacherId] = useState(teachers[0]?.id || 't1');
  const [editingCategoryName, setEditingCategoryName] = useState<string | null>(null);
  const [categoryDraftName, setCategoryDraftName] = useState('');
  const [assignTeacherTarget, setAssignTeacherTarget] = useState<Teacher | null>(null);
  const [assignCourseId, setAssignCourseId] = useState(courses[0]?.id || 'c1');
  const [assignMode, setAssignMode] = useState<'book' | 'lead'>('book');
  const [assignBookTitle, setAssignBookTitle] = useState('');
  const [assignBookAuthor, setAssignBookAuthor] = useState('');
  const [assignBookSchedule, setAssignBookSchedule] = useState('Tue & Thu · 18:00');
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

  const openCreateTeacherModal = () => {
    setEditingTeacherId(null);
    setTeacherForm({
      name: '',
      email: '',
      phone: '+44 7700 900100',
      country: 'UK',
      city: 'London',
      title: 'Senior Lecturer — Classical Islamic Sciences',
      photoUrl: SCHOLAR_PORTRAIT_PRESETS[0],
      bio: '',
      academicText: 'MA Islamic Studies',
      islamicText: 'Shahadat-ul-Alamiyyah',
      exp: 6,
      langsText: 'English, Arabic',
      subjectsText: 'Alimiyyah Track, Short Courses',
      rate: 25,
      status: 'Approved',
    });
    setTeacherModalOpen(true);
  };

  const openEditTeacherModal = (tr: Teacher) => {
    setEditingTeacherId(tr.id);
    setTeacherForm({
      name: tr.name,
      email: tr.email,
      phone: tr.phone,
      country: tr.country,
      city: tr.city,
      title: tr.title,
      photoUrl: tr.photoUrl || '',
      bio: tr.bio,
      academicText: tr.academic.join('\n'),
      islamicText: tr.islamic.join('\n'),
      exp: tr.exp,
      langsText: tr.langs.join(', '),
      subjectsText: tr.subjects.join(', '),
      rate: tr.rate,
      status: tr.status,
    });
    setTeacherModalOpen(true);
  };

  const handleTeacherPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setTeacherForm((p) => ({ ...p, photoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = teacherForm.name.trim();
    if (!cleanName) return;
    const initials =
      cleanName
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('') || 'TR';
    const academic = teacherForm.academicText.split('\n').map((s) => s.trim()).filter(Boolean);
    const islamic = teacherForm.islamicText.split('\n').map((s) => s.trim()).filter(Boolean);
    const langs = teacherForm.langsText.split(',').map((s) => s.trim()).filter(Boolean);
    const subjects = teacherForm.subjectsText.split(',').map((s) => s.trim()).filter(Boolean);

    if (editingTeacherId) {
      setTeachers((prev) =>
        prev.map((tr) =>
          tr.id === editingTeacherId
            ? {
                ...tr,
                name: cleanName,
                email: teacherForm.email.trim() || tr.email,
                phone: teacherForm.phone.trim() || tr.phone,
                country: teacherForm.country.trim() || tr.country,
                city: teacherForm.city.trim() || tr.city,
                initials,
                photoUrl: teacherForm.photoUrl.trim() || undefined,
                title: teacherForm.title.trim() || tr.title,
                bio: teacherForm.bio.trim() || tr.bio,
                academic: academic.length ? academic : tr.academic,
                islamic: islamic.length ? islamic : tr.islamic,
                exp: Number(teacherForm.exp) || tr.exp,
                langs: langs.length ? langs : tr.langs,
                subjects: subjects.length ? subjects : tr.subjects,
                specs: subjects.length ? subjects : tr.specs,
                rate: Number(teacherForm.rate) || tr.rate,
                status: teacherForm.status,
                verified: teacherForm.status === 'Approved',
              }
            : tr
        )
      );
      setCourses((prev) =>
        prev.map((c) => ({
          ...c,
          teacherName: c.teacherId === editingTeacherId ? cleanName : c.teacherName,
          books: (c.books || []).map((b) => (b.teacherId === editingTeacherId ? { ...b, teacherName: cleanName } : b)),
        }))
      );
      setClasses((prev) =>
        prev.map((cl) => (cl.teacherId === editingTeacherId ? { ...cl, teacher: cleanName } : cl))
      );
      addToast(`Updated scholar profile "${cleanName}" — synced across Faculty & Portals`);
    } else {
      const newId = `t${Date.now()}`;
      const newTeacher: Teacher = {
        id: newId,
        name: cleanName,
        email: teacherForm.email.trim() || `${cleanName.toLowerCase().replace(/\s+/g, '.')}@emahad.edu`,
        phone: teacherForm.phone.trim() || '+44 7700 900100',
        country: teacherForm.country.trim() || 'UK',
        city: teacherForm.city.trim() || 'London',
        initials,
        color: 'bg-brand-700',
        photoUrl: teacherForm.photoUrl.trim() || undefined,
        title: teacherForm.title.trim() || 'Lecturer — Islamic Sciences',
        bio: teacherForm.bio.trim() || 'Certified scholar teaching classical texts and structured Islamic courses at eMahad.',
        academic: academic.length ? academic : ['MA Islamic Sciences'],
        islamic: islamic.length ? islamic : ['Shahadat-ul-Alamiyyah'],
        exp: Number(teacherForm.exp) || 5,
        specs: subjects.length ? subjects : ['Islamic Sciences'],
        langs: langs.length ? langs : ['English', 'Arabic'],
        subjects: subjects.length ? subjects : ['Alimiyyah Track'],
        rating: 5.0,
        reviews: 0,
        rate: Number(teacherForm.rate) || 25,
        students: 0,
        classes: 0,
        status: teacherForm.status,
        verified: teacherForm.status === 'Approved',
        avail: ['Mon-Fri 16:00-21:00'],
        tz: 'GMT+0',
        earned: 0,
        pending: 0,
      };
      setTeachers((prev) => [newTeacher, ...prev]);
      addToast(`Created scholar profile "${cleanName}" — now live on Faculty & Teacher Portal`);
    }
    setTeacherModalOpen(false);
    setEditingTeacherId(null);
  };

  const openCreateStudentModal = () => {
    setEditingStudentId(null);
    setStudentForm({
      name: '',
      email: '',
      phone: '+44 7700 900120',
      country: 'UK',
      city: 'London',
      guardian: 'Adult Cohort',
      lang: 'en',
      status: 'Active',
      payStatus: 'Up to Date',
      courses: ['c1'],
      assignedTeacherIds: ['t1'],
    });
    setStudentModalOpen(true);
  };

  const openEditStudentModal = (st: Student) => {
    setEditingStudentId(st.id);
    const courseTeacherIds = Array.from(
      new Set(
        courses
          .filter((c) => st.courses.includes(c.id))
          .flatMap((c) => [c.teacherId, ...(c.books || []).map((b) => b.teacherId)])
      )
    );
    setStudentForm({
      name: st.name,
      email: st.email,
      phone: st.phone,
      country: st.country,
      city: st.city,
      guardian: st.guardian,
      lang: st.lang,
      status: st.status,
      payStatus: st.payStatus,
      courses: [...st.courses],
      assignedTeacherIds: st.assignedTeacherIds?.length ? [...st.assignedTeacherIds] : courseTeacherIds,
    });
    setStudentModalOpen(true);
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = studentForm.name.trim();
    if (!cleanName) return;
    const initials =
      cleanName
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('') || 'ST';

    if (editingStudentId) {
      setStudents((prev) =>
        prev.map((st) =>
          st.id === editingStudentId
            ? {
                ...st,
                name: cleanName,
                email: studentForm.email.trim() || st.email,
                phone: studentForm.phone.trim() || st.phone,
                country: studentForm.country.trim() || st.country,
                city: studentForm.city.trim() || st.city,
                guardian: studentForm.guardian.trim() || st.guardian,
                initials,
                lang: studentForm.lang,
                status: studentForm.status,
                payStatus: studentForm.payStatus,
                courses: studentForm.courses,
                assignedTeacherIds: studentForm.assignedTeacherIds,
              }
            : st
        )
      );
      setClasses((prev) =>
        prev.map((cl) => {
          const enrolled = studentForm.courses.includes(cl.courseId) || studentForm.assignedTeacherIds.includes(cl.teacherId);
          if (enrolled && !cl.students.includes(cleanName)) {
            return { ...cl, students: [...cl.students, cleanName] };
          }
          if (!enrolled) {
            return { ...cl, students: cl.students.filter((nm) => nm !== cleanName) };
          }
          return cl;
        })
      );
      addToast(`Updated "${cleanName}" & synced courses/teachers to Student & Teacher portals`);
    } else {
      const newId = `s${Date.now()}`;
      const newStudent: Student = {
        id: newId,
        name: cleanName,
        email: studentForm.email.trim() || `${cleanName.toLowerCase().replace(/\s+/g, '.')}@student.edu`,
        phone: studentForm.phone.trim() || '+44 7700 900120',
        country: studentForm.country.trim() || 'UK',
        city: studentForm.city.trim() || 'London',
        guardian: studentForm.guardian.trim() || 'Adult Cohort',
        initials,
        color: 'bg-brand-700',
        lang: studentForm.lang,
        attendance: 100,
        progress: 0,
        status: studentForm.status,
        payStatus: studentForm.payStatus,
        courses: studentForm.courses,
        assignedTeacherIds: studentForm.assignedTeacherIds,
        joined: new Date().toISOString().slice(0, 10),
      };
      setStudents((prev) => [newStudent, ...prev]);
      setClasses((prev) =>
        prev.map((cl) =>
          (studentForm.courses.includes(cl.courseId) || studentForm.assignedTeacherIds.includes(cl.teacherId)) &&
          !cl.students.includes(cleanName)
            ? { ...cl, students: [...cl.students, cleanName] }
            : cl
        )
      );
      addToast(`Created student "${cleanName}" & auto-synced assigned teachers and courses`);
    }
    setStudentModalOpen(false);
    setEditingStudentId(null);
  };

  const openCreateProgramModal = () => {
    setEditingProgramId(null);
    setProgramForm({
      title: '',
      subtitle: '',
      duration: '12 Weeks · Flexible Evening Cohort',
      level: 'Intermediate',
      format: 'Live Group & Faculty Tutorials',
      description: '',
      highlightsText: 'Live interactive whiteboards & Kitab reading\nOfficial eMahad Certificate of Completion',
      courseIds: courses[0] ? [courses[0].id] : [],
      featured: true,
      visible: true,
    });
    setProgramModalOpen(true);
  };

  const openEditProgramModal = (prog: AcademicProgram) => {
    setEditingProgramId(prog.id);
    setProgramForm({
      title: prog.title,
      subtitle: prog.subtitle,
      duration: prog.duration,
      level: prog.level,
      format: prog.format,
      description: prog.description,
      highlightsText: prog.highlights.join('\n'),
      courseIds: [...prog.courseIds],
      featured: prog.featured,
      visible: prog.visible,
    });
    setProgramModalOpen(true);
  };

  const handleSaveProgram = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = programForm.title.trim();
    if (!cleanTitle) return;
    const highlights = programForm.highlightsText.split('\n').map((s) => s.trim()).filter(Boolean);
    if (editingProgramId) {
      setPrograms((prev) =>
        prev.map((p) =>
          p.id === editingProgramId
            ? {
                ...p,
                title: cleanTitle,
                subtitle: programForm.subtitle.trim() || p.subtitle,
                duration: programForm.duration.trim() || p.duration,
                level: programForm.level,
                format: programForm.format.trim() || p.format,
                description: programForm.description.trim() || p.description,
                highlights: highlights.length ? highlights : p.highlights,
                courseIds: programForm.courseIds,
                featured: programForm.featured,
                visible: programForm.visible,
              }
            : p
        )
      );
      addToast(`Updated public Program "${cleanTitle}"`);
    } else {
      const nextProg: AcademicProgram = {
        id: `prog-${Date.now()}`,
        title: cleanTitle,
        subtitle: programForm.subtitle.trim() || 'Accredited eMahad Program',
        duration: programForm.duration.trim() || '12 Weeks',
        level: programForm.level,
        format: programForm.format.trim() || 'Live Interactive Studio',
        description: programForm.description.trim() || 'Structured seminary track led by certified eMahad faculty.',
        highlights,
        courseIds: programForm.courseIds,
        featured: programForm.featured,
        visible: programForm.visible,
      };
      setPrograms((prev) => [nextProg, ...prev]);
      addToast(`Published new Program "${cleanTitle}" on Website Programs page`);
    }
    setProgramModalOpen(false);
    setEditingProgramId(null);
  };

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
    { key: 'teachers', label: `Scholars (${teachers.length})`, icon: <UserCheck className="w-4 h-4 shrink-0" /> },
    { key: 'students', label: `Students (${students.length})`, icon: <GraduationCap className="w-4 h-4 shrink-0" /> },
    { key: 'roles', label: 'Admins & Roles', icon: <ShieldCheck className="w-4 h-4 shrink-0" /> },
    { key: 'courses', label: `Courses (${courses.length})`, icon: <BookOpen className="w-4 h-4 shrink-0" /> },
    { key: 'classes', label: 'Live Classes', icon: <Video className="w-4 h-4 shrink-0" /> },
    { key: 'schedule', label: 'Scheduling', icon: <CalendarRange className="w-4 h-4 shrink-0" /> },
    { key: 'academics', label: 'Academics', icon: <ClipboardCheck className="w-4 h-4 shrink-0" /> },
    { key: 'comms', label: `Communications (${inquiries.filter((i) => i.status === 'New').length})`, icon: <MessageSquare className="w-4 h-4 shrink-0" /> },
    { key: 'cms', label: 'Website CMS', icon: <LayoutTemplate className="w-4 h-4 shrink-0" /> },
    { key: 'settings', label: '30 Settings', icon: <Settings className="w-4 h-4 shrink-0" /> },
  ];

  const openCreateCourseModal = () => {
    const defaultTeacher = teachers[0];
    setEditingCourseId(null);
    setCourseForm({
      title: '',
      category: 'Alimiyyah Track',
      teacherId: defaultTeacher?.id || 't1',
      level: 'Intermediate',
      classType: 'Group',
      language: 'Arabic / English',
      price: 89,
      weeks: 16,
      sessions: 32,
      schedule: 'Tue & Thu · Live Lecture Sessions',
      status: 'Published',
      featured: false,
      desc: '',
      objectivesText: 'Analyze primary classical Arabic texts with scholarly commentary\nMaster structured syllabus concepts systematically',
      outcomesText: 'Deep mastery of primary classical texts\nOfficial eMahad Seminary Transcript & Certificate',
      books: [],
    });
    setNewBookTitle('');
    setNewBookAuthor('');
    setNewBookSchedule('Mon & Wed · 18:00');
    setNewBookTeacherId(defaultTeacher?.id || 't1');
    setCourseModalOpen(true);
  };

  const openEditCourseModal = (c: Course) => {
    setEditingCourseId(c.id);
    setCourseForm({
      title: c.title,
      category: c.category,
      teacherId: c.teacherId,
      level: c.level,
      classType: c.classType,
      language: c.language,
      price: c.price,
      weeks: c.weeks,
      sessions: c.sessions,
      schedule: c.schedule,
      status: c.status,
      featured: c.featured,
      desc: c.desc,
      objectivesText: c.objectives.join('\n'),
      outcomesText: c.outcomes.join('\n'),
      books: (c.books || []).map((b) => ({ ...b })),
    });
    setNewBookTitle('');
    setNewBookAuthor('');
    setNewBookSchedule('Mon & Wed · 18:00');
    setNewBookTeacherId(c.teacherId || teachers[0]?.id || 't1');
    setCourseModalOpen(true);
  };

  const handleAddBookToCourseForm = () => {
    if (!newBookTitle.trim()) {
      addToast('Please enter a book title first');
      return;
    }
    const assignedTeacher = teachers.find((t) => t.id === newBookTeacherId) || teachers[0];
    const nextBook: CourseBook = {
      id: `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: newBookTitle.trim(),
      author: newBookAuthor.trim() || 'Classical Seminary Text',
      teacherId: assignedTeacher?.id || newBookTeacherId,
      teacherName: assignedTeacher?.name || 'Assigned Scholar',
      schedule: newBookSchedule.trim() || 'Scheduled Weekly',
    };
    setCourseForm((prev) => ({ ...prev, books: [...prev.books, nextBook] }));
    setNewBookTitle('');
    setNewBookAuthor('');
  };

  const handleSaveCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseForm.title.trim()) return;
    const leadTeacher = teachers.find((t) => t.id === courseForm.teacherId) || teachers[0];
    const objectives = courseForm.objectivesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const outcomes = courseForm.outcomesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const cleanedBooks = courseForm.books.map((b) => {
      const bt = teachers.find((t) => t.id === b.teacherId);
      return { ...b, teacherName: bt?.name || b.teacherName };
    });

    if (editingCourseId) {
      setCourses((prev) =>
        prev.map((c) =>
          c.id === editingCourseId
            ? {
                ...c,
                title: courseForm.title.trim(),
                category: courseForm.category,
                teacherId: leadTeacher.id,
                teacherName: leadTeacher.name,
                level: courseForm.level,
                classType: courseForm.classType,
                language: courseForm.language,
                price: Number(courseForm.price) || 0,
                weeks: Number(courseForm.weeks) || 8,
                sessions: Number(courseForm.sessions) || 16,
                schedule: courseForm.schedule.trim(),
                status: courseForm.status,
                featured: courseForm.featured,
                desc: courseForm.desc.trim() || c.desc,
                objectives: objectives.length ? objectives : c.objectives,
                outcomes: outcomes.length ? outcomes : c.outcomes,
                books: cleanedBooks,
              }
            : c
        )
      );
      setClasses((prev) =>
        prev.map((cl) =>
          cl.courseId === editingCourseId
            ? {
                ...cl,
                course: courseForm.title.trim(),
                bookTitle: cleanedBooks[0]?.title || cl.bookTitle,
              }
            : cl
        )
      );
      addToast(`Updated "${courseForm.title.trim()}" and book-teacher assignments`);
    } else {
      const newId = `c${Date.now()}`;
      const fallbackBooks: CourseBook[] = cleanedBooks.length
        ? cleanedBooks
        : [
            {
              id: `b-${newId}-1`,
              title: `${courseForm.title.trim()} Primary Kitab`,
              author: 'eMahad Syllabus',
              teacherId: leadTeacher.id,
              teacherName: leadTeacher.name,
              schedule: courseForm.schedule.trim(),
            },
          ];
      const newCourse: Course = {
        id: newId,
        title: courseForm.title.trim(),
        category: courseForm.category,
        teacherId: leadTeacher.id,
        teacherName: leadTeacher.name,
        level: courseForm.level,
        classType: courseForm.classType,
        language: courseForm.language,
        price: Number(courseForm.price) || 69,
        weeks: Number(courseForm.weeks) || 12,
        sessions: Number(courseForm.sessions) || 24,
        rating: 5.0,
        students: 0,
        featured: courseForm.featured,
        status: courseForm.status,
        gradient: 'from-brand-800 to-brand-600',
        schedule: courseForm.schedule.trim() || 'Tue & Thu · Live Lecture Sessions',
        desc:
          courseForm.desc.trim() ||
          `Structured ${courseForm.level.toLowerCase()} course led by ${leadTeacher.name} covering ${fallbackBooks.map((b) => b.title).join(', ')}.`,
        objectives: objectives.length ? objectives : ['Analyze primary classical texts with scholarly commentary'],
        outcomes: outcomes.length ? outcomes : ['Official eMahad Seminary Transcript & Certificate'],
        curriculum: [
          {
            title: 'Module 1: Core Text & Methodology',
            lessons: fallbackBooks.map((b) => `${b.title} — ${b.teacherName}`),
          },
        ],
        books: fallbackBooks,
      };
      setCourses((prev) => [newCourse, ...prev]);
      setClasses((prev) => [
        {
          id: `cl-${Date.now()}`,
          title: `${newCourse.title}: Opening Lecture`,
          courseId: newId,
          course: newCourse.title,
          bookTitle: fallbackBooks[0]?.title,
          teacherId: leadTeacher.id,
          teacher: leadTeacher.name,
          students: [],
          type: newCourse.classType,
          status: 'Upcoming',
          date: '2026-12-08',
          time: '18:00',
          mins: 60,
          rec: 'Scheduled',
          att: 0,
          liveActivity: `Kitab: ${fallbackBooks[0]?.title || newCourse.title}`,
        },
        ...prev,
      ]);
      addToast(`Created course "${newCourse.title}" with ${fallbackBooks.length} book(s) & classroom`);
    }
    setCourseModalOpen(false);
    setEditingCourseId(null);
  };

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
                <p className="text-xs text-stone-500">Live academy overview across students, scholars, courses, and live classes</p>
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
              <StatCard label="Total Students" value={`${students.length} Enrolled`} delta={`${students.filter((s) => s.status === 'Active').length} Active accounts`} icon={<GraduationCap className="w-5 h-5" />} />
              <StatCard label="Verified Scholars" value={teachers.length} delta="Across Alimiyyah & Short Courses" icon={<UserCheck className="w-5 h-5" />} accent="gold" />
              <StatCard label="Live Teachers Right Now" value={`${liveClasses.length} Live`} delta="All rooms recorded & monitored" icon={<Radio className="w-5 h-5" />} />
              <StatCard label="Courses & Books" value={`${courses.length} Courses`} delta={`${courses.reduce((a, c) => a + (c.books || []).length, 0)} assigned books`} icon={<BookOpen className="w-5 h-5" />} accent="navy" />
            </div>

            {/* Live Teachers Active Now Panel */}
            <LiveTeachersGrid />

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-sm">Monthly Enrollment & Seminar Activity</h3>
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
                <h3 className="font-bold text-sm">Recent Enrolled Students</h3>
                {students.slice(0, 4).map((st) => (
                  <div key={st.id} className="flex items-center justify-between text-xs py-2 border-b last:border-0 border-stone-100 dark:border-stone-800">
                    <div>
                      <div className="font-bold">{st.name}</div>
                      <div className="text-stone-500">
                        {st.city}, {st.country} · {st.courses.length} Course(s)
                      </div>
                    </div>
                    <div className="text-end">
                      <Badge variant={st.status === 'Active' ? 'camel' : 'red'}>{st.status}</Badge>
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
              <div>
                <h1 className="text-2xl font-extrabold">Faculty & Teachers Management ({teachers.length} Scholars)</h1>
                <p className="text-xs text-stone-500">
                  Add new scholars with full profiles & portraits, or edit existing teachers — changes auto-sync to Public Faculty, Teacher Portal & Student Portals.
                </p>
              </div>
              <Btn size="sm" onClick={openCreateTeacherModal}>
                <Plus className="w-3.5 h-3.5" />
                Add New Teacher
              </Btn>
            </div>
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-stone-50 dark:bg-stone-800 text-stone-500 uppercase">
                  <tr>
                    <th className="p-3 text-start">Scholar & Origin</th>
                    <th className="p-3 text-start">Live Status</th>
                    <th className="p-3 text-start">Assigned Courses & Books</th>
                    <th className="p-3 text-start">Students</th>
                    <th className="p-3 text-start">Status</th>
                    <th className="p-3 text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {teachers.map((t) => {
                    const activeRoom = liveClasses.find((c) => c.teacherId === t.id);
                    const assignedBooks = courses.flatMap((c) =>
                      (c.books || [])
                        .filter((b) => b.teacherId === t.id)
                        .map((b) => ({ courseTitle: c.title, bookTitle: b.title }))
                    );
                    const leadCourses = courses.filter((c) => c.teacherId === t.id);
                    const assignedStudentCount = students.filter(
                      (s) =>
                        s.courses.some((cid) => leadCourses.some((lc) => lc.id === cid) || courses.some((c) => c.id === cid && (c.books || []).some((b) => b.teacherId === t.id))) ||
                        (s.assignedTeacherIds || []).includes(t.id)
                    ).length;
                    return (
                      <tr key={t.id} className="border-t border-stone-100 dark:border-stone-800">
                        <td className="p-3">
                          <div className="flex items-center gap-2.5">
                            {t.photoUrl ? (
                              <img src={t.photoUrl} alt={t.name} className="w-9 h-9 rounded-xl object-cover shrink-0 border border-stone-200 dark:border-stone-700" />
                            ) : (
                              <div className={`w-9 h-9 rounded-xl ${t.color} text-white font-bold flex items-center justify-center shrink-0`}>
                                {t.initials}
                              </div>
                            )}
                            <div>
                              <div className="font-bold text-stone-900 dark:text-white">{t.name}</div>
                              <div className="text-[11px] font-normal text-stone-400">
                                {t.email} · {t.city}, {t.country}
                              </div>
                            </div>
                          </div>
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
                        <td className="p-3 max-w-[240px]">
                          <div className="font-semibold text-stone-800 dark:text-stone-200">
                            {leadCourses.length} Lead · {assignedBooks.length} Book{assignedBooks.length === 1 ? '' : 's'}
                          </div>
                          <div className="text-[11px] text-stone-500 line-clamp-2">
                            {assignedBooks.length
                              ? assignedBooks.map((ab) => ab.bookTitle).join(', ')
                              : t.subjects.join(', ')}
                          </div>
                        </td>
                        <td className="p-3 tabular-nums font-bold">{assignedStudentCount}</td>
                        <td className="p-3">
                          <Badge variant={t.status === 'Approved' ? 'camel' : t.status === 'Pending' ? 'gold' : 'red'}>{t.status}</Badge>
                        </td>
                        <td className="p-3 text-end space-x-1 whitespace-nowrap">
                          <Btn size="sm" variant="primary" onClick={() => openEditTeacherModal(t)}>
                            <Pencil className="w-3 h-3" />
                            Edit Profile
                          </Btn>
                          <Btn
                            size="sm"
                            variant="gold"
                            onClick={() => {
                              setAssignTeacherTarget(t);
                              setAssignCourseId(courses[0]?.id || 'c1');
                              setAssignMode('book');
                              setAssignBookTitle('');
                              setAssignBookAuthor('');
                            }}
                          >
                            Assign Book
                          </Btn>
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

            {/* Full Create & Edit Teacher Profile Modal */}
            <Modal
              open={teacherModalOpen}
              onClose={() => {
                setTeacherModalOpen(false);
                setEditingTeacherId(null);
              }}
              title={editingTeacherId ? 'Edit Scholar / Teacher Profile' : 'Create New Faculty Scholar Profile'}
              maxWidth="max-w-3xl"
            >
              <form onSubmit={handleSaveTeacher} className="space-y-4 text-xs">
                <div className="flex flex-wrap items-center gap-4 p-3 rounded-2xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700">
                  {teacherForm.photoUrl ? (
                    <img src={teacherForm.photoUrl} alt="Portrait Preview" className="w-16 h-16 rounded-2xl object-cover border border-brand-400" />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-brand-700 text-white font-bold text-xl flex items-center justify-center">TR</div>
                  )}
                  <div className="flex-1 min-w-[200px] space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Portrait Photo</span>
                        <input type="file" accept="image/*" onChange={handleTeacherPhotoUpload} className="hidden" />
                      </label>
                      {SCHOLAR_PORTRAIT_PRESETS.map((preset, pi) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setTeacherForm((p) => ({ ...p, photoUrl: preset }))}
                          className={`px-2 py-1 rounded-lg border font-semibold ${
                            teacherForm.photoUrl === preset ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/50' : 'border-stone-300 dark:border-stone-600'
                          }`}
                        >
                          Portrait {pi + 1}
                        </button>
                      ))}
                    </div>
                    <input
                      value={teacherForm.photoUrl}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, photoUrl: e.target.value }))}
                      placeholder="Or paste portrait photo URL..."
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold block mb-1">Full Scholar Name *</label>
                    <input
                      required
                      value={teacherForm.name}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="e.g. Shaykh Dr. Ibrahim Al-Azhari"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Faculty Academic Title *</label>
                    <input
                      required
                      value={teacherForm.title}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, title: e.target.value }))}
                      placeholder="e.g. Professor of Hadith & Fiqh"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Email / Gmail *</label>
                    <input
                      required
                      type="email"
                      value={teacherForm.email}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder="scholar@emahad.edu"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Phone / WhatsApp</label>
                    <input
                      value={teacherForm.phone}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, phone: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Origin City (Where from)</label>
                    <input
                      value={teacherForm.city}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, city: e.target.value }))}
                      placeholder="Cairo / Madinah / Lahore..."
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Origin Country</label>
                    <input
                      value={teacherForm.country}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, country: e.target.value }))}
                      placeholder="Egypt / Saudi Arabia / Pakistan..."
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Years of Experience</label>
                    <input
                      type="number"
                      min={1}
                      value={teacherForm.exp}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, exp: Number(e.target.value) }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Account Status</label>
                    <select
                      value={teacherForm.status}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, status: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    >
                      <option>Approved</option>
                      <option>Pending</option>
                      <option>Suspended</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Languages (comma-separated)</label>
                    <input
                      value={teacherForm.langsText}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, langsText: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Specialties / Disciplines (comma-separated)</label>
                    <input
                      value={teacherForm.subjectsText}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, subjectsText: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="font-bold block mb-1">Scholar Biography</label>
                    <textarea
                      rows={2}
                      value={teacherForm.bio}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, bio: e.target.value }))}
                      placeholder="Academic background, teaching style, and areas of scholarship..."
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Universities & Academic Degrees (one per line)</label>
                    <textarea
                      rows={2}
                      value={teacherForm.academicText}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, academicText: e.target.value }))}
                      placeholder="PhD Quranic Studies (Al-Azhar)"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Islamic Sanad & Ijazah Credentials (one per line)</label>
                    <textarea
                      rows={2}
                      value={teacherForm.islamicText}
                      onChange={(e) => setTeacherForm((p) => ({ ...p, islamicText: e.target.value }))}
                      placeholder="Shahadat-ul-Alamiyyah / Ijazah Kutub al-Sittah"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Btn type="button" variant="outline" onClick={() => setTeacherModalOpen(false)}>
                    Cancel
                  </Btn>
                  <Btn type="submit">{editingTeacherId ? 'Save & Auto-Sync Teacher Profile' : 'Create & Publish Teacher Profile'}</Btn>
                </div>
              </form>
            </Modal>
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
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800 space-y-1.5">
                    <div className="font-bold text-brand-700 dark:text-brand-300">Assigned Courses & Books</div>
                    {courses
                      .filter((c) => c.teacherId === selectedTeacher.id || (c.books || []).some((b) => b.teacherId === selectedTeacher.id))
                      .map((c) => (
                        <div key={c.id} className="text-[11px] border-t border-stone-200 dark:border-stone-700 pt-1.5 first:border-0 first:pt-0">
                          <div className="font-bold">
                            {c.title} {c.teacherId === selectedTeacher.id ? '(Lead Scholar)' : ''}
                          </div>
                          <div className="text-stone-500">
                            Books:{' '}
                            {(c.books || [])
                              .filter((b) => b.teacherId === selectedTeacher.id)
                              .map((b) => b.title)
                              .join(', ') || 'Course Coordination'}
                          </div>
                        </div>
                      ))}
                  </div>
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

            {/* Direct Teacher Course / Book Assignment Modal */}
            <Modal
              open={!!assignTeacherTarget}
              onClose={() => setAssignTeacherTarget(null)}
              title={`Assign Course / Book — ${assignTeacherTarget?.name || ''}`}
            >
              {assignTeacherTarget && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const targetCourse = courses.find((c) => c.id === assignCourseId);
                    if (!targetCourse) return;
                    if (assignMode === 'lead') {
                      setCourses((prev) =>
                        prev.map((c) =>
                          c.id === assignCourseId
                            ? { ...c, teacherId: assignTeacherTarget.id, teacherName: assignTeacherTarget.name }
                            : c
                        )
                      );
                      addToast(`${assignTeacherTarget.name} set as Lead Scholar for "${targetCourse.title}"`);
                    } else {
                      if (!assignBookTitle.trim()) {
                        addToast('Please enter the Book title to assign');
                        return;
                      }
                      const newBk: CourseBook = {
                        id: `b-${Date.now()}`,
                        title: assignBookTitle.trim(),
                        author: assignBookAuthor.trim() || 'Classical Syllabus Text',
                        teacherId: assignTeacherTarget.id,
                        teacherName: assignTeacherTarget.name,
                        schedule: assignBookSchedule.trim() || 'Tue & Thu · 18:00',
                      };
                      setCourses((prev) =>
                        prev.map((c) =>
                          c.id === assignCourseId ? { ...c, books: [...(c.books || []), newBk] } : c
                        )
                      );
                      addToast(`Assigned book "${newBk.title}" in "${targetCourse.title}" to ${assignTeacherTarget.name}`);
                    }
                    setAssignTeacherTarget(null);
                  }}
                  className="space-y-3 text-xs"
                >
                  <div>
                    <label className="font-bold block mb-1">Select Course</label>
                    <select
                      value={assignCourseId}
                      onChange={(e) => setAssignCourseId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title} ({(c.books || []).length} books)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Btn type="button" size="sm" variant={assignMode === 'book' ? 'primary' : 'outline'} onClick={() => setAssignMode('book')}>
                      Assign Specific Book
                    </Btn>
                    <Btn type="button" size="sm" variant={assignMode === 'lead' ? 'primary' : 'outline'} onClick={() => setAssignMode('lead')}>
                      Make Lead Instructor
                    </Btn>
                  </div>
                  {assignMode === 'book' && (
                    <div className="space-y-2.5 p-3 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700">
                      <div>
                        <label className="font-bold block mb-1">Book Name / Kitab Title</label>
                        <input
                          required
                          value={assignBookTitle}
                          onChange={(e) => setAssignBookTitle(e.target.value)}
                          placeholder="e.g. Hidayatun Nahw or Mukhtasar al-Quduri"
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900"
                        />
                      </div>
                      <div className="grid sm:grid-cols-2 gap-2">
                        <div>
                          <label className="font-bold block mb-1">Author / Subject</label>
                          <input
                            value={assignBookAuthor}
                            onChange={(e) => setAssignBookAuthor(e.target.value)}
                            placeholder="e.g. Hanafi Fiqh"
                            className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900"
                          />
                        </div>
                        <div>
                          <label className="font-bold block mb-1">Book Class Schedule</label>
                          <input
                            value={assignBookSchedule}
                            onChange={(e) => setAssignBookSchedule(e.target.value)}
                            placeholder="e.g. Mon & Wed · 18:00"
                            className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900"
                          />
                        </div>
                      </div>
                      <div className="text-[11px] text-stone-500">
                        You can also reassign existing books inside any course using the <strong>Edit</strong> button in the Courses tab.
                      </div>
                    </div>
                  )}
                  <Btn type="submit" className="w-full">
                    Confirm Assignment to {assignTeacherTarget.name}
                  </Btn>
                </form>
              )}
            </Modal>
          </div>
        )}

        {tab === 'students' && (() => {
          const activeCourseObj = selectedStudentCourseId === 'ALL' ? null : courses.find((c) => c.id === selectedStudentCourseId);
          const displayedStudents = activeCourseObj
            ? students.filter((s) => s.courses.includes(activeCourseObj.id))
            : students;

          const openStudentProfile = (st: Student) => {
            setSelectedStudent(st);
            setMoveFromCourseId(
              activeCourseObj?.id || st.courses[0] || courses[0]?.id || ''
            );
            setMoveToCourseId(
              courses.find((c) => !st.courses.includes(c.id))?.id || courses[0]?.id || ''
            );
            setMoveToTeacherId(
              teachers.find((t) => !(st.assignedTeacherIds || []).includes(t.id))?.id || teachers[0]?.id || ''
            );
          };

          return (
          <div className="space-y-5">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div>
                <h1 className="text-2xl font-extrabold">Students by Course ({students.length} Total Students)</h1>
                <p className="text-xs text-stone-500">
                  Click any course below to see how many students are studying in it, click any student to open their full profile, and move them to another course or teacher anytime.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Btn
                  size="sm"
                  variant={selectedStudentCourseId === 'ALL' ? 'primary' : 'outline'}
                  onClick={() => setSelectedStudentCourseId('ALL')}
                >
                  All Students ({students.length})
                </Btn>
                <Btn size="sm" variant="gold" onClick={openCreateStudentModal}>
                  <Plus className="w-3.5 h-3.5" />
                  Add New Student
                </Btn>
              </div>
            </div>

            {/* Interactive Course Directory Showing Student Counts */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {courses.map((c) => {
                const count = students.filter((s) => s.courses.includes(c.id)).length;
                const isSelected = selectedStudentCourseId === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedStudentCourseId(isSelected ? 'ALL' : c.id)}
                    className={`text-start p-4 rounded-2xl border transition flex flex-col justify-between gap-2 ${
                      isSelected
                        ? 'bg-brand-800 text-white border-brand-700 shadow-lg'
                        : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 hover:border-brand-500'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${isSelected ? 'bg-white/15 text-brand-glow' : 'bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300'}`}>
                        {c.category}
                      </span>
                      <span className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full tabular-nums ${isSelected ? 'bg-brand-glow text-brand-950' : 'bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-100'}`}>
                        {count} Student{count === 1 ? '' : 's'}
                      </span>
                    </div>
                    <div>
                      <div className="font-bold text-xs leading-snug line-clamp-2">{c.title}</div>
                      <div className={`text-[11px] mt-1 truncate ${isSelected ? 'text-brand-100' : 'text-stone-500'}`}>
                        Scholar: {c.teacherName}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Students Studying Inside Selected Course (or All Students) */}
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 dark:border-stone-800 pb-3">
                <div>
                  <h2 className="font-extrabold text-base">
                    {activeCourseObj
                      ? `${activeCourseObj.title} — ${displayedStudents.length} Studying`
                      : `All Academy Students (${displayedStudents.length})`}
                  </h2>
                  <p className="text-[11px] text-stone-500">
                    Click any student row or "Full Profile & Move" to view complete profile and transfer to another course or teacher.
                  </p>
                </div>
                {activeCourseObj && (
                  <Badge variant="camel">Lead: {activeCourseObj.teacherName}</Badge>
                )}
              </div>

              {displayedStudents.length === 0 ? (
                <div className="py-8 text-center text-xs text-stone-500 space-y-2">
                  <p>No students currently enrolled in this course.</p>
                  <Btn size="sm" variant="outline" onClick={() => setSelectedStudentCourseId('ALL')}>
                    Show All Students
                  </Btn>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {displayedStudents.map((s) => {
                    const directTeachers = teachers.filter((t) => (s.assignedTeacherIds || []).includes(t.id));
                    return (
                      <div
                        key={s.id}
                        onClick={() => openStudentProfile(s)}
                        className="p-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/50 hover:border-brand-600 cursor-pointer transition space-y-3 text-xs flex flex-col justify-between"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className={`w-10 h-10 rounded-xl ${s.color} text-white font-bold flex items-center justify-center shrink-0`}>
                                {s.initials}
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-sm truncate text-stone-900 dark:text-white">{s.name}</div>
                                <div className="text-[11px] text-stone-500 truncate">
                                  {s.city}, {s.country}
                                </div>
                              </div>
                            </div>
                            <Badge variant={s.status === 'Active' ? 'camel' : 'red'}>{s.status}</Badge>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <Badge variant="neutral">{s.courses.length} Course(s)</Badge>
                            <Badge variant="gold">Attendance {s.attendance}%</Badge>
                          </div>
                          <div className="text-[11px] text-stone-600 dark:text-stone-300 truncate">
                            <strong>Teachers:</strong>{' '}
                            {directTeachers.length > 0 ? directTeachers.map((t) => t.name).join(', ') : s.guardian}
                          </div>
                        </div>

                        <div className="flex gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                          <Btn size="sm" variant="primary" className="flex-1" onClick={() => openStudentProfile(s)}>
                            Full Profile & Move
                          </Btn>
                          <Btn size="sm" variant="outline" onClick={() => setAccessTarget({ role: 'student', id: s.id, name: s.name })}>
                            Access
                          </Btn>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Full Add / Edit Student + Teacher Assignment Modal */}
            <Modal
              open={studentModalOpen}
              onClose={() => {
                setStudentModalOpen(false);
                setEditingStudentId(null);
              }}
              title={editingStudentId ? 'Edit Student, Courses & Assigned Teachers' : 'Add New Student & Assign Teachers'}
              maxWidth="max-w-3xl"
            >
              <form onSubmit={handleSaveStudent} className="space-y-4 text-xs">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold block mb-1">Student Full Name *</label>
                    <input
                      required
                      value={studentForm.name}
                      onChange={(e) => setStudentForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="e.g. Bilal Siddiqui"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Email / Gmail *</label>
                    <input
                      required
                      type="email"
                      value={studentForm.email}
                      onChange={(e) => setStudentForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder="student@gmail.com"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Phone / WhatsApp</label>
                    <input
                      value={studentForm.phone}
                      onChange={(e) => setStudentForm((p) => ({ ...p, phone: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Cohort / Guardian Label</label>
                    <input
                      value={studentForm.guardian}
                      onChange={(e) => setStudentForm((p) => ({ ...p, guardian: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">City</label>
                    <input
                      value={studentForm.city}
                      onChange={(e) => setStudentForm((p) => ({ ...p, city: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Country</label>
                    <input
                      value={studentForm.country}
                      onChange={(e) => setStudentForm((p) => ({ ...p, country: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-sm block">Assign Specific Teachers ({studentForm.assignedTeacherIds.length} Assigned)</label>
                  <p className="text-[11px] text-stone-500">
                    Assigned teachers will immediately see this student in their Teacher Portal, and this student will see them under My Teachers.
                  </p>
                  <div className="grid sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                    {teachers.map((tr) => {
                      const picked = studentForm.assignedTeacherIds.includes(tr.id);
                      return (
                        <label
                          key={tr.id}
                          className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer ${
                            picked ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/40' : 'border-stone-200 dark:border-stone-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={picked}
                            onChange={() =>
                              setStudentForm((p) => ({
                                ...p,
                                assignedTeacherIds: picked ? p.assignedTeacherIds.filter((id) => id !== tr.id) : [...p.assignedTeacherIds, tr.id],
                              }))
                            }
                            className="w-4 h-4 accent-brand-700"
                          />
                          <div className="min-w-0">
                            <div className="font-bold truncate">{tr.name}</div>
                            <div className="text-[10px] text-stone-500 truncate">{tr.subjects.join(', ')}</div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-sm block">Assign Enrolled Courses ({studentForm.courses.length} Selected)</label>
                  <div className="grid sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto">
                    {courses.map((c) => {
                      const picked = studentForm.courses.includes(c.id);
                      return (
                        <label
                          key={c.id}
                          className={`flex items-start gap-2 p-2 rounded-xl border cursor-pointer ${
                            picked ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/40' : 'border-stone-200 dark:border-stone-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={picked}
                            onChange={() =>
                              setStudentForm((p) => ({
                                ...p,
                                courses: picked ? p.courses.filter((id) => id !== c.id) : [...p.courses, c.id],
                              }))
                            }
                            className="w-4 h-4 accent-brand-700 mt-0.5 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold leading-snug">{c.title}</div>
                            <div className="text-[10px] text-stone-500">Lead: {c.teacherName}</div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Btn type="button" variant="outline" onClick={() => setStudentModalOpen(false)}>
                    Cancel
                  </Btn>
                  <Btn type="submit">{editingStudentId ? 'Save & Auto-Sync Portals' : 'Save Student & Auto-Sync Portals'}</Btn>
                </div>
              </form>
            </Modal>

            <Modal open={!!selectedStudent} onClose={() => setSelectedStudent(null)} title={`Full Student Profile & Transfer — ${selectedStudent?.name}`} maxWidth="max-w-3xl">
              {selectedStudent && (() => {
                const liveStudent = students.find((x) => x.id === selectedStudent.id) || selectedStudent;
                const syncStudentClasses = (stName: string, nextCourses: string[], nextTeachers: string[]) => {
                  setClasses((prev) =>
                    prev.map((cl) => {
                      const enrolled = nextCourses.includes(cl.courseId) || nextTeachers.includes(cl.teacherId);
                      if (enrolled && !cl.students.includes(stName)) {
                        return { ...cl, students: [...cl.students, stName] };
                      }
                      if (!enrolled) {
                        return { ...cl, students: cl.students.filter((nm) => nm !== stName) };
                      }
                      return cl;
                    })
                  );
                };

                const handleMoveCourse = () => {
                  if (!moveToCourseId) return;
                  const filtered = moveFromCourseId
                    ? liveStudent.courses.filter((cid) => cid !== moveFromCourseId)
                    : [...liveStudent.courses];
                  const nextCourses = filtered.includes(moveToCourseId) ? filtered : [...filtered, moveToCourseId];
                  const targetCourse = courses.find((c) => c.id === moveToCourseId);
                  setStudents((prev) =>
                    prev.map((x) => (x.id === liveStudent.id ? { ...x, courses: nextCourses } : x))
                  );
                  syncStudentClasses(liveStudent.name, nextCourses, liveStudent.assignedTeacherIds || []);
                  setMoveFromCourseId(moveToCourseId);
                  addToast(`Moved ${liveStudent.name} to "${targetCourse?.title || moveToCourseId}"`);
                };

                const handleMoveTeacher = () => {
                  if (!moveToTeacherId) return;
                  const nextTeachers = [moveToTeacherId];
                  const targetT = teachers.find((t) => t.id === moveToTeacherId);
                  setStudents((prev) =>
                    prev.map((x) => (x.id === liveStudent.id ? { ...x, assignedTeacherIds: nextTeachers } : x))
                  );
                  syncStudentClasses(liveStudent.name, liveStudent.courses, nextTeachers);
                  addToast(`Transferred ${liveStudent.name} to scholar ${targetT?.name || moveToTeacherId}`);
                };

                return (
                  <div className="space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800">
                      <div className="flex items-center gap-3">
                        <div className={`w-14 h-14 rounded-2xl ${liveStudent.color} text-white font-bold text-lg flex items-center justify-center shrink-0`}>
                          {liveStudent.initials}
                        </div>
                        <div>
                          <h3 className="text-lg font-extrabold">{liveStudent.name}</h3>
                          <div className="text-stone-500">{liveStudent.email} · {liveStudent.phone}</div>
                          <div className="text-stone-500">{liveStudent.city}, {liveStudent.country} · Cohort: {liveStudent.guardian}</div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={liveStudent.status === 'Active' ? 'camel' : 'red'}>{liveStudent.status}</Badge>
                        <Btn
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedStudent(null);
                            openEditStudentModal(liveStudent);
                          }}
                        >
                          <Pencil className="w-3 h-3" />
                          Edit Full Details
                        </Btn>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800">
                        <div className="text-stone-500">Attendance</div>
                        <div className="font-extrabold text-base">{liveStudent.attendance}%</div>
                      </div>
                      <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800">
                        <div className="text-stone-500">Course Progress</div>
                        <div className="font-extrabold text-base">{liveStudent.progress}%</div>
                      </div>
                      <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800">
                        <div className="text-stone-500">Joined Seminary</div>
                        <div className="font-bold text-sm mt-0.5">{liveStudent.joined}</div>
                      </div>
                    </div>

                    {/* Quick Move Student to Another Course or Another Teacher */}
                    <div className="grid md:grid-cols-2 gap-3 p-4 rounded-2xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700">
                      <div className="space-y-2">
                        <div className="font-extrabold text-brand-700 dark:text-brand-300">Move Student to Another Course</div>
                        <select
                          value={moveFromCourseId}
                          onChange={(e) => setMoveFromCourseId(e.target.value)}
                          className="w-full px-2.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900"
                        >
                          <option value="">Keep existing & add new course</option>
                          {courses
                            .filter((c) => liveStudent.courses.includes(c.id))
                            .map((c) => (
                              <option key={c.id} value={c.id}>
                                Replace: {c.title}
                              </option>
                            ))}
                        </select>
                        <select
                          value={moveToCourseId}
                          onChange={(e) => setMoveToCourseId(e.target.value)}
                          className="w-full px-2.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 font-semibold"
                        >
                          {courses.map((c) => (
                            <option key={c.id} value={c.id}>
                              Destination: {c.title}
                            </option>
                          ))}
                        </select>
                        <Btn size="sm" variant="gold" className="w-full" onClick={handleMoveCourse}>
                          Move to Selected Course
                        </Btn>
                      </div>

                      <div className="space-y-2">
                        <div className="font-extrabold text-brand-700 dark:text-brand-300">Move Student to Another Teacher</div>
                        <p className="text-[11px] text-stone-500">
                          Assign a different scholar to supervise & teach this student (auto-syncs both portals).
                        </p>
                        <select
                          value={moveToTeacherId}
                          onChange={(e) => setMoveToTeacherId(e.target.value)}
                          className="w-full px-2.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 font-semibold"
                        >
                          {teachers.map((tr) => (
                            <option key={tr.id} value={tr.id}>
                              {tr.name} ({tr.subjects[0] || tr.title})
                            </option>
                          ))}
                        </select>
                        <Btn size="sm" variant="primary" className="w-full" onClick={handleMoveTeacher}>
                          Transfer to Selected Scholar
                        </Btn>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="font-bold text-sm">All Enrolled Courses ({liveStudent.courses.length} Active)</div>
                      <div className="grid sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                        {courses.map((c) => {
                          const enrolled = liveStudent.courses.includes(c.id);
                          return (
                            <label
                              key={c.id}
                              className={`flex items-start gap-2 p-2.5 rounded-xl border cursor-pointer ${
                                enrolled ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/40' : 'border-stone-200 dark:border-stone-700'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={enrolled}
                                onChange={() => {
                                  const nextCourses = enrolled
                                    ? liveStudent.courses.filter((cid) => cid !== c.id)
                                    : [...liveStudent.courses, c.id];
                                  setStudents((prev) =>
                                    prev.map((x) => (x.id === liveStudent.id ? { ...x, courses: nextCourses } : x))
                                  );
                                  syncStudentClasses(liveStudent.name, nextCourses, liveStudent.assignedTeacherIds || []);
                                  addToast(`${enrolled ? 'Removed' : 'Assigned'} "${c.title}" for ${liveStudent.name}`);
                                }}
                                className="w-4 h-4 accent-brand-700 mt-0.5 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="font-bold leading-snug">{c.title}</div>
                                <div className="text-[11px] text-stone-500">
                                  Lead: {c.teacherName} · {(c.books || []).length} book(s)
                                </div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="font-bold text-sm">All Assigned Teachers ({(liveStudent.assignedTeacherIds || []).length})</div>
                      <div className="grid sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto">
                        {teachers.map((tr) => {
                          const assigned = (liveStudent.assignedTeacherIds || []).includes(tr.id);
                          return (
                            <label
                              key={tr.id}
                              className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer ${
                                assigned ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/40' : 'border-stone-200 dark:border-stone-700'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={assigned}
                                onChange={() => {
                                  const cur = liveStudent.assignedTeacherIds || [];
                                  const nextT = assigned ? cur.filter((id) => id !== tr.id) : [...cur, tr.id];
                                  setStudents((prev) =>
                                    prev.map((x) => (x.id === liveStudent.id ? { ...x, assignedTeacherIds: nextT } : x))
                                  );
                                  syncStudentClasses(liveStudent.name, liveStudent.courses, nextT);
                                  addToast(`${assigned ? 'Unassigned' : 'Assigned'} ${tr.name} for ${liveStudent.name}`);
                                }}
                                className="w-4 h-4 accent-brand-700 shrink-0"
                              />
                              <span className="font-semibold truncate">{tr.name}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </Modal>
          </div>
          );
        })()}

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

        {tab === 'courses' && (() => {
          const uniqueCategories = Array.from(new Set(courses.map((c) => c.category))).filter(Boolean);
          return (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div>
                <h1 className="text-2xl font-extrabold">Course & Books Allocation ({courses.length} Courses)</h1>
                <p className="text-xs text-stone-500">
                  Create or edit any course, rename course categories, assign lead scholars, and map each book to its teacher.
                </p>
              </div>
              <Btn size="sm" onClick={openCreateCourseModal}>
                <Plus className="w-3.5 h-3.5" />
                Create Course
              </Btn>
            </div>

            {/* Editable Course Categories Manager */}
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-sm">Course Categories ({uniqueCategories.length})</div>
                  <div className="text-[11px] text-stone-500">Click Edit on any category to rename it across all courses and the public website.</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {uniqueCategories.map((cat) => {
                  const catCount = courses.filter((c) => c.category === cat).length;
                  const isEditing = editingCategoryName === cat;
                  return isEditing ? (
                    <form
                      key={cat}
                      onSubmit={(e) => {
                        e.preventDefault();
                        const nextName = categoryDraftName.trim();
                        if (!nextName) return;
                        setCourses((prev) =>
                          prev.map((c) => (c.category === cat ? { ...c, category: nextName } : c))
                        );
                        setEditingCategoryName(null);
                        setCategoryDraftName('');
                        addToast(`Renamed category "${cat}" → "${nextName}"`);
                      }}
                      className="flex items-center gap-1.5 bg-brand-50 dark:bg-brand-900/40 border border-brand-400 rounded-xl p-1"
                    >
                      <input
                        autoFocus
                        value={categoryDraftName}
                        onChange={(e) => setCategoryDraftName(e.target.value)}
                        className="px-2 py-1 rounded-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-xs font-semibold w-44"
                      />
                      <Btn size="sm" type="submit">
                        Save
                      </Btn>
                      <Btn
                        size="sm"
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setEditingCategoryName(null);
                          setCategoryDraftName('');
                        }}
                      >
                        Cancel
                      </Btn>
                    </form>
                  ) : (
                    <div
                      key={cat}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700"
                    >
                      <span className="font-bold">{cat}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-brand-100 dark:bg-brand-900 text-brand-700 dark:text-brand-200 font-bold">
                        {catCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCategoryName(cat);
                          setCategoryDraftName(cat);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-700 dark:text-brand-300 hover:underline"
                      >
                        <Pencil className="w-3 h-3" />
                        Edit
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-stone-50 dark:bg-stone-800 text-stone-500 uppercase">
                  <tr>
                    <th className="p-3 text-start">Course & Format</th>
                    <th className="p-3 text-start">Books & Assigned Teachers</th>
                    <th className="p-3 text-start">Lead Scholar</th>
                    <th className="p-3 text-start">Price</th>
                    <th className="p-3 text-start">Featured</th>
                    <th className="p-3 text-start">Status</th>
                    <th className="p-3 text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map((c) => (
                    <tr key={c.id} className="border-t border-stone-100 dark:border-stone-800 align-top">
                      <td className="p-3">
                        <div className="font-bold text-stone-900 dark:text-white">{c.title}</div>
                        <div className="text-[11px] text-stone-500 mt-0.5">
                          {c.category} · {c.level} · {c.classType} · {c.weeks}w ({c.sessions} sessions)
                        </div>
                      </td>
                      <td className="p-3 max-w-[280px]">
                        {(c.books || []).length > 0 ? (
                          <div className="space-y-1">
                            {c.books.map((b) => (
                              <div key={b.id} className="text-[11px] leading-snug bg-stone-50 dark:bg-stone-800/80 px-2 py-1 rounded-lg">
                                <span className="font-bold text-stone-800 dark:text-stone-100">{b.title}</span>
                                <span className="text-brand-700 dark:text-brand-300 block">Teacher: {b.teacherName}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-stone-400">No books added yet</span>
                        )}
                      </td>
                      <td className="p-3 font-medium">{c.teacherName}</td>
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
                      <td className="p-3 text-end whitespace-nowrap space-x-1">
                        <Btn size="sm" variant="gold" onClick={() => openEditCourseModal(c)}>
                          <Pencil className="w-3.5 h-3.5" />
                          Edit Mode
                        </Btn>
                        <Btn
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const nextStatus = c.status === 'Published' ? 'Draft' : 'Published';
                            setCourses((p) => p.map((x) => (x.id === c.id ? { ...x, status: nextStatus } : x)));
                            addToast(`Course marked ${nextStatus}`);
                          }}
                        >
                          {c.status === 'Published' ? 'Unpublish' : 'Publish'}
                        </Btn>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Full Create & Edit Course Modal (including Multi-Book Teacher Allocation) */}
            <Modal
              open={courseModalOpen}
              onClose={() => {
                setCourseModalOpen(false);
                setEditingCourseId(null);
              }}
              title={editingCourseId ? 'Edit Mode — Update Course, Books & Teachers' : 'Create New Course & Assign Books / Teachers'}
              maxWidth="max-w-3xl"
            >
              <form onSubmit={handleSaveCourse} className="space-y-4 text-xs">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="font-bold block mb-1">Course Title *</label>
                    <input
                      value={courseForm.title}
                      onChange={(e) => setCourseForm((p) => ({ ...p, title: e.target.value }))}
                      required
                      placeholder="e.g. Alimiyyah Year 2: Classical Fiqh, Nahw & Tafsir"
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Category (Editable)</label>
                    <input
                      list="course-category-options"
                      value={courseForm.category}
                      onChange={(e) => setCourseForm((p) => ({ ...p, category: e.target.value }))}
                      placeholder="Type or select category name..."
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                    <datalist id="course-category-options">
                      {Array.from(
                        new Set([
                          'Alimiyyah Track',
                          'Short Courses',
                          'Tafsir & Quranic Sciences',
                          'Hadith Sciences',
                          'Fiqh & Usul',
                          'Arabic & Literature',
                          ...courses.map((c) => c.category),
                        ])
                      ).map((catName) => (
                        <option key={catName} value={catName} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Lead Teacher / Course Head</label>
                    <select
                      value={courseForm.teacherId}
                      onChange={(e) => setCourseForm((p) => ({ ...p, teacherId: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    >
                      {teachers.map((tr) => (
                        <option key={tr.id} value={tr.id}>
                          {tr.name} ({tr.subjects.join(', ')})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Academic Level</label>
                    <select
                      value={courseForm.level}
                      onChange={(e) => setCourseForm((p) => ({ ...p, level: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    >
                      <option>Beginner</option>
                      <option>Intermediate</option>
                      <option>Advanced</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Class Format</label>
                    <select
                      value={courseForm.classType}
                      onChange={(e) => setCourseForm((p) => ({ ...p, classType: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    >
                      <option>Group</option>
                      <option>One-to-One</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Instruction Language(s)</label>
                    <input
                      value={courseForm.language}
                      onChange={(e) => setCourseForm((p) => ({ ...p, language: e.target.value }))}
                      placeholder="Arabic / English / Urdu"
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Weekly Schedule</label>
                    <input
                      value={courseForm.schedule}
                      onChange={(e) => setCourseForm((p) => ({ ...p, schedule: e.target.value }))}
                      placeholder="Tue & Thu · Live Lecture Sessions"
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                    <div>
                      <label className="font-bold block mb-1">Tuition ($/mo)</label>
                      <input
                        type="number"
                        min={0}
                        value={courseForm.price}
                        onChange={(e) => setCourseForm((p) => ({ ...p, price: Number(e.target.value) }))}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                      />
                    </div>
                    <div>
                      <label className="font-bold block mb-1">Weeks</label>
                      <input
                        type="number"
                        min={1}
                        value={courseForm.weeks}
                        onChange={(e) => setCourseForm((p) => ({ ...p, weeks: Number(e.target.value) }))}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                      />
                    </div>
                    <div>
                      <label className="font-bold block mb-1">Sessions</label>
                      <input
                        type="number"
                        min={1}
                        value={courseForm.sessions}
                        onChange={(e) => setCourseForm((p) => ({ ...p, sessions: Number(e.target.value) }))}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Course Status</label>
                    <select
                      value={courseForm.status}
                      onChange={(e) => setCourseForm((p) => ({ ...p, status: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    >
                      <option>Published</option>
                      <option>Pending Approval</option>
                      <option>Draft</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 cursor-pointer self-end">
                    <input
                      type="checkbox"
                      checked={courseForm.featured}
                      onChange={(e) => setCourseForm((p) => ({ ...p, featured: e.target.checked }))}
                      className="w-4 h-4 accent-brand-700"
                    />
                    <span className="font-bold">Feature on Public Homepage</span>
                  </label>
                  <div className="sm:col-span-2">
                    <label className="font-bold block mb-1">Course Overview & Syllabus Description</label>
                    <textarea
                      rows={2}
                      value={courseForm.desc}
                      onChange={(e) => setCourseForm((p) => ({ ...p, desc: e.target.value }))}
                      placeholder="Describe what students will study in this course..."
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Objectives (one per line)</label>
                    <textarea
                      rows={3}
                      value={courseForm.objectivesText}
                      onChange={(e) => setCourseForm((p) => ({ ...p, objectivesText: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Learning Outcomes (one per line)</label>
                    <textarea
                      rows={3}
                      value={courseForm.outcomesText}
                      onChange={(e) => setCourseForm((p) => ({ ...p, outcomesText: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                </div>

                {/* Multi-Book Per-Teacher Allocation Builder */}
                <div className="p-4 rounded-2xl bg-brand-50/70 dark:bg-stone-800/70 border border-brand-200 dark:border-stone-700 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-sm text-brand-800 dark:text-brand-200">
                        Books Inside This Course & Assigned Teacher Per Book ({courseForm.books.length})
                      </div>
                      <p className="text-[11px] text-stone-500">
                        Add multiple books for this course and pick which scholar teaches each specific book.
                      </p>
                    </div>
                  </div>

                  {courseForm.books.length > 0 && (
                    <div className="space-y-2">
                      {courseForm.books.map((bk) => (
                        <div
                          key={bk.id}
                          className="grid sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700"
                        >
                          <div className="sm:col-span-4">
                            <input
                              value={bk.title}
                              onChange={(e) =>
                                setCourseForm((p) => ({
                                  ...p,
                                  books: p.books.map((x) => (x.id === bk.id ? { ...x, title: e.target.value } : x)),
                                }))
                              }
                              placeholder="Book title"
                              className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 font-semibold"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <input
                              value={bk.schedule || ''}
                              onChange={(e) =>
                                setCourseForm((p) => ({
                                  ...p,
                                  books: p.books.map((x) => (x.id === bk.id ? { ...x, schedule: e.target.value } : x)),
                                }))
                              }
                              placeholder="Book schedule"
                              className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                            />
                          </div>
                          <div className="sm:col-span-4">
                            <select
                              value={bk.teacherId}
                              onChange={(e) => {
                                const tr = teachers.find((t) => t.id === e.target.value);
                                setCourseForm((p) => ({
                                  ...p,
                                  books: p.books.map((x) =>
                                    x.id === bk.id ? { ...x, teacherId: e.target.value, teacherName: tr?.name || x.teacherName } : x
                                  ),
                                }));
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 font-semibold"
                            >
                              {teachers.map((tr) => (
                                <option key={tr.id} value={tr.id}>
                                  {tr.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="sm:col-span-1 text-end">
                            <button
                              type="button"
                              aria-label="Remove book"
                              onClick={() =>
                                setCourseForm((p) => ({ ...p, books: p.books.filter((x) => x.id !== bk.id) }))
                              }
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid sm:grid-cols-12 gap-2 pt-2 border-t border-brand-200/70 dark:border-stone-700 items-end">
                    <div className="sm:col-span-4">
                      <label className="text-[11px] font-bold block mb-1">Add New Book Title</label>
                      <input
                        value={newBookTitle}
                        onChange={(e) => setNewBookTitle(e.target.value)}
                        placeholder="e.g. Hidayatun Nahw"
                        className="w-full px-2.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="text-[11px] font-bold block mb-1">Author / Schedule</label>
                      <input
                        value={newBookSchedule}
                        onChange={(e) => setNewBookSchedule(e.target.value)}
                        placeholder="Mon & Wed · 18:00"
                        className="w-full px-2.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="text-[11px] font-bold block mb-1">Assign Teacher</label>
                      <select
                        value={newBookTeacherId}
                        onChange={(e) => setNewBookTeacherId(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                      >
                        {teachers.map((tr) => (
                          <option key={tr.id} value={tr.id}>
                            {tr.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <Btn type="button" size="sm" variant="gold" className="w-full" onClick={handleAddBookToCourseForm}>
                        <Plus className="w-3.5 h-3.5" />
                        Add Book
                      </Btn>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Btn
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setCourseModalOpen(false);
                      setEditingCourseId(null);
                    }}
                  >
                    Cancel
                  </Btn>
                  <Btn type="submit">{editingCourseId ? 'Save Course Changes' : 'Create & Save Course'}</Btn>
                </div>
              </form>
            </Modal>
          </div>
        );
        })()}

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
          <div className="space-y-5">
            <h1 className="text-2xl font-extrabold">Communications, Public "Ask Me" Inquiries & Support</h1>

            {/* Viewer "Ask Me" & Contact Inquiries Inbox */}
            <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-brand-200 dark:border-brand-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-base">Public Website "Ask Me" & Contact Messages ({inquiries.length})</h2>
                  <p className="text-xs text-stone-500">Questions submitted by visitors to {siteConfig.contactEmail} appear here live.</p>
                </div>
                <Badge variant="gold">{inquiries.filter((i) => i.status === 'New').length} New</Badge>
              </div>
              <div className="space-y-2.5">
                {inquiries.map((inq) => (
                  <div key={inq.id} className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 flex flex-wrap justify-between items-start gap-3 text-xs">
                    <div className="space-y-1 flex-1 min-w-[220px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm">{inq.name}</span>
                        <Badge variant={inq.status === 'New' ? 'red' : 'camel'}>{inq.status}</Badge>
                        {inq.programInterest && <Badge variant="neutral">{inq.programInterest}</Badge>}
                      </div>
                      <div className="text-stone-500 flex flex-wrap gap-3">
                        <span className="inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{inq.email}</span>
                        {inq.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{inq.phone}</span>}
                        <span>{inq.date}</span>
                      </div>
                      <p className="text-stone-700 dark:text-stone-200 pt-1">{inq.message}</p>
                    </div>
                    <Btn
                      size="sm"
                      variant={inq.status === 'New' ? 'primary' : 'outline'}
                      onClick={() => {
                        const nextStatus = inq.status === 'New' ? 'Replied' : 'New';
                        setInquiries((p) => p.map((x) => (x.id === inq.id ? { ...x, status: nextStatus } : x)));
                        addToast(`Marked inquiry from ${inq.name} as ${nextStatus}`);
                      }}
                    >
                      {inq.status === 'New' ? 'Mark Replied' : 'Reopen'}
                    </Btn>
                  </div>
                ))}
              </div>
            </div>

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
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div>
                <h1 className="text-2xl font-extrabold">Website Visual CMS, Contact Info & Programs Editor</h1>
                <p className="text-xs text-stone-500">Edit contact Gmail/phone, top banners, Programs showcase, homepage photo, and page copy live.</p>
              </div>
              <div className="flex gap-2">
                <Btn size="sm" variant="gold" onClick={openCreateProgramModal}>
                  <Plus className="w-3.5 h-3.5" />
                  Create Program
                </Btn>
                <Btn size="sm" variant="outline" onClick={() => setCmsPreview(true)}>
                  Live Preview
                </Btn>
              </div>
            </div>

            {/* Live Public Website Contact, Gmail, Banner & About Content Editor */}
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-brand-200 dark:border-brand-800 p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-base flex items-center gap-2">
                    <Globe className="w-4 h-4 text-brand-700 dark:text-brand-300" />
                    <span>Website Contact, Gmail, Banner & Copy Settings (Live Edit)</span>
                  </h2>
                  <p className="text-stone-500">Every edit immediately updates the public Website Header, Hero, Ask Me widget, About page, Contact page, and Footer.</p>
                </div>
                <Btn size="sm" onClick={() => addToast('Website content & contact details saved live!')}>
                  Save Website Content
                </Btn>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold block mb-1">Academy Name</label>
                  <input
                    value={siteConfig.academyName}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, academyName: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Contact Email / Gmail</label>
                  <input
                    value={siteConfig.contactEmail}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, contactEmail: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">WhatsApp Number</label>
                  <input
                    value={siteConfig.whatsappNumber}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, whatsappNumber: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Contact Phone Numbers</label>
                  <input
                    value={siteConfig.contactPhone}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, contactPhone: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Campus / Global Coverage</label>
                  <input
                    value={siteConfig.campusLocation}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, campusLocation: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Admissions Office Hours</label>
                  <input
                    value={siteConfig.officeHours}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, officeHours: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-bold block mb-1">Top Announcement Banner Text</label>
                  <input
                    value={siteConfig.topBannerText}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, topBannerText: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Top Banner Button Label</label>
                  <input
                    value={siteConfig.topBannerCta}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, topBannerCta: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-bold block mb-1">Hero Tagline Strip</label>
                  <input
                    value={siteConfig.badgeLine}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, badgeLine: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">About Page Headline</label>
                  <input
                    value={siteConfig.aboutHeadline}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, aboutHeadline: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-bold block mb-1">About Our Seminary (Description)</label>
                  <textarea
                    rows={2}
                    value={siteConfig.aboutBody}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, aboutBody: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-bold block mb-1">Our Vision (About Page)</label>
                  <textarea
                    rows={2}
                    value={siteConfig.aboutVision}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, aboutVision: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Footer Brand Summary</label>
                  <textarea
                    rows={2}
                    value={siteConfig.footerTagline}
                    onChange={(e) => setSiteConfig((p) => ({ ...p, footerTagline: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                  />
                </div>
              </div>
            </div>

            {/* Courses Tracks / Programs Manager */}
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-base">Course Tracks & Programs Manager ({programs.length} Tracks inside Courses)</h2>
                  <p className="text-stone-500">Create or edit study tracks shown inside the public Courses page.</p>
                </div>
                <Btn size="sm" onClick={openCreateProgramModal}>
                  <Plus className="w-3.5 h-3.5" />
                  Add Program
                </Btn>
              </div>
              <div className="grid md:grid-cols-2 gap-3">
                {programs.map((prog) => (
                  <div key={prog.id} className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-stone-900 dark:text-white">{prog.title}</span>
                        <Badge variant={prog.visible ? 'camel' : 'neutral'}>{prog.visible ? 'Visible' : 'Hidden'}</Badge>
                      </div>
                      <div className="text-[11px] text-brand-700 dark:text-brand-300 font-semibold">
                        {prog.duration} · {prog.level} · {prog.courseIds.length} linked course(s)
                      </div>
                      <p className="text-[11px] text-stone-500 line-clamp-2">{prog.description}</p>
                    </div>
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <Btn size="sm" variant="gold" onClick={() => openEditProgramModal(prog)}>
                        <Pencil className="w-3 h-3" />
                        Edit
                      </Btn>
                      <Btn
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setPrograms((p) => p.map((x) => (x.id === prog.id ? { ...x, visible: !x.visible } : x)))
                        }
                      >
                        {prog.visible ? 'Hide' : 'Show'}
                      </Btn>
                      <Btn
                        size="sm"
                        variant="danger"
                        onClick={() => {
                          setPrograms((p) => p.filter((x) => x.id !== prog.id));
                          addToast(`Removed program "${prog.title}"`);
                        }}
                      >
                        Delete
                      </Btn>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Create / Edit Program Modal */}
            <Modal
              open={programModalOpen}
              onClose={() => {
                setProgramModalOpen(false);
                setEditingProgramId(null);
              }}
              title={editingProgramId ? 'Edit Public Program' : 'Create New Website Program'}
              maxWidth="max-w-2xl"
            >
              <form onSubmit={handleSaveProgram} className="space-y-3 text-xs">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="font-bold block mb-1">Program Title *</label>
                    <input
                      required
                      value={programForm.title}
                      onChange={(e) => setProgramForm((p) => ({ ...p, title: e.target.value }))}
                      placeholder="e.g. Dars-e-Nizami Alimiyyah 4-Year Track"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Subtitle</label>
                    <input
                      value={programForm.subtitle}
                      onChange={(e) => setProgramForm((p) => ({ ...p, subtitle: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Duration</label>
                    <input
                      value={programForm.duration}
                      onChange={(e) => setProgramForm((p) => ({ ...p, duration: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Level</label>
                    <input
                      value={programForm.level}
                      onChange={(e) => setProgramForm((p) => ({ ...p, level: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Class Format</label>
                    <input
                      value={programForm.format}
                      onChange={(e) => setProgramForm((p) => ({ ...p, format: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="font-bold block mb-1">Program Description</label>
                    <textarea
                      rows={2}
                      value={programForm.description}
                      onChange={(e) => setProgramForm((p) => ({ ...p, description: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="font-bold block mb-1">Program Highlights (one per line)</label>
                    <textarea
                      rows={2}
                      value={programForm.highlightsText}
                      onChange={(e) => setProgramForm((p) => ({ ...p, highlightsText: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold block">Linked Courses Included in This Program</label>
                  <div className="grid sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto">
                    {courses.map((c) => {
                      const picked = programForm.courseIds.includes(c.id);
                      return (
                        <label key={c.id} className="flex items-center gap-2 p-2 rounded-xl bg-stone-50 dark:bg-stone-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={picked}
                            onChange={() =>
                              setProgramForm((p) => ({
                                ...p,
                                courseIds: picked ? p.courseIds.filter((id) => id !== c.id) : [...p.courseIds, c.id],
                              }))
                            }
                            className="w-4 h-4 accent-brand-700"
                          />
                          <span className="truncate font-semibold">{c.title}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Btn type="button" variant="outline" onClick={() => setProgramModalOpen(false)}>
                    Cancel
                  </Btn>
                  <Btn type="submit">{editingProgramId ? 'Save Program Changes' : 'Create & Publish Program'}</Btn>
                </div>
              </form>
            </Modal>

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
