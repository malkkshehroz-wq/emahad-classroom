import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { AcademyAccount, LoginSecurityLog } from '../types';
import { OperationType, auth, db, handleFirestoreError } from './firebase';

function buildPublicPayload(acc: AcademyAccount, includeCreatedAt: boolean) {
  const payload: Record<string, unknown> = {
    ownerUid: acc.id,
    academyId: acc.academyId,
    username: acc.username,
    role: acc.role,
    name: acc.name.slice(0, 120),
    status: acc.status,
    mustChangePassword: Boolean(acc.mustChangePassword),
    createdAtLabel: acc.createdAt,
    updatedAt: serverTimestamp(),
  };
  if (includeCreatedAt) {
    payload.createdAt = serverTimestamp();
  }
  if (acc.virtualEmail) payload.virtualEmail = acc.virtualEmail.slice(0, 200);
  if (acc.profileId) payload.profileId = acc.profileId;
  if (acc.lastLoginAt) payload.lastLoginAt = acc.lastLoginAt.slice(0, 64);
  if (acc.lastLoginIp) payload.lastLoginIp = acc.lastLoginIp.slice(0, 64);
  return payload;
}

function buildPrivatePayload(acc: AcademyAccount) {
  const payload: Record<string, unknown> = {
    ownerUid: acc.id,
    passwordSalt: acc.passwordSalt,
    passwordHash: acc.passwordHash,
    failedAttempts: Math.max(0, Math.min(20, acc.failedAttempts || 0)),
    updatedAt: serverTimestamp(),
  };
  if (acc.phone) payload.phone = acc.phone.slice(0, 40);
  if (acc.personalEmail) payload.personalEmail = acc.personalEmail.slice(0, 200);
  if (acc.lockedUntil) payload.lockedUntil = acc.lockedUntil.slice(0, 64);
  return payload;
}

export async function loadStep2AuthStateFromFirestore(): Promise<{
  empty: boolean;
  accounts: AcademyAccount[];
  securityLogs: LoginSecurityLog[];
}> {
  const accountsPath = 'accounts';
  try {
    const accSnap = await getDocs(collection(db, accountsPath));
    if (accSnap.empty) {
      return { empty: true, accounts: [], securityLogs: [] };
    }

    const accounts: AcademyAccount[] = await Promise.all(
      accSnap.docs.map(async (d) => {
        const pub = d.data();
        const privPath = `accounts/${d.id}/private/credentials`;
        let priv: Record<string, unknown> = {};
        try {
          const privSnap = await getDoc(doc(db, 'accounts', d.id, 'private', 'credentials'));
          if (privSnap.exists()) {
            priv = privSnap.data();
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, privPath);
        }

        return {
          id: d.id,
          academyId: String(pub.academyId || d.id),
          username: String(pub.username || ''),
          virtualEmail: typeof pub.virtualEmail === 'string' ? pub.virtualEmail : undefined,
          personalEmail: typeof priv.personalEmail === 'string' ? priv.personalEmail : undefined,
          role: pub.role,
          name: String(pub.name || ''),
          phone: typeof priv.phone === 'string' ? priv.phone : undefined,
          profileId: typeof pub.profileId === 'string' ? pub.profileId : undefined,
          status: pub.status,
          mustChangePassword: Boolean(pub.mustChangePassword),
          passwordSalt: String(priv.passwordSalt || ''),
          passwordHash: String(priv.passwordHash || ''),
          failedAttempts: typeof priv.failedAttempts === 'number' ? priv.failedAttempts : 0,
          lockedUntil: typeof priv.lockedUntil === 'string' ? priv.lockedUntil : undefined,
          lastLoginAt: typeof pub.lastLoginAt === 'string' ? pub.lastLoginAt : undefined,
          lastLoginIp: typeof pub.lastLoginIp === 'string' ? pub.lastLoginIp : undefined,
          createdAt: String(pub.createdAtLabel || '2026-01-01'),
        } as AcademyAccount;
      })
    );

    const logsPath = 'security_logs';
    let securityLogs: LoginSecurityLog[] = [];
    try {
      const logQuery = query(
        collection(db, logsPath),
        orderBy('createdAt', 'desc'),
        limit(120)
      );
      const logSnap = await getDocs(logQuery);
      securityLogs = logSnap.docs.map((ld) => {
        const data = ld.data();
        return {
          id: ld.id,
          academyId: String(data.academyId || ''),
          username: String(data.username || ''),
          actorName: String(data.actorName || ''),
          role: data.role,
          eventType: data.eventType,
          status: data.status,
          detail: String(data.detail || ''),
          ipAddress: String(data.ipAddress || '—'),
          device: String(data.device || 'Web Session'),
          timestamp: String(data.timestampLabel || ''),
        } as LoginSecurityLog;
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, logsPath);
    }

    return { empty: false, accounts, securityLogs };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, accountsPath);
  }
}

