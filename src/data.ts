import {
  Assignment,
  BlogPost,
  Certificate,
  ChatThread,
  Course,
  LangCode,
  LiveClass,
  Payment,
  RoleModuleAccess,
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
  id: 'camel' | 'teal-sand' | 'sand-sage' | 'graphite';
  name: string;
  subtitle: string;
  swatches: [string, string, string];
}[] = [
  {
    id: 'camel',
    name: 'Camel Bronze (Default)',
    subtitle: 'Warm classical manuscript & bronze tones',
    swatches: ['#734E29', '#C19A6B', '#F3D19C'],
  },
  {
    id: 'teal-sand',
    name: 'Aegean Teal & Sand',
    subtitle: '#4F7C82 primary · #C6C09C glow · #707070 slate',
    swatches: ['#4F7C82', '#C6C09C', '#707070'],
  },
  {
    id: 'sand-sage',
    name: 'Warm Sand & Slate',
    subtitle: '#C6C09C sage highlight · #4F7C82 & #707070',
    swatches: ['#C6C09C', '#4F7C82', '#707070'],
  },
  {
    id: 'graphite',
    name: 'Charcoal & Teal',
    subtitle: '#707070 neutral slate · #4F7C82 · #C6C09C',
    swatches: ['#707070', '#4F7C82', '#C6C09C'],
  },
];

export const ACCESS_MODULE_LABELS: { key: keyof RoleModuleAccess; label: string; scope: 'both' | 'teacher' | 'student' }[] = [
  { key: 'classroom', label: 'Live Classroom', scope: 'both' },
  { key: 'courses', label: 'Courses & Material', scope: 'both' },
  { key: 'students', label: 'Assigned Students', scope: 'teacher' },
  { key: 'assignments', label: 'Assignments & Exams', scope: 'student' },
  { key: 'certificates', label: 'Certificates', scope: 'student' },
  { key: 'calendar', label: 'Schedule & Calendar', scope: 'teacher' },
  { key: 'earnings', label: 'Earnings & Payouts', scope: 'teacher' },
  { key: 'payments', label: 'Tuition Payments', scope: 'student' },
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
    sub: 'International Islamic Seminary',
    banner: '2027 Alimiyyah & Short Islamic Course Admissions Open — Book a Free Academic Consultation',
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
    heroTitle: 'Classical Alimiyyah & Accredited Short Islamic Courses Online',
    heroDesc:
      'Study Dars-e-Nizami (Alim & Aalima), Tafsir, Hadith, Fiqh, Usul, and Classical Arabic live with Al-Azhar, Madinah, and Darul Uloom scholars in our interactive lecture studio.',
    searchPh: 'Search Alimiyyah, Tafsir, Hadith, Fiqh, Short Courses, or Scholars...',
  },
  ar: {
    brand: 'إي معهد',
    sub: 'المعهد الإسلامي الدولي للعلوم الشرعية',
    banner: 'التسجيل مفتوح لبرنامج العالمية والدورات الشرعية المكثفة 2027 — احجز استشارتك الأكاديمية',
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
    explore: 'تصفح البرامج',
    heroTitle: 'برنامج العالمية والدورات الإسلامية التخصصية عبر الإنترنت',
    heroDesc:
      'ادرس التفسير والحديث والفقه وأصوله والنحو والصرف مباشرة مع نخبة من علماء الأزهر والمدينة المنورة داخل قاعة محاضرات تفاعلية متكاملة.',
    searchPh: 'ابحث عن العالمية، التفسير، الحديث، الفقه، العربية...',
  },
  ur: {
    brand: 'ای معہد',
    sub: 'انٹرنیشنل اسلامک سیمینری',
    banner: 'عالم و عالمہ کورسز اور شارٹ اسلامک کورسز کے داخلے جاری ہیں — آج ہی تعلیمی مشاورت بک کریں',
    home: 'ہوم',
    courses: 'کورسز',
    teachers: 'اساتذہ و علماء',
    about: 'تعارف',
    pricing: 'فیس پلان',
    blog: 'مقالات',
    contact: 'رابطہ',
    login: 'لاگ ان',
    register: 'رجسٹریشن',
    trial: 'مفت تعلیمی مشاورت',
    explore: 'کورسز دیکھیں',
    heroTitle: 'مستند عالم / عالمہ (درسِ نظامی) اور شارٹ اسلامک کورسز آن لائن',
    heroDesc:
      'تفسیر، حدیث، فقہ، اصولِ فقہ، عربی گرامر (نحو و صرف) اور مختصر اسلامی کورسز جامعۃ الازہر، مدینہ یونیورسٹی اور مستند علماء سے براہِ راست لائیو کلاس روم میں پڑھیں۔',
    searchPh: 'عالم کورس، شارٹ کورس، تفسیر، حدیث، فقہ یا علماء تلاش کریں...',
  },
};

