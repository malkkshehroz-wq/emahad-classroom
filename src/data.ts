import {
  AcademicProgram,
  Assignment,
  AttendanceRecord,
  BlogPost,
  Certificate,
  ChatThread,
  ClassroomNotification,
  Course,
  CourseBook,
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
  { id: 't1', name: 'Shaykh Dr. Abdullah Al-Mansoor', email: 'abdullah@emahad.edu', phone: '+20 100 412 8891', country: 'Egypt', city: 'Cairo', initials: 'AM', color: 'bg-brand-700', photoUrl: '/src/assets/images/scholar_portrait_1_1796158989312.jpg', title: 'Professor of Tafsir & Ulum al-Quran', bio: 'Al-Azhar PhD with 16 years teaching classical Quranic exegesis, Usul al-Tafsir, and Ten Qira’at theory internationally.', academic: ['PhD Quranic Exegesis (Al-Azhar)', 'BA Usul al-Din'], islamic: ['Ijazah in Tafsir & 10 Qira’at', 'Sanad Mutasil in Kutub al-Sittah'], exp: 16, specs: ['Tafsir al-Quran', 'Ulum al-Quran', 'Usul al-Tafsir'], langs: ['Arabic', 'English'], subjects: ['Tafsir & Quranic Sciences', 'Alimiyyah Track'], rating: 4.98, reviews: 312, rate: 28, students: 148, classes: 2450, status: 'Approved', verified: true, avail: ['Mon 14:00-20:00', 'Wed 14:00-20:00', 'Sat 09:00-17:00'], tz: 'GMT+2', earned: 3420, pending: 640 },
  { id: 't2', name: 'Ustadha Maryam Bint Yusuf', email: 'maryam@emahad.edu', phone: '+44 7700 900412', country: 'UK', city: 'London', initials: 'MY', color: 'bg-brand-600', photoUrl: '/src/assets/images/scholar_portrait_2_1796158989028.jpg', title: 'Senior Aalima & Fiqh al-Nisa Lecturer', bio: 'Aalima graduate and MSc researcher specializing in the Sisters Alimiyyah program, Fiqh of Worship, and contemporary rulings for Muslim women.', academic: ['MSc Islamic Law & Ethics (SOAS)', 'BA Theology'], islamic: ['Shahadat-ul-Alamiyyah', 'Ijazah in Sahih Muslim'], exp: 11, specs: ['Aalima Program', 'Fiqh al-Nisa', 'Hadith Commentary'], langs: ['English', 'Arabic', 'Urdu'], subjects: ['Alimiyyah Track', 'Fiqh & Usul'], rating: 4.96, reviews: 249, rate: 24, students: 112, classes: 1890, status: 'Approved', verified: true, avail: ['Mon-Fri 15:00-21:00'], tz: 'GMT+0', earned: 2890, pending: 420 },
  { id: 't3', name: 'Dr. Tariq Al-Harbi', email: 'tariq@emahad.edu', phone: '+966 55 812 9044', country: 'Saudi Arabia', city: 'Madinah', initials: 'TH', color: 'bg-stone-800', photoUrl: '/src/assets/images/scholar_portrait_3_1796158989917.jpg', title: 'Classical Arabic, Nahw & Balagha Prof.', bio: 'Islamic University of Madinah alumnus helping Alimiyyah and short-course students master Fusha Arabic, I’rab, and classical texts.', academic: ['PhD Arabic Linguistics (Madinah)', 'MA Arabic Rhetoric'], islamic: ['Madinah Arabic & Balagha Ijazah'], exp: 14, specs: ['Nahw & Sarf', 'Balagha', 'Classical Prose'], langs: ['Arabic', 'English'], subjects: ['Arabic & Literature', 'Alimiyyah Track'], rating: 4.94, reviews: 198, rate: 30, students: 134, classes: 1710, status: 'Approved', verified: true, avail: ['Tue-Sat 13:00-21:00'], tz: 'GMT+3', earned: 3150, pending: 510 },
  { id: 't4', name: 'Mufti Bilal Qureshi', email: 'bilal@emahad.edu', phone: '+92 300 842 1190', country: 'Pakistan', city: 'Lahore', initials: 'BQ', color: 'bg-brand-800', title: 'Mufti & Lecturer in Fiqh, Usul & Hadith', bio: 'Specialist in Hanafi & comparative Fiqh, Usul al-Fiqh, Islamic finance, and Mishkat al-Masabih seminars.', academic: ['MPhil Islamic Jurisprudence', 'LLB Shariah'], islamic: ['Shahadat-ul-Alamiyyah', 'Takhassus fil Ifta'], exp: 12, specs: ['Usul al-Fiqh', 'Islamic Finance', 'Hadith Sciences'], langs: ['Urdu', 'English', 'Arabic'], subjects: ['Fiqh & Usul', 'Hadith Sciences'], rating: 4.92, reviews: 164, rate: 22, students: 175, classes: 1520, status: 'Approved', verified: true, avail: ['Mon-Sat 16:00-23:00'], tz: 'GMT+5', earned: 2640, pending: 380 },
  { id: 't5', name: 'Ustadha Fatima Al-Zahra', email: 'fatima@emahad.edu', phone: '+212 661 234 890', country: 'Morocco', city: 'Rabat', initials: 'FZ', color: 'bg-brand-500', photoUrl: '/src/assets/images/scholar_portrait_4_1796158991090.jpg', title: 'Seerah, Hadith & Short Courses Lead', bio: 'Trilingual scholar designing high-impact 4-to-8 week courses on Prophetic Seerah, Riyad as-Salihin, and contemporary Tazkiyah.', academic: ['MA Islamic Civilization (Al-Qarawiyyin)'], islamic: ['Ijazah in Arba’in & Shamail'], exp: 8, specs: ['Prophetic Seerah', 'Riyad as-Salihin', 'Short Intensives'], langs: ['Arabic', 'English', 'French'], subjects: ['Short Courses', 'Hadith Sciences'], rating: 4.89, reviews: 112, rate: 20, students: 89, classes: 940, status: 'Approved', verified: true, avail: ['Mon-Thu 14:00-20:00'], tz: 'GMT+1', earned: 1980, pending: 290 },
  { id: 't6', name: 'Shaykh Hamza Al-Sindi', email: 'hamza@emahad.edu', phone: '+1 647 555 0198', country: 'Canada', city: 'Toronto', initials: 'HS', color: 'bg-[#786C5F]', title: 'Ulum al-Quran & Tafsir Jalalayn Instructor', bio: 'Guides working professionals through structured Tafsir seminars, Asbab al-Nuzul, and advanced Tajweed theory.', academic: ['MA Islamic Studies', 'BSc Engineering'], islamic: ['Ijazah in Tafsir Jalalayn', 'Sanad in Hafs'], exp: 9, specs: ['Tafsir Jalalayn', 'Ulum al-Quran', 'Evening Cohorts'], langs: ['English', 'Urdu', 'Arabic'], subjects: ['Tafsir & Quranic Sciences', 'Short Courses'], rating: 4.91, reviews: 138, rate: 25, students: 74, classes: 1180, status: 'Approved', verified: true, avail: ['Mon-Fri 06:00-11:00'], tz: 'GMT-5', earned: 2310, pending: 310 },
  { id: 't7', name: 'Ustadha Aisha Siddiqui', email: 'aisha@emahad.edu', phone: '+971 50 381 2241', country: 'UAE', city: 'Dubai', initials: 'AS', color: 'bg-brand-600', title: 'Sisters Aalima Track & Family Fiqh Lead', bio: 'Teaches foundational Alimiyyah texts, Fiqh of Marriage & Family (Nikah/Talaq), and Adab of the Seeker.', academic: ['MA Comparative Religion & Ethics'], islamic: ['Shahadat-ul-Alamiyyah'], exp: 7, specs: ['Family Fiqh', 'Sisters Aalima', 'Tazkiyah'], langs: ['English', 'Urdu'], subjects: ['Alimiyyah Track', 'Short Courses'], rating: 4.95, reviews: 176, rate: 19, students: 120, classes: 1310, status: 'Approved', verified: true, avail: ['Tue-Sun 13:00-19:00'], tz: 'GMT+4', earned: 2120, pending: 215 },
  { id: 't8', name: 'Shaykh Yusuf Al-Ghazali', email: 'yusuf@emahad.edu', phone: '+90 532 771 4402', country: 'Turkey', city: 'Istanbul', initials: 'YG', color: 'bg-stone-700', title: 'Aqeedah, Mantiq & Islamic History Scholar', bio: 'Guides advanced seminary students through Aqeedah al-Tahawiyyah, classical Islamic logic, and Usul al-Hadith.', academic: ['MA Islamic Thought & History'], islamic: ['Ijazah Aqeedah Tahawiyyah & Nukhbat al-Fikar'], exp: 10, specs: ['Aqeedah', 'Mustalah al-Hadith', 'Islamic History'], langs: ['Arabic', 'English', 'Turkish'], subjects: ['Fiqh & Usul', 'Alimiyyah Track'], rating: 4.87, reviews: 91, rate: 26, students: 68, classes: 840, status: 'Approved', verified: true, avail: ['Mon/Wed/Fri 17:00-22:00'], tz: 'GMT+3', earned: 1850, pending: 260 },
  { id: 't9', name: 'Maulana Usman Farooq', email: 'usman@emahad.edu', phone: '+92 321 904 3311', country: 'Pakistan', city: 'Islamabad', initials: 'UF', color: 'bg-brand-700', title: 'Dars-e-Nizami Sarf & Nahw Instructor', bio: 'Specializes in first-year Alimiyyah morphology (Mizan & Munsha’ib), Hidayatun Nahw, and guided Qasas al-Nabiyyin reading.', academic: ['BA Islamic Sciences (IIUI)'], islamic: ['Shahadat-ul-Alamiyyah (Wifaq)'], exp: 5, specs: ['Arabic Sarf', 'Hidayatun Nahw', 'Dars-e-Nizami Year 1'], langs: ['Urdu', 'English'], subjects: ['Arabic & Literature', 'Alimiyyah Track'], rating: 4.82, reviews: 44, rate: 16, students: 42, classes: 410, status: 'Approved', verified: true, avail: ['Mon-Sat 18:00-23:00'], tz: 'GMT+5', earned: 980, pending: 190 },
  { id: 't10', name: 'Ustadha Khadijah Al-Noor', email: 'khadijah@emahad.edu', phone: '+60 12 448 9021', country: 'Malaysia', city: 'Kuala Lumpur', initials: 'KN', color: 'bg-brand-600', title: 'Quranic Arabic & Short Intensive Lecturer', bio: 'Bridges Arabic grammar directly to Tafsir analysis and runs focused weekend short courses for adult learners.', academic: ['MA Quran & Sunnah (IIUM)'], islamic: ['Certified Tafsir & Arabic Mentor'], exp: 6, specs: ['Quranic Arabic', 'Weekend Intensives', 'Tadabbur'], langs: ['English', 'Arabic'], subjects: ['Short Courses', 'Arabic & Literature'], rating: 4.85, reviews: 62, rate: 21, students: 53, classes: 520, status: 'Approved', verified: true, avail: ['Tue-Sat 09:00-15:00'], tz: 'GMT+8', earned: 1120, pending: 150 },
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
  color: ['bg-brand-600', 'bg-[#786C5F]', 'bg-[#BC984E]', 'bg-brand-700', 'bg-[#3D3832]'][i % 5],
  lang: s[4],
  attendance: s[5],
  progress: s[6],
  status: s[7],
  payStatus: s[8],
  courses: [`c${(i % 15) + 1}`, `c${((i + 3) % 15) + 1}`],
  joined: `2026-0${(i % 9) + 1}-14`,
}));

