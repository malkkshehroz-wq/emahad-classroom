import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  BookOpenText,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  Eraser,
  ExternalLink,
  Eye,
  FileText,
  FolderOpen,
  Grid3X3,
  Hand,
  Headphones,
  Highlighter,
  Image as ImageIcon,
  Lock,
  Maximize2,
  MessageSquare,
  MessageSquareHeart,
  Mic,
  MicOff,
  Minimize2,
  Minus,
  Monitor,
  MonitorUp,
  MousePointer2,
  PanelLeft,
  PanelRight,
  PenTool,
  Pencil,
  PhoneOff,
  Plus,
  Presentation,
  Redo2,
  Send,
  SlidersHorizontal,
  Square,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Upload,
  Users,
  Video,
  VideoOff,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { auth, isFirebaseAdminUser, isFirebaseMemberAuthenticated } from '../lib/firebase';
import {
  ClassroomUploadedItem,
  prepareClassroomFiles,
  renderClassroomItemForSync,
} from '../lib/classroomMaterials';
import {
  SharedClassroomMaterialDoc,
  deleteSharedMaterialFromFirestore,
  saveSharedMaterialToFirestore,
  saveWhiteboardPageToFirestore,
  sendClassMessageToFirestore,
  subscribeClassMessages,
  subscribeSharedMaterials,
  subscribeWhiteboardPages,
  updateRoomParticipantModeration,
} from '../lib/firebaseClassroomSync';
import { useWebRTCRoom } from '../lib/useWebRTCRoom';
import { Btn, Logo, Modal } from './UI';

const RemoteAudioPlayer: React.FC<{
  stream: MediaStream;
  unlockSignal: number;
  onAutoplayBlocked: () => void;
}> = ({ stream, unlockSignal, onAutoplayBlocked }) => {
  const ref = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }
    el.muted = false;
    el.volume = 1;
    if (stream.getAudioTracks().length > 0) {
      void el.play().catch((err) => {
        if (err && typeof err === 'object' && 'name' in err && err.name === 'NotAllowedError') {
          onAutoplayBlocked();
        }
      });
    }
  }, [stream, unlockSignal, onAutoplayBlocked]);
  return <audio ref={ref} autoPlay playsInline className="sr-only" />;
};

const StreamVideoTile: React.FC<{
  stream: MediaStream;
  muted?: boolean;
  className?: string;
}> = ({ stream, muted = false, className = 'absolute inset-0 w-full h-full object-cover' }) => {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }
    void el.play().catch(() => undefined);
  }, [stream]);
  return <video ref={ref} autoPlay muted={muted} playsInline className={className} />;
};