export const INITIAL_TEACHERS: Teacher[] = [
  { id: 't1', name: 'Shaykh Dr. Abdullah Al-Mansoor', email: 'abdullah@emahad.edu', phone: '+20 100 412 8891', country: 'Egypt', city: 'Cairo', initials: 'AM', color: 'bg-brand-700', title: 'Professor of Tafsir & Ulum al-Quran', bio: 'Al-Azhar PhD with 16 years teaching classical Quranic exegesis, Usul al-Tafsir, and Ten Qira’at theory internationally.', academic: ['PhD Quranic Exegesis (Al-Azhar)', 'BA Usul al-Din'], islamic: ['Ijazah in Tafsir & 10 Qira’at', 'Sanad Mutasil in Kutub al-Sittah'], exp: 16, specs: ['Tafsir al-Quran', 'Ulum al-Quran', 'Usul al-Tafsir'], langs: ['Arabic', 'English'], subjects: ['Tafsir & Quranic Sciences', 'Alimiyyah Track'], rating: 4.98, reviews: 312, rate: 28, students: 148, classes: 2450, status: 'Approved', verified: true, avail: ['Mon 14:00-20:00', 'Wed 14:00-20:00', 'Sat 09:00-17:00'], tz: 'GMT+2', earned: 3420, pending: 640 },
  { id: 't2', name: 'Ustadha Maryam Bint Yusuf', email: 'maryam@emahad.edu', phone: '+44 7700 900412', country: 'UK', city: 'London', initials: 'MY', color: 'bg-brand-600', title: 'Senior Aalima & Fiqh al-Nisa Lecturer', bio: 'Aalima graduate and MSc researcher specializing in the Sisters Alimiyyah program, Fiqh of Worship, and contemporary rulings for Muslim women.', academic: ['MSc Islamic Law & Ethics (SOAS)', 'BA Theology'], islamic: ['Shahadat-ul-Alamiyyah', 'Ijazah in Sahih Muslim'], exp: 11, specs: ['Aalima Program', 'Fiqh al-Nisa', 'Hadith Commentary'], langs: ['English', 'Arabic', 'Urdu'], subjects: ['Alimiyyah Track', 'Fiqh & Usul'], rating: 4.96, reviews: 249, rate: 24, students: 112, classes: 1890, status: 'Approved', verified: true, avail: ['Mon-Fri 15:00-21:00'], tz: 'GMT+0', earned: 2890, pending: 420 },
  { id: 't3', name: 'Dr. Tariq Al-Harbi', email: 'tariq@emahad.edu', phone: '+966 55 812 9044', country: 'Saudi Arabia', city: 'Madinah', initials: 'TH', color: 'bg-stone-800', title: 'Classical Arabic, Nahw & Balagha Prof.', bio: 'Islamic University of Madinah alumnus helping Alimiyyah and short-course students master Fusha Arabic, I’rab, and classical texts.', academic: ['PhD Arabic Linguistics', 'MA Arabic Rhetoric'], islamic: ['Madinah Arabic & Balagha Ijazah'], exp: 14, specs: ['Nahw & Sarf', 'Balagha', 'Classical Prose'], langs: ['Arabic', 'English'], subjects: ['Arabic & Literature', 'Alimiyyah Track'], rating: 4.94, reviews: 198, rate: 30, students: 134, classes: 1710, status: 'Approved', verified: true, avail: ['Tue-Sat 13:00-21:00'], tz: 'GMT+3', earned: 3150, pending: 510 },
  { id: 't4', name: 'Mufti Bilal Qureshi', email: 'bilal@emahad.edu', phone: '+92 300 842 1190', country: 'Pakistan', city: 'Lahore', initials: 'BQ', color: 'bg-brand-800', title: 'Mufti & Lecturer in Fiqh, Usul & Hadith', bio: 'Specialist in Hanafi & comparative Fiqh, Usul al-Fiqh, Islamic finance, and Mishkat al-Masabih seminars.', academic: ['MPhil Islamic Jurisprudence', 'LLB Shariah'], islamic: ['Shahadat-ul-Alamiyyah', 'Takhassus fil Ifta'], exp: 12, specs: ['Usul al-Fiqh', 'Islamic Finance', 'Hadith Sciences'], langs: ['Urdu', 'English', 'Arabic'], subjects: ['Fiqh & Usul', 'Hadith Sciences'], rating: 4.92, reviews: 164, rate: 22, students: 175, classes: 1520, status: 'Approved', verified: true, avail: ['Mon-Sat 16:00-23:00'], tz: 'GMT+5', earned: 2640, pending: 380 },
  { id: 't5', name: 'Ustadha Fatima Al-Zahra', email: 'fatima@emahad.edu', phone: '+212 661 234 890', country: 'Morocco', city: 'Rabat', initials: 'FZ', color: 'bg-brand-500', title: 'Seerah, Hadith & Short Courses Lead', bio: 'Trilingual scholar designing high-impact 4-to-8 week courses on Prophetic Seerah, Riyad as-Salihin, and contemporary Tazkiyah.', academic: ['MA Islamic Civilization'], islamic: ['Ijazah in Arba’in & Shamail'], exp: 8, specs: ['Prophetic Seerah', 'Riyad as-Salihin', 'Short Intensives'], langs: ['Arabic', 'English', 'French'], subjects: ['Short Courses', 'Hadith Sciences'], rating: 4.89, reviews: 112, rate: 20, students: 89, classes: 940, status: 'Approved', verified: true, avail: ['Mon-Thu 14:00-20:00'], tz: 'GMT+1', earned: 1980, pending: 290 },
  { id: 't6', name: 'Shaykh Hamza Al-Sindi', email: 'hamza@emahad.edu', phone: '+1 647 555 0198', country: 'Canada', city: 'Toronto', initials: 'HS', color: 'bg-slate-800', title: 'Ulum al-Quran & Tafsir Jalalayn Instructor', bio: 'Guides working professionals through structured Tafsir seminars, Asbab al-Nuzul, and advanced Tajweed theory.', academic: ['MA Islamic Studies', 'BSc Engineering'], islamic: ['Ijazah in Tafsir Jalalayn', 'Sanad in Hafs'], exp: 9, specs: ['Tafsir Jalalayn', 'Ulum al-Quran', 'Evening Cohorts'], langs: ['English', 'Urdu', 'Arabic'], subjects: ['Tafsir & Quranic Sciences', 'Short Courses'], rating: 4.91, reviews: 138, rate: 25, students: 74, classes: 1180, status: 'Approved', verified: true, avail: ['Mon-Fri 06:00-11:00'], tz: 'GMT-5', earned: 2310, pending: 310 },
  { id: 't7', name: 'Ustadha Aisha Siddiqui', email: 'aisha@emahad.edu', phone: '+971 50 381 2241', country: 'UAE', city: 'Dubai', initials: 'AS', color: 'bg-brand-600', title: 'Sisters Aalima Track & Family Fiqh Lead', bio: 'Teaches foundational Alimiyyah texts, Fiqh of Marriage & Family (Nikah/Talaq), and Adab of the Seeker.', academic: ['MA Comparative Religion & Ethics'], islamic: ['Shahadat-ul-Alamiyyah'], exp: 7, specs: ['Family Fiqh', 'Sisters Aalima', 'Tazkiyah'], langs: ['English', 'Urdu'], subjects: ['Alimiyyah Track', 'Short Courses'], rating: 4.95, reviews: 176, rate: 19, students: 120, classes: 1310, status: 'Approved', verified: true, avail: ['Tue-Sun 13:00-19:00'], tz: 'GMT+4', earned: 2120, pending: 215 },
  { id: 't8', name: 'Shaykh Yusuf Al-Ghazali', email: 'yusuf@emahad.edu', phone: '+90 532 771 4402', country: 'Turkey', city: 'Istanbul', initials: 'YG', color: 'bg-stone-700', title: 'Aqeedah, Mantiq & Islamic History Scholar', bio: 'Guides advanced seminary students through Aqeedah al-Tahawiyyah, classical Islamic logic, and Usul al-Hadith.', academic: ['MA Islamic Thought & History'], islamic: ['Ijazah Aqeedah Tahawiyyah & Nukhbat al-Fikar'], exp: 10, specs: ['Aqeedah', 'Mustalah al-Hadith', 'Islamic History'], langs: ['Arabic', 'English', 'Turkish'], subjects: ['Fiqh & Usul', 'Alimiyyah Track'], rating: 4.87, reviews: 91, rate: 26, students: 68, classes: 840, status: 'Approved', verified: true, avail: ['Mon/Wed/Fri 17:00-22:00'], tz: 'GMT+3', earned: 1850, pending: 260 },
  { id: 't9', name: 'Maulana Usman Farooq', email: 'usman@emahad.edu', phone: '+92 321 904 3311', country: 'Pakistan', city: 'Islamabad', initials: 'UF', color: 'bg-brand-700', title: 'Dars-e-Nizami Sarf & Nahw Instructor', bio: 'Specializes in first-year Alimiyyah morphology (Mizan & Munsha’ib), Hidayatun Nahw, and guided Qasas al-Nabiyyin reading.', academic: ['BA Islamic Sciences (IIUI)'], islamic: ['Shahadat-ul-Alamiyyah (Wifaq)'], exp: 5, specs: ['Arabic Sarf', 'Hidayatun Nahw', 'Dars-e-Nizami Year 1'], langs: ['Urdu', 'English'], subjects: ['Arabic & Literature', 'Alimiyyah Track'], rating: 4.82, reviews: 44, rate: 16, students: 42, classes: 410, status: 'Pending', verified: false, avail: ['Mon-Sat 18:00-23:00'], tz: 'GMT+5', earned: 980, pending: 190 },
  { id: 't10', name: 'Ustadha Khadijah Al-Noor', email: 'khadijah@emahad.edu', phone: '+60 12 448 9021', country: 'Malaysia', city: 'Kuala Lumpur', initials: 'KN', color: 'bg-brand-600', title: 'Quranic Arabic & Short Intensive Lecturer', bio: 'Bridges Arabic grammar directly to Tafsir analysis and runs focused weekend short courses for adult learners.', academic: ['MA Quran & Sunnah (IIUM)'], islamic: ['Certified Tafsir & Arabic Mentor'], exp: 6, specs: ['Quranic Arabic', 'Weekend Intensives', 'Tadabbur'], langs: ['English', 'Arabic'], subjects: ['Short Courses', 'Arabic & Literature'], rating: 4.85, reviews: 62, rate: 21, students: 53, classes: 520, status: 'Pending', verified: false, avail: ['Tue-Sat 09:00-15:00'], tz: 'GMT+8', earned: 1120, pending: 150 },
];