const COURSE_ROWS: [string, string, string, string, string, string, string, string, number, number, number, number, number, boolean, string, string][] = [
  ['c1', 'Alimiyyah Year 1: Classical Dars-e-Nizami Foundations', 'Alimiyyah Track', 't1', 'Shaykh Dr. Abdullah Al-Mansoor', 'Intermediate', 'Group', 'Arabic / English', 89, 24, 48, 4.98, 214, true, 'Published', 'from-brand-700 to-brand-500'],
  ['c2', 'Tafsir al-Jalalayn: Analytical Quranic Exegesis', 'Tafsir & Quranic Sciences', 't6', 'Shaykh Hamza Al-Sindi', 'Intermediate', 'One-to-One', 'English / Urdu', 99, 24, 48, 4.94, 168, true, 'Published', 'from-[#3D3832] to-brand-600'],
  ['c3', '6-Week Short Course: Essential Fiqh of Worship & Salah', 'Short Courses', 't2', 'Ustadha Maryam Bint Yusuf', 'Beginner', 'Group', 'English / Urdu', 59, 6, 12, 4.97, 305, true, 'Published', 'from-brand-600 to-brand-400'],
  ['c4', 'Nahw & Sarf Mastery: Hidayatun Nahw & Al-Ajurrumiyyah', 'Arabic & Literature', 't3', 'Dr. Tariq Al-Harbi', 'Beginner', 'Group', 'Arabic / English', 79, 12, 24, 4.93, 256, true, 'Published', 'from-[#3D3832] to-brand-600'],
  ['c5', 'Usul al-Fiqh: Principles of Islamic Jurisprudence', 'Fiqh & Usul', 't4', 'Mufti Bilal Qureshi', 'Intermediate', 'Group', 'English / Urdu', 75, 10, 20, 4.91, 189, false, 'Published', 'from-brand-700 to-[#3D3832]'],
  ['c6', 'Mishkat al-Masabih & Sahih al-Bukhari Seminar', 'Hadith Sciences', 't4', 'Mufti Bilal Qureshi', 'Advanced', 'One-to-One', 'Arabic / English', 129, 20, 40, 4.99, 78, true, 'Published', 'from-brand-700 to-brand-500'],
  ['c7', '4-Week Short Course: Quranic Vocabulary & Root Analysis', 'Short Courses', 't10', 'Ustadha Khadijah Al-Noor', 'Beginner', 'Group', 'English', 49, 4, 8, 4.88, 142, false, 'Published', 'from-brand-600 to-[#786C5F]'],
  ['c8', 'Seerah of the Noble Prophet ﷺ: Makkan & Madinan Epochs', 'Short Courses', 't5', 'Ustadha Fatima Al-Zahra', 'Beginner', 'Group', 'English / Arabic', 55, 8, 16, 4.90, 224, true, 'Published', 'from-brand-600 to-brand-400'],
  ['c9', 'Sisters Aalima Intensive: Year 1 & 2 Combined Track', 'Alimiyyah Track', 't2', 'Ustadha Maryam Bint Yusuf', 'Intermediate', 'Group', 'English / Urdu', 89, 24, 48, 4.96, 195, false, 'Published', 'from-brand-700 to-brand-500'],
  ['c10', '40 Hadith Al-Nawawi & Mustalah al-Hadith', 'Hadith Sciences', 't5', 'Ustadha Fatima Al-Zahra', 'Intermediate', 'Group', 'English / Arabic', 65, 10, 20, 4.92, 134, false, 'Published', 'from-[#786C5F] to-[#3D3832]'],
  ['c11', '8-Week Short Course: Islamic Finance, Zakat & Mirath', 'Short Courses', 't4', 'Mufti Bilal Qureshi', 'Beginner', 'Group', 'English / Urdu', 69, 8, 16, 4.95, 276, true, 'Published', 'from-brand-600 to-brand-400'],
  ['c12', 'Arabic Balagha & Classical Literature (Durus al-Balagha)', 'Arabic & Literature', 't3', 'Dr. Tariq Al-Harbi', 'Advanced', 'One-to-One', 'Arabic / English', 105, 16, 32, 4.94, 88, false, 'Published', 'from-[#3D3832] to-[#786C5F]'],
  ['c13', 'Aqeedah Al-Tahawiyyah & Contemporary Theology', 'Fiqh & Usul', 't8', 'Shaykh Yusuf Al-Ghazali', 'Advanced', 'Group', 'English / Arabic', 85, 12, 24, 4.89, 102, false, 'Published', 'from-[#3D3832] to-brand-600'],
  ['c14', 'Ulum al-Quran & Advanced Tajweed Theory', 'Tafsir & Quranic Sciences', 't1', 'Shaykh Dr. Abdullah Al-Mansoor', 'Intermediate', 'One-to-One', 'Arabic / English', 92, 16, 32, 4.93, 118, false, 'Published', 'from-[#786C5F] to-brand-600'],
  ['c15', 'Alimiyyah Year 3: Mukhtasar al-Quduri & Tafsir Ibn Kathir', 'Alimiyyah Track', 't9', 'Maulana Usman Farooq', 'Advanced', 'Group', 'Urdu / English', 95, 24, 48, 4.84, 64, false, 'Pending Approval', 'from-brand-700 to-[#3D3832]'],
];

