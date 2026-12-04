import { useEffect, useRef, useState } from 'react';
import { RoomParticipant, RoomSignal, UserRole } from '../types';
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
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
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
  onForcedMute?: () => void;
}

interface PeerEntry {
  pc: RTCPeerConnection;
  pendingIce: RTCIceCandidateInit[];
  remoteStream: MediaStream;
  isOfferer: boolean;
  offerSent: boolean;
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
  onForcedMute,
}: UseWebRTCRoomOptions) {
  const [roomParticipants, setRoomParticipants] = useState<RoomParticipant[]>([]);
  const [localCamStream, setLocalCamStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});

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
  const processedSignalsRef = useRef<Set<string>>(new Set());

  screenStreamRef.current = screenStream;
  micOnRef.current = micOn;
  camOnRef.current = camOn;
  audioOnlyRef.current = audioOnly;
  handRaisedRef.current = handRaised;
  onForcedMuteRef.current = onForcedMute;

  const getActiveAudioTrack = (): MediaStreamTrack | null => {
    const tr = localAudioStreamRef.current?.getAudioTracks()[0] || null;
    if (tr) {
      tr.enabled = Boolean(micOnRef.current && !isObserver);
    }
    return tr;
  };

  const getActiveVideoTrack = (): MediaStreamTrack | null => {
    const screenTrack = screenStreamRef.current?.getVideoTracks()[0] || null;
    if (screenTrack) return screenTrack;
    const camTrack = localCamStreamRef.current?.getVideoTracks()[0] || null;
    if (camTrack) {
      camTrack.enabled = Boolean(camOnRef.current && !audioOnlyRef.current && !isObserver);
    }
    return camOnRef.current && !audioOnlyRef.current && !isObserver ? camTrack : null;
  };

  const applyLocalTracksToPeer = async (pc: RTCPeerConnection) => {
    const audioTrack = getActiveAudioTrack();
    const videoTrack = getActiveVideoTrack();
    const transceivers = pc.getTransceivers();
    for (const tx of transceivers) {
      const kind = tx.receiver.track?.kind || tx.sender.track?.kind;
      if (kind === 'audio') {
        await tx.sender.replaceTrack(audioTrack).catch(() => undefined);
      } else if (kind === 'video') {
        await tx.sender.replaceTrack(videoTrack).catch(() => undefined);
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
    peersRef.current.forEach((entry, uid) => {
      if (entry.remoteStream.getTracks().length > 0) {
        next[uid] = entry.remoteStream;
      }
    });
    setRemoteStreams(next);
  };

  // Acquire local microphone stream once per active non-observer session
  useEffect(() => {
    if (!enabled || isObserver || typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      localAudioStreamRef.current?.getTracks().forEach((t) => t.stop());
      localAudioStreamRef.current = null;
      return;
    }
    let cancelled = false;
    navigator.mediaDevices
      .getUserMedia({ audio: true, video: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        stream.getAudioTracks().forEach((t) => {
          t.enabled = micOnRef.current;
        });
        localAudioStreamRef.current = stream;
        syncTracksToAllPeers();
      })
      .catch(() => {
        // Microphone permission denied or unavailable: remain receive-only
      });

    return () => {
      cancelled = true;
      localAudioStreamRef.current?.getTracks().forEach((t) => t.stop());
      localAudioStreamRef.current = null;
    };
  }, [enabled, isObserver, classId]);

  // Acquire / release local camera stream based on camOn & audioOnly
  useEffect(() => {
    if (
      !camOn ||
      audioOnly ||
      isObserver ||
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      localCamStreamRef.current?.getTracks().forEach((t) => t.stop());
      localCamStreamRef.current = null;
      setLocalCamStream(null);
      syncTracksToAllPeers();
      return;
    }
    let cancelled = false;
    let acquired: MediaStream | null = null;
    navigator.mediaDevices
      .getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 360 } }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        acquired = stream;
        localCamStreamRef.current = stream;
        setLocalCamStream(stream);
        syncTracksToAllPeers();
      })
      .catch(() => {
        // Fallback gracefully to avatar tile when camera unavailable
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
  }, [camOn, audioOnly, isObserver]);

  // Toggle audio mute immediately & push screen share swaps to all peers
  useEffect(() => {
    localAudioStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = Boolean(micOn && !isObserver);
    });
    syncTracksToAllPeers();
  }, [micOn, camOn, audioOnly, screenStream, isObserver]);

  // Join room presence, handle WebRTC mesh & Firestore signaling
  useEffect(() => {
    if (!enabled || !myUid || !classId) {
      setRoomParticipants([]);
      setRemoteStreams({});
      return;
    }

    let cancelled = false;
    lastCloudMicRef.current = null;
    processedSignalsRef.current.clear();

    const createPeer = (remoteUid: string, isOfferer: boolean): PeerEntry => {
      const existing = peersRef.current.get(remoteUid);
      if (existing) return existing;

      const pc = new RTCPeerConnection(ICE_CONFIG);
      const remoteStream = new MediaStream();
      const entry: PeerEntry = {
        pc,
        pendingIce: [],
        remoteStream,
        isOfferer,
        offerSent: false,
      };
      peersRef.current.set(remoteUid, entry);

      if (isOfferer) {
        const audioTx = pc.addTransceiver('audio', { direction: 'sendrecv' });
        const videoTx = pc.addTransceiver('video', { direction: 'sendrecv' });
        const audioTrack = getActiveAudioTrack();
        const videoTrack = getActiveVideoTrack();
        if (audioTrack) void audioTx.sender.replaceTrack(audioTrack).catch(() => undefined);
        if (videoTrack) void videoTx.sender.replaceTrack(videoTrack).catch(() => undefined);
      }

      pc.ontrack = (ev) => {
        if (ev.track && !remoteStream.getTracks().some((t) => t.id === ev.track.id)) {
          remoteStream.addTrack(ev.track);
        }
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
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          publishRemoteStreamsSnapshot();
        }
      };

      return entry;
    };

    const removePeer = (remoteUid: string) => {
      const entry = peersRef.current.get(remoteUid);
      if (!entry) return;
      entry.pc.onicecandidate = null;
      entry.pc.ontrack = null;
      entry.pc.close();
      peersRef.current.delete(remoteUid);
      publishRemoteStreamsSnapshot();
    };

    const handleSignal = async (sig: RoomSignal) => {
      if (cancelled || processedSignalsRef.current.has(sig.id)) return;
      processedSignalsRef.current.add(sig.id);
      void deleteWebRTCSignal(classId, sig.id);

      const remoteUid = sig.fromUid;
      if (!remoteUid || remoteUid === myUid) return;

      const isOfferer = myUid < remoteUid;
      const entry = peersRef.current.get(remoteUid) || createPeer(remoteUid, isOfferer);
      const { pc } = entry;

      try {
        if (sig.type === 'offer') {
          const desc = JSON.parse(sig.payload) as RTCSessionDescriptionInit;
          if (pc.signalingState !== 'stable') {
            await pc.setLocalDescription({ type: 'rollback' }).catch(() => undefined);
          }
          await pc.setRemoteDescription(new RTCSessionDescription(desc));
          await applyLocalTracksToPeer(pc);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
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
            await pc.setRemoteDescription(new RTCSessionDescription(desc));
            while (entry.pendingIce.length > 0) {
              const cand = entry.pendingIce.shift();
              if (cand) await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => undefined);
            }
          }
        } else if (sig.type === 'ice') {
          const cand = JSON.parse(sig.payload) as RTCIceCandidateInit;
          if (pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => undefined);
          } else {
            entry.pendingIce.push(cand);
          }
        }
      } catch {
        // Ignore stale WebRTC negotiation messages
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

      // Connect to active remote peers (deterministic offerer: myUid < remoteUid)
      activeRemoteUids.forEach((remoteUid) => {
        const isOfferer = myUid < remoteUid;
        const entry = peersRef.current.get(remoteUid) || createPeer(remoteUid, isOfferer);
        if (isOfferer && !entry.offerSent && entry.pc.signalingState === 'stable') {
          entry.offerSent = true;
          void (async () => {
            try {
              await applyLocalTracksToPeer(entry.pc);
              const offer = await entry.pc.createOffer();
              await entry.pc.setLocalDescription(offer);
              await sendWebRTCSignal(classId, {
                toUid: remoteUid,
                type: 'offer',
                payload: JSON.stringify(entry.pc.localDescription),
              });
            } catch {
              entry.offerSent = false;
            }
          })();
        }
      });
    });

    const unsubSignals = subscribeIncomingWebRTCSignals(classId, myUid, (signals) => {
      signals.forEach((sig) => {
        void handleSignal(sig);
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
  };
}