const STUDENT_ROWS: [string, string, string, string, string, number, number, string, string][] = [
  ['Zayd Ibn Omar', 'USA', 'Chicago', 'Adult Cohort', 'en', 96, 88, 'Active', 'Up to Date'],
  ['Amina Rahman', 'UK', 'Birmingham', 'Adult Cohort', 'en', 98, 92, 'Active', 'Up to Date'],
  ['Rayyan Siddiqui', 'Canada', 'Mississauga', 'Weekend Track', 'en', 91, 79, 'Active', 'Up to Date'],
  ['Hafsa Malik', 'Pakistan', 'Lahore', 'Aalima Year 1', 'ur', 95, 86, 'Active', 'Up to Date'],
  ['Yusuf Al-Sharif', 'UAE', 'Abu Dhabi', 'Self', 'ar', 89, 81, 'Active', 'Due'],
  ['Maryam Khan', 'Australia', 'Sydney', 'Aalima Year 2', 'en', 99, 95, 'Active', 'Up to Date'],
  ['Ibrahim Patel', 'UK', 'Manchester', 'Short Course', 'en', 84, 72, 'Active', 'Up to Date'],
  ['Sumayyah Noor', 'Malaysia', 'Shah Alam', 'Self', 'en', 93, 90, 'Active', 'Up to Date'],
  ['Hamza Abdullah', 'Saudi Arabia', 'Jeddah', 'Alim Year 3', 'ar', 90, 84, 'Active', 'Up to Date'],
  ['Zainab Farooq', 'Pakistan', 'Karachi', 'Aalima Year 1', 'ur', 97, 91, 'Active', 'Up to Date'],
  ['Adam Al-Hakim', 'Germany', 'Berlin', 'Short Course', 'en', 88, 76, 'Active', 'Due'],
  ['Safiyyah Ali', 'USA', 'Houston', 'Self', 'en', 94, 89, 'Active', 'Up to Date'],
  ['Daniyal Raza', 'Pakistan', 'Islamabad', 'Alim Year 1', 'ur', 78, 65, 'Suspended', 'Due'],
  ['Khadija Hassan', 'Egypt', 'Alexandria', 'Self', 'ar', 92, 85, 'Active', 'Up to Date'],
  ['Bilal Chowdhury', 'UK', 'London', 'Alim Year 2', 'en', 96, 93, 'Active', 'Up to Date'],
  ['Ruqayyah Mansoor', 'Canada', 'Ottawa', 'Short Course', 'en', 91, 82, 'Active', 'Up to Date'],
  ['Sulaiman Tariq', 'Qatar', 'Doha', 'Self', 'ar', 95, 87, 'Active', 'Up to Date'],
  ['Asma Begum', 'Singapore', 'Singapore', 'Self', 'en', 97, 94, 'Active', 'Up to Date'],
  ['Musa Al-Farsi', 'USA', 'Dallas', 'Short Course', 'en', 86, 74, 'Active', 'Up to Date'],
  ['Noor-ul-Ain Zahid', 'UAE', 'Sharjah', 'Aalima Year 2', 'ur', 93, 88, 'Active', 'Up to Date'],
];