const COURSE_BOOKS_MAP: Record<string, CourseBook[]> = {
  c1: [
    { id: 'b-c1-1', title: 'Hidayatun Nahw (Arabic Syntax)', author: 'Classical Dars-e-Nizami', teacherId: 't3', teacherName: 'Dr. Tariq Al-Harbi', schedule: 'Mon & Wed · 18:00' },
    { id: 'b-c1-2', title: 'Mizan al-Sarf & Munsha’ib (Morphology)', author: 'Siraj al-Din al-Awadhi', teacherId: 't9', teacherName: 'Maulana Usman Farooq', schedule: 'Tue & Thu · 19:00' },
    { id: 'b-c1-3', title: 'Mukhtasar al-Quduri (Hanafi Fiqh)', author: 'Imam al-Quduri', teacherId: 't4', teacherName: 'Mufti Bilal Qureshi', schedule: 'Fri · 17:00' },
    { id: 'b-c1-4', title: 'Tafsir al-Jalalayn (Juz Amma & Selected Surahs)', author: 'Al-Mahalli & Al-Suyuti', teacherId: 't1', teacherName: 'Shaykh Dr. Abdullah Al-Mansoor', schedule: 'Sat · 16:00' },
  ],
  c2: [
    { id: 'b-c2-1', title: 'Tafsir al-Jalalayn (Complete Exegesis)', author: 'Imam al-Suyuti', teacherId: 't6', teacherName: 'Shaykh Hamza Al-Sindi', schedule: 'Tue & Thu · 20:00' },
    { id: 'b-c2-2', title: 'Al-Fawz al-Kabir fi Usul al-Tafsir', author: 'Shah Waliullah Dehlawi', teacherId: 't1', teacherName: 'Shaykh Dr. Abdullah Al-Mansoor', schedule: 'Sat · 18:00' },
  ],
  c3: [
    { id: 'b-c3-1', title: 'Nur al-Idah (Fiqh of Purity & Salah)', author: 'Imam al-Shurunbulali', teacherId: 't2', teacherName: 'Ustadha Maryam Bint Yusuf', schedule: 'Mon & Wed · 17:00' },
    { id: 'b-c3-2', title: 'Contemporary Zakat & Fasting Workbook', author: 'eMahad Fiqh Board', teacherId: 't4', teacherName: 'Mufti Bilal Qureshi', schedule: 'Sat · 15:00' },
  ],
  c4: [
    { id: 'b-c4-1', title: 'Matn al-Ajurrumiyyah', author: 'Ibn Ajurrum', teacherId: 't3', teacherName: 'Dr. Tariq Al-Harbi', schedule: 'Tue & Thu · 19:00' },
    { id: 'b-c4-2', title: 'Sharh Ibn Aqil (Selected Chapters)', author: 'Baha al-Din Ibn Aqil', teacherId: 't9', teacherName: 'Maulana Usman Farooq', schedule: 'Sat · 19:00' },
  ],
  c5: [
    { id: 'b-c5-1', title: 'Usul al-Shashi (Principles of Fiqh)', author: 'Imam al-Shashi', teacherId: 't4', teacherName: 'Mufti Bilal Qureshi', schedule: 'Mon & Thu · 20:00' },
    { id: 'b-c5-2', title: 'Al-Waraqat fi Usul al-Fiqh', author: 'Imam al-Haramayn al-Juwayni', teacherId: 't8', teacherName: 'Shaykh Yusuf Al-Ghazali', schedule: 'Wed · 19:00' },
  ],
  c6: [
    { id: 'b-c6-1', title: 'Mishkat al-Masabih (Kitab al-Ilm & Iman)', author: 'Al-Khatib al-Tabrizi', teacherId: 't4', teacherName: 'Mufti Bilal Qureshi', schedule: 'Tue & Fri · 18:30' },
    { id: 'b-c6-2', title: 'Sahih al-Bukhari (Selected Sanad Studies)', author: 'Imam al-Bukhari', teacherId: 't1', teacherName: 'Shaykh Dr. Abdullah Al-Mansoor', schedule: 'Sun · 16:00' },
  ],
  c7: [
    { id: 'b-c7-1', title: '80% of Quranic Words & Root Lexicon', author: 'eMahad Arabic Lab', teacherId: 't10', teacherName: 'Ustadha Khadijah Al-Noor', schedule: 'Sat & Sun · 11:00' },
  ],
  c8: [
    { id: 'b-c8-1', title: 'Al-Raheeq al-Makhtum (The Sealed Nectar)', author: 'Safiur Rahman Mubarakpuri', teacherId: 't5', teacherName: 'Ustadha Fatima Al-Zahra', schedule: 'Wed & Sat · 18:00' },
    { id: 'b-c8-2', title: 'Shama’il al-Muhammadiyyah', author: 'Imam al-Tirmidhi', teacherId: 't7', teacherName: 'Ustadha Aisha Siddiqui', schedule: 'Sun · 14:00' },
  ],
  c9: [
    { id: 'b-c9-1', title: 'Mukhtasar al-Quduri (Ibadat & Mu’amalat)', author: 'Imam al-Quduri', teacherId: 't2', teacherName: 'Ustadha Maryam Bint Yusuf', schedule: 'Mon & Wed · 16:00' },
    { id: 'b-c9-2', title: 'Fiqh al-Usrah (Marriage & Family Law)', author: 'eMahad Sisters Faculty', teacherId: 't7', teacherName: 'Ustadha Aisha Siddiqui', schedule: 'Thu · 17:00' },
    { id: 'b-c9-3', title: 'Riyad as-Salihin (Hadith Commentary)', author: 'Imam al-Nawawi', teacherId: 't5', teacherName: 'Ustadha Fatima Al-Zahra', schedule: 'Sat · 15:00' },
  ],
  c10: [
    { id: 'b-c10-1', title: 'Al-Arba’in al-Nawawiyyah', author: 'Imam al-Nawawi', teacherId: 't5', teacherName: 'Ustadha Fatima Al-Zahra', schedule: 'Tue & Thu · 17:30' },
    { id: 'b-c10-2', title: 'Nukhbat al-Fikar (Mustalah al-Hadith)', author: 'Ibn Hajar al-Asqalani', teacherId: 't8', teacherName: 'Shaykh Yusuf Al-Ghazali', schedule: 'Sat · 17:30' },
  ],
  c11: [
    { id: 'b-c11-1', title: 'Islamic Commercial Contracts & Zakat', author: 'Mufti Taqi Usmani Reader', teacherId: 't4', teacherName: 'Mufti Bilal Qureshi', schedule: 'Tue & Thu · 20:00' },
    { id: 'b-c11-2', title: 'Al-Sirajiyyah (Laws of Mirath / Inheritance)', author: 'Imam al-Sajawandi', teacherId: 't2', teacherName: 'Ustadha Maryam Bint Yusuf', schedule: 'Sat · 18:00' },
  ],
  c12: [
    { id: 'b-c12-1', title: 'Durus al-Balagha (Arabic Rhetoric)', author: 'Hifni Nasif', teacherId: 't3', teacherName: 'Dr. Tariq Al-Harbi', schedule: 'Mon & Wed · 19:30' },
  ],
  c13: [
    { id: 'b-c13-1', title: 'Al-Aqidah al-Tahawiyyah', author: 'Imam Abu Ja’far al-Tahawi', teacherId: 't8', teacherName: 'Shaykh Yusuf Al-Ghazali', schedule: 'Tue & Fri · 20:30' },
  ],
  c14: [
    { id: 'b-c14-1', title: 'Mabahith fi Ulum al-Quran', author: 'Manna al-Qattan', teacherId: 't1', teacherName: 'Shaykh Dr. Abdullah Al-Mansoor', schedule: 'Mon & Thu · 18:00' },
    { id: 'b-c14-2', title: 'Al-Muqaddimah al-Jazariyyah', author: 'Imam Ibn al-Jazari', teacherId: 't6', teacherName: 'Shaykh Hamza Al-Sindi', schedule: 'Sat · 16:00' },
  ],
  c15: [
    { id: 'b-c15-1', title: 'Mukhtasar al-Quduri (Year 3 Jurisprudence)', author: 'Imam al-Quduri', teacherId: 't9', teacherName: 'Maulana Usman Farooq', schedule: 'Mon & Wed · 19:00' },
    { id: 'b-c15-2', title: 'Tafsir Ibn Kathir (Selected Juz)', author: 'Hafiz Ibn Kathir', teacherId: 't1', teacherName: 'Shaykh Dr. Abdullah Al-Mansoor', schedule: 'Fri · 18:00' },
  ],
};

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
    'Annotated Kitab PDF pack & live seminar notes',
  ],
  curriculum: [
    { title: 'Module 1: Classical Methodology & Textual Foundations', lessons: ['Syllabus Orientation & Historical Context', 'Primary Terminology & Definitions', 'Guided Kitab Reading Seminar'] },
    { title: 'Module 2: Analytical Commentary & Case Studies', lessons: ['Comparative Scholarly Positions', 'Live I’rab & Textual Breakdown', 'Midterm Research & Viva'] },
    { title: 'Module 3: Synthesis & Certification', lessons: ['Contemporary Application & Fatwa Context', 'Comprehensive Oral & Written Exam', 'Sanad / Completion Award'] },
  ],
  books: COURSE_BOOKS_MAP[c[0]] || [
    {
      id: `b-${c[0]}-1`,
      title: `${c[1]} Primary Kitab`,
      author: 'eMahad Classical Syllabus',
      teacherId: c[3],
      teacherName: c[4],
      schedule: 'Tue & Thu · Live Lecture',
    },
  ],
}));

