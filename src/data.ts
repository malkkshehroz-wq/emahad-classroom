import {
  AcademicProgram,
  Assignment,
  AttendanceRecord,
  BlogPost,
  Certificate,
  ChatThread,
  ClassroomNotification,
  Course,
  LangCode,
  LiveClass,
  Payment,
  PublicInquiry,
  RoleModuleAccess,
  SiteConfig,
  Student,
  Teacher,
} from './types';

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

export const COLOR_THEMES: {
  id: 'camel' | 'pewter-sand' | 'mauve-pearl' | 'oxford-brass';
  name: string;
  subtitle: string;
  swatches: [string, string, string];
}[] = [
  {
    id: 'camel',
    name: 'Honey Gold & Espresso (Default)',
    subtitle: 'Honey gold accent · warm espresso shell · linen ivory neutral',
    swatches: ['#BC984E', '#3D3832', '#ECE6D9'],
  },
  {
    id: 'pewter-sand',
    name: 'Pewter Slate & Champagne',
    subtitle: 'Pewter grey #707477 · champagne sand · crisp alabaster',
    swatches: ['#707477', '#C8B69E', '#F2F3F4'],
  },
  {
    id: 'mauve-pearl',
    name: 'Dusty Mauve & Pearl',
    subtitle: 'Dusty mauve #90848E · warm rose-gold · soft pearl ivory',
    swatches: ['#90848E', '#C7A98B', '#F5F1F4'],
  },
  {
    id: 'oxford-brass',
    name: 'Oxford Steel & Brass',
    subtitle: 'Deep steel #2D4F6A · burnished brass · clean ivory',
    swatches: ['#2D4F6A', '#C9AA71', '#F2F4F6'],
  },
];

export const ACCESS_MODULE_LABELS: { key: keyof RoleModuleAccess; label: string; scope: 'both' | 'teacher' | 'student' }[] = [
  { key: 'classroom', label: 'Live Classroom', scope: 'both' },
  { key: 'courses', label: 'Courses & Material', scope: 'both' },
  { key: 'students', label: 'Assigned Students', scope: 'teacher' },
  { key: 'assignments', label: 'Assignments & Submissions', scope: 'both' },
  { key: 'certificates', label: 'Certificates', scope: 'student' },
  { key: 'calendar', label: 'Schedule & Calendar', scope: 'teacher' },
  { key: 'messages', label: 'Messages', scope: 'both' },
  { key: 'profileEdit', label: 'Edit Own Profile', scope: 'both' },
];

export const I18N: Record<
  LangCode,
  {
    brand: string;
    sub: string;
    banner: string;
    home: string;
    courses: string;
    teachers: string;
    about: string;
    pricing: string;
    blog: string;
    contact: string;
    login: string;
    register: string;
    trial: string;
    explore: string;
    heroTitle: string;
    heroDesc: string;
    searchPh: string;
  }
> = {
  en: {
    brand: 'eMahad',
    sub: 'Online Islamic Institute',
    banner: 'New Admissions Open — Choose Your Course & Enroll Online',
    home: 'Home',
    courses: 'Courses',
    teachers: 'Scholars',
    about: 'About',
    pricing: 'Tuition',
    blog: 'Journal',
    contact: 'Contact',
    login: 'Login',
    register: 'Register',
    trial: 'Book Academic Consultation',
    explore: 'Explore Courses',
    heroTitle: 'eMahad Online Islamic Studies',
    heroDesc: '',
    searchPh: '',
  },
  ar: {
    brand: 'إي معهد',
    sub: 'المعهد الإسلامي للعلوم الشرعية',
    banner: 'التسجيل مفتوح — اختر دورتك وسجل الآن',
    home: 'الرئيسية',
    courses: 'الدورات',
    teachers: 'العلماء',
    about: 'عن المعهد',
    pricing: 'الرسوم',
    blog: 'المجلة',
    contact: 'اتصل بنا',
    login: 'دخول',
    register: 'تسجيل',
    trial: 'استشارة أكاديمية',
    explore: 'تصفح الدورات',
    heroTitle: 'إي معهد للدراسات الإسلامية',
    heroDesc: '',
    searchPh: '',
  },
  ur: {
    brand: 'ای معہد',
    sub: 'آن لائن اسلامک انسٹی ٹیوٹ',
    banner: 'نئے داخلے جاری ہیں — اپنا کورس منتخب کریں',
    home: 'ہوم',
    courses: 'کورسز',
    teachers: 'علماء',
    about: 'تعارف',
    pricing: 'فیس پلان',
    blog: 'مقالات',
    contact: 'رابطہ',
    login: 'لاگ ان',
    register: 'رجسٹریشن',
    trial: 'مفت تعلیمی مشاورت',
    explore: 'کورسز دیکھیں',
    heroTitle: 'ای معہد آن لائن اسلامی علوم',
    heroDesc: '',
    searchPh: '',
  },
};