export const INITIAL_STUDENTS: Student[] = STUDENT_ROWS.map((s, i) => ({
  id: `s${i + 1}`,
  name: s[0],
  email: `${s[0].toLowerCase().replace(/[^a-z]/g, '.')}@student.edu`,
  phone: `+1 555 01${String(i + 10)}`,
  country: s[1],
  city: s[2],
  guardian: s[3],
  initials: s[0].split(' ').map((p) => p[0]).slice(0, 2).join(''),
  color: ['bg-brand-700', 'bg-stone-700', 'bg-brand-600', 'bg-brand-800', 'bg-slate-800'][i % 5],
  lang: s[4],
  attendance: s[5],
  progress: s[6],
  status: s[7],
  payStatus: s[8],
  courses: [`c${(i % 15) + 1}`, `c${((i + 3) % 15) + 1}`],
  joined: `2026-0${(i % 9) + 1}-14`,
}));

const COURSE_ROWS: [string, string, string, string, string, string, string, string, number, number, number, number, number, boolean, string, string][] = [
  ['c1', 'Alimiyyah Year 1: Classical Dars-e-Nizami Foundations', 'Alimiyyah Track', 't1', 'Shaykh Dr. Abdullah Al-Mansoor', 'Intermediate', 'Group', 'Arabic / English', 89, 24, 48, 4.98, 214, true, 'Published', 'from-brand-800 to-brand-600'],
  ['c2', 'Tafsir al-Jalalayn: Analytical Quranic Exegesis', 'Tafsir & Quranic Sciences', 't6', 'Shaykh Hamza Al-Sindi', 'Intermediate', 'One-to-One', 'English / Urdu', 99, 24, 48, 4.94, 168, true, 'Published', 'from-stone-900 to-brand-700'],
  ['c3', '6-Week Short Course: Essential Fiqh of Worship & Salah', 'Short Courses', 't2', 'Ustadha Maryam Bint Yusuf', 'Beginner', 'Group', 'English / Urdu', 59, 6, 12, 4.97, 305, true, 'Published', 'from-brand-600 to-brand-400'],
  ['c4', 'Nahw & Sarf Mastery: Hidayatun Nahw & Al-Ajurrumiyyah', 'Arabic & Literature', 't3', 'Dr. Tariq Al-Harbi', 'Beginner', 'Group', 'Arabic / English', 79, 12, 24, 4.93, 256, true, 'Published', 'from-slate-900 to-brand-800'],
  ['c5', 'Usul al-Fiqh: Principles of Islamic Jurisprudence', 'Fiqh & Usul', 't4', 'Mufti Bilal Qureshi', 'Intermediate', 'Group', 'English / Urdu', 75, 10, 20, 4.91, 189, false, 'Published', 'from-brand-900 to-stone-900'],
  ['c6', 'Mishkat al-Masabih & Sahih al-Bukhari Seminar', 'Hadith Sciences', 't4', 'Mufti Bilal Qureshi', 'Advanced', 'One-to-One', 'Arabic / English', 129, 20, 40, 4.99, 78, true, 'Published', 'from-brand-950 to-brand-600'],
  ['c7', '4-Week Short Course: Quranic Vocabulary & Root Analysis', 'Short Courses', 't10', 'Ustadha Khadijah Al-Noor', 'Beginner', 'Group', 'English', 49, 4, 8, 4.88, 142, false, 'Published', 'from-brand-700 to-stone-800'],
  ['c8', 'Seerah of the Noble Prophet ﷺ: Makkan & Madinan Epochs', 'Short Courses', 't5', 'Ustadha Fatima Al-Zahra', 'Beginner', 'Group', 'English / Arabic', 55, 8, 16, 4.90, 224, true, 'Published', 'from-brand-700 to-brand-900'],
  ['c9', 'Sisters Aalima Intensive: Year 1 & 2 Combined Track', 'Alimiyyah Track', 't2', 'Ustadha Maryam Bint Yusuf', 'Intermediate', 'Group', 'English / Urdu', 89, 24, 48, 4.96, 195, false, 'Published', 'from-brand-800 to-brand-500'],
  ['c10', '40 Hadith Al-Nawawi & Mustalah al-Hadith', 'Hadith Sciences', 't5', 'Ustadha Fatima Al-Zahra', 'Intermediate', 'Group', 'English / Arabic', 65, 10, 20, 4.92, 134, false, 'Published', 'from-stone-800 to-slate-900'],
  ['c11', '8-Week Short Course: Islamic Finance, Zakat & Mirath', 'Short Courses', 't4', 'Mufti Bilal Qureshi', 'Beginner', 'Group', 'English / Urdu', 69, 8, 16, 4.95, 276, true, 'Published', 'from-brand-600 to-brand-500'],
  ['c12', 'Arabic Balagha & Classical Literature (Durus al-Balagha)', 'Arabic & Literature', 't3', 'Dr. Tariq Al-Harbi', 'Advanced', 'One-to-One', 'Arabic / English', 105, 16, 32, 4.94, 88, false, 'Published', 'from-slate-900 to-stone-800'],
  ['c13', 'Aqeedah Al-Tahawiyyah & Contemporary Theology', 'Fiqh & Usul', 't8', 'Shaykh Yusuf Al-Ghazali', 'Advanced', 'Group', 'English / Arabic', 85, 12, 24, 4.89, 102, false, 'Published', 'from-stone-900 to-brand-900'],
  ['c14', 'Ulum al-Quran & Advanced Tajweed Theory', 'Tafsir & Quranic Sciences', 't1', 'Shaykh Dr. Abdullah Al-Mansoor', 'Intermediate', 'One-to-One', 'Arabic / English', 92, 16, 32, 4.93, 118, false, 'Published', 'from-stone-800 to-brand-700'],
  ['c15', 'Alimiyyah Year 3: Mukhtasar al-Quduri & Tafsir Ibn Kathir', 'Alimiyyah Track', 't9', 'Maulana Usman Farooq', 'Advanced', 'Group', 'Urdu / English', 95, 24, 48, 4.84, 64, false, 'Pending Approval', 'from-brand-800 to-stone-900'],
];