export async function seedInitialStep2ToFirestore(
  accounts: AcademyAccount[],
  securityLogs: LoginSecurityLog[]
): Promise<void> {
  const path = 'accounts';
  try {
    const batch = writeBatch(db);
    for (const acc of accounts) {
      const accRef = doc(db, 'accounts', acc.id);
      const privRef = doc(db, 'accounts', acc.id, 'private', 'credentials');
      batch.set(accRef, buildPublicPayload(acc, true));
      batch.set(privRef, buildPrivatePayload(acc));
    }
    const actorUid = auth.currentUser?.uid || 'admin';
    for (const log of securityLogs.slice(0, 20)) {
      const logRef = doc(db, 'security_logs', log.id);
      batch.set(logRef, {
        actorUid,
        academyId: log.academyId.slice(0, 40),
        username: (log.username || 'system').slice(0, 64),
        actorName: (log.actorName || 'Member').slice(0, 120),
        role: log.role,
        eventType: log.eventType,
        status: log.status,
        detail: log.detail.slice(0, 500),
        ipAddress: (log.ipAddress || '192.168.10.24').slice(0, 64),
        device: (log.device || 'Web Session').slice(0, 120),
        timestampLabel: log.timestamp.slice(0, 64),
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveAccountToFirestore(
  acc: AcademyAccount,
  isNew: boolean
): Promise<void> {
  const path = `accounts/${acc.id}`;
  try {
    const accRef = doc(db, 'accounts', acc.id);
    const privRef = doc(db, 'accounts', acc.id, 'private', 'credentials');

    if (isNew) {
      const batch = writeBatch(db);
      batch.set(accRef, buildPublicPayload(acc, true));
      batch.set(privRef, buildPrivatePayload(acc));
      await batch.commit();
      return;
    }

    const existingSnap = await getDoc(accRef);
    if (!existingSnap.exists()) {
      const batch = writeBatch(db);
      batch.set(accRef, buildPublicPayload(acc, true));
      batch.set(privRef, buildPrivatePayload(acc));
      await batch.commit();
      return;
    }

    const existingCreatedAt = existingSnap.data().createdAt;
    if (existingCreatedAt) {
      await setDoc(accRef, {
        ...buildPublicPayload(acc, false),
        createdAt: existingCreatedAt,
      });
    } else {
      await updateDoc(accRef, buildPublicPayload(acc, false));
    }
    await setDoc(privRef, buildPrivatePayload(acc));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveSecurityLogToFirestore(log: LoginSecurityLog): Promise<void> {
  const path = `security_logs/${log.id}`;
  try {
    const actorUid = auth.currentUser?.uid;
    if (!actorUid) return;
    await setDoc(doc(db, 'security_logs', log.id), {
      actorUid,
      academyId: log.academyId.slice(0, 40),
      username: (log.username || 'unknown').slice(0, 64),
      actorName: (log.actorName || 'Member').slice(0, 120),
      role: log.role,
      eventType: log.eventType,
      status: log.status,
      detail: log.detail.slice(0, 500),
      ipAddress: (log.ipAddress || '192.168.10.24').slice(0, 64),
      device: (log.device || 'Web Session').slice(0, 120),
      timestampLabel: log.timestamp.slice(0, 64),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}