export const INITIAL_CLASSES: LiveClass[] = [
  { id: 'cl1', sessionCode: 'CLS-2026-101', title: 'Tafsir al-Jalalayn: Surah Al-Mulk Grammatical & Exegetical Analysis', courseId: 'c2', course: 'Tafsir al-Jalalayn', bookTitle: 'Tafsir al-Jalalayn (Complete Exegesis)', teacherId: 't1', teacher: 'Shaykh Dr. Abdullah Al-Mansoor', students: ['Zayd Ibn Omar', 'Bilal Chowdhury'], type: 'Group', status: 'Live', date: '2026-12-01', time: '22:45', mins: 60, att: 3, liveActivity: 'Kitab Text & Tafsir Whiteboard', startedMinsAgo: 23, allowStudentMics: true, roomLocked: false },
  { id: 'cl3', sessionCode: 'CLS-2026-102', title: 'Short Course: Fiqh of Zakat & Modern Assets', courseId: 'c3', course: 'Essential Fiqh Short Course', bookTitle: 'Nur al-Idah (Fiqh of Purity & Salah)', teacherId: 't2', teacher: 'Ustadha Maryam Bint Yusuf', students: ['Rayyan Siddiqui', 'Zainab Farooq'], type: 'Group', status: 'Live', date: '2026-12-01', time: '22:50', mins: 45, att: 3, liveActivity: 'Fiqh Case-Study Slide Deck', startedMinsAgo: 18, allowStudentMics: true, roomLocked: false },
  { id: 'cl4', sessionCode: 'CLS-2026-103', title: 'Alimiyyah Nahw Seminar: I’rab of Nominal Clauses', courseId: 'c4', course: 'Nahw & Sarf Mastery', bookTitle: 'Matn al-Ajurrumiyyah', teacherId: 't3', teacher: 'Dr. Tariq Al-Harbi', students: ['Zayd Ibn Omar', 'Hafsa Malik', 'Yusuf Al-Sharif', 'Sumayyah Noor', 'Adam Al-Hakim'], type: 'Group', status: 'Live', date: '2026-12-01', time: '22:35', mins: 60, att: 5, liveActivity: 'Slide Presentation (Deck 1)', startedMinsAgo: 32, allowStudentMics: true, roomLocked: false },
  { id: 'cl5', sessionCode: 'CLS-2026-104', title: 'Usul al-Fiqh: Qiyas, Ijma & Evidence Hierarchy', courseId: 'c5', course: 'Usul al-Fiqh', bookTitle: 'Usul al-Shashi (Principles of Fiqh)', teacherId: 't4', teacher: 'Mufti Bilal Qureshi', students: ['Maryam Khan', 'Bilal Chowdhury', 'Asma Begum'], type: 'Group', status: 'Live', date: '2026-12-01', time: '22:55', mins: 60, att: 4, liveActivity: 'Interactive Q&A & Kitab PDF', startedMinsAgo: 12, allowStudentMics: true, roomLocked: false },
  { id: 'cl2', sessionCode: 'CLS-2026-105', title: 'Alimiyyah Year 1: Hidayatun Nahw & Sarf Paradigm', courseId: 'c1', course: 'Alimiyyah Year 1 Foundations', bookTitle: 'Hidayatun Nahw (Arabic Syntax)', teacherId: 't1', teacher: 'Shaykh Dr. Abdullah Al-Mansoor', students: ['Zayd Ibn Omar', 'Amina Rahman'], type: 'Group', status: 'Upcoming', date: '2026-12-01', time: '23:30', mins: 60, att: 0, allowStudentMics: true, roomLocked: false },
  { id: 'cl6', sessionCode: 'CLS-2026-106', title: 'Sahih al-Bukhari Seminar: Book of Knowledge', courseId: 'c6', course: 'Mishkat & Bukhari Seminar', bookTitle: 'Mishkat al-Masabih', teacherId: 't4', teacher: 'Mufti Bilal Qureshi', students: ['Safiyyah Ali'], type: 'One-to-One', status: 'Upcoming', date: '2026-12-03', time: '15:00', mins: 60, att: 0, allowStudentMics: true, roomLocked: false },
  { id: 'cl7', sessionCode: 'CLS-2026-107', title: 'Makkan Seerah Open Seminary Lecture', courseId: 'c8', course: 'Seerah of the Noble Prophet ﷺ', bookTitle: 'Al-Raheeq al-Makhtum', teacherId: 't5', teacher: 'Ustadha Fatima Al-Zahra', students: ['Zayd Ibn Omar', 'Maryam Khan', 'Bilal Chowdhury'], type: 'Webinar', status: 'Upcoming', date: '2026-12-03', time: '19:00', mins: 75, att: 0, allowStudentMics: true, roomLocked: false },
  { id: 'cl8', sessionCode: 'CLS-2026-108', title: 'Islamic Finance Short Course: Murabaha & Mudarabah', courseId: 'c11', course: 'Islamic Finance & Mirath', bookTitle: 'Islamic Commercial Contracts', teacherId: 't4', teacher: 'Mufti Bilal Qureshi', students: ['Rayyan Siddiqui', 'Zainab Farooq'], type: 'Group', status: 'Upcoming', date: '2026-12-04', time: '17:00', mins: 45, att: 0, allowStudentMics: true, roomLocked: false },
  { id: 'cl9', sessionCode: 'CLS-2026-109', title: 'Aqeedah Tahawiyyah: Principles of Tawhid', courseId: 'c13', course: 'Aqeedah Al-Tahawiyyah', bookTitle: 'Al-Aqidah al-Tahawiyyah', teacherId: 't8', teacher: 'Shaykh Yusuf Al-Ghazali', students: ['Hamza Abdullah', 'Khadija Hassan'], type: 'Group', status: 'Upcoming', date: '2026-12-04', time: '20:30', mins: 60, att: 0, allowStudentMics: true, roomLocked: false },
  { id: 'cl10', sessionCode: 'CLS-2026-110', title: 'Short Course: Surah Yasin Linguistic & Root Analysis', courseId: 'c7', course: 'Quranic Vocabulary Short Course', bookTitle: '80% of Quranic Words & Root Lexicon', teacherId: 't10', teacher: 'Ustadha Khadijah Al-Noor', students: ['Sulaiman Tariq', 'Ruqayyah Mansoor'], type: 'Group', status: 'Upcoming', date: '2026-12-05', time: '14:00', mins: 50, att: 0, allowStudentMics: true, roomLocked: false },
  { id: 'cl11', sessionCode: 'CLS-2026-111', title: 'Ulum al-Quran: History of Compilation & Wahy', courseId: 'c14', course: 'Ulum al-Quran', bookTitle: 'Mabahith fi Ulum al-Quran', teacherId: 't1', teacher: 'Shaykh Dr. Abdullah Al-Mansoor', students: ['Zayd Ibn Omar'], type: 'One-to-One', status: 'Completed', date: '2026-11-29', time: '18:00', mins: 45, att: 2, allowStudentMics: true, roomLocked: false },
  { id: 'cl12', sessionCode: 'CLS-2026-112', title: 'Sisters Aalima: Introduction to Mukhtasar al-Quduri', courseId: 'c9', course: 'Sisters Aalima Track', bookTitle: 'Mukhtasar al-Quduri (Ibadat & Mu’amalat)', teacherId: 't2', teacher: 'Ustadha Maryam Bint Yusuf', students: ['Amina Rahman'], type: 'Group', status: 'Upcoming', date: '2026-12-05', time: '17:00', mins: 45, att: 2, allowStudentMics: true, roomLocked: false },
  { id: 'cl13', sessionCode: 'CLS-2026-113', title: 'Arabic Verb Conjugation: Past & Weak Verbs', courseId: 'c4', course: 'Nahw & Sarf Mastery', bookTitle: 'Sharh Ibn Aqil', teacherId: 't3', teacher: 'Dr. Tariq Al-Harbi', students: ['Hafsa Malik', 'Sumayyah Noor', 'Adam Al-Hakim'], type: 'Group', status: 'Completed', date: '2026-11-27', time: '19:00', mins: 60, att: 4, allowStudentMics: true, roomLocked: false },
  { id: 'cl14', sessionCode: 'CLS-2026-114', title: 'Hadith 1–5: Sincerity & Mustalah Foundations', courseId: 'c10', course: '40 Hadith Al-Nawawi', bookTitle: 'Al-Arba’in al-Nawawiyyah', teacherId: 't5', teacher: 'Ustadha Fatima Al-Zahra', students: ['Maryam Khan', 'Bilal Chowdhury'], type: 'Group', status: 'Upcoming', date: '2026-12-06', time: '20:00', mins: 60, att: 3, allowStudentMics: true, roomLocked: false },
  { id: 'cl15', sessionCode: 'CLS-2026-115', title: 'Arabic Balagha: Ilm al-Ma’ani & Bayan', courseId: 'c12', course: 'Arabic Balagha & Literature', bookTitle: 'Durus al-Balagha', teacherId: 't3', teacher: 'Dr. Tariq Al-Harbi', students: ['Musa Al-Farsi'], type: 'One-to-One', status: 'Upcoming', date: '2026-12-06', time: '19:30', mins: 60, att: 0, allowStudentMics: true, roomLocked: false },
  { id: 'cl16', sessionCode: 'CLS-2026-116', title: 'Alimiyyah Year 3: Mukhtasar al-Quduri & Tafsir Ibn Kathir', courseId: 'c15', course: 'Alimiyyah Year 3', bookTitle: 'Mukhtasar al-Quduri (Year 3)', teacherId: 't9', teacher: 'Maulana Usman Farooq', students: ['Noor-ul-Ain Zahid'], type: 'Group', status: 'Upcoming', date: '2026-12-07', time: '19:00', mins: 60, att: 0, allowStudentMics: true, roomLocked: false },
];

