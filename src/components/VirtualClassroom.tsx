import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleDot,
  Download,
  Eraser,
  Eye,
  FileText,
  FolderOpen,
  Grid3X3,
  Hand,
  Highlighter,
  Lock,
  Maximize2,
  MessageSquare,
  MessageSquareHeart,
  Mic,
  MicOff,
  Minimize2,
  Monitor,
  MonitorUp,
  MousePointer2,
  Pen,
  PenTool,
  Pencil,
  Plus,
  Presentation,
  Radio,
  Redo2,
  Send,
  Settings,
  Slash,
  Square,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Users,
  Video,
  VideoOff,
  Wifi,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Badge, Btn, Logo, Modal } from './UI';

const KITAB_TEXTS = [
  {
    book: 'Tafsir al-Jalalayn · Surah Al-Mulk (67:1–3)',
    passages: [
      { num: '١', ar: 'تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ', commentary: 'Al-Jalalayn: تَعَاظَمَ وَتَعَالَى (Exalted & Blessed); بِيَدِهِ الْمُلْكُ signifies absolute sovereignty and disposal.' },
      { num: '٢', ar: 'الَّذِي خَلَقَ الْمَوْتَ وَالْحَيَاةَ لِيَبْلُوَكُمْ أَيُّكُمْ أَحْسَنُ عَمَلًا ۚ وَهُوَ الْعَزِيزُ الْغَفُورُ', commentary: 'I’rab Note: أَيُّكُمْ introduces a suspended interrogative clause governed by لِيَبْلُوَكُمْ; "أَحْسَنُ عَمَلًا" means most sincere and compliant with Sunnah.' },
      { num: '٣', ar: 'الَّذِي خَلَقَ سَبْعَ سَمَاوَاتٍ طِبَاقًا ۖ مَّا تَرَىٰ فِي خَلْقِ الرَّحْمَٰنِ مِن تَفَاوُتٍ', commentary: 'Balagha & Syntax: طِبَاقًا (masdar/verbal noun functioning as adjective: مُطَابَقَة); مِن تَفَاوُتٍ carries emphatic negation.' },
    ],
  },
  {
    book: 'Al-Ajurrumiyyah & Hidayatun Nahw · Bab al-Kalam',
    passages: [
      { num: '١', ar: 'الْكَلَامُ هُوَ اللَّفْظُ الْمُرَكَّبُ الْمُفِيدُ بِالْوَضْعِ', commentary: 'Four necessary conditions of valid Kalam in Nahw: Lafz (uttered), Murakkab (compound), Mufid (complete meaning), bil-Wad‘ (Arabic convention).' },
      { num: '٢', ar: 'وَأَقْسَامُهُ ثَلَاثَةٌ: اسْمٌ وَفِعْلٌ وَحَرْفٌ جَاءَ لِمَعْنًى', commentary: 'Tripartite division of Arabic words: Noun (Ism), Verb (Fi‘l), and Meaningful Particle (Harf) — distinct from meaningless letters.' },
      { num: '٣', ar: 'فَالِاسْمُ يُعْرَفُ بِالْخَفْضِ وَالتَّنْوِينِ وَدُخُولِ الْأَلِفِ وَاللَّامِ', commentary: 'Diagnostic signs of an Ism: Jar/Khafd, Tanween, prefixing Al-, and acceptance of Huruf al-Jar.' },
    ],
  },
];