export const INITIAL_COURSES: Course[] = COURSE_ROWS.map((c) => ({
  id: c[0],
  title: c[1],
  category: c[2],
  teacherId: c[3],
  teacherName: c[4],
  level: c[5],
  classType: c[6],
  language: c[7],
  price: c[8],
  weeks: c[9],
  sessions: c[10],
  rating: c[11],
  students: c[12],
  featured: c[13],
  status: c[14],
  gradient: c[15],
  schedule: 'Tue & Thu · Live Lecture Sessions',
  desc: `Structured ${c[5].toLowerCase()} seminary & short-course curriculum led by ${c[4]} featuring classical Arabic text analysis, interactive whiteboard diagrams, weekly papers, and certified completion.`,
  objectives: [
    'Analyze primary classical Arabic texts with scholarly commentary',
    'Master legal, grammatical, or exegetical frameworks systematically',
    'Complete written papers, I’rab drills, and oral viva evaluations',
  ],
  outcomes: [
    'Deep, textual mastery of the syllabus and primary sources',
    'Official eMahad Seminary Transcript & Certificate',
    'Recorded lecture archive & annotated Kitab PDF pack',
  ],
  curriculum: [
    { title: 'Module 1: Classical Methodology & Textual Foundations', lessons: ['Syllabus Orientation & Historical Context', 'Primary Terminology & Definitions', 'Guided Kitab Reading Seminar'] },
    { title: 'Module 2: Analytical Commentary & Case Studies', lessons: ['Comparative Scholarly Positions', 'Live I’rab & Textual Breakdown', 'Midterm Research & Viva'] },
    { title: 'Module 3: Synthesis & Certification', lessons: ['Contemporary Application & Fatwa Context', 'Comprehensive Oral & Written Exam', 'Sanad / Completion Award'] },
  ],
}));