export const INITIAL_ATTENDANCE_RECORDS: AttendanceRecord[] = [
  {
    id: 'att-101',
    sessionId: 'cl1',
    courseId: 'c2',
    courseTitle: 'Tafsir al-Jalalayn: Analytical Quranic Exegesis',
    teacherId: 't1',
    teacherAcademyId: 'TCH-0001',
    teacherName: 'Shaykh Dr. Abdullah Al-Mansoor',
    studentId: 's1',
    studentAcademyId: 'STU-0001',
    studentName: 'Zayd Ibn Omar',
    joinTime: '2026-12-01 22:45:12',
    durationLabel: 'In Class (23m)',
    status: 'In Class',
    mode: 'Video',
  },
  {
    id: 'att-102',
    sessionId: 'cl3',
    courseId: 'c3',
    courseTitle: '6-Week Short Course: Essential Fiqh of Worship & Salah',
    teacherId: 't2',
    teacherAcademyId: 'TCH-0002',
    teacherName: 'Ustadha Maryam Bint Yusuf',
    studentId: 's3',
    studentAcademyId: 'STU-0003',
    studentName: 'Rayyan Siddiqui',
    joinTime: '2026-12-01 22:51:04',
    durationLabel: 'In Class (17m)',
    status: 'In Class',
    mode: 'Audio-Only',
  },
  {
    id: 'att-103',
    sessionId: 'cl11',
    courseId: 'c14',
    courseTitle: 'Ulum al-Quran & Advanced Tajweed Theory',
    teacherId: 't1',
    teacherAcademyId: 'TCH-0001',
    teacherName: 'Shaykh Dr. Abdullah Al-Mansoor',
    studentId: 's1',
    studentAcademyId: 'STU-0001',
    studentName: 'Zayd Ibn Omar',
    joinTime: '2026-11-29 18:00:20',
    leaveTime: '2026-11-29 18:45:05',
    durationSeconds: 2685,
    durationLabel: '44m 45s',
    status: 'Completed',
    mode: 'Video',
  },
  {
    id: 'att-104',
    sessionId: 'cl13',
    courseId: 'c4',
    courseTitle: 'Nahw & Sarf Mastery: Hidayatun Nahw & Al-Ajurrumiyyah',
    teacherId: 't3',
    teacherAcademyId: 'TCH-0003',
    teacherName: 'Dr. Tariq Al-Harbi',
    studentId: 's4',
    studentAcademyId: 'STU-0004',
    studentName: 'Hafsa Malik',
    joinTime: '2026-11-27 19:01:10',
    leaveTime: '2026-11-27 20:00:40',
    durationSeconds: 3570,
    durationLabel: '59m 30s',
    status: 'Completed',
    mode: 'Video',
  },
];