export const INITIAL_TEACHERS: Teacher[] = [
  {
    id: 't1',
    name: 'Ahsan',
    email: 'ahsan@emahad.edu',
    phone: '+92 300 000 0001',
    country: 'Pakistan',
    city: 'Lahore',
    initials: 'AH',
    color: 'bg-brand-700',
    photoUrl: '/src/assets/images/scholar_portrait_1_1796158989312.jpg',
    title: 'Academy Teacher',
    bio: 'Lead instructor at eMahad guiding live interactive classes, shared books from gallery/computer, and student mentoring.',
    academic: ['Islamic Studies & Classical Arabic'],
    islamic: ['Certified Academy Instructor'],
    exp: 5,
    specs: ['Live Kitab Teaching', 'Course Instruction'],
    langs: ['Urdu', 'English', 'Arabic'],
    subjects: ['Alimiyyah Track', 'Islamic Studies'],
    rating: 5.0,
    reviews: 1,
    rate: 0,
    students: 1,
    classes: 1,
    status: 'Approved',
    verified: true,
    avail: ['Mon-Sat 16:00-22:00'],
    tz: 'GMT+5',
    earned: 0,
    pending: 0,
  },
];

export const INITIAL_STUDENTS: Student[] = [
  {
    id: 's1',
    name: 'Bilal Ahmed',
    email: 'student1@emahad.edu',
    phone: '+92 300 000 0002',
    country: 'Pakistan',
    city: 'Lahore',
    guardian: 'Self',
    initials: 'BA',
    color: 'bg-brand-600',
    lang: 'en',
    attendance: 100,
    progress: 0,
    status: 'Active',
    payStatus: 'Up to Date',
    courses: ['c1'],
    assignedTeacherIds: ['t1'],
    joined: '2026-12-01',
  },
];

export const INITIAL_COURSES: Course[] = [
  {
    id: 'c1',
    title: 'Islamic Studies & Kitab Course',
    category: 'Alimiyyah Track',
    teacherId: 't1',
    teacherName: 'Ahsan',
    level: 'Beginner',
    classType: 'Group',
    language: 'Urdu / English / Arabic',
    price: 0,
    weeks: 12,
    sessions: 24,
    rating: 5.0,
    students: 1,
    featured: true,
    status: 'Published',
    gradient: 'from-brand-700 to-brand-500',
    schedule: 'Mon & Wed · Live Lecture Sessions',
    desc: 'Structured live course led by Teacher Ahsan with interactive whiteboard annotation and live book/slide sharing directly from the teacher device.',
    objectives: [
      'Attend live interactive classes directly inside the eMahad studio',
      'Study uploaded books and slides shared live by the teacher',
      'Complete assignments and collaborate on the live whiteboard',
    ],
    outcomes: [
      'Clear step-by-step mastery of the course syllabus',
      'Direct guidance and feedback from Teacher Ahsan',
    ],
    curriculum: [
      {
        title: 'Module 1: Foundations & Live Reading',
        lessons: ['Course Orientation', 'Live Kitab Session', 'Review & Discussion'],
      },
    ],
    books: [
      {
        id: 'b-c1-1',
        title: 'Live Classroom Kitab (Uploaded from Gallery / Computer)',
        author: 'Teacher Ahsan',
        teacherId: 't1',
        teacherName: 'Ahsan',
        schedule: 'Mon & Wed · Live Lecture',
      },
    ],
  },
];

