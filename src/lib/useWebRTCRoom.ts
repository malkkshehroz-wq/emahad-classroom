import { useEffect, useRef, useState } from 'react';
import { RoomParticipant, RoomSignal, Teacher, UserRole } from '../types';
import {
  deleteWebRTCSignal,
  joinRoomPresence,
  leaveRoomPresence,
  sendWebRTCSignal,
  subscribeIncomingWebRTCSignals,
  subscribeRoomParticipants,
  updateRoomParticipantSelf,
} from './firebaseClassroomSync';

const ICE_CONFIG: RTCConfiguration = {
  iceServers: [
    {
      urls: [
        'stun:stun.l.google.com:19302',
        'stun:stun1.l.google.com:19302',
        'stun:stun2.l.google.com:19302',
        'stun:stun3.l.google.com:19302',
        'stun:stun4.l.google.com:19302',
      ],
    },
  ],
};

export interface UseWebRTCRoomOptions {
  classId: string;
  myUid: string | null;
  myName: string;
  myRole: UserRole;
  enabled: boolean;
  isObserver: boolean;
  micOn: boolean;
  camOn: boolean;
  audioOnly: boolean;
  handRaised: boolean;
  screenStream: MediaStream | null;
  audioDeviceId?: string;
  videoDeviceId?: string;
  micRetryToken?: number;
  onForcedMute?: () => void;
}

export interface WebRTCMediaStatus {
  micReady: boolean;
  micError: string | null;
  camError: string | null;
  connectedPeerCount: number;
}

interface PeerEntry {
  pc: RTCPeerConnection;
  pendingIce: RTCIceCandidateInit[];
  remoteStream: MediaStream;
  makingOffer: boolean;
  ignoreOffer: boolean;
  isSettingRemoteAnswerPending: boolean;
  offerSent: boolean;
  fallbackTimer?: number;
  restartAttempted?: boolean;
}

export type TeacherUidLookup = Pick<Teacher, 'id' | 'firebaseUid'>[];

function extractSignalTimestamp(signalId: string): number | null {
  const parts = signalId.split('-');
  if (parts.length >= 2) {
    const num = Number(parts[1]);
    if (Number.isFinite(num) && num > 1_000_000_000_000) {
      return num;
    }
  }
  return null;
}