export const INITIAL_CLASSES: LiveClass[] = [
  { id: 'cl1', title: 'Tafsir al-Jalalayn: Surah Al-Mulk Grammatical & Exegetical Analysis', courseId: 'c2', course: 'Tafsir al-Jalalayn', teacherId: 't1', teacher: 'Shaykh Dr. Abdullah Al-Mansoor', students: ['Zayd Ibn Omar', 'Bilal Chowdhury'], type: 'Group', status: 'Live', date: '2026-12-01', time: '22:45', mins: 60, rec: 'Recording', att: 3, liveActivity: 'Kitab Text & Tafsir Whiteboard', startedMinsAgo: 23 },
  { id: 'cl3', title: 'Short Course: Fiqh of Zakat & Modern Assets', courseId: 'c3', course: 'Essential Fiqh Short Course', teacherId: 't2', teacher: 'Ustadha Maryam Bint Yusuf', students: ['Rayyan Siddiqui', 'Zainab Farooq'], type: 'Group', status: 'Live', date: '2026-12-01', time: '22:50', mins: 45, rec: 'Recording', att: 3, liveActivity: 'Fiqh Case-Study Slide Deck', startedMinsAgo: 18 },
  { id: 'cl4', title: 'Alimiyyah Nahw Seminar: I’rab of Nominal Clauses', courseId: 'c4', course: 'Nahw & Sarf Mastery', teacherId: 't3', teacher: 'Dr. Tariq Al-Harbi', students: ['Hafsa Malik', 'Yusuf Al-Sharif', 'Sumayyah Noor', 'Adam Al-Hakim'], type: 'Group', status: 'Live', date: '2026-12-01', time: '22:35', mins: 60, rec: 'Recording', att: 5, liveActivity: 'Slide Presentation (Deck 1)', startedMinsAgo: 32 },
  { id: 'cl5', title: 'Usul al-Fiqh: Qiyas, Ijma & Evidence Hierarchy', courseId: 'c5', course: 'Usul al-Fiqh', teacherId: 't4', teacher: 'Mufti Bilal Qureshi', students: ['Maryam Khan', 'Bilal Chowdhury', 'Asma Begum'], type: 'Group', status: 'Live', date: '2026-12-01', time: '22:55', mins: 60, rec: 'Recording', att: 4, liveActivity: 'Interactive Q&A & Kitab PDF', startedMinsAgo: 12 },
  { id: 'cl2', title: 'Alimiyyah Year 1: Sarf Paradigm & Verb Forms', courseId: 'c1', course: 'Alimiyyah Year 1 Foundations', teacherId: 't6', teacher: 'Shaykh Hamza Al-Sindi', students: ['Amina Rahman'], type: 'One-to-One', status: 'Upcoming', date: '2026-12-01', time: '23:30', mins: 45, rec: 'Scheduled', att: 0 },
  { id: 'cl6', title: 'Sahih al-Bukhari Seminar: Book of Knowledge', courseId: 'c6', course: 'Mishkat & Bukhari Seminar', teacherId: 't1', teacher: 'Shaykh Dr. Abdullah Al-Mansoor', students: ['Safiyyah Ali'], type: 'One-to-One', status: 'Upcoming', date: '2026-12-03', time: '15:00', mins: 60, rec: 'Scheduled', att: 0 },
  { id: 'cl7', title: 'Makkan Seerah Open Seminary Lecture', courseId: 'c8', course: 'Seerah of the Noble Prophet ﷺ', teacherId: 't5', teacher: 'Ustadha Fatima Al-Zahra', students: ['Zayd Ibn Omar', 'Maryam Khan', 'Bilal Chowdhury'], type: 'Webinar', status: 'Upcoming', date: '2026-12-03', time: '19:00', mins: 75, rec: 'Scheduled', att: 0 },
  { id: 'cl8', title: 'Islamic Finance Short Course: Murabaha & Mudarabah', courseId: 'c11', course: 'Islamic Finance & Mirath', teacherId: 't4', teacher: 'Mufti Bilal Qureshi', students: ['Rayyan Siddiqui', 'Zainab Farooq'], type: 'Group', status: 'Upcoming', date: '2026-12-04', time: '17:00', mins: 45, rec: 'Scheduled', att: 0 },
  { id: 'cl9', title: 'Aqeedah Tahawiyyah: Principles of Tawhid', courseId: 'c13', course: 'Aqeedah Al-Tahawiyyah', teacherId: 't8', teacher: 'Shaykh Yusuf Al-Ghazali', students: ['Hamza Abdullah', 'Khadija Hassan'], type: 'Group', status: 'Upcoming', date: '2026-12-04', time: '20:30', mins: 60, rec: 'Scheduled', att: 0 },
  { id: 'cl10', title: 'Short Course: Surah Yasin Linguistic & Root Analysis', courseId: 'c7', course: 'Quranic Vocabulary Short Course', teacherId: 't10', teacher: 'Ustadha Khadijah Al-Noor', students: ['Sulaiman Tariq', 'Ruqayyah Mansoor'], type: 'Group', status: 'Upcoming', date: '2026-12-05', time: '14:00', mins: 50, rec: 'Scheduled', att: 0 },
  { id: 'cl11', title: 'Ulum al-Quran: History of Compilation & Wahy', courseId: 'c14', course: 'Ulum al-Quran', teacherId: 't1', teacher: 'Shaykh Dr. Abdullah Al-Mansoor', students: ['Zayd Ibn Omar'], type: 'One-to-One', status: 'Completed', date: '2026-11-29', time: '18:00', mins: 45, rec: 'Available', att: 2 },
  { id: 'cl12', title: 'Sisters Aalima: Introduction to Mukhtasar al-Quduri', courseId: 'c9', course: 'Sisters Aalima Track', teacherId: 't2', teacher: 'Ustadha Maryam Bint Yusuf', students: ['Amina Rahman'], type: 'Group', status: 'Completed', date: '2026-11-28', time: '17:00', mins: 45, rec: 'Available', att: 2 },
  { id: 'cl13', title: 'Arabic Verb Conjugation: Past & Weak Verbs', courseId: 'c4', course: 'Nahw & Sarf Mastery', teacherId: 't3', teacher: 'Dr. Tariq Al-Harbi', students: ['Hafsa Malik', 'Sumayyah Noor', 'Adam Al-Hakim'], type: 'Group', status: 'Completed', date: '2026-11-27', time: '19:00', mins: 60, rec: 'Available', att: 4 },
  { id: 'cl14', title: 'Hadith 1–5: Sincerity & Mustalah Foundations', courseId: 'c10', course: '40 Hadith Al-Nawawi', teacherId: 't5', teacher: 'Ustadha Fatima Al-Zahra', students: ['Maryam Khan', 'Bilal Chowdhury'], type: 'Group', status: 'Completed', date: '2026-11-26', time: '20:00', mins: 60, rec: 'Available', att: 3 },
  { id: 'cl15', title: 'Academic Placement Consultation: Alimiyyah Entry', courseId: 'c1', course: 'Alimiyyah Year 1 Foundations', teacherId: 't2', teacher: 'Ustadha Maryam Bint Yusuf', students: ['Musa Al-Farsi'], type: 'Trial', status: 'Completed', date: '2026-11-25', time: '16:30', mins: 30, rec: 'Disabled', att: 2 },
];