export const INITIAL_CLASSES: LiveClass[] = [
  {
    id: 'cl1',
    sessionCode: 'CLS-2026-101',
    title: 'Live Classroom Session — Ahsan',
    courseId: 'c1',
    course: 'Islamic Studies & Kitab Course',
    bookTitle: 'Live Classroom Kitab (Uploaded from Gallery / Computer)',
    teacherId: 't1',
    teacher: 'Ahsan',
    students: ['Bilal Ahmed'],
    type: 'Group',
    status: 'Upcoming',
    date: '2026-12-08',
    time: '19:00',
    mins: 60,
    att: 0,
    allowStudentMics: true,
    roomLocked: false,
  },
];

export const INITIAL_ATTENDANCE_RECORDS: AttendanceRecord[] = [];

export const INITIAL_LIVE_NOTIFICATIONS: ClassroomNotification[] = [];

export const INITIAL_ASSIGNMENTS: Assignment[] = [];

export const INITIAL_PAYMENTS: Payment[] = [];

export const INITIAL_CERTIFICATES: Certificate[] = [];

export const INITIAL_CHATS: ChatThread[] = [];

export const INITIAL_BLOGS: BlogPost[] = [
  {
    id: 'b1',
    cat: 'Announcements',
    title: 'Welcome to eMahad Online Islamic Studies',
    author: 'Ahsan',
    date: 'Dec 2026',
    read: '2 min read',
    body: 'Welcome to our online learning portal. Students can browse courses, submit enrollment requests, and join live classrooms directly with Teacher Ahsan.',
  },
];

export const INITIAL_FAQS = [
  {
    q: 'How do students join a live class?',
    a: 'Sign in with your Student ID and password, open your Student Portal, and click Join Classroom whenever your teacher goes live.',
  },
  {
    q: 'Do I need external software or meeting links to attend lectures?',
    a: 'No external links or third-party apps are needed. Private classrooms run directly inside eMahad with live voice, video, whiteboard, Kitab upload viewer, and slides.',
  },
];

export const INITIAL_PROGRAMS: AcademicProgram[] = [
  {
    id: 'prog-1',
    title: 'Islamic Studies & Kitab Program',
    subtitle: 'Live Guided Classes with Teacher Ahsan',
    duration: '12 Weeks · Live Online',
    level: 'Beginner to Intermediate',
    format: 'Live Interactive Classroom',
    description:
      'Structured live online classes featuring direct Kitab/slide sharing from the instructor device, interactive whiteboard, and personal feedback.',
    highlights: [
      'Live interactive voice & video studio',
      'Direct Kitab & Slide uploads from teacher device',
      'Structured attendance & assignment tracking',
    ],
    courseIds: ['c1'],
    featured: true,
    visible: true,
  },
];

export const INITIAL_SITE_CONFIG: SiteConfig = {
  academyName: 'eMahad',
  topBannerText: 'New Admissions Open — Explore Courses & Join Live Classes Online',
  topBannerCta: 'Enroll Now',
  badgeLine: 'Online Islamic Studies · Live Academy',
  pillars: [
    {
      title: 'Structured Courses',
      desc: 'Study organized Islamic sciences and foundational texts in live online sessions.',
    },
    {
      title: 'Direct Faculty Guidance',
      desc: 'Learn step-by-step with assigned courses, live Q&A, and student progress tracking.',
    },
    {
      title: 'Integrated Lecture Studio',
      desc: 'Interactive whiteboard annotation, live gallery/PDF Kitab viewer, and screen sharing.',
    },
  ],
  contactEmail: 'admissions@emahad.edu',
  contactPhone: '+92 300 000 0000',
  whatsappNumber: '+92 300 000 0000',
  campusLocation: 'Global Online Campus',
  officeHours: 'Mon–Sat · 09:00–22:00',
  aboutBadge: 'About Us',
  aboutHeadline: 'Authentic Islamic Knowledge & Live Instruction',
  aboutBody:
    'eMahad is an online institute dedicated to structured Islamic education, connecting students with teachers in private live classrooms.',
  aboutVision:
    'To provide trusted online Islamic education where seekers of knowledge study authentic texts with clarity and direct guidance.',
  footerTagline:
    'Online Islamic institute connecting students and teachers worldwide.',
  stats: [
    { num: 'Live', label: 'Interactive Studio' },
    { num: '1-to-1 & Group', label: 'Flexible Classes' },
    { num: 'Direct', label: 'Kitab & Slide Viewer' },
    { num: 'Global', label: 'Online Access' },
  ],
};

export const INITIAL_INQUIRIES: PublicInquiry[] = [];
