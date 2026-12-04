import {
  Timestamp,
  collection,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  doc,
  where,
} from 'firebase/firestore';
import { PortalMessage, UserRole } from '../types';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  isFirebaseAdminUser,
  isFirebaseMemberAuthenticated,
} from './firebase';

function sanitizeId(raw: string, fallbackPrefix = 'usr'): string {
  const cleaned = String(raw || '')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 120);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

export async function sendPortalMessageToFirestore(input: {
  senderName: string;
  senderRole: UserRole;
  recipientUid: string;
  recipientName: string;
  text: string;
}): Promise<boolean> {
  const actorUid = auth.currentUser?.uid;
  if (!actorUid || (!isFirebaseAdminUser() && !isFirebaseMemberAuthenticated())) {
    return false;
  }
  const cleanText = String(input.text || '').trim().slice(0, 1500);
  const cleanRecipientUid = sanitizeId(input.recipientUid);
  if (!cleanText || !cleanRecipientUid) return false;

  const senderUid = sanitizeId(actorUid);
  const msgId = `pm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `portal_messages/${msgId}`;
  const now = new Date();
  const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  try {
    await setDoc(doc(db, 'portal_messages', msgId), {
      participants: [senderUid, cleanRecipientUid],
      senderUid,
      senderName: (input.senderName || 'Academy User').slice(0, 120),
      senderRole: input.senderRole,
      recipientUid: cleanRecipientUid,
      recipientName: (input.recipientName || 'Recipient').slice(0, 120),
      text: cleanText,
      timeLabel,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribePortalMessagesRealtime(
  isAdminUser: boolean,
  onMessages: (msgs: PortalMessage[]) => void
): () => void {
  const uid = auth.currentUser?.uid;
  if (!uid || (!isAdminUser && !isFirebaseMemberAuthenticated())) {
    return () => {};
  }

  const ref = collection(db, 'portal_messages');
  const q = isAdminUser
    ? query(ref)
    : query(ref, where('participants', 'array-contains', uid));

  return onSnapshot(
    q,
    (snap) => {
      const items: PortalMessage[] = snap.docs.map((d) => {
        const data = d.data();
        const createdAtMs =
          data.createdAt instanceof Timestamp
            ? data.createdAt.toMillis()
            : Date.now();
        const rawParticipants = Array.isArray(data.participants)
          ? data.participants.map((p) => String(p))
          : [String(data.senderUid || ''), String(data.recipientUid || '')];
        return {
          id: d.id,
          participants: [
            rawParticipants[0] || String(data.senderUid || ''),
            rawParticipants[1] || String(data.recipientUid || ''),
          ],
          senderUid: String(data.senderUid || ''),
          senderName: String(data.senderName || 'User'),
          senderRole: (data.senderRole || 'student') as UserRole,
          recipientUid: String(data.recipientUid || ''),
          recipientName: String(data.recipientName || 'User'),
          text: String(data.text || ''),
          timeLabel:
            typeof data.timeLabel === 'string'
              ? data.timeLabel
              : data.createdAt instanceof Timestamp
              ? `${String(data.createdAt.toDate().getHours()).padStart(2, '0')}:${String(
                  data.createdAt.toDate().getMinutes()
                ).padStart(2, '0')}`
              : 'Now',
          createdAtMs,
        };
      });
      items.sort((a, b) => a.createdAtMs - b.createdAtMs);
      onMessages(items);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'portal_messages');
    }
  );
}