export const INITIAL_LIVE_NOTIFICATIONS: ClassroomNotification[] = [
  {
    id: 'notif-cl3',
    sessionId: 'cl3',
    courseId: 'c3',
    courseTitle: '6-Week Short Course: Essential Fiqh of Worship & Salah',
    teacherId: 't2',
    teacherName: 'Ustadha Maryam Bint Yusuf',
    startedAt: '22:50',
    message: 'Ustadha Maryam Bint Yusuf started a live class for Essential Fiqh of Worship & Salah.',
  },
];

export const INITIAL_ASSIGNMENTS: Assignment[] = [
  { id: 'a1', title: 'Written I’rab Analysis: Surah Al-Mulk Verses 1–5', course: 'Tafsir al-Jalalayn', teacher: 'Shaykh Dr. Abdullah Al-Mansoor', teacherId: 't1', studentId: 's1', studentName: 'Zayd Ibn Omar', due: '2026-12-04', status: 'Pending', score: '', feedback: '' },
  { id: 'a2', title: 'Hidayatun Nahw Syntax Exercise Sheet #4 (PDF)', course: 'Nahw & Sarf Mastery', teacher: 'Dr. Tariq Al-Harbi', teacherId: 't3', studentId: 's1', studentName: 'Zayd Ibn Omar', due: '2026-12-03', status: 'Submitted', score: '', feedback: 'Under review by Dr. Tariq', fileName: 'Hidayatun_Nahw_Sheet_4.pdf', fileType: 'application/pdf', studentNote: 'Completed full I’rab tree on page 2.', submittedAt: '2026-12-01' },
  { id: 'a3', title: 'Fiqh Case Brief: Zakat Calculation on Modern Equity', course: 'Usul al-Fiqh', teacher: 'Mufti Bilal Qureshi', teacherId: 't4', studentId: 's1', studentName: 'Zayd Ibn Omar', due: '2026-11-28', status: 'Graded', score: '96/100', feedback: 'Excellent structured breakdown with classical Daleel references.', fileName: 'Zakat_Equity_Brief.pdf', fileType: 'application/pdf', submittedAt: '2026-11-27' },
  { id: 'a4', title: 'Hadith Chain & Isnad Evaluation Paper', course: 'Mishkat & Bukhari Seminar', teacher: 'Mufti Bilal Qureshi', teacherId: 't4', studentId: 's2', studentName: 'Amina Rahman', due: '2026-11-26', status: 'Graded', score: '94/100', feedback: 'Accurate Rijal verification; refine Tawatur notes.', fileName: 'Bukhari_Isnad_Chart.png', fileType: 'image/png', submittedAt: '2026-11-25' },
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
  { q: 'Do I need external software or meeting links to attend lectures?', a: 'No external links or third-party apps are needed. Private classrooms run directly inside eMahad with live video, audio-only participation, whiteboard, Kitab text reader, and slides. Lectures are strictly live and never recorded.' },
];