export const INITIAL_ASSIGNMENTS: Assignment[] = [
  { id: 'a1', title: 'Written I’rab Analysis: Surah Al-Mulk Verses 1–5', course: 'Tafsir al-Jalalayn', teacher: 'Shaykh Dr. Abdullah Al-Mansoor', due: '2026-12-04', status: 'Pending', score: '', feedback: '' },
  { id: 'a2', title: 'Hidayatun Nahw Syntax Exercise Sheet #4 (PDF)', course: 'Nahw & Sarf Mastery', teacher: 'Dr. Tariq Al-Harbi', due: '2026-12-03', status: 'Submitted', score: '', feedback: 'Under review by Dr. Tariq' },
  { id: 'a3', title: 'Fiqh Case Brief: Zakat Calculation on Modern Equity', course: 'Usul al-Fiqh', teacher: 'Mufti Bilal Qureshi', due: '2026-11-28', status: 'Graded', score: '96/100', feedback: 'Excellent structured breakdown with classical Daleel references.' },
  { id: 'a4', title: 'Hadith Chain & Isnad Evaluation Paper', course: 'Mishkat & Bukhari Seminar', teacher: 'Mufti Bilal Qureshi', due: '2026-11-26', status: 'Graded', score: '94/100', feedback: 'Accurate Rijal verification; refine Tawatur notes.' },
];

export const INITIAL_PAYMENTS: Payment[] = [
  { id: 'p1', inv: 'INV-2026-881', student: 'Zayd Ibn Omar', course: 'Alimiyyah Year 1 Foundations', amount: 89, method: 'Stripe', plan: 'Monthly', status: 'Completed', date: '2026-12-01' },
  { id: 'p2', inv: 'INV-2026-880', student: 'Amina Rahman', course: 'Tafsir al-Jalalayn', amount: 99, method: 'PayPal', plan: 'Monthly', status: 'Completed', date: '2026-11-30' },
  { id: 'p3', inv: 'INV-2026-879', student: 'Hafsa Malik', course: 'Nahw & Sarf Mastery', amount: 79, method: 'JazzCash', plan: 'Monthly', status: 'Completed', date: '2026-11-29' },
  { id: 'p4', inv: 'INV-2026-878', student: 'Yusuf Al-Sharif', course: 'Nahw & Sarf Mastery', amount: 79, method: 'Bank Transfer', plan: 'Monthly', status: 'Pending', date: '2026-11-28' },
  { id: 'p5', inv: 'INV-2026-877', student: 'Zainab Farooq', course: 'Short Course: Islamic Finance & Mirath', amount: 69, method: 'Easypaisa', plan: 'Monthly', status: 'Completed', date: '2026-11-27' },
  { id: 'p6', inv: 'INV-2026-876', student: 'Adam Al-Hakim', course: 'Usul al-Fiqh', amount: 75, method: 'Stripe', plan: 'Cohort', status: 'Failed', date: '2026-11-25' },
];

export const INITIAL_CERTIFICATES: Certificate[] = [
  { id: 'crt1', serial: 'DH-ALM-2026-0412', student: 'Zayd Ibn Omar', course: 'Alimiyyah Year 1: Sarf, Nahw & Fiqh Foundations', teacher: 'Shaykh Dr. Abdullah Al-Mansoor', date: '2026-10-18', grade: 'Distinction (98%)', ijazah: 'Seminary Transcript Seal' },
  { id: 'crt2', serial: 'DH-FIQ-2026-0389', student: 'Zayd Ibn Omar', course: 'Short Course: Fiqh of Worship & Zakat', teacher: 'Mufti Bilal Qureshi', date: '2026-11-12', grade: 'Merit (96%)', ijazah: 'Verified Academic Seal' },
];