export const VirtualClassroom: React.FC = () => {
  const {
    classes,
    activeClassId,
    setActiveClassId,
    classroomReturnPortal,
    currentUser,
    students,
    teachers,
    startLiveClassSession,
    leaveLiveClassSession,
    endLiveClassSession,
    updateClassroomControls,
    addToast,
  } = useApp();

  const fbUid = auth.currentUser?.uid || null;
  const isAdminObserver = classroomReturnPortal === 'admin';
  const isStudentUser = !isAdminObserver && (classroomReturnPortal === 'student' || currentUser?.role === 'student');
  const activeStudent = isStudentUser
    ? students.find((s) => s.id === currentUser?.profileId || (fbUid && s.firebaseUid === fbUid)) ||
      (!currentUser ? students[0] : null)
    : null;
  const studentAllowedClasses = activeStudent
    ? classes.filter((c) => activeStudent.courses.includes(c.courseId))
    : isStudentUser
    ? []
    : classes;
  const cls =
    (isStudentUser
      ? studentAllowedClasses.find((c) => c.id === activeClassId) || studentAllowedClasses[0]
      : classes.find((c) => c.id === activeClassId) || classes[0]) || classes[0];
  const liveClasses = classes.filter((c) => c.status === 'Live');
  const classId = cls?.id || '';

  const LAYOUT_MODES = [
    'Whiteboard',
    'Kitab Reader',
    'Slide Presentation',
    'Screen Sharing',
    'Gallery',
    'Teacher Focus',
    'One-to-One',
    'PDF Presentation',
  ];

  const [mode, setMode] = useState(() => cls?.stageMode || (cls?.status === 'Upcoming' ? 'Gallery' : 'Whiteboard'));
  const [seconds, setSeconds] = useState(cls?.startedMinsAgo ? cls.startedMinsAgo * 60 : 120);
  const [micOn, setMicOn] = useState(!isAdminObserver && (!isStudentUser || cls?.allowStudentMics !== false));
  const [camOn, setCamOn] = useState(!isAdminObserver);
  const [audioOnly, setAudioOnly] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const roomLocked = Boolean(cls?.roomLocked);
  const allowStudentMics = cls?.allowStudentMics !== false;
  const [studentDrawAllowed, setStudentDrawAllowed] = useState(cls?.studentDrawAllowed !== false);
  const [screenShareOpen, setScreenShareOpen] = useState(false);
  const [activeShareSource, setActiveShareSource] = useState<string | null>(null);
  const [deviceModal, setDeviceModal] = useState(false);
  const [endConfirm, setEndConfirm] = useState(false);

  const [leftTab, setLeftTab] = useState<'chat' | 'participants' | 'files'>('chat');
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showVideoRail, setShowVideoRail] = useState(true);
  const [mobileDrawer, setMobileDrawer] = useState(false);
  const [isFullscreenStage, setIsFullscreenStage] = useState(false);

  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [audioUnlockSignal, setAudioUnlockSignal] = useState(0);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedAudioDeviceId, setSelectedAudioDeviceId] = useState('');
  const [selectedVideoDeviceId, setSelectedVideoDeviceId] = useState('');
  const [micRetryToken, setMicRetryToken] = useState(0);

  const [kitabIdx, setKitabIdx] = useState(cls?.kitabIdx ?? 0);
  const [kitabItems, setKitabItems] = useState<ClassroomUploadedItem[]>([]);
  const [kitabZoom, setKitabZoom] = useState(100);
  const kitabInputRef = useRef<HTMLInputElement | null>(null);

  const [slideIdx, setSlideIdx] = useState(cls?.slideIdx ?? 0);
  const [slideItems, setSlideItems] = useState<ClassroomUploadedItem[]>([]);
  const [slideZoom, setSlideZoom] = useState(100);
  const slidesInputRef = useRef<HTMLInputElement | null>(null);

  const [sharedFiles, setSharedFiles] = useState<ClassroomUploadedItem[]>([]);
  const sharedFileInputRef = useRef<HTMLInputElement | null>(null);
  const [remoteKitabDoc, setRemoteKitabDoc] = useState<SharedClassroomMaterialDoc | null>(null);
  const [remoteSlidesDoc, setRemoteSlidesDoc] = useState<SharedClassroomMaterialDoc | null>(null);
  const [remoteFileDocs, setRemoteFileDocs] = useState<SharedClassroomMaterialDoc[]>([]);
  const [syncingMaterial, setSyncingMaterial] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const pendingBoardImageUrlRef = useRef<string | null>(null);
  const allUploadedUrlsRef = useRef<string[]>([]);
  allUploadedUrlsRef.current = [
    ...kitabItems.filter((i) => i.isBlobUrl && i.url.startsWith('blob:')).map((i) => i.url),
    ...slideItems.filter((i) => i.isBlobUrl && i.url.startsWith('blob:')).map((i) => i.url),
    ...sharedFiles.filter((i) => i.isBlobUrl && i.url.startsWith('blob:')).map((i) => i.url),
  ];

  useEffect(() => {
    return () => {
      allUploadedUrlsRef.current.forEach((url) => {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // ignore revoke errors
        }
      });
    };
  }, []);

  // Reset per-room media, stage, and local uploaded materials when switching classrooms
  const prevClassIdRef = useRef<string>(classId);
  useEffect(() => {
    if (prevClassIdRef.current === classId) return;
    prevClassIdRef.current = classId;
    allUploadedUrlsRef.current.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore revoke errors
      }
    });
    setKitabItems([]);
    setSlideItems([]);
    setSharedFiles([]);
    setKitabIdx(cls?.kitabIdx ?? 0);
    setSlideIdx(cls?.slideIdx ?? 0);
    setMode(cls?.stageMode || (cls?.status === 'Upcoming' ? 'Gallery' : 'Whiteboard'));
    setSeconds(cls?.startedMinsAgo ? cls.startedMinsAgo * 60 : 120);
    setStudentDrawAllowed(cls?.studentDrawAllowed !== false);
    setWbPages([null, null]);
    setWbPage(0);
    setActiveShareSource(null);
    setScreenStream((prev) => {
      prev?.getTracks().forEach((tr) => tr.stop());
      return null;
    });
  }, [classId, cls?.kitabIdx, cls?.slideIdx, cls?.stageMode, cls?.status, cls?.startedMinsAgo, cls?.studentDrawAllowed]);

  const cloudRoomEnabled = Boolean(fbUid && isFirebaseMemberAuthenticated() && classId);
  const myRoomRole = isAdminObserver
    ? currentUser?.role || 'admin'
    : isStudentUser
    ? 'student'
    : 'teacher';
  const myRoomName = activeStudent?.name || currentUser?.name || (isAdminObserver ? 'Admin' : cls?.teacher || 'Scholar');

  const {
    roomParticipants,
    localCamStream,
    localAudioStream,
    remoteStreams,
    remoteScreenStreams,
    mediaStatus,
    unlockRoomAudio,
  } = useWebRTCRoom({
    classId,
    myUid: fbUid,
    myName: myRoomName,
    myRole: myRoomRole,
    enabled: cloudRoomEnabled,
    isObserver: isAdminObserver,
    micOn,
    camOn,
    audioOnly,
    handRaised,
    screenStream,
    audioDeviceId: selectedAudioDeviceId || undefined,
    videoDeviceId: selectedVideoDeviceId || undefined,
    micRetryToken,
    onForcedMute: () => {
      setMicOn(false);
      addToast('Your microphone was muted by the teacher');
    },
  });

  useEffect(() => {
    if (mediaStatus.audioPlaybackBlocked) {
      setAudioBlocked(true);
    }
  }, [mediaStatus.audioPlaybackBlocked]);

  // Auto-unlock remote call audio on any user tap/keypress inside the classroom
  useEffect(() => {
    if (!audioBlocked) return;
    const unlock = () => {
      setAudioBlocked(false);
      setAudioUnlockSignal((n) => n + 1);
      unlockRoomAudio();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [audioBlocked, unlockRoomAudio]);

  // Live microphone input level meter inside Audio & Video Devices modal
  useEffect(() => {
    if (!deviceModal || !localAudioStream || localAudioStream.getAudioTracks().length === 0) {
      setMicLevel(0);
      return;
    }
    let rafId = 0;
    let audioCtx: AudioContext | null = null;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      audioCtx = new AudioCtx();
      const source = audioCtx.createMediaStreamSource(localAudioStream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i += 1) sum += data[i];
        const avg = sum / Math.max(1, data.length);
        setMicLevel(micOn ? Math.min(100, Math.round((avg / 90) * 100)) : 0);
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    } catch {
      setMicLevel(0);
    }
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (audioCtx) {
        void audioCtx.close().catch(() => undefined);
      }
    };
  }, [deviceModal, localAudioStream, micOn]);

  // Subscribe to Teacher's live shared Kitab pages, Slides & Classroom Files
  useEffect(() => {
    setRemoteKitabDoc(null);
    setRemoteSlidesDoc(null);
    setRemoteFileDocs([]);
    if (!cloudRoomEnabled || !classId) return;
    const unsub = subscribeSharedMaterials(classId, (items) => {
      setRemoteKitabDoc(items.find((i) => i.id === 'kitab-active') || null);
      setRemoteSlidesDoc(items.find((i) => i.id === 'slides-active') || null);
      setRemoteFileDocs(items.filter((i) => i.channel === 'file'));
    });
    return () => unsub();
  }, [cloudRoomEnabled, classId]);

  const [chatScope, setChatScope] = useState<'Group' | 'Private (Teacher)'>('Group');
  const [chatInput, setChatInput] = useState('');
  const [chatMsgs, setChatMsgs] = useState<
    { id: string | number; sender: string; role: string; text: string; time: string }[]
  >(() =>
    cls
      ? [{ id: 1, sender: cls.teacher, role: 'Teacher', text: `Welcome to ${cls.title}.`, time: cls.time }]
      : []
  );

  const [participants, setParticipants] = useState<
    { id: string; uid?: string; name: string; role: string; mic: boolean; cam: boolean; hand: boolean; speaking: boolean }[]
  >(() => {
    if (isAdminObserver || !cls) return [];
    return [
      {
        id: fbUid || 'self',
        uid: fbUid || undefined,
        name: myRoomName,
        role: isStudentUser ? 'Student' : 'Teacher',
        mic: micOn,
        cam: camOn && !audioOnly,
        hand: handRaised,
        speaking: micOn,
      },
    ];
  });

  // Show ONLY participants who actually joined this live room (never unjoined enrolled students)
  useEffect(() => {
    if (cloudRoomEnabled) {
      if (roomParticipants.length > 0) {
        setParticipants(
          roomParticipants.map((rp) => ({
            id: rp.uid,
            uid: rp.uid,
            name: rp.name,
            role: rp.role === 'teacher' ? 'Teacher' : rp.role === 'student' ? 'Student' : 'Admin Observer',
            mic: rp.mic,
            cam: rp.cam && !rp.audioOnly,
            hand: rp.hand,
            speaking: rp.mic,
          }))
        );
      } else if (!isAdminObserver && fbUid) {
        setParticipants([
          {
            id: fbUid,
            uid: fbUid,
            name: myRoomName,
            role: isStudentUser ? 'Student' : 'Teacher',
            mic: micOn,
            cam: camOn && !audioOnly,
            hand: handRaised,
            speaking: micOn,
          },
        ]);
      } else {
        setParticipants([]);
      }
      return;
    }

    if (isAdminObserver || !cls) {
      setParticipants([]);
      return;
    }
    setParticipants([
      {
        id: 'self-local',
        name: myRoomName,
        role: isStudentUser ? 'Student' : 'Teacher',
        mic: micOn,
        cam: camOn && !audioOnly,
        hand: handRaised,
        speaking: micOn,
      },
    ]);
  }, [cloudRoomEnabled, roomParticipants, cls, isAdminObserver, isStudentUser, fbUid, myRoomName, micOn, camOn, audioOnly, handRaised]);

  // Sync stage settings from teacher's Firestore updates
  useEffect(() => {
    if (!cls) return;
    if (cls.stageMode) setMode(cls.stageMode);
    if (typeof cls.kitabIdx === 'number') setKitabIdx(cls.kitabIdx);
    if (typeof cls.slideIdx === 'number') setSlideIdx(cls.slideIdx);
    if (typeof cls.studentDrawAllowed === 'boolean') setStudentDrawAllowed(cls.studentDrawAllowed);
  }, [cls?.stageMode, cls?.kitabIdx, cls?.slideIdx, cls?.studentDrawAllowed]);

  useEffect(() => {
    if (!cls) {
      setChatMsgs([]);
      return;
    }
    const starterMsgs = [
      {
        id: 1,
        sender: cls.teacher,
        role: 'Teacher',
        text:
          cls.status === 'Upcoming'
            ? `Waiting Lobby for ${cls.title}. Enrolled students may discuss together until class begins.`
            : `Welcome to ${cls.title}. Let's begin today's lecture.`,
        time: cls.time,
      },
    ];
    setChatMsgs(starterMsgs);

    const fbUser = auth.currentUser;
    if (!isFirebaseMemberAuthenticated(fbUser)) {
      return;
    }
    const isAdminCloud = isFirebaseAdminUser(fbUser);
    const unsub = subscribeClassMessages(cls.id, isAdminCloud, (cloudMsgs) => {
      if (cloudMsgs.length > 0) {
        setChatMsgs(
          cloudMsgs.map((m) => ({
            id: m.id,
            sender: m.sender,
            role: m.role,
            text: m.scope === 'Private (Teacher)' ? `[Private] ${m.text}` : m.text,
            time: m.time,
          }))
        );
      }
    });
    return () => unsub();
  }, [cls?.id, cls?.status, cls?.teacher, cls?.title, cls?.time]);

  // HTML5 Whiteboard
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [wbTool, setWbTool] = useState('pen');
  const [wbColor, setWbColor] = useState('#85642B');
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
  const isRemoteWbUpdateRef = useRef(false);
  const wbPageRef = useRef(wbPage);
  wbPageRef.current = wbPage;

  const paintDataUrlToCanvas = (dataUrl: string | null) => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    isRemoteWbUpdateRef.current = true;
    ctx.clearRect(0, 0, c.width, c.height);
    if (!dataUrl) {
      isRemoteWbUpdateRef.current = false;
      return;
    }
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, c.width, c.height);
      isRemoteWbUpdateRef.current = false;
    };
    img.onerror = () => {
      isRemoteWbUpdateRef.current = false;
    };
    img.src = dataUrl;
  };

  const uploadCurrentWbPage = (pageIndex: number, bgOverride?: 'blank' | 'dots' | 'lined') => {
    if (!cloudRoomEnabled || isAdminObserver || isRemoteWbUpdateRef.current) return;
    if (isStudentUser && !studentDrawAllowed) return;
    const c = canvasRef.current;
    if (!c) return;
    let dataUrl = c.toDataURL('image/png');
    if (dataUrl.length > 480000) {
      dataUrl = c.toDataURL('image/jpeg', 0.72);
    }
    void saveWhiteboardPageToFirestore(cls.id, {
      pageIndex,
      dataUrl,
      bg: bgOverride || wbBg,
    });
  };

  useEffect(() => {
    const iv = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (isStudentUser && !allowStudentMics && micOn) {
      setMicOn(false);
    }
  }, [isStudentUser, allowStudentMics, micOn]);

  useEffect(() => {
    if (!deviceModal || typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
      return;
    }
    void navigator.mediaDevices
      .enumerateDevices()
      .then((devices) => {
        setAudioDevices(devices.filter((d) => d.kind === 'audioinput'));
        setVideoDevices(devices.filter((d) => d.kind === 'videoinput'));
      })
      .catch(() => undefined);
  }, [deviceModal]);

  // Real-time collaborative Whiteboard subscription
  useEffect(() => {
    if (!cloudRoomEnabled || !classId) return;
    const unsub = subscribeWhiteboardPages(classId, (pages) => {
      if (pages.length === 0) return;
      const maxIdx = Math.max(1, ...pages.map((p) => p.pageIndex));
      const merged: (string | null)[] = Array.from({ length: maxIdx + 1 }, () => null);
      pages.forEach((p) => {
        merged[p.pageIndex] = p.dataUrl || null;
      });
      setWbPages(merged);
      const curDoc = pages.find((p) => p.pageIndex === wbPageRef.current);
      if (curDoc && !pendingBoardImageUrlRef.current) {
        setWbBg(curDoc.bg);
        paintDataUrlToCanvas(curDoc.dataUrl || null);
      }
    });
    return () => unsub();
  }, [cloudRoomEnabled, classId]);

  // Draw chosen Kitab page / Slide image onto collaborative Whiteboard once mounted
  useEffect(() => {
    if (mode !== 'Whiteboard' || !pendingBoardImageUrlRef.current || !classId) return;
    const targetUrl = pendingBoardImageUrlRef.current;
    pendingBoardImageUrlRef.current = null;
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      setHistory((h) => [...h.slice(-15), ctx.getImageData(0, 0, c.width, c.height)]);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, c.width, c.height);
      const scale = Math.min((c.width - 24) / img.width, (c.height - 24) / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const offsetX = (c.width - drawW) / 2;
      const offsetY = (c.height - drawH) / 2;
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      let dataUrl = c.toDataURL('image/jpeg', 0.72);
      if (dataUrl.length > 480000) {
        dataUrl = c.toDataURL('image/jpeg', 0.45);
      }
      if (cloudRoomEnabled && !isAdminObserver) {
        void saveWhiteboardPageToFirestore(classId, {
          pageIndex: wbPageRef.current,
          dataUrl,
          bg: wbBg,
        });
      }
      addToast('Synced page onto live classroom board');
    };
    img.src = targetUrl;
  }, [mode, cloudRoomEnabled, isAdminObserver, classId, wbBg]);

  const syncStageItemToCloud = async (
    channel: 'kitab' | 'slides',
    item: ClassroomUploadedItem | undefined,
    pageIndex: number,
    totalPages: number
  ) => {
    if (!item) return;
    setSyncingMaterial(true);
    try {
      const rendered = await renderClassroomItemForSync(item);
      if (rendered.dataUrl) {
        if (channel === 'kitab') {
          setKitabItems((prev) =>
            prev.map((x) =>
              x.id === item.id ? { ...x, url: rendered.dataUrl!, dataUrl: rendered.dataUrl } : x
            )
          );
        } else {
          setSlideItems((prev) =>
            prev.map((x) =>
              x.id === item.id ? { ...x, url: rendered.dataUrl!, dataUrl: rendered.dataUrl } : x
            )
          );
        }
      }

      if (!cloudRoomEnabled || isStudentUser || isAdminObserver) return;
      if (!rendered.dataUrl && !rendered.textContent) {
        addToast('File is too large for live stream — upload PDF, gallery images, or TXT to share live.');
        return;
      }
      const ok = await saveSharedMaterialToFirestore(
        cls.id,
        channel === 'kitab' ? 'kitab-active' : 'slides-active',
        {
          channel,
          title: item.name,
          kind: item.kind,
          pageIndex,
          totalPages: Math.max(1, totalPages),
          sizeLabel: item.size,
          dataUrl: rendered.dataUrl,
          textContent: rendered.textContent,
        }
      );
      if (!ok) {
        addToast('Could not sync book/slide page to students — check Cloud sign-in.');
      }
    } finally {
      setSyncingMaterial(false);
    }
  };

  // Lazy-render active PDF page locally & sync whenever navigating Kitab/Slide pages
  useEffect(() => {
    const safeIdx = kitabItems.length > 0 ? Math.min(kitabIdx, kitabItems.length - 1) : 0;
    const active = kitabItems[safeIdx];
    if (active && active.pdfDoc && !active.url) {
      void syncStageItemToCloud('kitab', active, safeIdx, kitabItems.length);
    }
  }, [kitabItems, kitabIdx]);

  useEffect(() => {
    const safeIdx = slideItems.length > 0 ? Math.min(slideIdx, slideItems.length - 1) : 0;
    const active = slideItems[safeIdx];
    if (active && active.pdfDoc && !active.url) {
      void syncStageItemToCloud('slides', active, safeIdx, slideItems.length);
    }
  }, [slideItems, slideIdx]);

  const handleSyncImageToBoard = (imageUrl: string) => {
    if (!imageUrl) return;
    pendingBoardImageUrlRef.current = imageUrl;
    setStageModeSynced('Whiteboard');
  };

  const handleKitabFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setSyncingMaterial(true);
    try {
      const items = await prepareClassroomFiles(files);
      if (items.length === 0) return;
      const nextList = [...kitabItems, ...items];
      const startIdx = kitabItems.length;
      setKitabItems(nextList);
      setKitabIdx(startIdx);
      if (!isStudentUser && !isAdminObserver) {
        updateClassroomControls(cls.id, { stageMode: 'Kitab Reader', kitabIdx: startIdx });
        setMode('Kitab Reader');
        await syncStageItemToCloud('kitab', items[0], startIdx, nextList.length);
      }
      addToast(
        items.length > 1
          ? `Loaded ${items.length} book pages & synced live with students`
          : `Loaded ${items[0].name} & synced live with students`
      );
    } finally {
      setSyncingMaterial(false);
    }
  };

  const handleSlideFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setSyncingMaterial(true);
    try {
      const items = await prepareClassroomFiles(files);
      if (items.length === 0) return;
      const nextList = [...slideItems, ...items];
      const startIdx = slideItems.length;
      setSlideItems(nextList);
      setSlideIdx(startIdx);
      if (!isStudentUser && !isAdminObserver) {
        updateClassroomControls(cls.id, { stageMode: 'Slide Presentation', slideIdx: startIdx });
        setMode('Slide Presentation');
        await syncStageItemToCloud('slides', items[0], startIdx, nextList.length);
      }
      addToast(
        items.length > 1
          ? `Loaded ${items.length} slide pages & synced live with students`
          : `Loaded ${items[0].name} & synced live with students`
      );
    } finally {
      setSyncingMaterial(false);
    }
  };

  const handleSharedFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setSyncingMaterial(true);
    try {
      const items = await prepareClassroomFiles(files);
      setSharedFiles((prev) => [...prev, ...items]);
      if (cloudRoomEnabled && !isStudentUser && !isAdminObserver) {
        let syncedCount = 0;
        for (let i = 0; i < Math.min(items.length, 15); i += 1) {
          const it = items[i];
          const rendered = await renderClassroomItemForSync(it);
          if (rendered.dataUrl || rendered.textContent) {
            const ok = await saveSharedMaterialToFirestore(cls.id, `file-${it.id}`, {
              channel: 'file',
              title: it.name,
              kind: it.kind,
              pageIndex: i,
              totalPages: items.length,
              sizeLabel: it.size,
              dataUrl: rendered.dataUrl,
              textContent: rendered.textContent,
            });
            if (ok) syncedCount += 1;
          }
        }
        addToast(
          syncedCount > 0
            ? `Shared ${syncedCount} file(s) with class`
            : 'Added locally — use Kitab/Slides for multi-page PDF books'
        );
      } else {
        addToast(`Added ${items.length} file(s) from device`);
      }
    } finally {
      setSyncingMaterial(false);
    }
  };

  const setStageModeSynced = (nextMode: string) => {
    setMode(nextMode);
    if (!isStudentUser) {
      updateClassroomControls(cls.id, { stageMode: nextMode });
    }
  };

  const formatTimer = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const saveCanvasSnap = () => {
    const c = canvasRef.current;
    if (!c) return null;
    return c.toDataURL();
  };

  const switchWbPage = (nextIdx: number) => {
    const snap = saveCanvasSnap();
    const updated = wbPages.map((item, i) => (i === wbPage ? snap : item));
    setWbPages(updated);
    setWbPage(nextIdx);
    setTimeout(() => {
      paintDataUrlToCanvas(updated[nextIdx] || null);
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
    if (isStudentUser && !studentDrawAllowed) {
      addToast('Whiteboard drawing is currently locked by the teacher');
      return;
    }
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const pos = getCoords(e);
    if (wbTool === 'text') {
      const txt = window.prompt('Enter whiteboard text (Arabic / English):');
      if (txt) {
        setHistory((h) => [...h, ctx.getImageData(0, 0, c.width, c.height)]);
        ctx.fillStyle = wbColor;
        ctx.font = '600 22px "Plus Jakarta Sans", Arial';
        ctx.fillText(txt, pos.x, pos.y);
        uploadCurrentWbPage(wbPage);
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
    if (!drawing.current || (isStudentUser && !studentDrawAllowed)) return;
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
    if (!drawing.current) return;
    drawing.current = false;
    uploadCurrentWbPage(wbPage);
  };

  const handleUndo = () => {
    if ((isStudentUser && !studentDrawAllowed) || !history.length || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    setRedoStack((r) => [...r, ctx.getImageData(0, 0, canvasRef.current!.width, canvasRef.current!.height)]);
    ctx.putImageData(history[history.length - 1], 0, 0);
    setHistory((h) => h.slice(0, -1));
    uploadCurrentWbPage(wbPage);
  };

  const handleRedo = () => {
    if ((isStudentUser && !studentDrawAllowed) || !redoStack.length || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    setHistory((h) => [...h, ctx.getImageData(0, 0, canvasRef.current!.width, canvasRef.current!.height)]);
    ctx.putImageData(redoStack[redoStack.length - 1], 0, 0);
    setRedoStack((r) => r.slice(0, -1));
    uploadCurrentWbPage(wbPage);
  };

  const exitClassroom = () => {
    localCamStream?.getTracks().forEach((tr) => tr.stop());
    screenStream?.getTracks().forEach((tr) => tr.stop());
    leaveLiveClassSession(classId);
  };

  const isGalleryOnly = mode === 'Gallery' || mode === 'Teacher Focus' || mode === 'One-to-One';
  const isStageWhiteboard = mode === 'Whiteboard';
  const isStageKitab = mode === 'Kitab Reader';
  const isStageSlides = mode === 'Slide Presentation' || mode === 'PDF Presentation';
  const isStageScreen = mode === 'Screen Sharing' || !!activeShareSource;

  const wbTools: { key: string; label: string; icon: React.ReactNode }[] = [
    { key: 'select', label: 'Select', icon: <MousePointer2 className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { key: 'pen', label: 'Pen', icon: <PenTool className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { key: 'pencil', label: 'Pencil', icon: <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { key: 'highlighter', label: 'Highlight', icon: <Highlighter className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { key: 'eraser', label: 'Eraser', icon: <Eraser className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { key: 'text', label: 'Text', icon: <Type className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { key: 'line', label: 'Line', icon: <Minus className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { key: 'arrow', label: 'Arrow', icon: <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { key: 'rect', label: 'Rect', icon: <Square className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { key: 'circle', label: 'Circle', icon: <Circle className="w-3.5 h-3.5" strokeWidth={1.75} /> },
  ];

  const visibleVideoParticipants =
    mode === 'Teacher Focus'
      ? participants.slice(0, 1)
      : mode === 'One-to-One'
      ? participants.slice(0, 2)
      : participants;

  const renderParticipantTile = (p: (typeof participants)[number], idx: number, large = false) => {
    const isMeTile = p.uid && fbUid
      ? p.uid === fbUid
      : (p.role === 'Teacher' && !isStudentUser && !isAdminObserver) ||
        (isStudentUser && activeStudent && p.name === activeStudent.name);
    const remotePeerStream = p.uid && fbUid && p.uid !== fbUid ? remoteStreams[p.uid] : undefined;
    const hasRemoteVideo = Boolean(
      remotePeerStream &&
        remotePeerStream.getVideoTracks().some((t) => t.readyState === 'live') &&
        (p.cam || isStageScreen)
    );
    const showLiveCamera = isMeTile && localCamStream && camOn && !audioOnly;
    const tileAudioOnly = isMeTile ? audioOnly : !hasRemoteVideo && !p.cam;
    const isTeacher = p.role === 'Teacher' || (cls.status === 'Live' && idx === 0 && p.role !== 'Student');

    return (
      <div
        key={p.id}
        className={`relative rounded-xl overflow-hidden bg-[#3D3A36] border transition-colors flex flex-col items-center justify-center ${
          large ? 'min-h-[165px] p-3.5' : 'aspect-video p-2.5 shrink-0'
        } ${
          p.speaking || isTeacher
            ? 'border-[#BC984E] ring-1 ring-[#BC984E]/40'
            : 'border-[#C3C6BF]/50'
        }`}
      >
        {showLiveCamera && localCamStream ? (
          <StreamVideoTile stream={localCamStream} muted />
        ) : hasRemoteVideo && remotePeerStream ? (
          <StreamVideoTile stream={remotePeerStream} muted />
        ) : (
          <div
            className={`${large ? 'w-14 h-14 text-base' : 'w-10 h-10 text-xs'} rounded-full flex items-center justify-center font-bold tracking-tight ${
              isTeacher
                ? 'bg-[#9C7835] text-[#FAF8F3] ring-2 ring-[#E3CA94]/80'
                : 'bg-[#786C5F]/40 text-[#ECE6D9] ring-1 ring-[#C8C1B4]/40'
            }`}
          >
            {p.name
              .split(' ')
              .slice(0, 2)
              .map((w) => w[0])
              .join('')}
          </div>
        )}

        {/* Top Corner Badges */}
        <div className="absolute top-2 start-2 z-10 flex items-center gap-1">
          {isTeacher && (
            <span className="px-1.5 py-0.5 rounded bg-[#BC984E] text-[#FAF8F4] text-[9px] font-semibold tracking-wide uppercase">
              Scholar
            </span>
          )}
          {tileAudioOnly && (
            <span className="px-1.5 py-0.5 rounded bg-[#33312E]/80 text-[#ECE6D9] text-[9px] font-medium">
              Audio
            </span>
          )}
          {p.hand && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#BC984E] text-[#FAF8F4]">
              <Hand className="w-2.5 h-2.5" strokeWidth={2} />
            </span>
          )}
        </div>

        {/* Bottom Glass Strip */}
        <div className="absolute inset-x-2 bottom-2 z-10 flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg bg-[#33312E]/85 backdrop-blur-md">
          <span className="text-[11px] font-medium text-[#ECE6D9] truncate">{p.name}</span>
          <span className="flex items-center gap-1 shrink-0">
            {p.mic ? (
              <Mic className="w-3 h-3 text-[#E3CA94]" strokeWidth={2} />
            ) : (
              <MicOff className="w-3 h-3 text-[#F5A8A8]" strokeWidth={2} />
            )}
            {!tileAudioOnly ? (
              <Video className="w-3 h-3 text-[#ECE6D9]" strokeWidth={2} />
            ) : (
              <VideoOff className="w-3 h-3 text-[#C3C6BF]" strokeWidth={2} />
            )}
          </span>
        </div>
      </div>
    );
  };

  if (isStudentUser && studentAllowedClasses.length === 0) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#ECE6D9] text-[#33312E] p-6">
        <div className="max-w-md w-full bg-white border border-[#C3C6BF] rounded-2xl p-6 text-center space-y-4 shadow-lg">
          <Lock className="w-9 h-9 text-[#BC984E] mx-auto" strokeWidth={1.75} />
          <h2 className="text-lg font-bold">No Enrolled Classroom Unlocked</h2>
          <p className="text-xs text-[#66625C]">
            You can only join classrooms for courses you have selected. Choose your course in the Student Portal first.
          </p>
          <Btn variant="primary" onClick={exitClassroom} className="w-full">
            Return to Student Portal
          </Btn>
        </div>
      </div>
    );
  }

  if (!cls) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#ECE6D9] text-[#33312E] p-6">
        <div className="max-w-md w-full bg-white border border-[#C3C6BF] rounded-2xl p-6 text-center space-y-4 shadow-lg">
          <Video className="w-9 h-9 text-[#BC984E] mx-auto" strokeWidth={1.75} />
          <h2 className="text-lg font-bold">No Classroom Session Selected</h2>
          <p className="text-xs text-[#66625C]">
            Start a live class from your Teacher Portal or choose an active session to enter.
          </p>
          <Btn variant="primary" onClick={exitClassroom} className="w-full">
            Return to Portal
          </Btn>
        </div>
      </div>
    );
  }

  const handleTeacherStartClass = () => {
    const res = startLiveClassSession(cls.courseId, cls.teacherId, cls.bookTitle, false);
    if (res.ok && res.session) {
      setActiveClassId(res.session.id);
      setStageModeSynced('Whiteboard');
    } else if (!res.ok && res.existingSession) {
      setActiveClassId(res.existingSession.id);
      addToast('Switched to your active live classroom session');
    } else if (!res.ok && res.error) {
      addToast(res.error);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-[#ECE6D9] text-[#33312E] overflow-hidden select-none">
      {/* Persistent Remote WebRTC Audio Streams for all peers in class */}
      {Object.entries(remoteStreams).map(([peerUid, stream]) => (
        <RemoteAudioPlayer
          key={peerUid}
          stream={stream}
          unlockSignal={audioUnlockSignal}
          onAutoplayBlocked={() => setAudioBlocked(true)}
        />
      ))}

      {!cloudRoomEnabled && (
        <div className="bg-[#FDECEC] border-b border-[#F2BCBC] px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8C282B] shrink-0">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span>
              Offline / Local Session — Sign in with your Academy Cloud ID &amp; Password on separate devices to stream live call audio, video, screen share, and shared books.
            </span>
          </div>
        </div>
      )}

      {cloudRoomEnabled && mediaStatus.iceState === 'failed' && (
        <div className="bg-[#F3EBDA] border-b border-[#BC984E]/60 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C461B] shrink-0">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 text-[#9C7835] shrink-0" strokeWidth={1.75} />
            <span>
              {mediaStatus.connectionError ||
                'Unable to reach LiveKit media server — check network or LiveKit Cloud keys in AI Studio Secrets.'}
            </span>
          </div>
        </div>
      )}

      {(audioBlocked || (!isAdminObserver && mediaStatus.micError)) && (
        <div className="bg-[#F3EBDA] border-b border-[#BC984E]/60 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C461B] shrink-0">
          <div className="flex items-center gap-2 font-semibold">
            <Headphones className="w-4 h-4 text-[#9C7835] shrink-0" strokeWidth={1.75} />
            <span>
              {audioBlocked
                ? 'Browser paused incoming call audio — tap anywhere or click Enable Call Audio.'
                : mediaStatus.micError}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {audioBlocked && (
              <Btn
                size="sm"
                variant="gold"
                onClick={() => {
                  setAudioBlocked(false);
                  setAudioUnlockSignal((n) => n + 1);
                  unlockRoomAudio();
                  addToast('Classroom speaker audio enabled');
                }}
              >
                Enable Call Audio
              </Btn>
            )}
            {!isAdminObserver && mediaStatus.micError && (
              <Btn
                size="sm"
                variant="outline"
                onClick={() => {
                  setMicRetryToken((n) => n + 1);
                  addToast('Retrying microphone permission...');
                }}
              >
                Retry Microphone
              </Btn>
            )}
          </div>
        </div>
      )}

      {/* Admin Supervision Bar (Only shown to Admin / Super Admin Observer) */}
      {isAdminObserver && (
        <div className="bg-[#33312E] border-b border-[#4D4A45] px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#ECE6D9] shrink-0">
          <div className="flex items-center gap-2 font-medium">
            <Eye className="w-4 h-4 text-[#BC984E]" strokeWidth={1.75} />
            <span>
              Observing <strong className="text-white">{cls.teacher}</strong> · {cls.title}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={cls.id}
              onChange={(e) => setActiveClassId(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-[#423F3B] border border-[#5C5852] text-[#ECE6D9] text-xs font-medium outline-none"
            >
              {liveClasses.map((lc) => (
                <option key={lc.id} value={lc.id}>
                  Room: {lc.teacher} — {lc.course}
                </option>
              ))}
            </select>
            <Btn size="sm" variant="gold" onClick={exitClassroom}>
              Return to Admin
            </Btn>
          </div>
        </div>
      )}

      {/* Clean Modern Studio Header */}
      <header className="h-13 px-3 md:px-4 bg-brand-600 text-[#ECE6D9] border-b border-brand-800/40 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Logo compact dark />
          <div className="h-5 w-px bg-white/15 hidden sm:block" />
          <div className="min-w-0">
            <div className="text-xs md:text-sm font-semibold text-white truncate">{cls.title}</div>
            <div className="text-[11px] text-[#ECE6D9]/80 truncate">
              {cls.course} · {cls.teacher}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Status Pill + Timer + Participant Count */}
          <div className="hidden sm:flex items-center gap-2 text-xs text-[#ECE6D9] pe-2">
            {cls.status === 'Live' ? (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#FDECEC] text-[#B83B3E] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E56B6F]" />
                Live
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#F3EBDA] text-[#7D6129] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#BC984E]" />
                Waiting Lobby
              </span>
            )}
            <span className="opacity-60">·</span>
            <span className="font-mono tabular-nums text-[#ECE6D9]">{formatTimer(seconds)}</span>
            <span className="opacity-60">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums text-[#ECE6D9]">
              <Users className="w-3.5 h-3.5 opacity-80" strokeWidth={1.75} />
              {participants.length}
            </span>
          </div>

          <button
            onClick={() => setShowLeftPanel((v) => !v)}
            title="Toggle Chat & Users Panel"
            className={`hidden lg:inline-flex p-1.5 rounded-lg border transition ${
              showLeftPanel
                ? 'bg-white/15 border-white/25 text-white'
                : 'bg-transparent border-white/15 text-[#ECE6D9]/75 hover:text-white'
            }`}
          >
            <PanelLeft className="w-4 h-4" strokeWidth={1.75} />
          </button>

          {!isGalleryOnly && (
            <button
              onClick={() => setShowVideoRail((v) => !v)}
              title="Toggle Video Participants Side Rail"
              className={`hidden md:inline-flex p-1.5 rounded-lg border transition ${
                showVideoRail
                  ? 'bg-white/15 border-white/25 text-white'
                  : 'bg-transparent border-white/15 text-[#ECE6D9]/75 hover:text-white'
              }`}
            >
              <PanelRight className="w-4 h-4" strokeWidth={1.75} />
            </button>
          )}

          <select
            aria-label="Stage View"
            value={mode}
            onChange={(e) => setStageModeSynced(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-[#3D3832] hover:bg-[#4F4840] text-[#ECE6D9] text-xs font-medium border border-white/15 outline-none cursor-pointer"
          >
            {LAYOUT_MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <button
            onClick={() => setIsFullscreenStage(!isFullscreenStage)}
            title="Expand Stage"
            className="hidden md:inline-flex p-1.5 rounded-lg border border-white/15 hover:bg-white/10 text-[#ECE6D9] transition"
          >
            {isFullscreenStage ? <Minimize2 className="w-4 h-4" strokeWidth={1.75} /> : <Maximize2 className="w-4 h-4" strokeWidth={1.75} />}
          </button>

          <button
            onClick={() => setMobileDrawer(!mobileDrawer)}
            className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/15 text-xs font-medium text-white"
          >
            <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Panel</span>
          </button>

          {!isStudentUser && !isAdminObserver && cls.status !== 'Live' && (
            <button
              type="button"
              onClick={handleTeacherStartClass}
              className="px-3 py-1.5 rounded-lg bg-[#BC984E] hover:bg-[#a6833e] text-white text-xs font-bold transition whitespace-nowrap"
            >
              Start Class Live
            </button>
          )}

          <button
            onClick={exitClassroom}
            className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-medium text-white transition"
          >
            Exit
          </button>
        </div>
      </header>

      {/* Pre-Class / Ended Session Start Bar (when teacher has not started Live yet) */}
      {cls.status !== 'Live' && (
        <div className="px-4 py-2 bg-[#F3EBDA] border-b border-[#BC984E]/40 text-[#5C461B] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex items-center gap-2 font-medium">
            <Users className="w-4 h-4 text-[#9C7835] shrink-0" strokeWidth={1.75} />
            <span>
              {isStudentUser
                ? `Waiting for ${cls.teacher} to start the lecture — group voice, video, chat & study board are active for classmates.`
                : cls.status === 'Completed'
                ? `This session (${cls.course}) has ended. Start a new live class whenever you are ready.`
                : `Lobby ready for ${cls.course} — start the live class to notify enrolled students.`}
            </span>
          </div>
          {!isStudentUser && !isAdminObserver && (
            <Btn
              size="sm"
              variant="gold"
              onClick={handleTeacherStartClass}
            >
              Start Lecture Live
            </Btn>
          )}
        </div>
      )}

      {/* Main 3-Column Studio Workspace: [LEFT: Chat/Users/Files] · [CENTER: Stage] · [RIGHT: Video Side Rail] */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* LEFT SIDEBAR: Chat / Users / Files */}
        {(showLeftPanel || mobileDrawer) && !isFullscreenStage && (
          <aside
            className={`${
              mobileDrawer ? 'fixed inset-y-13 start-0 z-40 flex' : 'hidden lg:flex'
            } w-76 xl:w-80 bg-[#F7F4ED] border-e border-[#C3C6BF] flex-col shrink-0`}
          >
            <div className="p-2.5 border-b border-[#C3C6BF]/80 flex items-center gap-1.5">
              <div className="flex-1 grid grid-cols-3 p-1 rounded-xl bg-[#ECE6D9] border border-[#C3C6BF]/70 text-[11px] font-semibold">
                {(
                  [
                    ['chat', 'Chat', <MessageSquare key="c" className="w-3.5 h-3.5" strokeWidth={1.75} />],
                    ['participants', `Users (${participants.length})`, <Users key="u" className="w-3.5 h-3.5" strokeWidth={1.75} />],
                    ['files', 'Files', <FolderOpen key="f" className="w-3.5 h-3.5" strokeWidth={1.75} />],
                  ] as const
                ).map(([k, l, ic]) => (
                  <button
                    key={k}
                    onClick={() => setLeftTab(k)}
                    className={`py-1.5 px-2 rounded-lg inline-flex items-center justify-center gap-1.5 transition ${
                      leftTab === k ? 'bg-brand-600 text-[#FAF8F4] shadow-xs' : 'text-[#5A5752] hover:text-[#33312E]'
                    }`}
                  >
                    {ic}
                    <span className="truncate">{l}</span>
                  </button>
                ))}
              </div>
              {mobileDrawer && (
                <button
                  onClick={() => setMobileDrawer(false)}
                  aria-label="Close panel"
                  className="lg:hidden p-1.5 rounded-lg text-[#5A5752] hover:text-[#33312E]"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              )}
            </div>

            {leftTab === 'chat' && (
              <div className="flex-1 flex flex-col p-3 overflow-hidden">
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#ECE6D9] mb-3 text-[11px]">
                  {(['Group', 'Private (Teacher)'] as const).map((sc) => (
                    <button
                      key={sc}
                      onClick={() => setChatScope(sc)}
                      className={`py-1.5 rounded-lg font-medium transition ${
                        chatScope === sc ? 'bg-white text-[#33312E] shadow-xs' : 'text-[#66625C] hover:text-[#33312E]'
                      }`}
                    >
                      {sc}
                    </button>
                  ))}
                </div>
                <div className="flex-1 overflow-y-auto space-y-2.5 pe-1">
                  {chatMsgs.map((m) => (
                    <div key={m.id} className="p-3 rounded-xl bg-white border border-[#C3C6BF]/70 text-xs space-y-1">
                      <div className="flex justify-between items-center text-[10px]">
                        <span className="font-semibold text-brand-600">{m.sender}</span>
                        <span className="text-[#78746E] tabular-nums">{m.time}</span>
                      </div>
                      <p className="text-[#33312E] leading-relaxed">{m.text}</p>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = chatInput.trim();
                    if (!trimmed) return;
                    const now = new Date();
                    const nowLabel = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
                    const senderName = currentUser?.name || (isAdminObserver ? 'Admin' : 'You');
                    const senderRole = currentUser?.role || (isAdminObserver ? 'admin' : isStudentUser ? 'student' : 'teacher');
                    if (isFirebaseMemberAuthenticated()) {
                      const classTeacherUid =
                        teachers.find((t) => t.id === cls.teacherId)?.firebaseUid ||
                        participants.find((p) => p.role === 'Teacher')?.uid;
                      void sendClassMessageToFirestore(cls.id, {
                        senderName,
                        senderRole,
                        scope: chatScope,
                        text: trimmed,
                        timeLabel: nowLabel,
                        teacherUid: classTeacherUid,
                      });
                    } else {
                      setChatMsgs((p) => [
                        ...p,
                        {
                          id: Date.now(),
                          sender: senderName,
                          role: senderRole,
                          text: chatScope === 'Group' ? trimmed : `[Private] ${trimmed}`,
                          time: nowLabel,
                        },
                      ]);
                    }
                    setChatInput('');
                  }}
                  className="pt-3 mt-2 border-t border-[#C3C6BF]/70 flex items-center gap-1.5"
                >
                  <button
                    type="button"
                    onClick={() => setChatInput((v) => v + ' جزاك الله خيراً')}
                    title="Insert Dua Greeting"
                    className="p-2 rounded-lg bg-[#ECE6D9] hover:bg-[#DFD7C6] text-brand-600 transition"
                  >
                    <MessageSquareHeart className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                  <input
                    aria-label="Chat message"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg bg-white border border-[#C3C6BF] text-xs text-[#33312E] outline-none focus:border-brand-600"
                  />
                  <button
                    type="submit"
                    aria-label="Send message"
                    className="p-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-[#FAF8F4] transition"
                  >
                    <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                </form>
              </div>
            )}

            {leftTab === 'participants' && (
              <div className="flex-1 p-3 space-y-3 overflow-y-auto text-xs">
                {!isStudentUser && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() => {
                        setParticipants((p) => p.map((x) => (x.role === 'Teacher' ? x : { ...x, mic: false })));
                        if (cloudRoomEnabled) {
                          roomParticipants
                            .filter((rp) => rp.role !== 'teacher')
                            .forEach((rp) => {
                              void updateRoomParticipantModeration(cls.id, rp.uid, { mic: false });
                            });
                        }
                        addToast('All students muted');
                      }}
                      className="py-1.5 px-2.5 rounded-lg bg-white hover:bg-[#ECE6D9] border border-[#C3C6BF] text-[#33312E] font-medium text-[11px] transition"
                    >
                      Mute All
                    </button>
                    <button
                      onClick={() => {
                        const next = !roomLocked;
                        updateClassroomControls(cls.id, { roomLocked: next });
                        addToast(next ? 'Classroom locked' : 'Classroom unlocked');
                      }}
                      className={`py-1.5 px-2.5 rounded-lg border font-medium text-[11px] inline-flex items-center justify-center gap-1 transition ${
                        roomLocked
                          ? 'bg-[#F3EBDA] border-[#BC984E] text-[#7D6129]'
                          : 'bg-white hover:bg-[#ECE6D9] border-[#C3C6BF] text-[#33312E]'
                      }`}
                    >
                      {roomLocked ? <Unlock className="w-3 h-3" strokeWidth={1.75} /> : <Lock className="w-3 h-3" strokeWidth={1.75} />}
                      {roomLocked ? 'Unlock Room' : 'Lock Room'}
                    </button>
                    <button
                      onClick={() => {
                        const next = !allowStudentMics;
                        updateClassroomControls(cls.id, { allowStudentMics: next });
                        if (!next) {
                          setParticipants((p) => p.map((x) => (x.role === 'Teacher' ? x : { ...x, mic: false })));
                          if (cloudRoomEnabled) {
                            roomParticipants
                              .filter((rp) => rp.role !== 'teacher')
                              .forEach((rp) => {
                                void updateRoomParticipantModeration(cls.id, rp.uid, { mic: false });
                              });
                          }
                        }
                        addToast(next ? 'Student mics allowed' : 'Student mics locked');
                      }}
                      className={`py-1.5 px-2.5 rounded-lg border font-medium text-[11px] inline-flex items-center justify-center gap-1 transition ${
                        !allowStudentMics
                          ? 'bg-[#FDECEC] border-[#F2BCBC] text-[#B83B3E]'
                          : 'bg-white hover:bg-[#ECE6D9] border-[#C3C6BF] text-[#33312E]'
                      }`}
                    >
                      {allowStudentMics ? <Mic className="w-3 h-3" strokeWidth={1.75} /> : <MicOff className="w-3 h-3" strokeWidth={1.75} />}
                      {allowStudentMics ? 'Mics Allowed' : 'Mics Locked'}
                    </button>
                    <button
                      onClick={() => {
                        setParticipants((p) => p.map((x) => ({ ...x, hand: false })));
                        setHandRaised(false);
                        if (cloudRoomEnabled) {
                          roomParticipants
                            .filter((rp) => rp.hand)
                            .forEach((rp) => {
                              void updateRoomParticipantModeration(cls.id, rp.uid, { hand: false });
                            });
                        }
                        addToast('Lowered all raised hands');
                      }}
                      className="py-1.5 px-2.5 rounded-lg bg-white hover:bg-[#ECE6D9] border border-[#C3C6BF] text-[#33312E] font-medium text-[11px] transition"
                    >
                      Lower Hands
                    </button>
                  </div>
                )}

                {isStudentUser && !allowStudentMics && (
                  <div className="p-2.5 rounded-xl bg-[#F3EBDA] border border-[#BC984E]/50 text-[#7D6129] text-[11px]">
                    Teacher has restricted student mics. Use Raise Hand or Chat.
                  </div>
                )}

                <div className="space-y-1.5">
                  {participants.map((p) => (
                    <div key={p.id} className="p-2.5 rounded-xl bg-white border border-[#C3C6BF]/70 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-medium text-[#33312E] flex items-center gap-1.5 truncate">
                          <span className="truncate">{p.name}</span>
                          {p.hand && <Hand className="w-3.5 h-3.5 text-[#BC984E] shrink-0" strokeWidth={1.75} />}
                        </div>
                        <div className="text-[10px] text-[#66625C]">{p.role}</div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {!isStudentUser && p.hand && (
                          <button
                            title="Lower hand"
                            onClick={() => {
                              setParticipants((prev) => prev.map((x) => (x.id === p.id ? { ...x, hand: false } : x)));
                              if (cloudRoomEnabled && p.uid) {
                                void updateRoomParticipantModeration(cls.id, p.uid, { hand: false });
                              }
                            }}
                            className="p-1.5 rounded-lg bg-[#F3EBDA] text-[#8C6D32] hover:bg-[#EAE0C8]"
                          >
                            <Hand className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </button>
                        )}
                        <button
                          disabled={isStudentUser}
                          onClick={() => {
                            const nextMic = !p.mic;
                            setParticipants((prev) => prev.map((x) => (x.id === p.id ? { ...x, mic: nextMic } : x)));
                            if (cloudRoomEnabled && p.uid) {
                              void updateRoomParticipantModeration(cls.id, p.uid, { mic: nextMic });
                            }
                          }}
                          className="p-1.5 rounded-lg bg-[#ECE6D9]/70 hover:bg-[#ECE6D9] disabled:opacity-60"
                        >
                          {p.mic ? <Mic className="w-3.5 h-3.5 text-brand-600" strokeWidth={1.75} /> : <MicOff className="w-3.5 h-3.5 text-[#B83B3E]" strokeWidth={1.75} />}
                        </button>
                        <button
                          disabled={isStudentUser}
                          onClick={() => setParticipants((prev) => prev.map((x) => (x.id === p.id ? { ...x, cam: !x.cam } : x)))}
                          className="p-1.5 rounded-lg bg-[#ECE6D9]/70 hover:bg-[#ECE6D9] disabled:opacity-60"
                        >
                          {p.cam ? <Video className="w-3.5 h-3.5 text-[#33312E]" strokeWidth={1.75} /> : <VideoOff className="w-3.5 h-3.5 text-[#78746E]" strokeWidth={1.75} />}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {!isStudentUser && (
                  <label className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-[#C3C6BF]/70 cursor-pointer">
                    <span className="text-[#33312E] font-medium">Allow Student Drawing</span>
                    <input
                      type="checkbox"
                      checked={studentDrawAllowed}
                      onChange={() => {
                        const next = !studentDrawAllowed;
                        setStudentDrawAllowed(next);
                        updateClassroomControls(cls.id, { studentDrawAllowed: next });
                      }}
                      className="accent-[#BC984E]"
                    />
                  </label>
                )}
              </div>
            )}

            {leftTab === 'files' && (() => {
              const localIds = new Set(sharedFiles.map((sf) => `file-${sf.id}`));
              const mergedFiles: {
                key: string;
                item: ClassroomUploadedItem;
                remoteDocId?: string;
                isRemoteOnly: boolean;
              }[] = [
                ...sharedFiles.map((f) => ({
                  key: f.id,
                  item: f,
                  remoteDocId: `file-${f.id}`,
                  isRemoteOnly: false,
                })),
                ...remoteFileDocs
                  .filter((rf) => !localIds.has(rf.id))
                  .map((rf) => ({
                    key: rf.id,
                    item: {
                      id: rf.id,
                      name: rf.title,
                      size: rf.sizeLabel || 'Synced',
                      kind: rf.kind,
                      url: rf.dataUrl || '',
                      dataUrl: rf.dataUrl,
                      textContent: rf.textContent,
                    } as ClassroomUploadedItem,
                    remoteDocId: rf.id,
                    isRemoteOnly: true,
                  })),
              ];
              return (
                <div className="flex-1 p-3 space-y-2.5 overflow-y-auto text-xs">
                  {!isStudentUser && !isAdminObserver && (
                    <>
                      <input
                        ref={sharedFileInputRef}
                        type="file"
                        multiple
                        accept="image/*,.pdf,.txt,.md,.ppt,.pptx,.doc,.docx"
                        className="hidden"
                        onChange={handleSharedFilesSelected}
                      />
                      <Btn
                        size="sm"
                        className="w-full"
                        onClick={() => sharedFileInputRef.current?.click()}
                      >
                        <Upload className="w-3.5 h-3.5" strokeWidth={1.75} />
                        {syncingMaterial ? 'Syncing Files...' : 'Choose from Gallery / Computer'}
                      </Btn>
                    </>
                  )}
                  {mergedFiles.length === 0 ? (
                    <div className="p-4 rounded-xl bg-white border border-dashed border-[#C3C6BF] text-center text-[#66625C] text-[11px] space-y-1">
                      <div className="font-semibold text-[#33312E]">No files shared yet</div>
                      <div>
                        {isStudentUser
                          ? 'Files and book pages shared by your teacher will appear here automatically.'
                          : 'Choose books, PDFs, or images from your gallery or computer to share live with students.'}
                      </div>
                    </div>
                  ) : (
                    mergedFiles.map(({ key, item: f, remoteDocId, isRemoteOnly }) => (
                      <div key={key} className="p-2.5 rounded-xl bg-white border border-[#C3C6BF]/70 flex justify-between items-center gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {f.kind === 'image' ? (
                            <ImageIcon className="w-4 h-4 text-brand-600 shrink-0" strokeWidth={1.75} />
                          ) : (
                            <FileText className="w-4 h-4 text-brand-600 shrink-0" strokeWidth={1.75} />
                          )}
                          <div className="min-w-0">
                            <div className="font-medium text-[#33312E] truncate">{f.name}</div>
                            <div className="text-[10px] text-[#66625C]">
                              {f.kind.toUpperCase()} · {f.size}
                              {isRemoteOnly ? ' · Shared Live' : ''}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              const existsIdx = kitabItems.findIndex((p) => p.id === f.id || (f.url && p.url === f.url));
                              let nextList = kitabItems;
                              let targetIdx = existsIdx;
                              if (existsIdx < 0) {
                                const cloned: ClassroomUploadedItem = { ...f, id: `k-${Date.now()}` };
                                nextList = [...kitabItems, cloned];
                                targetIdx = nextList.length - 1;
                                setKitabItems(nextList);
                              }
                              setKitabIdx(targetIdx);
                              setMode('Kitab Reader');
                              if (!isStudentUser && !isAdminObserver) {
                                updateClassroomControls(cls.id, { stageMode: 'Kitab Reader', kitabIdx: targetIdx });
                                void syncStageItemToCloud('kitab', nextList[targetIdx], targetIdx, nextList.length);
                              }
                              addToast(`Opened ${f.name} in Kitab Reader`);
                            }}
                            className="text-brand-600 hover:underline font-semibold"
                          >
                            Open
                          </button>
                          {!isStudentUser && !isAdminObserver && (
                            <button
                              type="button"
                              onClick={() => {
                                setSharedFiles((prev) => prev.filter((x) => x.id !== f.id));
                                if (remoteDocId && cloudRoomEnabled) {
                                  void deleteSharedMaterialFromFirestore(cls.id, remoteDocId);
                                }
                              }}
                              aria-label={`Remove ${f.name}`}
                              className="text-[#B83B3E] hover:underline font-semibold"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })()}
          </aside>
        )}

        {/* CENTER INTERACTIVE STAGE */}
        <div className="flex-1 flex flex-col min-w-0 p-3 pb-2 overflow-hidden relative">
          {isGalleryOnly ? (
            <div className="flex-1 overflow-y-auto pe-1">
              {visibleVideoParticipants.length === 0 ? (
                <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center p-6 rounded-2xl bg-white/70 border border-dashed border-[#C3C6BF] text-xs text-[#66625C]">
                  <Users className="w-8 h-8 text-[#BC984E] mb-2" strokeWidth={1.75} />
                  <div className="font-bold text-[#33312E]">No active participants in this room yet</div>
                  <div className="mt-1">Only students and teachers who join the live classroom appear here.</div>
                </div>
              ) : (
                <div
                  className={`grid gap-3 ${
                    mode === 'Teacher Focus'
                      ? 'grid-cols-1 h-full'
                      : mode === 'One-to-One'
                      ? 'grid-cols-1 md:grid-cols-2 h-full'
                      : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 auto-rows-[minmax(165px,1fr)]'
                  }`}
                >
                  {visibleVideoParticipants.map((p, idx) => renderParticipantTile(p, idx, true))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 bg-white text-[#33312E] rounded-2xl border border-[#C3C6BF] overflow-hidden flex flex-col shadow-sm">
              {/* 1. WHITEBOARD STAGE */}
              {isStageWhiteboard && (
                <>
                  <div className="px-3 py-2 bg-[#F7F4ED] border-b border-[#C3C6BF]/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1">
                      {wbTools.map((tl) => (
                        <button
                          key={tl.key}
                          onClick={() => setWbTool(tl.key)}
                          title={tl.label}
                          className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg font-medium transition ${
                            wbTool === tl.key
                              ? 'bg-brand-600 text-[#FAF8F4] shadow-xs'
                              : 'bg-white border border-[#C3C6BF] text-[#33312E] hover:bg-[#ECE6D9]'
                          }`}
                        >
                          {tl.icon}
                          <span className="hidden 2xl:inline">{tl.label}</span>
                        </button>
                      ))}
                      <div className="h-5 w-px bg-[#C3C6BF] mx-1" />
                      <input
                        type="color"
                        value={wbColor}
                        onChange={(e) => setWbColor(e.target.value)}
                        className="w-7 h-7 rounded-lg cursor-pointer border border-[#C3C6BF] bg-white p-0.5"
                        title="Ink Color"
                      />
                      <input
                        type="range"
                        min="1"
                        max="12"
                        value={wbSize}
                        onChange={(e) => setWbSize(Number(e.target.value))}
                        className="w-16 accent-[#BC984E]"
                        title="Stroke Width"
                      />
                      <button
                        disabled={isStudentUser && !studentDrawAllowed}
                        onClick={() => {
                          const nextBg = wbBg === 'dots' ? 'lined' : wbBg === 'lined' ? 'blank' : 'dots';
                          setWbBg(nextBg);
                          uploadCurrentWbPage(wbPage, nextBg);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#C3C6BF] text-[#33312E] hover:bg-[#ECE6D9] font-medium disabled:opacity-50"
                        title="Board Grid Pattern"
                      >
                        <Grid3X3 className="w-3.5 h-3.5 text-brand-600" strokeWidth={1.75} />
                        <span className="capitalize">{wbBg}</span>
                      </button>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        disabled={isStudentUser && !studentDrawAllowed}
                        onClick={handleUndo}
                        title="Undo"
                        className="p-1.5 rounded-lg bg-white border border-[#C3C6BF] hover:bg-[#ECE6D9] text-[#33312E] disabled:opacity-50"
                      >
                        <Undo2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                      <button
                        disabled={isStudentUser && !studentDrawAllowed}
                        onClick={handleRedo}
                        title="Redo"
                        className="p-1.5 rounded-lg bg-white border border-[#C3C6BF] hover:bg-[#ECE6D9] text-[#33312E] disabled:opacity-50"
                      >
                        <Redo2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                      <button
                        disabled={isStudentUser && !studentDrawAllowed}
                        onClick={() => {
                          const c = canvasRef.current;
                          const ctx = c?.getContext('2d');
                          if (c && ctx) {
                            ctx.clearRect(0, 0, c.width, c.height);
                            uploadCurrentWbPage(wbPage);
                          }
                        }}
                        title="Clear Canvas"
                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#ECE6D9] text-[#33312E] border border-[#C3C6BF] hover:bg-[#DFD7C6] font-medium disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span className="hidden sm:inline">Clear</span>
                      </button>
                      <div className="h-5 w-px bg-[#C3C6BF] mx-1" />
                      <button
                        onClick={() => wbPage > 0 && switchWbPage(wbPage - 1)}
                        aria-label="Previous board page"
                        className="p-1.5 rounded-lg bg-white border border-[#C3C6BF] hover:bg-[#ECE6D9]"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                      <span className="font-mono text-[11px] px-1 tabular-nums text-[#5A5752]">
                        {wbPage + 1}/{wbPages.length}
                      </span>
                      <button
                        onClick={() => wbPage < wbPages.length - 1 && switchWbPage(wbPage + 1)}
                        aria-label="Next board page"
                        className="p-1.5 rounded-lg bg-white border border-[#C3C6BF] hover:bg-[#ECE6D9]"
                      >
                        <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                      <button
                        onClick={() => {
                          setWbPages((p) => [...p, null]);
                          addToast('Added new whiteboard page');
                        }}
                        title="Add Page"
                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-[#FAF8F4] font-medium"
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span className="hidden sm:inline">Page</span>
                      </button>
                      <button
                        onClick={() => setWbZoom((z) => (z === 100 ? 120 : 100))}
                        className="px-2 py-1.5 rounded-lg bg-white border border-[#C3C6BF] text-[#33312E] tabular-nums font-medium"
                      >
                        {wbZoom}%
                      </button>
                      <button
                        onClick={() => addToast('Whiteboard exported as PDF')}
                        title="Export PDF"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#786C5F] hover:bg-[#63584D] text-white font-medium"
                      >
                        <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span className="hidden md:inline">Export</span>
                      </button>
                    </div>
                  </div>

                  <div
                    className="flex-1 relative overflow-auto bg-white"
                    style={
                      wbBg === 'dots'
                        ? { backgroundImage: 'radial-gradient(#C3C6BF 1px, transparent 1px)', backgroundSize: '18px 18px' }
                        : wbBg === 'lined'
                        ? { backgroundImage: 'linear-gradient(transparent 31px, #ECE6D9 32px)', backgroundSize: '100% 32px' }
                        : undefined
                    }
                  >
                    <canvas
                      ref={canvasRef}
                      width={1100}
                      height={560}
                      onMouseDown={onDown}
                      onMouseMove={onMove}
                      onMouseUp={onUp}
                      onTouchStart={onDown}
                      onTouchMove={onMove}
                      onTouchEnd={onUp}
                      style={{ transform: `scale(${wbZoom / 100})`, transformOrigin: 'top left' }}
                      className="w-full h-full cursor-crosshair touch-none"
                    />
                    <div className="absolute bottom-2.5 start-3 text-[11px] text-[#78746E] pointer-events-none">
                      {cls.liveActivity || cls.title} · Student Draw: {studentDrawAllowed ? 'On' : 'Locked'}
                    </div>
                  </div>
                </>
              )}

              {/* 2. KITAB / BOOK READER STAGE (GALLERY & COMPUTER UPLOAD + LIVE SYNC TO STUDENTS) */}
              {isStageKitab && (() => {
                const safeKitabIdx = kitabItems.length > 0 ? Math.min(kitabIdx, kitabItems.length - 1) : 0;
                const localKitab = kitabItems[safeKitabIdx] || null;
                const activeKitab: ClassroomUploadedItem | null =
                  localKitab ||
                  (remoteKitabDoc
                    ? {
                        id: remoteKitabDoc.id,
                        name: remoteKitabDoc.title,
                        size: remoteKitabDoc.sizeLabel || 'Live Sync',
                        kind: remoteKitabDoc.kind,
                        url: remoteKitabDoc.dataUrl || '',
                        dataUrl: remoteKitabDoc.dataUrl,
                        textContent: remoteKitabDoc.textContent,
                      }
                    : null);
                const viewingRemoteKitab = !localKitab && Boolean(remoteKitabDoc);
                const pageBadge = localKitab
                  ? `Page / File ${safeKitabIdx + 1} of ${kitabItems.length} · ${localKitab.size}`
                  : remoteKitabDoc
                  ? `Live Shared Page ${remoteKitabDoc.pageIndex + 1} of ${remoteKitabDoc.totalPages} · Synced from Teacher`
                  : isStudentUser
                  ? 'Waiting for teacher to share a book or gallery page...'
                  : 'Select PDF books, scanned pages from gallery, or text files from your device.';

                return (
                  <div className="flex-1 flex flex-col bg-[#F7F4ED] text-[#33312E] p-4 md:p-5 overflow-hidden justify-between gap-3">
                    {!isStudentUser && !isAdminObserver && (
                      <input
                        ref={kitabInputRef}
                        type="file"
                        multiple
                        accept="image/*,.pdf,.txt,.md,.doc,.docx"
                        className="hidden"
                        onChange={handleKitabFilesSelected}
                      />
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#C3C6BF]/70">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-brand-600 truncate">
                          {activeKitab ? activeKitab.name : 'Kitab Reader — Live Shared Book Stage'}
                        </div>
                        <div className="text-[11px] text-[#66625C]">
                          {syncingMaterial ? 'Preparing & syncing page live to students...' : pageBadge}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {activeKitab?.kind === 'image' && activeKitab.url && (
                          <>
                            <button
                              type="button"
                              onClick={() => setKitabZoom((z) => Math.max(60, z - 20))}
                              className="p-1.5 rounded-lg bg-white border border-[#C3C6BF] hover:bg-[#ECE6D9]"
                              title="Zoom Out"
                            >
                              <ZoomOut className="w-3.5 h-3.5" strokeWidth={1.75} />
                            </button>
                            <span className="text-[11px] font-mono tabular-nums px-1">{kitabZoom}%</span>
                            <button
                              type="button"
                              onClick={() => setKitabZoom((z) => Math.min(200, z + 20))}
                              className="p-1.5 rounded-lg bg-white border border-[#C3C6BF] hover:bg-[#ECE6D9]"
                              title="Zoom In"
                            >
                              <ZoomIn className="w-3.5 h-3.5" strokeWidth={1.75} />
                            </button>
                            {!isStudentUser && !isAdminObserver && (
                              <Btn
                                size="sm"
                                variant="gold"
                                onClick={() => handleSyncImageToBoard(activeKitab.url)}
                              >
                                <PenTool className="w-3.5 h-3.5" strokeWidth={1.75} />
                                Sync Page to Live Board
                              </Btn>
                            )}
                          </>
                        )}
                        {!isStudentUser && !isAdminObserver && (
                          <>
                            <Btn
                              size="sm"
                              variant="primary"
                              onClick={() => kitabInputRef.current?.click()}
                            >
                              <Upload className="w-3.5 h-3.5" strokeWidth={1.75} />
                              {kitabItems.length > 0 ? 'Add Pages / Book' : 'Choose from Gallery / Computer'}
                            </Btn>
                            {(kitabItems.length > 0 || remoteKitabDoc) && (
                              <Btn
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  kitabItems.forEach((it) => {
                                    if (it.isBlobUrl && it.url.startsWith('blob:')) {
                                      URL.revokeObjectURL(it.url);
                                    }
                                  });
                                  setKitabItems([]);
                                  setKitabIdx(0);
                                  setKitabZoom(100);
                                  if (cloudRoomEnabled) {
                                    void deleteSharedMaterialFromFirestore(cls.id, 'kitab-active');
                                  }
                                }}
                              >
                                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                                Clear
                              </Btn>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {!activeKitab ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-[#C3C6BF] rounded-2xl bg-white/70 space-y-4">
                        <div className="w-14 h-14 rounded-2xl bg-[#ECE6D9] text-brand-600 flex items-center justify-center border border-[#C3C6BF]">
                          <BookOpenText className="w-7 h-7" strokeWidth={1.75} />
                        </div>
                        <div className="space-y-1.5 max-w-md">
                          <h3 className="text-base font-bold text-[#33312E]">
                            {isStudentUser ? 'Waiting for Teacher to Share Book' : 'Choose Book from Gallery or Computer'}
                          </h3>
                          <p className="text-xs text-[#66625C] leading-relaxed">
                            {isStudentUser
                              ? 'As soon as your teacher opens a Kitab page, PDF book, or gallery image, it will appear live right here.'
                              : 'No preset books are loaded. Pick scanned Kitab pages from your gallery, a PDF book, or notes from your computer to teach live.'}
                          </p>
                        </div>
                        {!isStudentUser && !isAdminObserver && (
                          <Btn
                            variant="gold"
                            onClick={() => kitabInputRef.current?.click()}
                          >
                            <Upload className="w-4 h-4" strokeWidth={1.75} />
                            Choose Book / Pages from Gallery or Computer
                          </Btn>
                        )}
                      </div>
                    ) : (
                      <div className="flex-1 min-h-0 flex flex-col overflow-auto rounded-2xl bg-white border border-[#C3C6BF] p-3">
                        {activeKitab.kind === 'image' && (
                          <div className="flex-1 overflow-auto flex items-center justify-center">
                            {activeKitab.url ? (
                              <img
                                src={activeKitab.url}
                                alt={activeKitab.name}
                                style={{ width: `${kitabZoom}%`, maxWidth: kitabZoom <= 100 ? '100%' : 'none' }}
                                className="max-h-full object-contain rounded-lg select-none"
                              />
                            ) : (
                              <div className="text-xs text-[#66625C]">Rendering page preview...</div>
                            )}
                          </div>
                        )}
                        {activeKitab.kind === 'pdf' && (
                          <div className="flex-1 flex flex-col gap-2 min-h-[360px]">
                            {activeKitab.url ? (
                              <>
                                <iframe
                                  title={activeKitab.name}
                                  src={activeKitab.url}
                                  className="w-full flex-1 min-h-[360px] rounded-xl border border-[#C3C6BF]/70 bg-white"
                                />
                                <div className="flex justify-end">
                                  <a
                                    href={activeKitab.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                                    Open PDF Full View
                                  </a>
                                </div>
                              </>
                            ) : (
                              <div className="text-xs text-[#66625C] m-auto">PDF page preview unavailable</div>
                            )}
                          </div>
                        )}
                        {activeKitab.kind === 'text' && (
                          <pre
                            dir="auto"
                            className="flex-1 whitespace-pre-wrap font-arabic text-base md:text-lg leading-loose text-[#33312E] p-3 overflow-auto"
                          >
                            {activeKitab.textContent || '(Empty text file)'}
                          </pre>
                        )}
                        {activeKitab.kind === 'other' && (
                          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-3">
                            <FileText className="w-10 h-10 text-brand-600" strokeWidth={1.75} />
                            <div className="text-sm font-bold">{activeKitab.name}</div>
                            <p className="text-xs text-[#66625C] max-w-sm">
                              {viewingRemoteKitab
                                ? 'Teacher shared this file. Click below to download or open on your device.'
                                : 'Preview directly supports PDF files, Images from Gallery, and TXT files. Click below to open or download this file.'}
                            </p>
                            {activeKitab.url && (
                              <a
                                href={activeKitab.url}
                                download={activeKitab.name}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold"
                              >
                                <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
                                Download / Open File
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {kitabItems.length > 0 && !isStudentUser && !isAdminObserver && (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <Btn
                            size="sm"
                            variant="outline"
                            disabled={safeKitabIdx === 0}
                            onClick={() => {
                              const nextIdx = Math.max(0, safeKitabIdx - 1);
                              setKitabIdx(nextIdx);
                              updateClassroomControls(cls.id, { kitabIdx: nextIdx });
                              void syncStageItemToCloud('kitab', kitabItems[nextIdx], nextIdx, kitabItems.length);
                            }}
                          >
                            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
                            Previous Page
                          </Btn>
                          <Btn
                            size="sm"
                            variant="outline"
                            disabled={safeKitabIdx >= kitabItems.length - 1}
                            onClick={() => {
                              const nextIdx = Math.min(kitabItems.length - 1, safeKitabIdx + 1);
                              setKitabIdx(nextIdx);
                              updateClassroomControls(cls.id, { kitabIdx: nextIdx });
                              void syncStageItemToCloud('kitab', kitabItems[nextIdx], nextIdx, kitabItems.length);
                            }}
                          >
                            Next Page
                            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </Btn>
                        </div>
                        <Btn size="sm" variant="outline" onClick={() => setStageModeSynced('Whiteboard')}>
                          Open Whiteboard
                        </Btn>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* 3. SLIDES / PDF PRESENTATION STAGE (GALLERY & COMPUTER UPLOAD + LIVE SYNC TO STUDENTS) */}
              {isStageSlides && (() => {
                const safeSlideIdx = slideItems.length > 0 ? Math.min(slideIdx, slideItems.length - 1) : 0;
                const localSlide = slideItems[safeSlideIdx] || null;
                const activeSlide: ClassroomUploadedItem | null =
                  localSlide ||
                  (remoteSlidesDoc
                    ? {
                        id: remoteSlidesDoc.id,
                        name: remoteSlidesDoc.title,
                        size: remoteSlidesDoc.sizeLabel || 'Live Sync',
                        kind: remoteSlidesDoc.kind,
                        url: remoteSlidesDoc.dataUrl || '',
                        dataUrl: remoteSlidesDoc.dataUrl,
                        textContent: remoteSlidesDoc.textContent,
                      }
                    : null);
                const slideHeading = localSlide
                  ? `${localSlide.name} · Slide ${safeSlideIdx + 1} of ${slideItems.length}`
                  : remoteSlidesDoc
                  ? `${remoteSlidesDoc.title} · Slide ${remoteSlidesDoc.pageIndex + 1} of ${remoteSlidesDoc.totalPages} (Live)`
                  : isStudentUser
                  ? `${mode} — Waiting for teacher slides`
                  : `${mode} — No Slides Selected`;

                return (
                  <div className="flex-1 flex flex-col bg-brand-600 text-[#ECE6D9] p-4 md:p-5 justify-between gap-3 overflow-hidden">
                    {!isStudentUser && !isAdminObserver && (
                      <input
                        ref={slidesInputRef}
                        type="file"
                        multiple
                        accept="image/*,.pdf,.ppt,.pptx"
                        className="hidden"
                        onChange={handleSlideFilesSelected}
                      />
                    )}
                    <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
                      <span className="text-[#ECE6D9] font-semibold tabular-nums truncate">
                        {syncingMaterial ? 'Syncing slide live...' : slideHeading}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {activeSlide?.kind === 'image' && activeSlide.url && (
                          <>
                            <button
                              type="button"
                              onClick={() => setSlideZoom((z) => Math.max(60, z - 20))}
                              className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/15 text-white"
                              title="Zoom Out"
                            >
                              <ZoomOut className="w-3.5 h-3.5" strokeWidth={1.75} />
                            </button>
                            <span className="text-[11px] font-mono tabular-nums px-1 text-white">{slideZoom}%</span>
                            <button
                              type="button"
                              onClick={() => setSlideZoom((z) => Math.min(200, z + 20))}
                              className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/15 text-white"
                              title="Zoom In"
                            >
                              <ZoomIn className="w-3.5 h-3.5" strokeWidth={1.75} />
                            </button>
                            {!isStudentUser && !isAdminObserver && (
                              <button
                                type="button"
                                onClick={() => handleSyncImageToBoard(activeSlide.url)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#BC984E] hover:bg-[#a6833e] text-white text-xs font-semibold transition"
                              >
                                <PenTool className="w-3.5 h-3.5" strokeWidth={1.75} />
                                Sync Slide to Live Board
                              </button>
                            )}
                          </>
                        )}
                        {!isStudentUser && !isAdminObserver && (
                          <>
                            <button
                              type="button"
                              onClick={() => slidesInputRef.current?.click()}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/15 text-xs font-medium text-white transition"
                            >
                              <Upload className="w-3.5 h-3.5" strokeWidth={1.75} />
                              {slideItems.length > 0 ? 'Add Slides / PDF' : 'Choose from Gallery / Computer'}
                            </button>
                            {(slideItems.length > 0 || remoteSlidesDoc) && (
                              <button
                                type="button"
                                onClick={() => {
                                  slideItems.forEach((it) => {
                                    if (it.isBlobUrl && it.url.startsWith('blob:')) {
                                      URL.revokeObjectURL(it.url);
                                    }
                                  });
                                  setSlideItems([]);
                                  setSlideIdx(0);
                                  setSlideZoom(100);
                                  if (cloudRoomEnabled) {
                                    void deleteSharedMaterialFromFirestore(cls.id, 'slides-active');
                                  }
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-medium text-white transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                                Clear
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {!activeSlide ? (
                      <div className="my-auto flex flex-col items-center justify-center text-center space-y-4 max-w-lg mx-auto p-6 rounded-2xl bg-white/10 border border-dashed border-white/30">
                        <div className="w-14 h-14 rounded-2xl bg-white/15 flex items-center justify-center border border-white/20">
                          <Presentation className="w-7 h-7 text-[#E8CF96]" strokeWidth={1.75} />
                        </div>
                        <div className="space-y-1.5">
                          <h2 className="text-lg md:text-xl font-bold text-white">
                            {isStudentUser ? 'Waiting for Teacher Slides' : 'Choose Slides or PDF from Gallery / Computer'}
                          </h2>
                          <p className="text-xs text-[#ECE6D9]/85 leading-relaxed">
                            {isStudentUser
                              ? 'Slides or PDF presentation pages shared by your teacher will show live here.'
                              : 'No preset slides are loaded. Select slide images from your gallery or upload a PDF presentation from your computer.'}
                          </p>
                        </div>
                        {!isStudentUser && !isAdminObserver && (
                          <Btn
                            variant="gold"
                            onClick={() => slidesInputRef.current?.click()}
                          >
                            <Upload className="w-4 h-4" strokeWidth={1.75} />
                            Choose Slides / PDF from Gallery or Computer
                          </Btn>
                        )}
                      </div>
                    ) : (
                      <div className="flex-1 min-h-0 flex flex-col overflow-auto rounded-2xl bg-[#2B2926]/60 border border-white/15 p-3">
                        {activeSlide.kind === 'image' && (
                          <div className="flex-1 overflow-auto flex items-center justify-center">
                            {activeSlide.url ? (
                              <img
                                src={activeSlide.url}
                                alt={activeSlide.name}
                                style={{ width: `${slideZoom}%`, maxWidth: slideZoom <= 100 ? '100%' : 'none' }}
                                className="max-h-full object-contain rounded-xl select-none"
                              />
                            ) : (
                              <div className="text-xs text-[#ECE6D9]/80">Rendering slide preview...</div>
                            )}
                          </div>
                        )}
                        {activeSlide.kind === 'pdf' && activeSlide.url && (
                          <div className="flex-1 flex flex-col gap-2 min-h-[360px]">
                            <iframe
                              title={activeSlide.name}
                              src={activeSlide.url}
                              className="w-full flex-1 min-h-[360px] rounded-xl border border-white/20 bg-white"
                            />
                            <div className="flex justify-end">
                              <a
                                href={activeSlide.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E8CF96] hover:underline"
                              >
                                <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                                Open PDF Full View
                              </a>
                            </div>
                          </div>
                        )}
                        {activeSlide.kind !== 'image' && activeSlide.kind !== 'pdf' && (
                          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-3">
                            <FileText className="w-10 h-10 text-[#E8CF96]" strokeWidth={1.75} />
                            <div className="text-sm font-bold text-white">{activeSlide.name}</div>
                            <p className="text-xs text-[#ECE6D9]/80 max-w-sm">
                              For instant slide viewing inside the browser stage, select slide images (JPG/PNG) or export your deck as PDF.
                            </p>
                            {activeSlide.url && (
                              <a
                                href={activeSlide.url}
                                download={activeSlide.name}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#BC984E] text-white text-xs font-semibold"
                              >
                                <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
                                Download / Open File
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {slideItems.length > 0 && !isStudentUser && !isAdminObserver && (
                      <div className="flex justify-center gap-2.5">
                        <Btn
                          size="sm"
                          variant="outline"
                          className="!text-white !border-white/25 !bg-white/10 hover:!bg-white/20"
                          disabled={safeSlideIdx === 0}
                          onClick={() => {
                            const nextIdx = Math.max(0, safeSlideIdx - 1);
                            setSlideIdx(nextIdx);
                            updateClassroomControls(cls.id, { slideIdx: nextIdx });
                            void syncStageItemToCloud('slides', slideItems[nextIdx], nextIdx, slideItems.length);
                          }}
                        >
                          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
                          Previous
                        </Btn>
                        <Btn
                          size="sm"
                          variant="gold"
                          disabled={safeSlideIdx >= slideItems.length - 1}
                          onClick={() => {
                            const nextIdx = Math.min(slideItems.length - 1, safeSlideIdx + 1);
                            setSlideIdx(nextIdx);
                            updateClassroomControls(cls.id, { slideIdx: nextIdx });
                            void syncStageItemToCloud('slides', slideItems[nextIdx], nextIdx, slideItems.length);
                          }}
                        >
                          Next Slide
                          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </Btn>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* 4. SCREEN SHARING STAGE */}
              {!isStageWhiteboard && !isStageSlides && !isStageKitab && (() => {
                const screenPresenter =
                  participants.find(
                    (p) =>
                      p.uid &&
                      p.uid !== fbUid &&
                      Boolean(remoteScreenStreams[p.uid]?.getVideoTracks().length)
                  ) ||
                  participants.find(
                    (p) =>
                      p.role === 'Teacher' &&
                      p.uid &&
                      p.uid !== fbUid &&
                      Boolean(remoteStreams[p.uid]?.getVideoTracks().length)
                  ) ||
                  participants.find(
                    (p) =>
                      p.role !== 'Student' &&
                      p.uid &&
                      p.uid !== fbUid &&
                      Boolean(remoteStreams[p.uid]?.getVideoTracks().length)
                  );
                const remoteScreenStream =
                  screenPresenter?.uid
                    ? remoteScreenStreams[screenPresenter.uid] ||
                      (isStageScreen ? remoteStreams[screenPresenter.uid] : null) ||
                      null
                    : null;
                const remotePresenter = screenPresenter;
                return (
                  <div className="flex-1 bg-[#33312E] text-[#ECE6D9] flex flex-col items-center justify-center p-6 text-center space-y-4">
                    {screenStream ? (
                      <div className="w-full max-w-4xl rounded-2xl overflow-hidden border border-[#C3C6BF]/30 bg-[#272522] aspect-video">
                        <StreamVideoTile
                          stream={screenStream}
                          muted
                          className="w-full h-full object-contain"
                        />
                      </div>
                    ) : remoteScreenStream ? (
                      <div className="w-full max-w-4xl rounded-2xl overflow-hidden border border-[#C3C6BF]/30 bg-[#272522] relative aspect-video">
                        <StreamVideoTile
                          stream={remoteScreenStream}
                          muted
                          className="w-full h-full object-contain"
                        />
                      </div>
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-brand-600/40 flex items-center justify-center border border-[#BC984E]/45">
                        {isStageScreen ? (
                          <Monitor className="w-7 h-7 text-[#E8CF96]" strokeWidth={1.75} />
                        ) : (
                          <BookOpen className="w-7 h-7 text-[#E8CF96]" strokeWidth={1.75} />
                        )}
                      </div>
                    )}
                    <h3 className="text-lg font-bold text-white">
                      {isStageScreen
                        ? `Screen Share: ${
                            activeShareSource ||
                            (remotePresenter ? `${remotePresenter.name}'s Screen` : 'Live Presentation')
                          }`
                        : `${mode} Active`}
                    </h3>
                    <p className="text-xs text-[#C3C6BF] max-w-md">
                      {isStageScreen && !screenStream && !remoteScreenStream
                        ? 'Waiting for presenter screen stream to connect...'
                        : 'Switch cleanly between Whiteboard, Kitab Reader, Slides, or Screen Sharing from the control bar below.'}
                    </p>
                    {(activeShareSource || screenStream) && !isStudentUser && (
                      <Btn
                        size="sm"
                        variant="danger"
                        onClick={() => {
                          screenStream?.getTracks().forEach((tr) => tr.stop());
                          setScreenStream(null);
                          setActiveShareSource(null);
                          setStageModeSynced('Whiteboard');
                        }}
                      >
                        Stop Sharing
                      </Btn>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* Mobile Side Video Strip */}
          {!isFullscreenStage && !isGalleryOnly && showVideoRail && (
            <div className="md:hidden flex items-center gap-2 overflow-x-auto pt-2 shrink-0">
              {participants.map((p, idx) => (
                <div key={p.id} className="w-36 shrink-0">
                  {renderParticipantTile(p, idx)}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT SIDE VIDEO RAIL */}
        {!isFullscreenStage && !isGalleryOnly && showVideoRail && (
          <aside className="hidden md:flex w-56 xl:w-64 bg-[#F7F4ED] border-s border-[#C3C6BF] p-3 flex-col gap-2.5 overflow-y-auto shrink-0">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#5A5752] px-0.5">
              <span>Live Cameras</span>
              <span className="tabular-nums">{participants.length}</span>
            </div>
            {participants.length === 0 ? (
              <div className="p-4 rounded-xl bg-white border border-dashed border-[#C3C6BF] text-center text-[11px] text-[#66625C]">
                Waiting for participants to join live...
              </div>
            ) : (
              participants.map((p, idx) => renderParticipantTile(p, idx))
            )}
          </aside>
        )}
      </div>

      {/* Floating Bottom Control Dock */}
      <footer className="px-3 pb-3 pt-1 flex items-center justify-center shrink-0">
        <div className="w-full max-w-5xl bg-[#33312E]/95 backdrop-blur-xl border border-[#C3C6BF]/30 rounded-2xl px-3 py-2 flex items-center justify-between gap-2 overflow-x-auto shadow-xl">
          {/* Audio & Video Controls */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                if (isStudentUser && !allowStudentMics) {
                  addToast('Microphone locked by teacher — raise hand to request speaking');
                  return;
                }
                setMicOn(!micOn);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition ${
                isStudentUser && !allowStudentMics
                  ? 'bg-white/5 text-[#C3C6BF]/60 cursor-not-allowed'
                  : micOn
                  ? 'bg-white/10 hover:bg-white/20 text-[#ECE6D9]'
                  : 'bg-[#4A2626] border border-[#F2BCBC]/50 text-[#FAD6D6] hover:bg-[#5B2E2E]'
              }`}
            >
              {micOn ? <Mic className="w-4 h-4" strokeWidth={1.75} /> : <MicOff className="w-4 h-4" strokeWidth={1.75} />}
              <span className="hidden sm:inline">{isStudentUser && !allowStudentMics ? 'Mic Locked' : micOn ? 'Mute' : 'Unmute'}</span>
            </button>

            <button
              onClick={() => {
                if (audioOnly) {
                  setAudioOnly(false);
                  setCamOn(true);
                } else {
                  setCamOn(!camOn);
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition ${
                camOn && !audioOnly
                  ? 'bg-white/10 hover:bg-white/20 text-[#ECE6D9]'
                  : 'bg-[#4A2626] border border-[#F2BCBC]/50 text-[#FAD6D6] hover:bg-[#5B2E2E]'
              }`}
            >
              {camOn && !audioOnly ? <Video className="w-4 h-4" strokeWidth={1.75} /> : <VideoOff className="w-4 h-4" strokeWidth={1.75} />}
              <span className="hidden sm:inline">{camOn && !audioOnly ? 'Camera' : 'Cam Off'}</span>
            </button>

            <button
              onClick={() => {
                const next = !audioOnly;
                setAudioOnly(next);
                if (next) setCamOn(false);
                addToast(next ? 'Audio-only mode enabled' : 'Video + Audio enabled');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition ${
                audioOnly ? 'bg-brand-600 text-[#FAF8F4]' : 'bg-white/10 hover:bg-white/15 text-[#ECE6D9]'
              }`}
            >
              <Headphones className="w-4 h-4" strokeWidth={1.75} />
              <span className="hidden md:inline">{audioOnly ? 'Audio-Only' : 'Audio Mode'}</span>
            </button>

            <button
              onClick={() => setDeviceModal(true)}
              aria-label="Audio and Video Settings"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-[#ECE6D9] transition"
            >
              <SlidersHorizontal className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>

          <div className="h-6 w-px bg-white/15 hidden md:block shrink-0" />

          {/* Teaching Stage Tools */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setStageModeSynced('Whiteboard')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition ${
                mode === 'Whiteboard' ? 'bg-brand-600 text-[#FAF8F4]' : 'bg-white/10 hover:bg-white/15 text-[#ECE6D9]'
              }`}
            >
              <PenTool className="w-4 h-4" strokeWidth={1.75} />
              <span className="hidden sm:inline">Board</span>
            </button>

            <button
              onClick={() => setStageModeSynced('Kitab Reader')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition ${
                mode === 'Kitab Reader' ? 'bg-brand-600 text-[#FAF8F4]' : 'bg-white/10 hover:bg-white/15 text-[#ECE6D9]'
              }`}
            >
              <BookOpenText className="w-4 h-4" strokeWidth={1.75} />
              <span className="hidden sm:inline">Kitab</span>
            </button>

            <button
              onClick={() => setStageModeSynced('Slide Presentation')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition ${
                isStageSlides ? 'bg-brand-600 text-[#FAF8F4]' : 'bg-white/10 hover:bg-white/15 text-[#ECE6D9]'
              }`}
            >
              <Presentation className="w-4 h-4" strokeWidth={1.75} />
              <span className="hidden sm:inline">Slides</span>
            </button>

            {!isStudentUser && (
              <button
                onClick={() => setScreenShareOpen(true)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition ${
                  isStageScreen ? 'bg-brand-600 text-[#FAF8F4]' : 'bg-white/10 hover:bg-white/15 text-[#ECE6D9]'
                }`}
              >
                <MonitorUp className="w-4 h-4" strokeWidth={1.75} />
                <span className="hidden sm:inline">Share</span>
              </button>
            )}

            <button
              onClick={() => {
                const next = !handRaised;
                setHandRaised(next);
                const targetName = activeStudent?.name || currentUser?.name;
                if (targetName) {
                  setParticipants((p) => p.map((x) => (x.name === targetName ? { ...x, hand: next } : x)));
                }
                addToast(next ? 'Hand raised — teacher notified' : 'Hand lowered');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition ${
                handRaised ? 'bg-[#BC984E] text-[#FAF8F4] font-semibold' : 'bg-white/10 hover:bg-white/15 text-[#ECE6D9]'
              }`}
            >
              <Hand className="w-4 h-4" strokeWidth={1.75} />
              <span className="hidden lg:inline">Raise Hand</span>
            </button>
          </div>

          {/* Light Red End / Leave Action */}
          <button
            onClick={() => setEndConfirm(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FDECEC] hover:bg-[#FAD6D6] border border-[#F2BCBC] text-[#B83B3E] text-xs font-bold whitespace-nowrap shrink-0 transition"
          >
            <PhoneOff className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>{isStudentUser ? 'Leave' : isAdminObserver ? 'Exit / End' : 'End Class'}</span>
          </button>
        </div>
      </footer>

      <Modal open={screenShareOpen} onClose={() => setScreenShareOpen(false)} title="Share Screen Inside Classroom">
        <div className="space-y-3 text-xs">
          <p className="text-[#66625C] dark:text-[#C3C6BF]">
            Select what you want to share inside this private academy classroom.
          </p>
          <div className="p-2.5 rounded-xl bg-[#F5F2EB] dark:bg-[#3D3A36] border border-[#C3C6BF]/70 dark:border-[#524E49] text-[11px] text-[#5C461B] dark:text-[#E7CF9B]">
            Note: Live screen capture requires a desktop browser (Chrome, Edge, or Firefox) in its own browser tab. Mobile phone browsers do not support screen sharing — use <strong>Kitab Reader</strong> or <strong>Slides</strong> to share PDF/gallery pages on mobile.
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            {['Entire Screen', 'Application Window', 'Browser Tab'].map((src) => (
              <button
                key={src}
                onClick={async () => {
                  setScreenShareOpen(false);
                  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getDisplayMedia) {
                    addToast('Screen sharing requires a desktop browser — use Kitab Reader or Slides on mobile.');
                    return;
                  }
                  try {
                    const stream = await navigator.mediaDevices.getDisplayMedia({
                      video: {
                        width: { ideal: 1920 },
                        height: { ideal: 1080 },
                        frameRate: { ideal: 24 },
                      },
                      audio: false,
                    });
                    screenStream?.getTracks().forEach((tr) => tr.stop());
                    const videoTrack = stream.getVideoTracks()[0];
                    if (videoTrack) {
                      videoTrack.onended = () => {
                        setScreenStream((cur) => {
                          if (cur === stream) {
                            setActiveShareSource(null);
                            setStageModeSynced('Whiteboard');
                            return null;
                          }
                          return cur;
                        });
                      };
                    }
                    setScreenStream(stream);
                    setActiveShareSource(src);
                    setStageModeSynced('Screen Sharing');
                    addToast(`Screen sharing started: ${src}`);
                  } catch (err) {
                    const blocked =
                      err instanceof Error &&
                      (err.name === 'NotAllowedError' || err.name === 'SecurityError');
                    addToast(
                      blocked
                        ? 'Screen share was cancelled or blocked — open app directly in its own desktop browser tab.'
                        : 'Unable to start screen capture right now.'
                    );
                  }
                }}
                className="p-4 rounded-xl border border-[#C3C6BF] dark:border-[#4D4A45] hover:border-brand-600 font-semibold space-y-2 flex flex-col items-center transition"
              >
                <Monitor className="w-7 h-7 text-brand-600 dark:text-[#BC984E]" strokeWidth={1.75} />
                <div>{src}</div>
              </button>
            ))}
          </div>
        </div>
      </Modal>

      <Modal open={deviceModal} onClose={() => setDeviceModal(false)} title="Audio & Video Devices">
        <div className="space-y-4 text-xs">
          <div>
            <label className="font-bold block mb-1">Microphone</label>
            <select
              value={selectedAudioDeviceId}
              onChange={(e) => setSelectedAudioDeviceId(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-[#C3C6BF] dark:bg-[#3D3A36] dark:border-[#524E49]"
            >
              <option value="">System Default Microphone</option>
              {audioDevices.map((d, idx) => (
                <option key={d.deviceId || idx} value={d.deviceId}>
                  {d.label || `Microphone ${idx + 1}`}
                </option>
              ))}
            </select>
            <div className="mt-2 space-y-1">
              <div className="flex justify-between text-[10px] text-[#66625C] dark:text-[#C3C6BF]">
                <span>Live Mic Input Level</span>
                <span>{micOn ? `${micLevel}%` : 'Muted'}</span>
              </div>
              <div className="h-2 rounded-full bg-[#ECE6D9] dark:bg-[#2F2C29] overflow-hidden">
                <div
                  className="h-full bg-brand-600 dark:bg-[#BC984E] transition-all duration-75"
                  style={{ width: `${micLevel}%` }}
                />
              </div>
            </div>
          </div>
          <div>
            <label className="font-bold block mb-1">Camera</label>
            <select
              value={selectedVideoDeviceId}
              onChange={(e) => setSelectedVideoDeviceId(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-[#C3C6BF] dark:bg-[#3D3A36] dark:border-[#524E49]"
            >
              <option value="">System Default Camera</option>
              {videoDevices.map((d, idx) => (
                <option key={d.deviceId || idx} value={d.deviceId}>
                  {d.label || `Camera ${idx + 1}`}
                </option>
              ))}
            </select>
          </div>
          <div className="p-2.5 rounded-xl bg-[#F5F2EB] dark:bg-[#3D3A36] border border-[#C3C6BF]/70 dark:border-[#524E49] text-[11px] flex flex-wrap items-center justify-between gap-2">
            <span>
              Mic: <strong>{mediaStatus.micReady ? 'Connected' : mediaStatus.micError || 'Initializing...'}</strong> · Peers: <strong>{mediaStatus.connectedPeerCount}</strong> · Media: <strong className="capitalize">{mediaStatus.iceState}</strong> (LiveKit Cloud)
            </span>
            <button
              type="button"
              onClick={() => {
                setMicRetryToken((n) => n + 1);
                setAudioUnlockSignal((n) => n + 1);
                setAudioBlocked(false);
                unlockRoomAudio();
              }}
              className="text-brand-700 dark:text-[#E7CF9B] font-bold hover:underline"
            >
              Reconnect Audio
            </button>
          </div>
          <Btn
            className="w-full"
            onClick={() => {
              setAudioUnlockSignal((n) => n + 1);
              setAudioBlocked(false);
              unlockRoomAudio();
              setDeviceModal(false);
            }}
          >
            Apply Device Settings
          </Btn>
        </div>
      </Modal>

      <Modal open={endConfirm} onClose={() => setEndConfirm(false)} title={isStudentUser ? 'Leave Live Classroom?' : 'Leave or End Live Class?'}>
        <div className="space-y-4 text-xs">
          <p className="text-[#5A5752] dark:text-[#C3C6BF]">
            {isStudentUser
              ? 'Leave this live lecture and return to your Student Portal?'
              : 'Ending the class terminates the active lecture session for all enrolled participants.'}
          </p>
          <div className="flex flex-wrap gap-2 justify-end">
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
              {isAdminObserver ? 'Return to Admin' : 'Leave Class'}
            </Btn>
            {!isStudentUser && (
              <Btn
                variant="danger"
                onClick={() => {
                  setEndConfirm(false);
                  localCamStream?.getTracks().forEach((tr) => tr.stop());
                  screenStream?.getTracks().forEach((tr) => tr.stop());
                  endLiveClassSession(cls.id);
                }}
              >
                End Class for Everyone
              </Btn>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};