export const VirtualClassroom: React.FC = () => {
  const { classes, activeClassId, setActiveClassId, setPortal, classroomReturnPortal, setClassroomReturnPortal, currentUser, students, addToast } = useApp();
  const isAdminObserver = classroomReturnPortal === 'admin';
  const isStudentUser = currentUser?.role === 'student' && !isAdminObserver;
  const activeStudent = isStudentUser ? students.find((s) => s.id === currentUser.profileId) || students[0] : null;
  const studentAllowedClasses = activeStudent ? classes.filter((c) => activeStudent.courses.includes(c.courseId)) : classes;
  const cls =
    (isStudentUser
      ? studentAllowedClasses.find((c) => c.id === activeClassId) || studentAllowedClasses[0]
      : classes.find((c) => c.id === activeClassId) || classes[0]) || classes[0];
  const liveClasses = classes.filter((c) => c.status === 'Live');

  const LAYOUT_MODES = [
    'Normal Video',
    'Teacher Focus',
    'Gallery',
    'One-to-One',
    'Group',
    'Screen Sharing',
    'Whiteboard',
    'Kitab Reader',
    'PDF Presentation',
    'Slide Presentation',
    'Chat-Focused',
    'Participants-Focused',
    'Fullscreen',
  ];

  const [mode, setMode] = useState('Whiteboard');
  const [seconds, setSeconds] = useState(1425);
  const [recording, setRecording] = useState<'Recording' | 'Paused'>('Recording');
  const [micOn, setMicOn] = useState(!isAdminObserver);
  const [camOn, setCamOn] = useState(!isAdminObserver);
  const [handRaised, setHandRaised] = useState(false);
  const [roomLocked, setRoomLocked] = useState(false);
  const [studentDrawAllowed, setStudentDrawAllowed] = useState(true);
  const [screenShareOpen, setScreenShareOpen] = useState(false);
  const [activeShareSource, setActiveShareSource] = useState<string | null>(null);
  const [deviceModal, setDeviceModal] = useState(false);
  const [endConfirm, setEndConfirm] = useState(false);
  const [rightTab, setRightTab] = useState<'chat' | 'participants' | 'files'>('chat');
  const [mobileDrawer, setMobileDrawer] = useState(false);
  const [isFullscreenStage, setIsFullscreenStage] = useState(false);

  // Kitab & Classical Text Reader state
  const [kitabIdx, setKitabIdx] = useState(0);
  const [activePassage, setActivePassage] = useState(0);

  // Slides
  const [slideIdx, setSlideIdx] = useState(0);
  const SLIDES = [
    {
      title: 'Usul al-Tafsir: Methodology of Exegesis',
      arabic: 'تَفْسِيرُ الْقُرْآنِ بِالْقُرْآنِ وَبِالسُّنَّةِ وَأَقْوَالِ الصَّحَابَةِ',
      notes: 'Hierarchy of authoritative Tafsir sources: Quran by Quran, Sunnah, Companions, and Classical Arabic usage.',
    },
    {
      title: 'Nahw & I’rab: Nominal Clause (Al-Jumlah al-Ismiyyah)',
      arabic: 'الْمُبْتَدَأُ مَرْفُوعٌ  ·  وَالْخَبَرُ مُتِمُّ الْفَائِدَةِ',
      notes: 'Identifying Mubtada, Khabar, and Nawasikh (Kana, Inna) in classical seminary texts.',
    },
    {
      title: 'Usul al-Fiqh: Primary & Derived Proofs',
      arabic: 'الْكِتَابُ · السُّنَّةُ · الْإِجْمَاعُ · الْقِيَاسُ',
      notes: 'Examining Dalalat al-Alfaz (textual indications) and principles of Qiyas in legal reasoning.',
    },
  ];

  const [sharedFiles, setSharedFiles] = useState([
    { name: 'Usul_al_Fiqh_Source_Reader.pdf', size: '1.8 MB', type: 'PDF' },
    { name: 'Tafsir_Al_Jalalayn_Notes.docx', size: '420 KB', type: 'Word' },
    { name: 'Hidayatun_Nahw_Lecture_4.pptx', size: '3.2 MB', type: 'PPT' },
  ]);

  const [chatScope, setChatScope] = useState('Group');
  const [chatInput, setChatInput] = useState('');
  const [chatMsgs, setChatMsgs] = useState([
    { id: 1, sender: cls.teacher, role: 'Teacher', text: 'As-salamu alaykum everyone! Please open the Kitab Reader or Lecture Slide 1.', time: '22:45' },
    { id: 2, sender: cls.students[0] || 'Student', role: 'Student', text: 'Wa alaykum as-salam Shaykh! We have the text open.', time: '22:46' },
  ]);

  const [participants, setParticipants] = useState(() => [
    { id: 'p1', name: cls.teacher, role: 'Teacher', mic: true, cam: true, hand: false, speaking: true },
    ...cls.students.map((st, idx) => ({
      id: `ps-${idx}`,
      name: st,
      role: 'Student',
      mic: idx === 0,
      cam: true,
      hand: idx === 1,
      speaking: false,
    })),
    ...(isAdminObserver ? [{ id: 'padm', name: 'Super Admin (Monitor)', role: 'Admin Observer', mic: false, cam: false, hand: false, speaking: false }] : []),
  ]);

  // Reset participants & chat when Admin switches between live rooms
  useEffect(() => {
    setParticipants([
      { id: 'p1', name: cls.teacher, role: 'Teacher', mic: true, cam: true, hand: false, speaking: true },
      ...cls.students.map((st, idx) => ({
        id: `ps-${idx}`,
        name: st,
        role: 'Student',
        mic: idx === 0,
        cam: true,
        hand: idx === 1,
        speaking: false,
      })),
      ...(isAdminObserver ? [{ id: 'padm', name: 'Super Admin (Monitor)', role: 'Admin Observer', mic: false, cam: false, hand: false, speaking: false }] : []),
    ]);
    setChatMsgs([
      { id: 1, sender: cls.teacher, role: 'Teacher', text: `Welcome to ${cls.title}. Let's begin today's lecture.`, time: cls.time },
      { id: 2, sender: cls.students[0] || 'Student', role: 'Student', text: 'As-salamu alaykum! Ready to begin.', time: cls.time },
    ]);
  }, [cls.id, isAdminObserver]);

  // HTML5 Whiteboard
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [wbTool, setWbTool] = useState('pen');
  const [wbColor, setWbColor] = useState('#734E29');
  const [wbSize, setWbSize] = useState(3);
  const [wbPage, setWbPage] = useState(0);
  const [wbPages, setWbPages] = useState<(string | null)[]>([null, null]);
  const [wbZoom, setWbZoom] = useState(100);
  const [wbBg, setWbBg] = useState<'blank' | 'dots' | 'lined'>('dots');
  const [history, setHistory] = useState<ImageData[]>([]);
  const [redoStack, setRedoStack] = useState<ImageData[]>([]);
  const drawing = useRef(false);
  const startPos = useRef({ x: 0, y: 0 });
  const snapshot = useRef<ImageData | null>(null);

  useEffect(() => {
    const iv = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(iv);
  }, []);

  const formatTimer = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const saveCanvasSnap = () => {
    const c = canvasRef.current;
    if (!c) return null;
    return c.toDataURL();
  };

  const switchWbPage = (nextIdx: number) => {
    const snap = saveCanvasSnap();
    setWbPages((p) => p.map((item, i) => (i === wbPage ? snap : item)));
    setWbPage(nextIdx);
    setTimeout(() => {
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, c.width, c.height);
      if (wbPages[nextIdx]) {
        const img = new Image();
        img.onload = () => ctx.drawImage(img, 0, 0);
        img.src = wbPages[nextIdx]!;
      }
    }, 20);
  };

  const getCoords = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const rect = c.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    return { x: ((clientX - rect.left) / rect.width) * c.width, y: ((clientY - rect.top) / rect.height) * c.height };
  };

  const onDown = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const pos = getCoords(e);
    if (wbTool === 'text') {
      const txt = window.prompt('Enter whiteboard annotation text (Arabic / English):');
      if (txt) {
        setHistory((h) => [...h, ctx.getImageData(0, 0, c.width, c.height)]);
        ctx.fillStyle = wbColor;
        ctx.font = 'bold 22px "Plus Jakarta Sans", Arial';
        ctx.fillText(txt, pos.x, pos.y);
      }
      return;
    }
    drawing.current = true;
    startPos.current = pos;
    snapshot.current = ctx.getImageData(0, 0, c.width, c.height);
    setHistory((h) => [...h.slice(-15), snapshot.current!]);
    setRedoStack([]);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };

  const onMove = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const pos = getCoords(e);
    if (['pen', 'pencil', 'highlighter', 'eraser'].includes(wbTool)) {
      ctx.strokeStyle = wbTool === 'eraser' ? '#FFFFFF' : wbColor;
      ctx.globalAlpha = wbTool === 'highlighter' ? 0.35 : 1;
      ctx.lineWidth = wbTool === 'eraser' ? wbSize * 4 : wbTool === 'highlighter' ? wbSize * 5 : wbTool === 'pencil' ? 1.5 : wbSize;
      ctx.lineCap = 'round';
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (snapshot.current) {
      ctx.putImageData(snapshot.current, 0, 0);
      ctx.strokeStyle = wbColor;
      ctx.fillStyle = wbColor;
      ctx.lineWidth = wbSize;
      ctx.beginPath();
      if (wbTool === 'rect') ctx.strokeRect(startPos.current.x, startPos.current.y, pos.x - startPos.current.x, pos.y - startPos.current.y);
      if (wbTool === 'circle') {
        const r = Math.hypot(pos.x - startPos.current.x, pos.y - startPos.current.y);
        ctx.arc(startPos.current.x, startPos.current.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (wbTool === 'line' || wbTool === 'arrow') {
        ctx.moveTo(startPos.current.x, startPos.current.y);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
        if (wbTool === 'arrow') {
          const angle = Math.atan2(pos.y - startPos.current.y, pos.x - startPos.current.x);
          const headLen = 12;
          ctx.beginPath();
          ctx.moveTo(pos.x, pos.y);
          ctx.lineTo(pos.x - headLen * Math.cos(angle - Math.PI / 6), pos.y - headLen * Math.sin(angle - Math.PI / 6));
          ctx.lineTo(pos.x - headLen * Math.cos(angle + Math.PI / 6), pos.y - headLen * Math.sin(angle + Math.PI / 6));
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  };

  const onUp = () => {
    drawing.current = false;
  };

  const handleUndo = () => {
    if (!history.length || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    setRedoStack((r) => [...r, ctx.getImageData(0, 0, canvasRef.current!.width, canvasRef.current!.height)]);
    ctx.putImageData(history[history.length - 1], 0, 0);
    setHistory((h) => h.slice(0, -1));
  };

  const handleRedo = () => {
    if (!redoStack.length || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    setHistory((h) => [...h, ctx.getImageData(0, 0, canvasRef.current!.width, canvasRef.current!.height)]);
    ctx.putImageData(redoStack[redoStack.length - 1], 0, 0);
    setRedoStack((r) => r.slice(0, -1));
  };

  const exitClassroom = () => {
    const dest = classroomReturnPortal || 'student';
    setClassroomReturnPortal('student');
    setPortal(dest);
  };

  const isStageWhiteboard = mode === 'Whiteboard';
  const isStageKitab = mode === 'Kitab Reader';
  const isStageSlides = mode === 'Slide Presentation' || mode === 'PDF Presentation';
  const isStageScreen = mode === 'Screen Sharing' || !!activeShareSource;

  const wbTools: { key: string; label: string; icon: React.ReactNode }[] = [
    { key: 'select', label: 'Select', icon: <MousePointer2 className="w-3.5 h-3.5" /> },
    { key: 'pen', label: 'Pen', icon: <Pen className="w-3.5 h-3.5" /> },
    { key: 'pencil', label: 'Pencil', icon: <Pencil className="w-3.5 h-3.5" /> },
    { key: 'highlighter', label: 'Highlight', icon: <Highlighter className="w-3.5 h-3.5" /> },
    { key: 'eraser', label: 'Eraser', icon: <Eraser className="w-3.5 h-3.5" /> },
    { key: 'text', label: 'Text', icon: <Type className="w-3.5 h-3.5" /> },
    { key: 'line', label: 'Line', icon: <Slash className="w-3.5 h-3.5" /> },
    { key: 'arrow', label: 'Arrow', icon: <ArrowUpRight className="w-3.5 h-3.5" /> },
    { key: 'rect', label: 'Rect', icon: <Square className="w-3.5 h-3.5" /> },
    { key: 'circle', label: 'Circle', icon: <Circle className="w-3.5 h-3.5" /> },
  ];

  if (isStudentUser && studentAllowedClasses.length === 0) {
    return (
      <div className="h-screen flex items-center justify-center bg-brand-deep text-white p-6">
        <div className="max-w-md w-full bg-brand-stage border border-stone-800 rounded-3xl p-6 text-center space-y-4">
          <Lock className="w-10 h-10 text-brand-glow mx-auto" />
          <h2 className="text-xl font-extrabold">No Enrolled Classroom Unlocked</h2>
          <p className="text-xs text-stone-300">
            You can only join classrooms for courses you have selected. Choose your course in the Student Portal first.
          </p>
          <Btn variant="gold" onClick={exitClassroom} className="w-full">
            Return to Student Portal
          </Btn>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-brand-deep text-white overflow-hidden">
      {/* Admin Live Observation Banner */}
      {isAdminObserver && (
        <div className="bg-gradient-to-r from-brand-800 via-brand-700 to-brand-900 border-b border-brand-400/40 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex items-center gap-2 font-semibold">
            <Eye className="w-4 h-4 text-brand-glow" />
            <span>
              Super Admin Live Supervision: Inspecting <strong>{cls.teacher}</strong> ({cls.title})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={cls.id}
              onChange={(e) => setActiveClassId(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-brand-950 border border-brand-400/50 text-brand-glow font-bold outline-none"
            >
              {liveClasses.map((lc) => (
                <option key={lc.id} value={lc.id}>
                  Switch Live Room: {lc.teacher} — {lc.course}
                </option>
              ))}
            </select>
            <Btn size="sm" variant="gold" onClick={exitClassroom}>
              Return to Admin Panel
            </Btn>
          </div>
        </div>
      )}

      {/* Top Studio Telemetry Header */}
      <header className="h-14 px-3 md:px-5 bg-brand-stage border-b border-stone-800/90 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Logo compact dark />
          <div className="min-w-0">
            <div className="text-xs md:text-sm font-bold truncate flex items-center gap-2">
              <span className="truncate">{cls.title}</span>
              <span className="hidden xl:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-brand-900 text-brand-glow text-[10px] font-semibold">
                {cls.type}
              </span>
            </div>
            <div className="text-[11px] text-stone-400 truncate">
              {cls.course} · {cls.teacher}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-end">
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-900 border border-stone-800 text-xs font-mono tabular-nums">
            <span className={`w-2 h-2 rounded-full ${recording === 'Recording' ? 'bg-rose-500 animate-pulse' : 'bg-amber-400'}`}></span>
            <span>{recording}</span> · <span>{formatTimer(seconds)}</span>
          </div>
          <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-brand-950 border border-brand-700/60 text-brand-glow text-[11px] font-semibold">
            <Wifi className="w-3.5 h-3.5" />
            HD · 18ms
          </span>
          <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-900 border border-stone-800 text-[11px] tabular-nums">
            <Users className="w-3.5 h-3.5 text-brand-400" />
            {participants.length}
          </span>

          {/* Stage Quick Switcher + 13 Layout Modes */}
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-brand-700 text-white text-xs font-bold border border-brand-400/50 outline-none"
          >
            {LAYOUT_MODES.map((m) => (
              <option key={m} value={m}>
                Layout: {m}
              </option>
            ))}
          </select>

          <button
            onClick={() => setIsFullscreenStage(!isFullscreenStage)}
            title="Expand Stage"
            className="hidden md:inline-flex p-1.5 rounded-lg bg-stone-900 border border-stone-800 hover:bg-stone-800 text-stone-300"
          >
            {isFullscreenStage ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button onClick={() => setMobileDrawer(!mobileDrawer)} className="lg:hidden px-2.5 py-1.5 rounded-lg bg-stone-800 text-xs font-bold">
            Studio Rail
          </button>
          <button onClick={exitClassroom} className="px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-semibold">
            Exit
          </button>
        </div>
      </header>

      {/* Main Studio Area */}
      <div className="flex-1 flex overflow-hidden relative">
        <div className="flex-1 flex flex-col p-3 gap-3 overflow-hidden">
          {/* Modern Participant Video Ribbon */}
          {!isFullscreenStage && (
            <div
              className={`grid gap-2.5 shrink-0 ${
                mode === 'Gallery'
                  ? 'grid-cols-2 flex-1'
                  : mode === 'One-to-One'
                  ? 'grid-cols-2 h-44'
                  : mode === 'Teacher Focus'
                  ? 'grid-cols-1 h-52'
                  : 'grid-cols-2 sm:grid-cols-4 h-28'
              }`}
            >
              {(mode === 'Teacher Focus' ? participants.slice(0, 1) : mode === 'One-to-One' ? participants.slice(0, 2) : participants).map((p, idx) => (
                <div
                  key={p.id}
                  className={`relative rounded-2xl bg-gradient-to-br ${
                    idx === 0
                      ? 'from-brand-900 via-brand-stage to-brand-deep border-2 border-brand-400 shadow-lg shadow-brand-400/10'
                      : 'from-stone-900 to-brand-deep border border-stone-800'
                  } flex flex-col items-center justify-center p-2 overflow-hidden`}
                >
                  <div
                    className={`w-10 h-10 md:w-12 md:h-12 rounded-full ${
                      idx === 0 ? 'bg-brand-700 border-2 border-brand-glow' : 'bg-stone-800 border border-stone-700'
                    } flex items-center justify-center font-bold text-sm`}
                  >
                    {p.name
                      .split(' ')
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join('')}
                  </div>
                  <div className="text-[11px] font-bold mt-1.5 truncate max-w-full px-2">{p.name}</div>
                  <div className="absolute top-2 start-2 flex gap-1 items-center">
                    <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-black/60 text-brand-glow font-semibold">{p.role}</span>
                    {p.hand && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-amber-500 text-black font-bold">
                        <Hand className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-2 end-2 inline-flex items-center gap-1.5 bg-black/60 px-2 py-1 rounded-md">
                    {p.mic ? <Mic className="w-3 h-3 text-brand-300" /> : <MicOff className="w-3 h-3 text-rose-400" />}
                    {p.cam ? <Video className="w-3 h-3 text-brand-300" /> : <VideoOff className="w-3 h-3 text-rose-400" />}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Central Interactive Stage */}
          {mode !== 'Gallery' && (
            <div className="flex-1 bg-white text-stone-900 rounded-2xl border border-stone-800 overflow-hidden flex flex-col shadow-2xl">
              {/* Clean Single-Line Stage Context Header (No Duplicate Mode Buttons) */}
              <div className="px-3.5 py-2 bg-brand-stage text-stone-300 border-b border-stone-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-brand-glow">{mode}</span>
                <span className="text-stone-400 truncate">Session Topic: {cls.liveActivity || cls.title}</span>
              </div>

              {/* 1. WHITEBOARD STAGE */}
              {isStageWhiteboard && (
                <>
                  <div className="px-3 py-2 bg-brand-50 border-b border-brand-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1">
                      {wbTools.map((tl) => (
                        <button
                          key={tl.key}
                          onClick={() => setWbTool(tl.key)}
                          title={tl.label}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg font-semibold transition ${
                            wbTool === tl.key ? 'bg-brand-700 text-white' : 'bg-white border border-stone-200 hover:bg-stone-100'
                          }`}
                        >
                          {tl.icon}
                          <span className="hidden xl:inline">{tl.label}</span>
                        </button>
                      ))}
                      <input
                        type="color"
                        value={wbColor}
                        onChange={(e) => setWbColor(e.target.value)}
                        className="w-7 h-7 rounded cursor-pointer border border-stone-300"
                        title="Color Picker"
                      />
                      <input
                        type="range"
                        min="1"
                        max="12"
                        value={wbSize}
                        onChange={(e) => setWbSize(Number(e.target.value))}
                        className="w-16 accent-brand-700"
                        title="Brush Size"
                      />
                      <button
                        onClick={() => setWbBg((b) => (b === 'dots' ? 'lined' : b === 'lined' ? 'blank' : 'dots'))}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-stone-200 font-semibold"
                        title="Switch Board Paper Pattern"
                      >
                        <Grid3X3 className="w-3.5 h-3.5 text-brand-700" />
                        <span className="capitalize">{wbBg}</span>
                      </button>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={handleUndo} className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-stone-200">
                        <Undo2 className="w-3.5 h-3.5" />
                        Undo
                      </button>
                      <button onClick={handleRedo} className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-stone-200">
                        <Redo2 className="w-3.5 h-3.5" />
                        Redo
                      </button>
                      <button
                        onClick={() => {
                          const ctx = canvasRef.current?.getContext('2d');
                          ctx?.clearRect(0, 0, 1200, 700);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-50 text-rose-700 border border-rose-200"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Clear
                      </button>
                      <button
                        onClick={() => wbPage > 0 && switchWbPage(wbPage - 1)}
                        aria-label="Previous board page"
                        className="p-1.5 rounded bg-white border border-stone-200"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono px-1 tabular-nums">
                        Pg {wbPage + 1}/{wbPages.length}
                      </span>
                      <button
                        onClick={() => wbPage < wbPages.length - 1 && switchWbPage(wbPage + 1)}
                        aria-label="Next board page"
                        className="p-1.5 rounded bg-white border border-stone-200"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          setWbPages((p) => [...p, null]);
                          addToast('Whiteboard page added');
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-brand-700 text-white"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Page
                      </button>
                      <button onClick={() => setWbZoom((z) => (z === 100 ? 120 : 100))} className="px-2 py-1 rounded bg-white border border-stone-200 tabular-nums">
                        {wbZoom}%
                      </button>
                      <button
                        onClick={() => addToast('Whiteboard exported as PDF/PNG (Demo)')}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-stone-900 text-white"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export PDF
                      </button>
                    </div>
                  </div>
                  <div
                    className="flex-1 relative overflow-auto bg-white"
                    style={
                      wbBg === 'dots'
                        ? { backgroundImage: 'radial-gradient(#D6D3D1 1px, transparent 1px)', backgroundSize: '18px 18px' }
                        : wbBg === 'lined'
                        ? { backgroundImage: 'linear-gradient(transparent 31px, #EFE3D3 32px)', backgroundSize: '100% 32px' }
                        : undefined
                    }
                  >
                    <canvas
                      ref={canvasRef}
                      width={1100}
                      height={540}
                      onMouseDown={onDown}
                      onMouseMove={onMove}
                      onMouseUp={onUp}
                      onTouchStart={onDown}
                      onTouchMove={onMove}
                      onTouchEnd={onUp}
                      style={{ transform: `scale(${wbZoom / 100})`, transformOrigin: 'top left' }}
                      className="w-full h-full cursor-crosshair touch-none"
                    />
                    <div className="absolute bottom-2 start-3 text-[11px] text-stone-400 pointer-events-none">
                      Interactive Collaborative Whiteboard · Student Draw: {studentDrawAllowed ? 'Enabled' : 'Teacher Only'}
                    </div>
                  </div>
                </>
              )}

              {/* 2. BUILT-IN KITAB & CLASSICAL TEXT READER STAGE */}
              {isStageKitab && (
                <div className="flex-1 flex flex-col bg-brand-50 text-stone-900 p-6 overflow-y-auto justify-between">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="camel">{KITAB_TEXTS[kitabIdx].book}</Badge>
                      <span className="text-xs text-stone-500">Select a passage to view commentary & I’rab</span>
                    </div>
                    <div className="flex gap-1.5">
                      {KITAB_TEXTS.map((p, idx) => (
                        <Btn key={p.book} size="sm" variant={kitabIdx === idx ? 'primary' : 'outline'} onClick={() => { setKitabIdx(idx); setActivePassage(0); }}>
                          {p.book.split(' · ')[0]}
                        </Btn>
                      ))}
                    </div>
                  </div>

                  <div className="my-4 space-y-3 max-w-3xl mx-auto w-full">
                    {KITAB_TEXTS[kitabIdx].passages.map((ay, idx) => (
                      <div
                        key={ay.num}
                        onClick={() => setActivePassage(idx)}
                        className={`p-4 rounded-2xl border cursor-pointer transition ${
                          activePassage === idx
                            ? 'bg-white border-brand-600 shadow-md'
                            : 'bg-white/60 border-brand-200 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <span className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 text-xs font-bold flex items-center justify-center shrink-0">
                            {ay.num}
                          </span>
                          <p dir="rtl" className="font-arabic text-2xl md:text-3xl leading-loose text-end flex-1 text-stone-900">
                            {ay.ar}
                          </p>
                        </div>
                        {activePassage === idx && (
                          <div className="mt-2 pt-2 border-t border-brand-200 text-xs font-semibold text-brand-700 flex items-center gap-2">
                            <Award className="w-4 h-4 shrink-0" />
                            <span>Scholar Commentary: {ay.commentary}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-center gap-2 text-xs">
                    <Btn size="sm" variant="outline" onClick={() => setMode('Whiteboard')}>
                      Diagram I’rab on Whiteboard
                    </Btn>
                    <Btn size="sm" onClick={() => addToast('Kitab passage marker synced for all students')}>
                      Sync Kitab Marker
                    </Btn>
                  </div>
                </div>
              )}

              {/* 3. SLIDES / PDF PRESENTATION STAGE */}
              {isStageSlides && (
                <div className="flex-1 flex flex-col bg-brand-stage text-white p-6 justify-between">
                  <div className="flex justify-between items-center text-xs">
                    <Badge variant="gold">
                      {mode} · Slide {slideIdx + 1} of {SLIDES.length}
                    </Badge>
                    <Btn size="sm" variant="outline" className="!text-white !border-stone-700" onClick={() => addToast('Presentation uploaded (Demo)')}>
                      Upload PDF / PPTX
                    </Btn>
                  </div>
                  <div className="my-auto text-center space-y-4 max-w-2xl mx-auto">
                    <h2 className="text-2xl font-extrabold text-brand-glow">{SLIDES[slideIdx].title}</h2>
                    <div className="font-arabic text-3xl md:text-4xl p-6 rounded-2xl bg-white/5 border border-brand-400/30">
                      {SLIDES[slideIdx].arabic}
                    </div>
                    <p className="text-sm text-stone-300">{SLIDES[slideIdx].notes}</p>
                  </div>
                  <div className="flex justify-center gap-3">
                    <Btn size="sm" variant="outline" className="!text-white !border-stone-700" disabled={slideIdx === 0} onClick={() => setSlideIdx((i) => i - 1)}>
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Previous Slide
                    </Btn>
                    <Btn size="sm" variant="gold" disabled={slideIdx === SLIDES.length - 1} onClick={() => setSlideIdx((i) => i + 1)}>
                      Next Slide
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Btn>
                  </div>
                </div>
              )}

              {/* 4. SCREEN SHARING OR DEFAULT VIDEO STAGE */}
              {!isStageWhiteboard && !isStageSlides && !isStageKitab && (
                <div className="flex-1 bg-brand-stage text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-brand-900 flex items-center justify-center border border-brand-400/40">
                    {isStageScreen ? <Monitor className="w-8 h-8 text-brand-glow" /> : <BookOpen className="w-8 h-8 text-brand-glow" />}
                  </div>
                  <h3 className="text-xl font-bold">{isStageScreen ? `Sharing: ${activeShareSource || 'Entire Screen Preview'}` : `${mode} Active`}</h3>
                  <p className="text-xs text-stone-400 max-w-md">
                    Switch seamlessly between <strong>Whiteboard</strong>, <strong>Kitab Reader</strong>, <strong>Slide Presentation</strong>, or{' '}
                    <strong>Screen Sharing</strong> anytime.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <Btn size="sm" variant="gold" onClick={() => setMode('Whiteboard')}>
                      Open Whiteboard
                    </Btn>
                    <Btn size="sm" variant="outline" className="!text-white !border-stone-700" onClick={() => setMode('Kitab Reader')}>
                      Open Kitab Reader
                    </Btn>
                    <Btn size="sm" variant="outline" className="!text-white !border-stone-700" onClick={() => setMode('Slide Presentation')}>
                      Open Slides
                    </Btn>
                    {activeShareSource && (
                      <Btn
                        size="sm"
                        variant="danger"
                        onClick={() => {
                          setActiveShareSource(null);
                          setMode('Normal Video');
                        }}
                      >
                        Stop Sharing
                      </Btn>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Studio Sidebar (Chat / Users / Files) */}
        <aside
          className={`${
            mobileDrawer ? 'fixed inset-y-14 end-0 z-40 flex' : 'hidden'
          } lg:flex w-80 bg-brand-stage border-s border-stone-800 flex-col shrink-0`}
        >
          <div className="flex border-b border-stone-800 text-[11px] font-bold">
            {(
              [
                ['chat', 'Chat', <MessageSquare key="c" className="w-3.5 h-3.5" />],
                ['participants', 'Users', <Users key="u" className="w-3.5 h-3.5" />],
                ['files', 'Files', <FolderOpen key="f" className="w-3.5 h-3.5" />],
              ] as const
            ).map(([k, l, ic]) => (
              <button
                key={k}
                onClick={() => setRightTab(k)}
                className={`flex-1 py-3 inline-flex items-center justify-center gap-1 transition ${
                  rightTab === k ? 'text-brand-glow border-b-2 border-brand-400 bg-brand-950/40' : 'text-stone-400 hover:text-white'
                }`}
              >
                {ic}
                <span>{l}</span>
              </button>
            ))}
          </div>

          {rightTab === 'chat' && (
            <div className="flex-1 flex flex-col p-3 overflow-hidden">
              <div className="flex gap-1 mb-2 text-[11px]">
                {['Group', 'Private (Teacher)'].map((sc) => (
                  <button
                    key={sc}
                    onClick={() => setChatScope(sc)}
                    className={`flex-1 py-1 rounded-lg font-semibold ${chatScope === sc ? 'bg-brand-700 text-white' : 'bg-stone-900 text-stone-400'}`}
                  >
                    {sc}
                  </button>
                ))}
              </div>
              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {chatMsgs.map((m) => (
                  <div key={m.id} className="p-2.5 rounded-xl bg-stone-900/90 border border-stone-800 text-xs space-y-1">
                    <div className="flex justify-between text-[10px]">
                      <span className="font-bold text-brand-glow">{m.sender}</span>
                      <span className="text-stone-400 tabular-nums">{m.time}</span>
                    </div>
                    <p className="text-stone-200">{m.text}</p>
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!chatInput.trim()) return;
                  setChatMsgs((p) => [
                    ...p,
                    { id: Date.now(), sender: isAdminObserver ? 'Super Admin' : 'You', role: 'Participant', text: `[${chatScope}] ${chatInput}`, time: 'Now' },
                  ]);
                  setChatInput('');
                }}
                className="pt-2 flex gap-1.5"
              >
                <button
                  type="button"
                  onClick={() => setChatInput((v) => v + ' جزاك الله خيراً')}
                  className="px-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-brand-glow"
                  title="Insert Dua Greeting"
                >
                  <MessageSquareHeart className="w-4 h-4" />
                </button>
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Message..."
                  className="flex-1 px-2.5 py-2 rounded-lg bg-stone-900 border border-stone-800 text-xs outline-none"
                />
                <Btn size="sm" type="submit">
                  <Send className="w-3.5 h-3.5" />
                </Btn>
              </form>
            </div>
          )}

          {rightTab === 'participants' && (
            <div className="flex-1 p-3 space-y-3 overflow-y-auto text-xs">
              <div className="grid grid-cols-2 gap-1.5">
                <Btn
                  size="sm"
                  variant="outline"
                  className="!text-white !border-stone-700"
                  onClick={() => {
                    setParticipants((p) => p.map((x) => (x.role === 'Teacher' ? x : { ...x, mic: false })));
                    addToast('All students muted');
                  }}
                >
                  Mute All
                </Btn>
                <Btn
                  size="sm"
                  variant={roomLocked ? 'danger' : 'outline'}
                  className={!roomLocked ? '!text-white !border-stone-700' : ''}
                  onClick={() => setRoomLocked(!roomLocked)}
                >
                  {roomLocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  {roomLocked ? 'Unlock Room' : 'Lock Room'}
                </Btn>
              </div>
              {participants.map((p) => (
                <div key={p.id} className="p-2.5 rounded-xl bg-stone-900 border border-stone-800 flex items-center justify-between">
                  <div>
                    <div className="font-bold flex items-center gap-1.5">
                      <span>{p.name}</span>
                      {p.hand && <Hand className="w-3.5 h-3.5 text-amber-400" />}
                    </div>
                    <div className="text-[10px] text-stone-400">{p.role}</div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setParticipants((prev) => prev.map((x) => (x.id === p.id ? { ...x, mic: !x.mic } : x)))}
                      className="p-1.5 rounded bg-stone-800 hover:bg-stone-700"
                    >
                      {p.mic ? <Mic className="w-3.5 h-3.5 text-brand-300" /> : <MicOff className="w-3.5 h-3.5 text-rose-400" />}
                    </button>
                    <button
                      onClick={() => setParticipants((prev) => prev.map((x) => (x.id === p.id ? { ...x, cam: !x.cam } : x)))}
                      className="p-1.5 rounded bg-stone-800 hover:bg-stone-700"
                    >
                      {p.cam ? <Video className="w-3.5 h-3.5 text-brand-300" /> : <VideoOff className="w-3.5 h-3.5 text-rose-400" />}
                    </button>
                  </div>
                </div>
              ))}
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-stone-900 border border-stone-800">
                <span>Allow Student Whiteboard</span>
                <input type="checkbox" checked={studentDrawAllowed} onChange={() => setStudentDrawAllowed(!studentDrawAllowed)} className="accent-brand-400" />
              </label>
            </div>
          )}

          {rightTab === 'files' && (
            <div className="flex-1 p-3 space-y-3 overflow-y-auto text-xs">
              <Btn
                size="sm"
                className="w-full"
                onClick={() => {
                  setSharedFiles((f) => [...f, { name: `Handout_${f.length + 1}.pdf`, size: '640 KB', type: 'PDF' }]);
                  addToast('File shared with classroom (Demo)');
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                Upload Document / PDF
              </Btn>
              {sharedFiles.map((f) => (
                <div key={f.name} className="p-2.5 rounded-xl bg-stone-900 border border-stone-800 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-brand-400 shrink-0" />
                    <div>
                      <div className="font-bold">{f.name}</div>
                      <div className="text-[10px] text-stone-400">
                        {f.type} · {f.size}
                      </div>
                    </div>
                  </div>
                  <button onClick={() => addToast(`Previewing ${f.name}`)} className="text-brand-glow font-bold">
                    Open
                  </button>
                </div>
              ))}
            </div>
          )}

        </aside>
      </div>

      {/* Bottom Floating Studio Control Dock */}
      <footer className="h-16 px-3 bg-brand-stage border-t border-stone-800 flex items-center justify-between gap-2 overflow-x-auto shrink-0">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setMicOn(!micOn)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap ${
              micOn ? 'bg-stone-800 hover:bg-stone-700' : 'bg-rose-600'
            }`}
          >
            {micOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
            <span>{micOn ? 'Mute' : 'Unmute'}</span>
          </button>
          <button
            onClick={() => setCamOn(!camOn)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap ${
              camOn ? 'bg-stone-800 hover:bg-stone-700' : 'bg-rose-600'
            }`}
          >
            {camOn ? <Video className="w-3.5 h-3.5" /> : <VideoOff className="w-3.5 h-3.5" />}
            <span>{camOn ? 'Video' : 'Cam Off'}</span>
          </button>
          <button
            onClick={() => setDeviceModal(true)}
            aria-label="Audio and Video Settings"
            className="p-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setMode('Whiteboard')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap ${
              mode === 'Whiteboard' ? 'bg-brand-700 text-white' : 'bg-stone-800 hover:bg-stone-700'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>Whiteboard</span>
          </button>
          <button
            onClick={() => setMode('Kitab Reader')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap ${
              mode === 'Kitab Reader' ? 'bg-brand-700 text-white' : 'bg-stone-800 hover:bg-stone-700'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Kitab Reader</span>
          </button>
          <button
            onClick={() => setMode('Slide Presentation')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap ${
              isStageSlides ? 'bg-brand-700 text-white' : 'bg-stone-800 hover:bg-stone-700'
            }`}
          >
            <Presentation className="w-3.5 h-3.5" />
            <span>Slides / PDF</span>
          </button>
          <button
            onClick={() => setScreenShareOpen(true)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap ${
              isStageScreen ? 'bg-brand-700 text-white' : 'bg-stone-800 hover:bg-stone-700'
            }`}
          >
            <MonitorUp className="w-3.5 h-3.5" />
            <span>Share Screen</span>
          </button>
          <button
            onClick={() => {
              setHandRaised(!handRaised);
              addToast(handRaised ? 'Hand lowered' : 'Hand raised');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap ${
              handRaised ? 'bg-brand-400 text-brand-950' : 'bg-stone-800 hover:bg-stone-700'
            }`}
          >
            <Hand className="w-3.5 h-3.5" />
            <span>Raise Hand</span>
          </button>
          <button
            onClick={() => setRecording((r) => (r === 'Recording' ? 'Paused' : 'Recording'))}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-bold whitespace-nowrap"
          >
            <CircleDot className={`w-3.5 h-3.5 ${recording === 'Recording' ? 'text-rose-500' : 'text-amber-400'}`} />
            <span>{recording === 'Recording' ? 'Pause Rec' : 'Resume Rec'}</span>
          </button>
        </div>

        <Btn size="sm" variant="danger" onClick={() => setEndConfirm(true)}>
          End / Leave
        </Btn>
      </footer>

      <Modal open={screenShareOpen} onClose={() => setScreenShareOpen(false)} title="Select Screen Sharing Source (Preview)">
        <div className="grid grid-cols-3 gap-3 text-xs text-center">
          {['Entire Screen', 'Application Window', 'Browser Tab'].map((src) => (
            <button
              key={src}
              onClick={() => {
                setActiveShareSource(src);
                setMode('Screen Sharing');
                setScreenShareOpen(false);
                addToast(`Screen sharing preview: ${src}`);
              }}
              className="p-4 rounded-xl border border-stone-200 dark:border-stone-700 hover:border-brand-600 font-bold space-y-2 flex flex-col items-center"
            >
              <Monitor className="w-7 h-7 text-brand-700 dark:text-brand-300" />
              <div>{src}</div>
            </button>
          ))}
        </div>
      </Modal>

      <Modal open={deviceModal} onClose={() => setDeviceModal(false)} title="Audio & Video Studio Settings">
        <div className="space-y-4 text-xs">
          <div>
            <label className="font-bold">Microphone</label>
            <select className="w-full mt-1 p-2 rounded-lg border dark:bg-stone-800 dark:border-stone-700">
              <option>Studio USB Mic (Default)</option>
              <option>MacBook Array Mic</option>
            </select>
          </div>
          <div>
            <label className="font-bold">Camera</label>
            <select className="w-full mt-1 p-2 rounded-lg border dark:bg-stone-800 dark:border-stone-700">
              <option>FaceTime HD Camera (1080p)</option>
            </select>
          </div>
          <div>
            <label className="font-bold">Speaker</label>
            <select className="w-full mt-1 p-2 rounded-lg border dark:bg-stone-800 dark:border-stone-700">
              <option>Headphones (Acoustic Echo Cancel)</option>
            </select>
          </div>
          <Btn className="w-full" onClick={() => setDeviceModal(false)}>
            Apply Settings
          </Btn>
        </div>
      </Modal>

      <Modal open={endConfirm} onClose={() => setEndConfirm(false)} title="Leave or End Live Class?">
        <div className="space-y-4 text-xs">
          <p>Choose whether to return to your portal or end this session for all participants.</p>
          <div className="flex gap-2 justify-end">
            <Btn variant="outline" onClick={() => setEndConfirm(false)}>
              Stay in Class
            </Btn>
            <Btn
              variant="secondary"
              onClick={() => {
                setEndConfirm(false);
                exitClassroom();
              }}
            >
              {isAdminObserver ? 'Return to Admin Panel' : 'Leave Class'}
            </Btn>
            <Btn
              variant="danger"
              onClick={() => {
                setEndConfirm(false);
                setPortal('teacher');
                addToast('Class ended for all participants (Demo)');
              }}
            >
              End for Everyone
            </Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
};