export const INITIAL_CHATS: ChatThread[] = [
  {
    id: 'ch1',
    name: 'Shaykh Dr. Abdullah Al-Mansoor',
    role: 'Teacher',
    unread: 2,
    last: 'Please review Surah Al-Mulk verses 1–5 in Tafsir al-Jalalayn before tonight’s seminar.',
    time: '10:15 PM',
    msgs: [
      { id: 1, who: 'them', text: 'As-salamu alaykum Zayd! Strong I’rab presentation in yesterday’s Tafsir seminar.', time: '09:40 PM' },
      { id: 2, who: 'me', text: 'Wa alaykum as-salam Shaykh, JazakAllahu Khayran! I have prepared the Arabic root notes.', time: '09:52 PM' },
      { id: 3, who: 'them', text: 'Please review Surah Al-Mulk verses 1–5 in Tafsir al-Jalalayn before tonight’s seminar.', time: '10:15 PM' },
    ],
  },
  {
    id: 'ch2',
    name: 'eMahad Academic Registrar',
    role: 'Admin Support',
    unread: 0,
    last: 'Your Alimiyyah December lecture schedule has been synced.',
    time: 'Yesterday',
    msgs: [{ id: 1, who: 'them', text: 'Your Alimiyyah December lecture schedule has been synced to your local timezone.', time: 'Yesterday' }],
  },
  {
    id: 'ch3',
    name: 'Dr. Tariq Al-Harbi',
    role: 'Teacher',
    unread: 1,
    last: 'Hidayatun Nahw Lesson 5 Kitab slides are uploaded.',
    time: 'Mon',
    msgs: [{ id: 1, who: 'them', text: 'Hidayatun Nahw Lesson 5 Kitab slides are uploaded in the portal.', time: 'Mon' }],
  },
];

export const INITIAL_BLOGS: BlogPost[] = [
  { id: 'b1', cat: 'Alimiyyah', title: 'How Dars-e-Nizami Builds Classical Textual Independence', author: 'Shaykh Dr. Abdullah Al-Mansoor', date: 'Nov 24, 2026', read: '5 min read', body: 'Authentic Islamic scholarship depends on engaging primary Arabic texts directly—combining Nahw, Sarf, Usul al-Fiqh, and Tafsir rather than relying solely on translated summaries.' },
  { id: 'b2', cat: 'Fiqh & Usul', title: 'Why Working Professionals Benefit from 6-Week Short Islamic Courses', author: 'Ustadha Maryam Bint Yusuf', date: 'Nov 18, 2026', read: '6 min read', body: 'Modular short courses allow busy adults and university students to master focused topics—from Zakat and Inheritance to Prophetic Seerah—with live scholarly Q&A.' },
  { id: 'b3', cat: 'Arabic', title: 'From Sarf Paradigms to Understanding Tafsir al-Jalalayn', author: 'Dr. Tariq Al-Harbi', date: 'Nov 09, 2026', read: '4 min read', body: 'Mastering trilateral root morphology and core sentence I’rab unlocks classical Quran commentary within your very first semester.' },
];

export const INITIAL_FAQS = [
  { q: 'Are your programs for beginners or structured Islamic/Alim studies?', a: 'eMahad is dedicated specifically to structured Alim & Aalima (Dars-e-Nizami) tracks, classical Islamic sciences, and 4–8 week focused short courses for adults and serious learners.' },
  { q: 'Are teachers certified with Shahadat-ul-Alamiyyah, Ijazah, and university degrees?', a: 'Yes. Every lecturer undergoes a 4-stage academic verification, Sanad/Alamiyyah credential audit, and live seminar evaluation before approval.' },
  { q: 'Do you offer dedicated female Aalima lecturers for sisters?', a: 'Yes! Sisters can enroll in dedicated Aalima cohorts or short courses taught by Ustadha Maryam, Ustadha Fatima, Ustadha Aisha, and Ustadha Khadijah.' },
  { q: 'Do I need Zoom or external software to attend lectures?', a: 'No external software is required. Our virtual lecture studio runs directly inside eMahad with HD video, collaborative whiteboard, Kitab text reader, slides, and session recordings.' },
];

export const ADMIN_30_SETTINGS = [
  '1. General Settings', '2. Seminary Information', '3. Logo & Branding', '4. Website Appearance', '5. Display Settings',
  '6. Language Settings', '7. Time Zone Settings', '8. Currency Settings', '9. Scholar Settings', '10. Student Settings',
  '11. Course Settings', '12. Enrollment Settings', '13. Lecture Room Settings', '14. Video Settings', '15. Recording Settings',
  '16. Whiteboard Settings', '17. Chat Settings', '18. Payment Settings', '19. Email Settings', '20. Notification Settings',
  '21. Security Settings', '22. Privacy Settings', '23. Storage Settings', '24. Backup Settings', '25. Integration Settings',
  '26. SEO Settings', '27. Maintenance Mode', '28. System Logs', '29. Audit Logs', '30. Platform Information',
];