export function useWebRTCRoom({
  classId,
  myUid,
  myName,
  myRole,
  enabled,
  isObserver,
  micOn,
  camOn,
  audioOnly,
  handRaised,
  screenStream,
  audioDeviceId,
  videoDeviceId,
  micRetryToken = 0,
  onForcedMute,
}: UseWebRTCRoomOptions) {
  const [roomParticipants, setRoomParticipants] = useState<RoomParticipant[]>([]);
  const [localCamStream, setLocalCamStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [mediaStatus, setMediaStatus] = useState<WebRTCMediaStatus>({
    micReady: false,
    micError: null,
    camError: null,
    connectedPeerCount: 0,
  });

  const localAudioStreamRef = useRef<MediaStream | null>(null);
  const localCamStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(screenStream);
  const micOnRef = useRef(micOn);
  const camOnRef = useRef(camOn);
  const audioOnlyRef = useRef(audioOnly);
  const handRaisedRef = useRef(handRaised);
  const onForcedMuteRef = useRef(onForcedMute);
  const lastCloudMicRef = useRef<boolean | null>(null);
  const peersRef = useRef<Map<string, PeerEntry>>(new Map());
  const signalChainsRef = useRef<Map<string, Promise<void>>>(new Map());
  const processedSignalsRef = useRef<Set<string>>(new Set());

  screenStreamRef.current = screenStream;
  micOnRef.current = micOn;
  camOnRef.current = camOn;
  audioOnlyRef.current = audioOnly;
  handRaisedRef.current = handRaised;
  onForcedMuteRef.current = onForcedMute;

  const getActiveAudioTrack = (): MediaStreamTrack | null => {
    const tr = localAudioStreamRef.current?.getAudioTracks()[0] || null;
    if (tr && tr.readyState === 'live') {
      tr.enabled = Boolean(micOnRef.current && !isObserver);
      return tr;
    }
    return null;
  };

  const getActiveVideoTrack = (): MediaStreamTrack | null => {
    const screenTrack = screenStreamRef.current?.getVideoTracks()[0] || null;
    if (screenTrack && screenTrack.readyState === 'live') {
      screenTrack.enabled = true;
      return screenTrack;
    }
    const camTrack = localCamStreamRef.current?.getVideoTracks()[0] || null;
    if (camTrack && camTrack.readyState === 'live') {
      const shouldSend = Boolean(camOnRef.current && !audioOnlyRef.current && !isObserver);
      camTrack.enabled = shouldSend;
      return shouldSend ? camTrack : null;
    }
    return null;
  };

  const applyLocalTracksToPeer = async (pc: RTCPeerConnection) => {
    const audioTrack = getActiveAudioTrack();
    const videoTrack = getActiveVideoTrack();
    const transceivers = pc.getTransceivers();
    for (const tx of transceivers) {
      const kind = tx.receiver.track?.kind || tx.sender.track?.kind;
      if (kind === 'audio' || kind === 'video') {
        if (tx.direction !== 'sendrecv') {
          try {
            tx.direction = 'sendrecv';
          } catch {
            // Ignore if transceiver closed
          }
        }
        const desiredTrack = kind === 'audio' ? audioTrack : videoTrack;
        if (tx.sender.track !== desiredTrack) {
          await tx.sender.replaceTrack(desiredTrack).catch(() => undefined);
        }
      }
    }
  };

  const syncTracksToAllPeers = () => {
    peersRef.current.forEach((entry) => {
      void applyLocalTracksToPeer(entry.pc);
    });
  };

  const publishRemoteStreamsSnapshot = () => {
    const next: Record<string, MediaStream> = {};
    let connected = 0;
    peersRef.current.forEach((entry, uid) => {
      if (
        entry.pc.connectionState === 'connected' ||
        entry.pc.iceConnectionState === 'connected' ||
        entry.pc.iceConnectionState === 'completed'
      ) {
        connected += 1;
      }
      const liveTracks = entry.remoteStream
        .getTracks()
        .filter((tr) => tr.readyState !== 'ended');
      if (liveTracks.length > 0) {
        next[uid] = new MediaStream(liveTracks);
      }
    });
    setRemoteStreams(next);
    setMediaStatus((prev) =>
      prev.connectedPeerCount === connected
        ? prev
        : { ...prev, connectedPeerCount: connected }
    );
  };

  // Acquire local microphone stream once per active non-observer session (or device retry)
  useEffect(() => {
    if (
      !enabled ||
      isObserver ||
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      localAudioStreamRef.current?.getTracks().forEach((t) => t.stop());
      localAudioStreamRef.current = null;
      setMediaStatus((prev) => ({
        ...prev,
        micReady: false,
        micError: isObserver ? null : prev.micError,
      }));
      return;
    }

    let cancelled = false;
    let acquired: MediaStream | null = null;

    const acquireMic = async () => {
      const preferredConstraints: MediaStreamConstraints = {
        audio: audioDeviceId
          ? {
              deviceId: { exact: audioDeviceId },
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            }
          : {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
        video: false,
      };
      try {
        return await navigator.mediaDevices.getUserMedia(preferredConstraints);
      } catch {
        return await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      }
    };

    void acquireMic()
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        acquired = stream;
        stream.getAudioTracks().forEach((t) => {
          t.enabled = Boolean(micOnRef.current && !isObserver);
        });
        localAudioStreamRef.current = stream;
        setMediaStatus((prev) => ({ ...prev, micReady: true, micError: null }));
        syncTracksToAllPeers();
      })
      .catch((err) => {
        if (cancelled) return;
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Microphone permission blocked by browser.'
            : 'Microphone unavailable — check headset or browser permissions.';
        setMediaStatus((prev) => ({ ...prev, micReady: false, micError: msg }));
      });

    return () => {
      cancelled = true;
      acquired?.getTracks().forEach((t) => t.stop());
      if (localAudioStreamRef.current === acquired) {
        localAudioStreamRef.current = null;
      }
    };
  }, [enabled, isObserver, classId, audioDeviceId, micRetryToken]);

  // Acquire / release local camera stream based on camOn & audioOnly
  useEffect(() => {
    if (
      !enabled ||
      !camOn ||
      audioOnly ||
      isObserver ||
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      localCamStreamRef.current?.getTracks().forEach((t) => t.stop());
      localCamStreamRef.current = null;
      setLocalCamStream(null);
      setMediaStatus((prev) => ({ ...prev, camError: null }));
      syncTracksToAllPeers();
      return;
    }

    let cancelled = false;
    let acquired: MediaStream | null = null;

    const acquireCam = async () => {
      const preferred: MediaStreamConstraints = {
        video: videoDeviceId
          ? {
              deviceId: { exact: videoDeviceId },
              width: { ideal: 640 },
              height: { ideal: 360 },
            }
          : { width: { ideal: 640 }, height: { ideal: 360 } },
        audio: false,
      };
      try {
        return await navigator.mediaDevices.getUserMedia(preferred);
      } catch {
        return await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
    };

    void acquireCam()
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        acquired = stream;
        localCamStreamRef.current = stream;
        setLocalCamStream(stream);
        setMediaStatus((prev) => ({ ...prev, camError: null }));
        syncTracksToAllPeers();
      })
      .catch((err) => {
        if (cancelled) return;
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Camera permission blocked.'
            : 'Camera unavailable.';
        setMediaStatus((prev) => ({ ...prev, camError: msg }));
      });

    return () => {
      cancelled = true;
      acquired?.getTracks().forEach((t) => t.stop());
      if (localCamStreamRef.current === acquired) {
        localCamStreamRef.current = null;
        setLocalCamStream(null);
        syncTracksToAllPeers();
      }
    };
  }, [enabled, camOn, audioOnly, isObserver, videoDeviceId]);

  // Toggle audio mute immediately & push camera / screen share swaps to all peers
  useEffect(() => {
    localAudioStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = Boolean(micOn && !isObserver);
    });
    syncTracksToAllPeers();
  }, [micOn, camOn, audioOnly, screenStream, isObserver]);

  // Join room presence, handle Perfect Negotiation WebRTC mesh & Firestore signaling
  useEffect(() => {
    if (!enabled || !myUid || !classId) {
      setRoomParticipants([]);
      setRemoteStreams({});
      setMediaStatus((prev) => ({ ...prev, connectedPeerCount: 0 }));
      return;
    }

    let cancelled = false;
    lastCloudMicRef.current = null;
    processedSignalsRef.current.clear();
    signalChainsRef.current.clear();

    const enqueuePeerTask = (remoteUid: string, task: () => Promise<void>) => {
      const prev = signalChainsRef.current.get(remoteUid) || Promise.resolve();
      const next = prev.then(task, task).catch(() => undefined);
      signalChainsRef.current.set(remoteUid, next);
      return next;
    };

    const createPeer = (remoteUid: string, addInitialTransceivers: boolean): PeerEntry => {
      const existing = peersRef.current.get(remoteUid);
      if (existing) return existing;

      const pc = new RTCPeerConnection(ICE_CONFIG);
      const remoteStream = new MediaStream();
      const entry: PeerEntry = {
        pc,
        pendingIce: [],
        remoteStream,
        makingOffer: false,
        ignoreOffer: false,
        isSettingRemoteAnswerPending: false,
        offerSent: false,
      };
      peersRef.current.set(remoteUid, entry);

      if (addInitialTransceivers) {
        const audioTx = pc.addTransceiver('audio', { direction: 'sendrecv' });
        const videoTx = pc.addTransceiver('video', { direction: 'sendrecv' });
        const audioTrack = getActiveAudioTrack();
        const videoTrack = getActiveVideoTrack();
        if (audioTrack) void audioTx.sender.replaceTrack(audioTrack).catch(() => undefined);
        if (videoTrack) void videoTx.sender.replaceTrack(videoTrack).catch(() => undefined);
      }

      pc.ontrack = (ev) => {
        if (!ev.track) return;
        // Replace older ended or same-kind track cleanly so audio/screen swap triggers fresh stream
        remoteStream
          .getTracks()
          .filter((t) => t.kind === ev.track.kind && t.id !== ev.track.id)
          .forEach((oldTrack) => remoteStream.removeTrack(oldTrack));
        if (!remoteStream.getTracks().some((t) => t.id === ev.track.id)) {
          remoteStream.addTrack(ev.track);
        }
        ev.track.onunmute = () => {
          if (!cancelled) publishRemoteStreamsSnapshot();
        };
        ev.track.onended = () => {
          if (!cancelled) publishRemoteStreamsSnapshot();
        };
        publishRemoteStreamsSnapshot();
      };

      pc.onicecandidate = (ev) => {
        if (ev.candidate && !cancelled) {
          void sendWebRTCSignal(classId, {
            toUid: remoteUid,
            type: 'ice',
            payload: JSON.stringify(ev.candidate.toJSON()),
          });
        }
      };

      pc.onconnectionstatechange = () => {
        if (cancelled) return;
        publishRemoteStreamsSnapshot();
        if (pc.connectionState === 'failed' && !entry.restartAttempted) {
          entry.restartAttempted = true;
          void enqueuePeerTask(remoteUid, async () => {
            if (cancelled || peersRef.current.get(remoteUid) !== entry) return;
            await sendOfferToPeer(remoteUid, true);
          });
        }
      };

      pc.oniceconnectionstatechange = () => {
        if (!cancelled) publishRemoteStreamsSnapshot();
      };

      return entry;
    };

    const removePeer = (remoteUid: string) => {
      const entry = peersRef.current.get(remoteUid);
      if (!entry) return;
      if (entry.fallbackTimer) {
        window.clearTimeout(entry.fallbackTimer);
      }
      entry.pc.onicecandidate = null;
      entry.pc.ontrack = null;
      entry.pc.onconnectionstatechange = null;
      entry.pc.oniceconnectionstatechange = null;
      entry.pc.close();
      peersRef.current.delete(remoteUid);
      signalChainsRef.current.delete(remoteUid);
      publishRemoteStreamsSnapshot();
    };

    const sendOfferToPeer = async (remoteUid: string, iceRestart = false) => {
      if (cancelled) return;
      const entry = peersRef.current.get(remoteUid) || createPeer(remoteUid, true);
      const { pc } = entry;
      if (pc.getTransceivers().length === 0) {
        pc.addTransceiver('audio', { direction: 'sendrecv' });
        pc.addTransceiver('video', { direction: 'sendrecv' });
      }
      if (!iceRestart && pc.signalingState !== 'stable') return;
      entry.makingOffer = true;
      entry.offerSent = true;
      try {
        await applyLocalTracksToPeer(pc);
        const offer = await pc.createOffer(iceRestart ? { iceRestart: true } : undefined);
        if (cancelled || (pc.signalingState !== 'stable' && !iceRestart)) return;
        await pc.setLocalDescription(offer);
        await sendWebRTCSignal(classId, {
          toUid: remoteUid,
          type: 'offer',
          payload: JSON.stringify(pc.localDescription),
        });
      } catch {
        entry.offerSent = false;
      } finally {
        entry.makingOffer = false;
      }
    };

    const handleSignal = async (sig: RoomSignal) => {
      if (cancelled || processedSignalsRef.current.has(sig.id)) return;
      processedSignalsRef.current.add(sig.id);
      void deleteWebRTCSignal(classId, sig.id);

      // Ignore stale signals left in Firestore from closed tabs (> 90s old)
      const sigTs = extractSignalTimestamp(sig.id);
      if (sigTs !== null && Date.now() - sigTs > 90_000) {
        return;
      }

      const remoteUid = sig.fromUid;
      if (!remoteUid || remoteUid === myUid) return;

      const polite = myUid > remoteUid;
      const entry = peersRef.current.get(remoteUid) || createPeer(remoteUid, false);
      const { pc } = entry;

      if (entry.fallbackTimer) {
        window.clearTimeout(entry.fallbackTimer);
        entry.fallbackTimer = undefined;
      }

      try {
        if (sig.type === 'offer') {
          const readyForOffer =
            !entry.makingOffer &&
            (pc.signalingState === 'stable' || entry.isSettingRemoteAnswerPending);
          const offerCollision = !readyForOffer;
          entry.ignoreOffer = !polite && offerCollision;
          if (entry.ignoreOffer) {
            return;
          }

          const desc = JSON.parse(sig.payload) as RTCSessionDescriptionInit;
          if (pc.signalingState !== 'stable') {
            await pc.setLocalDescription({ type: 'rollback' }).catch(() => undefined);
          }
          await pc.setRemoteDescription(new RTCSessionDescription(desc));
          await applyLocalTracksToPeer(pc);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          entry.offerSent = true;
          await sendWebRTCSignal(classId, {
            toUid: remoteUid,
            type: 'answer',
            payload: JSON.stringify(pc.localDescription),
          });
          while (entry.pendingIce.length > 0) {
            const cand = entry.pendingIce.shift();
            if (cand) await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => undefined);
          }
        } else if (sig.type === 'answer') {
          if (pc.signalingState === 'have-local-offer') {
            const desc = JSON.parse(sig.payload) as RTCSessionDescriptionInit;
            entry.isSettingRemoteAnswerPending = true;
            try {
              await pc.setRemoteDescription(new RTCSessionDescription(desc));
            } finally {
              entry.isSettingRemoteAnswerPending = false;
            }
            while (entry.pendingIce.length > 0) {
              const cand = entry.pendingIce.shift();
              if (cand) await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => undefined);
            }
          }
        } else if (sig.type === 'ice') {
          if (entry.ignoreOffer) return;
          const cand = JSON.parse(sig.payload) as RTCIceCandidateInit;
          if (pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => undefined);
          } else {
            entry.pendingIce.push(cand);
          }
        }
      } catch {
        // Ignore stale or superseded WebRTC negotiation messages
      }
    };

    void joinRoomPresence(classId, {
      name: myName,
      role: myRole,
      mic: isObserver ? false : micOnRef.current,
      cam: isObserver ? false : camOnRef.current,
      audioOnly: audioOnlyRef.current,
      hand: handRaisedRef.current,
    });

    const unsubParticipants = subscribeRoomParticipants(classId, (list) => {
      if (cancelled) return;
      setRoomParticipants(list);

      const meRow = list.find((p) => p.uid === myUid);
      if (meRow && !isObserver) {
        if (lastCloudMicRef.current === true && meRow.mic === false && micOnRef.current === true) {
          onForcedMuteRef.current?.();
        }
        lastCloudMicRef.current = meRow.mic;
      }

      const activeRemoteUids = new Set(list.filter((p) => p.uid !== myUid).map((p) => p.uid));

      // Remove stale peers that left the room
      Array.from(peersRef.current.keys()).forEach((uid) => {
        if (!activeRemoteUids.has(uid)) {
          removePeer(uid);
        }
      });

      // Connect to active remote peers (lower UID offers immediately; higher UID falls back after 2.8s if rejoin occurred)
      activeRemoteUids.forEach((remoteUid) => {
        const isPrimaryOfferer = myUid < remoteUid;
        const existing = peersRef.current.get(remoteUid);
        const entry = existing || createPeer(remoteUid, isPrimaryOfferer);
        if (isPrimaryOfferer && !entry.offerSent && entry.pc.signalingState === 'stable') {
          void enqueuePeerTask(remoteUid, () => sendOfferToPeer(remoteUid, false));
        } else if (!isPrimaryOfferer && !entry.offerSent && !entry.fallbackTimer) {
          entry.fallbackTimer = window.setTimeout(() => {
            if (cancelled) return;
            const current = peersRef.current.get(remoteUid);
            if (current && !current.pc.remoteDescription && !current.offerSent) {
              void enqueuePeerTask(remoteUid, () => sendOfferToPeer(remoteUid, false));
            }
          }, 2800);
        }
      });
    });

    const unsubSignals = subscribeIncomingWebRTCSignals(classId, myUid, (signals) => {
      signals.forEach((sig) => {
        const remoteUid = sig.fromUid || '_unknown';
        void enqueuePeerTask(remoteUid, () => handleSignal(sig));
      });
    });

    return () => {
      cancelled = true;
      unsubParticipants();
      unsubSignals();
      Array.from(peersRef.current.keys()).forEach((uid) => removePeer(uid));
      void leaveRoomPresence(classId);
    };
  }, [classId, myUid, myName, myRole, enabled, isObserver]);

  // Sync own presence toggles (mic, cam, audioOnly, hand) to Firestore
  useEffect(() => {
    if (!enabled || !myUid || !classId || isObserver) return;
    void updateRoomParticipantSelf(classId, {
      mic: micOn,
      cam: camOn,
      audioOnly,
      hand: handRaised,
    });
  }, [enabled, myUid, classId, isObserver, micOn, camOn, audioOnly, handRaised]);

  return {
    roomParticipants,
    localCamStream,
    remoteStreams,
    mediaStatus,
  };
}
