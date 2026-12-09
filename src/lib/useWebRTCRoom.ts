import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ConnectionState,
  LocalAudioTrack,
  LocalVideoTrack,
  Room,
  RoomEvent,
  Track,
  VideoPresets,
  createLocalAudioTrack,
  createLocalVideoTrack,
} from 'livekit-client';
import { RoomParticipant, Teacher, UserRole } from '../types';
import { auth } from './firebase';
import {
  joinRoomPresence,
  leaveRoomPresence,
  subscribeRoomParticipants,
  updateRoomParticipantSelf,
} from './firebaseClassroomSync';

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
  iceState: 'waiting' | 'connecting' | 'connected' | 'failed';
  hasTurn: boolean;
  transport: 'livekit' | 'unavailable';
  connectionError: string | null;
  audioPlaybackBlocked: boolean;
}

export type TeacherUidLookup = Pick<Teacher, 'id' | 'firebaseUid'>[];

interface CachedStreamEntry {
  sig: string;
  stream: MediaStream;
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
  const [localAudioStream, setLocalAudioStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [remoteScreenStreams, setRemoteScreenStreams] = useState<Record<string, MediaStream>>({});
  const [mediaStatus, setMediaStatus] = useState<WebRTCMediaStatus>({
    micReady: false,
    micError: null,
    camError: null,
    connectedPeerCount: 0,
    iceState: 'waiting',
    hasTurn: true,
    transport: 'livekit',
    connectionError: null,
    audioPlaybackBlocked: false,
  });

  const roomRef = useRef<Room | null>(null);
  const roomConnectedRef = useRef(false);
  const localAudioTrackRef = useRef<LocalAudioTrack | null>(null);
  const localCamTrackRef = useRef<LocalVideoTrack | null>(null);
  const localScreenTrackRef = useRef<LocalVideoTrack | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(screenStream);
  const remoteMediaCacheRef = useRef<Map<string, CachedStreamEntry>>(new Map());
  const remoteScreenCacheRef = useRef<Map<string, CachedStreamEntry>>(new Map());

  const micOnRef = useRef(micOn);
  const camOnRef = useRef(camOn);
  const audioOnlyRef = useRef(audioOnly);
  const handRaisedRef = useRef(handRaised);
  const onForcedMuteRef = useRef(onForcedMute);
  const lastCloudMicRef = useRef<boolean | null>(null);

  screenStreamRef.current = screenStream;
  micOnRef.current = micOn;
  camOnRef.current = camOn;
  audioOnlyRef.current = audioOnly;
  handRaisedRef.current = handRaised;
  onForcedMuteRef.current = onForcedMute;

  const syncRemoteSnapshot = useCallback(() => {
    const room = roomRef.current;
    if (!room) {
      setRemoteStreams({});
      setRemoteScreenStreams({});
      setMediaStatus((prev) =>
        prev.connectedPeerCount === 0
          ? prev
          : { ...prev, connectedPeerCount: 0 }
      );
      return;
    }

    const nextMedia: Record<string, MediaStream> = {};
    const nextScreens: Record<string, MediaStream> = {};
    const seenMediaIds = new Set<string>();
    const seenScreenIds = new Set<string>();
    let remoteCount = 0;

    room.remoteParticipants.forEach((rp) => {
      remoteCount += 1;
      const peerId = rp.identity;
      const regularTracks: MediaStreamTrack[] = [];
      let screenTrack: MediaStreamTrack | null = null;

      rp.trackPublications.forEach((pub) => {
        const lkTrack = pub.track;
        if (!pub.isSubscribed || !lkTrack) return;
        const rawTrack = lkTrack.mediaStreamTrack;
        if (!rawTrack || rawTrack.readyState === 'ended') return;

        if (pub.source === Track.Source.ScreenShare && rawTrack.kind === 'video') {
          screenTrack = rawTrack;
        } else {
          regularTracks.push(rawTrack);
        }
      });

      if (regularTracks.length > 0) {
        seenMediaIds.add(peerId);
        const sig = regularTracks
          .map((t) => `${t.kind}:${t.id}:${t.readyState}`)
          .sort()
          .join('|');
        const cached = remoteMediaCacheRef.current.get(peerId);
        if (cached && cached.sig === sig) {
          nextMedia[peerId] = cached.stream;
        } else {
          const fresh = new MediaStream(regularTracks);
          remoteMediaCacheRef.current.set(peerId, { sig, stream: fresh });
          nextMedia[peerId] = fresh;
        }
      }

      if (screenTrack) {
        const st = screenTrack as MediaStreamTrack;
        seenScreenIds.add(peerId);
        const sig = `${st.id}:${st.readyState}`;
        const cached = remoteScreenCacheRef.current.get(peerId);
        if (cached && cached.sig === sig) {
          nextScreens[peerId] = cached.stream;
        } else {
          const fresh = new MediaStream([st]);
          remoteScreenCacheRef.current.set(peerId, { sig, stream: fresh });
          nextScreens[peerId] = fresh;
        }
      }
    });

    Array.from(remoteMediaCacheRef.current.keys()).forEach((k) => {
      if (!seenMediaIds.has(k)) remoteMediaCacheRef.current.delete(k);
    });
    Array.from(remoteScreenCacheRef.current.keys()).forEach((k) => {
      if (!seenScreenIds.has(k)) remoteScreenCacheRef.current.delete(k);
    });

    setRemoteStreams((prev) => {
      const prevKeys = Object.keys(prev);
      const nextKeys = Object.keys(nextMedia);
      if (
        prevKeys.length === nextKeys.length &&
        nextKeys.every((k) => prev[k] === nextMedia[k])
      ) {
        return prev;
      }
      return nextMedia;
    });

    setRemoteScreenStreams((prev) => {
      const prevKeys = Object.keys(prev);
      const nextKeys = Object.keys(nextScreens);
      if (
        prevKeys.length === nextKeys.length &&
        nextKeys.every((k) => prev[k] === nextScreens[k])
      ) {
        return prev;
      }
      return nextScreens;
    });

    setMediaStatus((prev) =>
      prev.connectedPeerCount === remoteCount
        ? prev
        : { ...prev, connectedPeerCount: remoteCount }
    );
  }, []);

  const syncLocalPublicationsToRoom = useCallback(async () => {
    const room = roomRef.current;
    if (!room || !roomConnectedRef.current || isObserver) return;

    const audioTrack = localAudioTrackRef.current;
    if (audioTrack) {
      const existingAudio = room.localParticipant.getTrackPublication(Track.Source.Microphone);
      if (!existingAudio || existingAudio.track !== audioTrack) {
        if (existingAudio?.track) {
          await room.localParticipant.unpublishTrack(existingAudio.track, false).catch(() => undefined);
        }
        await room.localParticipant
          .publishTrack(audioTrack, { source: Track.Source.Microphone })
          .catch(() => undefined);
      }
      if (micOnRef.current) {
        await audioTrack.unmute().catch(() => undefined);
      } else {
        await audioTrack.mute().catch(() => undefined);
      }
    }

    const camTrack = localCamTrackRef.current;
    const existingCam = room.localParticipant.getTrackPublication(Track.Source.Camera);
    if (camTrack && camOnRef.current && !audioOnlyRef.current) {
      if (!existingCam || existingCam.track !== camTrack) {
        if (existingCam?.track) {
          await room.localParticipant.unpublishTrack(existingCam.track, false).catch(() => undefined);
        }
        await room.localParticipant
          .publishTrack(camTrack, {
            source: Track.Source.Camera,
            simulcast: true,
          })
          .catch(() => undefined);
      }
    } else if (existingCam?.track) {
      await room.localParticipant.unpublishTrack(existingCam.track, false).catch(() => undefined);
    }

    const rawScreenTrack = screenStreamRef.current?.getVideoTracks()[0] || null;
    const existingScreen = room.localParticipant.getTrackPublication(Track.Source.ScreenShare);
    if (rawScreenTrack && rawScreenTrack.readyState === 'live') {
      const currentWrapped = localScreenTrackRef.current;
      if (!currentWrapped || currentWrapped.mediaStreamTrack !== rawScreenTrack) {
        if (existingScreen?.track) {
          await room.localParticipant.unpublishTrack(existingScreen.track, false).catch(() => undefined);
        }
        if (currentWrapped) {
          currentWrapped.detach();
        }
        const wrapped = new LocalVideoTrack(rawScreenTrack, undefined, true);
        localScreenTrackRef.current = wrapped;
        await room.localParticipant
          .publishTrack(wrapped, {
            source: Track.Source.ScreenShare,
            simulcast: false,
          })
          .catch(() => undefined);
      }
    } else {
      if (existingScreen?.track) {
        await room.localParticipant.unpublishTrack(existingScreen.track, false).catch(() => undefined);
      }
      if (localScreenTrackRef.current) {
        localScreenTrackRef.current.detach();
        localScreenTrackRef.current = null;
      }
    }
  }, [isObserver]);

  const unlockRoomAudio = useCallback(() => {
    const room = roomRef.current;
    if (!room) return;
    void room
      .startAudio()
      .then(() => {
        setMediaStatus((prev) =>
          prev.audioPlaybackBlocked ? { ...prev, audioPlaybackBlocked: false } : prev
        );
      })
      .catch(() => undefined);
  }, []);

  // Acquire local microphone track via LiveKit helper
  useEffect(() => {
    if (
      !enabled ||
      isObserver ||
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      const existing = localAudioTrackRef.current;
      if (existing) {
        const room = roomRef.current;
        if (room && roomConnectedRef.current) {
          void room.localParticipant.unpublishTrack(existing, false).catch(() => undefined);
        }
        existing.stop();
        localAudioTrackRef.current = null;
      }
      setLocalAudioStream(null);
      setMediaStatus((prev) => ({
        ...prev,
        micReady: false,
        micError: isObserver ? null : prev.micError,
      }));
      return;
    }

    let cancelled = false;
    let createdTrack: LocalAudioTrack | null = null;

    const acquireMic = async () => {
      try {
        return await createLocalAudioTrack({
          ...(audioDeviceId ? { deviceId: audioDeviceId } : {}),
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        });
      } catch {
        return await createLocalAudioTrack({
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        });
      }
    };

    void acquireMic()
      .then(async (track) => {
        if (cancelled) {
          track.stop();
          return;
        }
        createdTrack = track;
        track.mediaStreamTrack.enabled = Boolean(micOnRef.current && !isObserver);
        localAudioTrackRef.current = track;
        setLocalAudioStream(new MediaStream([track.mediaStreamTrack]));
        setMediaStatus((prev) => ({ ...prev, micReady: true, micError: null }));
        await syncLocalPublicationsToRoom();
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
      if (createdTrack) {
        const room = roomRef.current;
        if (room && roomConnectedRef.current) {
          void room.localParticipant.unpublishTrack(createdTrack, false).catch(() => undefined);
        }
        createdTrack.stop();
        if (localAudioTrackRef.current === createdTrack) {
          localAudioTrackRef.current = null;
          setLocalAudioStream(null);
        }
      }
    };
  }, [enabled, isObserver, classId, audioDeviceId, micRetryToken, syncLocalPublicationsToRoom]);

  // Acquire / release local camera track based on camOn & audioOnly
  useEffect(() => {
    if (
      !enabled ||
      !camOn ||
      audioOnly ||
      isObserver ||
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      const existing = localCamTrackRef.current;
      if (existing) {
        const room = roomRef.current;
        if (room && roomConnectedRef.current) {
          void room.localParticipant.unpublishTrack(existing, false).catch(() => undefined);
        }
        existing.stop();
        localCamTrackRef.current = null;
      }
      setLocalCamStream(null);
      setMediaStatus((prev) => ({ ...prev, camError: null }));
      void syncLocalPublicationsToRoom();
      return;
    }

    let cancelled = false;
    let createdTrack: LocalVideoTrack | null = null;

    const acquireCam = async () => {
      try {
        return await createLocalVideoTrack({
          ...(videoDeviceId ? { deviceId: videoDeviceId } : {}),
          resolution: VideoPresets.h360.resolution,
        });
      } catch {
        return await createLocalVideoTrack({
          resolution: VideoPresets.h360.resolution,
        });
      }
    };

    void acquireCam()
      .then(async (track) => {
        if (cancelled) {
          track.stop();
          return;
        }
        createdTrack = track;
        localCamTrackRef.current = track;
        setLocalCamStream(new MediaStream([track.mediaStreamTrack]));
        setMediaStatus((prev) => ({ ...prev, camError: null }));
        await syncLocalPublicationsToRoom();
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
      if (createdTrack) {
        const room = roomRef.current;
        if (room && roomConnectedRef.current) {
          void room.localParticipant.unpublishTrack(createdTrack, false).catch(() => undefined);
        }
        createdTrack.stop();
        if (localCamTrackRef.current === createdTrack) {
          localCamTrackRef.current = null;
          setLocalCamStream(null);
        }
      }
    };
  }, [enabled, camOn, audioOnly, isObserver, videoDeviceId, syncLocalPublicationsToRoom]);

  // Instant mic mute/unmute & screen share publish/unpublish
  useEffect(() => {
    const audioTrack = localAudioTrackRef.current;
    if (audioTrack) {
      const shouldEnable = Boolean(micOn && !isObserver);
      audioTrack.mediaStreamTrack.enabled = shouldEnable;
      if (roomConnectedRef.current) {
        if (shouldEnable) {
          void audioTrack.unmute().catch(() => undefined);
        } else {
          void audioTrack.mute().catch(() => undefined);
        }
      }
    }
    void syncLocalPublicationsToRoom();
  }, [micOn, camOn, audioOnly, screenStream, isObserver, syncLocalPublicationsToRoom]);

  // Connect to LiveKit Cloud room + Firestore classroom presence
  useEffect(() => {
    if (!enabled || !myUid || !classId) {
      setRoomParticipants([]);
      setRemoteStreams({});
      setRemoteScreenStreams({});
      setMediaStatus((prev) => ({
        ...prev,
        connectedPeerCount: 0,
        iceState: 'waiting',
        connectionError: null,
      }));
      return;
    }

    let cancelled = false;
    let unsubParticipants: (() => void) | null = null;
    lastCloudMicRef.current = null;

    const room = new Room({
      adaptiveStream: true,
      dynacast: true,
      publishDefaults: {
        videoSimulcastLayers: [VideoPresets.h180, VideoPresets.h360],
      },
    });
    roomRef.current = room;
    roomConnectedRef.current = false;

    const mapConnectionState = (state: ConnectionState): WebRTCMediaStatus['iceState'] => {
      if (state === ConnectionState.Connected) return 'connected';
      if (
        state === ConnectionState.Connecting ||
        state === ConnectionState.Reconnecting ||
        state === ConnectionState.SignalReconnecting
      ) {
        return 'connecting';
      }
      return 'waiting';
    };

    room
      .on(RoomEvent.ConnectionStateChanged, (state) => {
        if (cancelled) return;
        roomConnectedRef.current = state === ConnectionState.Connected;
        setMediaStatus((prev) => ({
          ...prev,
          iceState: mapConnectionState(state),
        }));
        if (state === ConnectionState.Connected) {
          void syncLocalPublicationsToRoom();
          syncRemoteSnapshot();
        }
      })
      .on(RoomEvent.ParticipantConnected, () => {
        if (!cancelled) syncRemoteSnapshot();
      })
      .on(RoomEvent.ParticipantDisconnected, () => {
        if (!cancelled) syncRemoteSnapshot();
      })
      .on(RoomEvent.TrackSubscribed, () => {
        if (!cancelled) syncRemoteSnapshot();
      })
      .on(RoomEvent.TrackUnsubscribed, () => {
        if (!cancelled) syncRemoteSnapshot();
      })
      .on(RoomEvent.TrackMuted, () => {
        if (!cancelled) syncRemoteSnapshot();
      })
      .on(RoomEvent.TrackUnmuted, () => {
        if (!cancelled) syncRemoteSnapshot();
      })
      .on(RoomEvent.AudioPlaybackStatusChanged, () => {
        if (cancelled) return;
        setMediaStatus((prev) => ({
          ...prev,
          audioPlaybackBlocked: !room.canPlaybackAudio,
        }));
      })
      .on(RoomEvent.Disconnected, () => {
        if (cancelled) return;
        roomConnectedRef.current = false;
        syncRemoteSnapshot();
      });

    void (async () => {
      setMediaStatus((prev) => ({
        ...prev,
        iceState: 'connecting',
        connectionError: null,
      }));

      await joinRoomPresence(classId, {
        name: myName,
        role: myRole,
        mic: isObserver ? false : micOnRef.current,
        cam: isObserver ? false : camOnRef.current,
        audioOnly: audioOnlyRef.current,
        hand: handRaisedRef.current,
      });
      if (cancelled) return;

      unsubParticipants = subscribeRoomParticipants(classId, (list) => {
        if (cancelled) return;
        setRoomParticipants(list);

        const meRow = list.find((p) => p.uid === myUid);
        if (meRow && !isObserver) {
          if (
            lastCloudMicRef.current === true &&
            meRow.mic === false &&
            micOnRef.current === true
          ) {
            onForcedMuteRef.current?.();
          }
          lastCloudMicRef.current = meRow.mic;
        }
      });

      const currentUser = auth.currentUser;
      if (!currentUser) return;

      try {
        const idToken = await currentUser.getIdToken();
        if (cancelled) return;
        const resp = await fetch('/api/livekit/token', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            classId,
            participantName: myName,
            isObserver,
          }),
        });
        if (!resp.ok) {
          const errBody = (await resp.json().catch(() => ({}))) as { error?: string };
          if (cancelled) return;
          setMediaStatus((prev) => ({
            ...prev,
            iceState: 'failed',
            transport: resp.status === 503 ? 'unavailable' : 'livekit',
            hasTurn: resp.status !== 503,
            connectionError:
              errBody.error ||
              (resp.status === 503
                ? 'LiveKit server keys are not configured yet.'
                : 'Unable to authorize live media session.'),
          }));
          return;
        }

        const data = (await resp.json()) as { token: string; url: string };
        if (cancelled) return;

        await room.connect(data.url, data.token, { autoSubscribe: true });
        if (cancelled) {
          await room.disconnect().catch(() => undefined);
          return;
        }
        roomConnectedRef.current = true;
        setMediaStatus((prev) => ({
          ...prev,
          iceState: 'connected',
          transport: 'livekit',
          hasTurn: true,
          connectionError: null,
          audioPlaybackBlocked: !room.canPlaybackAudio,
        }));
        await syncLocalPublicationsToRoom();
        syncRemoteSnapshot();
      } catch (err) {
        if (cancelled) return;
        setMediaStatus((prev) => ({
          ...prev,
          iceState: 'failed',
          connectionError:
            err instanceof Error && err.message
              ? err.message
              : 'LiveKit connection failed — check network or LiveKit Secrets.',
        }));
      }
    })();

    return () => {
      cancelled = true;
      roomConnectedRef.current = false;
      unsubParticipants?.();
      if (localScreenTrackRef.current) {
        localScreenTrackRef.current.detach();
        localScreenTrackRef.current = null;
      }
      if (roomRef.current === room) {
        roomRef.current = null;
      }
      remoteMediaCacheRef.current.clear();
      remoteScreenCacheRef.current.clear();
      void room.disconnect().catch(() => undefined);
      void leaveRoomPresence(classId);
    };
  }, [classId, myUid, myName, myRole, enabled, isObserver, syncLocalPublicationsToRoom, syncRemoteSnapshot]);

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

  // Keep presence lastSeen fresh & clear on browser tab close
  useEffect(() => {
    if (!enabled || !myUid || !classId) return;
    const heartbeatIv = window.setInterval(() => {
      void updateRoomParticipantSelf(classId, {});
    }, 20000);
    const handleUnload = () => {
      void leaveRoomPresence(classId);
    };
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.clearInterval(heartbeatIv);
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [enabled, myUid, classId]);

  return {
    roomParticipants,
    localCamStream,
    localAudioStream,
    remoteStreams,
    remoteScreenStreams,
    mediaStatus,
    unlockRoomAudio,
  };
}