export const INITIAL_PROGRAMS: AcademicProgram[] = [
  {
    id: 'prog-alim',
    title: 'Alim / Alimiyyah Full Degree Track',
    subtitle: 'Comprehensive Dars-e-Nizami Seminary Diploma',
    duration: '4 Years · Structured Semesters',
    level: 'Foundation to Advanced',
    format: 'Live Group & Faculty Tutorials',
    description:
      'Complete classical Islamic scholarship spanning Arabic Grammar (Nahw & Sarf), Hanafi & Comparative Fiqh, Usul al-Fiqh, Tafsir al-Jalalayn, and Kutub al-Sittah Hadith.',
    highlights: ['Hidayatun Nahw & Mizan al-Sarf', 'Mukhtasar al-Quduri & Usul al-Shashi', 'Tafsir al-Jalalayn & Mishkat al-Masabih', 'Official Shahadat-ul-Alamiyyah Transcript'],
    courseIds: ['c1', 'c15', 'c5', 'c6'],
    featured: true,
    visible: true,
  },
  {
    id: 'prog-aalima',
    title: 'Sisters Aalima Dedicated Track',
    subtitle: 'Women-Led Classical Seminary & Fiqh Cohort',
    duration: '2–4 Years · Flexible Evening Timings',
    level: 'Beginner to Intermediate',
    format: 'Sisters-Only Live Studio',
    description:
      'Taught exclusively by verified female Aalima scholars covering worship jurisprudence, family law, Prophetic Seerah, and classical Arabic grammar.',
    highlights: ['Taught 100% by Verified Female Scholars', 'Mukhtasar al-Quduri & Fiqh al-Usrah', 'Riyad as-Salihin & Tazkiyah Seminars', 'Parent & Guardian Flexible Schedules'],
    courseIds: ['c9', 'c3', 'c8'],
    featured: true,
    visible: true,
  },
  {
    id: 'prog-tafsir',
    title: 'Tafsir & Ulum al-Quran Specialization',
    subtitle: 'Analytical Exegesis & Quranic Sciences',
    duration: '16–24 Weeks · Modular Diploma',
    level: 'Intermediate',
    format: 'Group & 1-on-1 Mentorship',
    description:
      'Deep verse-by-verse grammatical, rhetorical, and legal exegesis of classical Tafsir manuals alongside Principles of Quranic Revelation and Preservation.',
    highlights: ['Tafsir al-Jalalayn & Ibn Kathir', 'Al-Fawz al-Kabir & Mabahith fi Ulum al-Quran', 'Live Arabic I’rab Whiteboard Breakdown', 'Al-Azhar Trained Exegesis Faculty'],
    courseIds: ['c2', 'c14'],
    featured: true,
    visible: true,
  },
  {
    id: 'prog-arabic',
    title: 'Classical Arabic, Nahw, Sarf & Balagha',
    subtitle: 'Master Fusha Arabic & Direct Kitab Reading',
    duration: '12–16 Weeks per Level',
    level: 'Beginner to Advanced',
    format: 'Interactive Drill Cohorts',
    description:
      'Designed to take students from foundational morphology and syntax directly into reading unvoweled classical Arabic scholarly works fluently.',
    highlights: ['Al-Ajurrumiyyah & Hidayatun Nahw', 'Sharh Ibn Aqil & Durus al-Balagha', 'Root Morphology & Sentence Diagramming', 'Madinah University Trained Linguists'],
    courseIds: ['c4', 'c12'],
    featured: false,
    visible: true,
  },
  {
    id: 'prog-short',
    title: 'Short Islamic Certificate Courses',
    subtitle: 'Focused 4-to-8 Week Practical Intensives',
    duration: '4–8 Weeks · Weekend & Evening',
    level: 'All Levels',
    format: 'Compact Live Cohorts',
    description:
      'Practical modular courses for working professionals and university students on Fiqh of Worship, Islamic Finance & Inheritance (Mirath), Seerah, and 40 Hadith.',
    highlights: ['Islamic Finance, Zakat & Mirath', 'Essential Fiqh of Purity & Salah', 'Makkan & Madinan Prophetic Seerah', 'Verified Completion Certificate'],
    courseIds: ['c3', 'c7', 'c8', 'c10', 'c11'],
    featured: true,
    visible: true,
  },
];

export const INITIAL_SITE_CONFIG: SiteConfig = {
  academyName: 'eMahad',
  topBannerText: 'New Admissions Open — Explore Courses & Join Live Classes with Our Scholars',
  topBannerCta: 'Enroll Now',
  badgeLine: 'Online Islamic Studies · Certified Scholars',
  pillars: [
    {
      title: 'Structured Courses',
      desc: 'Study organized Islamic sciences and foundational texts taught by qualified scholars.',
    },
    {
      title: 'Dedicated Books & Faculty',
      desc: 'Every course assigns dedicated books and specialized teachers for clear step-by-step learning.',
    },
    {
      title: 'Integrated Lecture Studio',
      desc: 'Interactive whiteboard annotation, synchronized Kitab text reader, and live lecture rooms.',
    },
  ],
  contactEmail: 'admissions@emahad.edu',
  contactPhone: '+44 20 7946 0192 (UK) · +1 312 555 0144 (US)',
  whatsappNumber: '+44 7700 900412',
  campusLocation: 'Global Online Campus · Serving 42+ Countries',
  officeHours: 'Mon–Sat · 08:00–22:00 GMT',
  aboutBadge: 'About Us',
  aboutHeadline: 'Authentic Islamic Knowledge & Scholarship',
  aboutBody:
    'eMahad is an online institute dedicated to structured Islamic education, connecting students with verified scholars in live classrooms.',
  aboutVision:
    'To provide trusted online Islamic education where seekers of knowledge study authentic texts with clarity and scholarly guidance.',
  footerTagline:
    'Online Islamic institute connecting students and qualified scholars worldwide.',
  stats: [
    { num: '12,400+', label: 'Enrolled Students' },
    { num: '148,000+', label: 'Live Lectures Delivered' },
    { num: '340+', label: 'Courses & Books' },
    { num: '42+', label: 'Countries Served' },
  ],
};

export const INITIAL_INQUIRIES: PublicInquiry[] = [
  {
    id: 'inq-1',
    name: 'Tariq Mahmood',
    email: 'tariq.m@emahad.edu',
    phone: '+44 7911 224410',
    programInterest: 'Course Admissions',
    message: 'As-salamu alaykum! What are the evening timings for UK students?',
    date: '2026-12-01',
    status: 'New',
  },
  {
    id: 'inq-2',
    name: 'Sana Fatima',
    email: 'sana.fatima@emahad.edu',
    phone: '+971 50 441 9082',
    programInterest: 'Sisters Courses',
    message: 'Are all Sisters classes taught live by female teachers inside private academy classrooms?',
    date: '2026-11-30',
    status: 'Replied',
  },
];

export const ADMIN_30_SETTINGS = [
  '1. General Settings', '2. Seminary Information', '3. Logo & Branding', '4. Website Appearance', '5. Display Settings',
  '6. Language Settings', '7. Time Zone Settings', '8. Currency Settings', '9. Scholar Settings', '10. Student Settings',
  '11. Course Settings', '12. Enrollment Settings', '13. Lecture Room Settings', '14. Video Settings', '15. Classroom Attendance Settings',
  '16. Whiteboard Settings', '17. Chat Settings', '18. Payment Settings', '19. Email Settings', '20. Notification Settings',
  '21. Security Settings', '22. Privacy Settings', '23. Storage Settings', '24. Backup Settings', '25. Integration Settings',
  '26. SEO Settings', '27. Maintenance Mode', '28. System Logs', '29. Audit Logs', '30. Platform Information',
];
