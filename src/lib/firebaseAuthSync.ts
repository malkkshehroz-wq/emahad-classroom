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
  where,
  writeBatch,
} from 'firebase/firestore';
import { AcademyAccount, AccountRole, LoginSecurityLog } from '../types';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  isFirebaseMemberAuthenticated,
} from './firebase';

export function makeLoginLookupDocId(rawIdentifier: string): string {
  const cleaned = String(rawIdentifier || '')
    .trim()
    .toLowerCase()
    .replace(/\./g, '_dot_')
    .replace(/[^a-z0-9_-]/g, '_');
  return `lk_${cleaned}`.slice(0, 128);
}

export function resolveAccountLoginEmail(
  acc: Pick<AcademyAccount, 'cloudLoginEmail' | 'virtualEmail' | 'username'>,
  fallbackDomain = 'emahad.edu'
): string {
  if (acc.cloudLoginEmail && acc.cloudLoginEmail.includes('@')) {
    return acc.cloudLoginEmail.trim().toLowerCase();
  }
  if (acc.virtualEmail && acc.virtualEmail.includes('@')) {
    return acc.virtualEmail.trim().toLowerCase();
  }
  const cleanUser = acc.username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '') || 'member';
  return `${cleanUser}@${fallbackDomain.trim().toLowerCase() || 'emahad.edu'}`;
}

function buildLoginLookupPayload(
  acc: AcademyAccount,
  fallbackDomain = 'emahad.edu'
) {
  const cleanAccountId = String(acc.id || '')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 128);
  return {
    loginEmail: resolveAccountLoginEmail(acc, fallbackDomain).slice(0, 200),
    academyId: acc.academyId.slice(0, 40),
    ...(cleanAccountId ? { accountId: cleanAccountId } : {}),
    role: acc.role,
    updatedAt: serverTimestamp(),
  };
}

function buildPublicPayload(acc: AcademyAccount, includeCreatedAt: boolean) {
  const ownerUid = (acc.firebaseUid || acc.id).slice(0, 128);
  const payload: Record<string, unknown> = {
    ownerUid,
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
  if (acc.cloudLoginEmail) payload.cloudLoginEmail = acc.cloudLoginEmail.slice(0, 200);
  if (acc.profileId) payload.profileId = acc.profileId;
  if (acc.lastLoginAt) payload.lastLoginAt = acc.lastLoginAt.slice(0, 64);
  if (acc.lastLoginIp) payload.lastLoginIp = acc.lastLoginIp.slice(0, 64);
  return payload;
}

function buildPrivatePayload(acc: AcademyAccount) {
  const ownerUid = (acc.firebaseUid || acc.id).slice(0, 128);
  const payload: Record<string, unknown> = {
    ownerUid,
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

function parseAccountDocs(
  id: string,
  pub: Record<string, unknown>,
  priv: Record<string, unknown>
): AcademyAccount {
  const rawOwner = typeof pub.ownerUid === 'string' ? pub.ownerUid : undefined;
  return {
    id,
    firebaseUid:
      rawOwner && rawOwner !== id && !rawOwner.startsWith('acc-')
        ? rawOwner
        : undefined,
    academyId: String(pub.academyId || id),
    username: String(pub.username || ''),
    virtualEmail: typeof pub.virtualEmail === 'string' ? pub.virtualEmail : undefined,
    cloudLoginEmail: typeof pub.cloudLoginEmail === 'string' ? pub.cloudLoginEmail : undefined,
    personalEmail: typeof priv.personalEmail === 'string' ? priv.personalEmail : undefined,
    role: pub.role as AccountRole,
    name: String(pub.name || ''),
    phone: typeof priv.phone === 'string' ? priv.phone : undefined,
    profileId: typeof pub.profileId === 'string' ? pub.profileId : undefined,
    status: pub.status as AcademyAccount['status'],
    mustChangePassword: Boolean(pub.mustChangePassword),
    passwordSalt: String(priv.passwordSalt || ''),
    passwordHash: String(priv.passwordHash || ''),
    failedAttempts: typeof priv.failedAttempts === 'number' ? priv.failedAttempts : 0,
    lockedUntil: typeof priv.lockedUntil === 'string' ? priv.lockedUntil : undefined,
    lastLoginAt: typeof pub.lastLoginAt === 'string' ? pub.lastLoginAt : undefined,
    lastLoginIp: typeof pub.lastLoginIp === 'string' ? pub.lastLoginIp : undefined,
    createdAt: String(pub.createdAtLabel || '2026-01-01'),
  };
}

export async function resolveLoginLookupFromFirestore(
  identifier: string
): Promise<{ loginEmail: string; academyId: string; accountId?: string; role: AccountRole } | null> {
  const cleaned = identifier.trim();
  if (!cleaned) return null;
  const docId = makeLoginLookupDocId(cleaned);
  const path = `login_lookup/${docId}`;
  try {
    const snap = await getDoc(doc(db, 'login_lookup', docId));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (typeof data.loginEmail !== 'string' || !data.loginEmail.includes('@')) {
      return null;
    }
    return {
      loginEmail: data.loginEmail,
      academyId: String(data.academyId || cleaned),
      accountId: typeof data.accountId === 'string' && data.accountId ? data.accountId : undefined,
      role: (data.role || 'student') as AccountRole,
    };
  } catch (err) {
    // Public sign-in lookup failure should never crash sign-in UI
    console.warn(`Login lookup skipped (${path}):`, err);
    return null;
  }
}

export async function saveLoginLookupEntries(
  acc: AcademyAccount,
  fallbackDomain = 'emahad.edu'
): Promise<void> {
  const payload = buildLoginLookupPayload(acc, fallbackDomain);
  const idKey = makeLoginLookupDocId(acc.academyId);
  const userKey = makeLoginLookupDocId(acc.username);
  const uidKey = acc.firebaseUid ? makeLoginLookupDocId(`uid_${acc.firebaseUid}`) : null;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'login_lookup', idKey), payload);
    if (userKey !== idKey) {
      batch.set(doc(db, 'login_lookup', userKey), payload);
    }
    if (uidKey && uidKey !== idKey && uidKey !== userKey) {
      batch.set(doc(db, 'login_lookup', uidKey), payload);
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `login_lookup/${idKey}`);
  }
}

export async function loadOwnMemberAccountFromFirestore(
  uid: string,
  hintAccountId?: string
): Promise<AcademyAccount | null> {
  if (!uid || !isFirebaseMemberAuthenticated()) return null;
  const path = 'accounts';
  try {
    let accDocId: string | null = null;
    let accPubData: Record<string, unknown> | null = null;

    const tryDirectAccountGet = async (candidateId?: string) => {
      if (!candidateId) return false;
      try {
        const directSnap = await getDoc(doc(db, path, candidateId));
        if (directSnap.exists()) {
          const data = directSnap.data() as Record<string, unknown>;
          if (data.ownerUid === uid || directSnap.id === uid) {
            accDocId = directSnap.id;
            accPubData = data;
            return true;
          }
        }
      } catch (directErr) {
        console.warn(`Direct account lookup skipped for ${candidateId}:`, directErr);
      }
      return false;
    };

    // 1. Direct lookup via hinted accountId from login_lookup
    await tryDirectAccountGet(hintAccountId);

    // 2. Direct lookup via uid-indexed login_lookup entry
    if (!accPubData) {
      try {
        const uidLookupSnap = await getDoc(
          doc(db, 'login_lookup', makeLoginLookupDocId(`uid_${uid}`))
        );
        if (uidLookupSnap.exists()) {
          const mappedId = uidLookupSnap.data()?.accountId;
          if (typeof mappedId === 'string' && mappedId) {
            await tryDirectAccountGet(mappedId);
          }
        }
      } catch (lookupErr) {
        console.warn('UID login_lookup skipped:', lookupErr);
      }
    }

    // 3. Fallback query by ownerUid
    if (!accPubData) {
      const snap = await getDocs(
        query(collection(db, path), where('ownerUid', '==', uid), limit(1))
      );
      if (!snap.empty) {
        accDocId = snap.docs[0].id;
        accPubData = snap.docs[0].data() as Record<string, unknown>;
      }
    }

    if (!accDocId || !accPubData) return null;

    let priv: Record<string, unknown> = {};
    try {
      const privSnap = await getDoc(
        doc(db, 'accounts', accDocId, 'private', 'credentials')
      );
      if (privSnap.exists()) {
        priv = privSnap.data() as Record<string, unknown>;
      }
    } catch (privErr) {
      // Do not fail cloud sign-in if private subcollection is missing or still migrating
      console.warn(`Account private credentials skipped (accounts/${accDocId}/private/credentials):`, privErr);
    }

    return parseAccountDocs(accDocId, accPubData, priv);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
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
        const pub = d.data() as Record<string, unknown>;
        const privPath = `accounts/${d.id}/private/credentials`;
        let priv: Record<string, unknown> = {};
        try {
          const privSnap = await getDoc(doc(db, 'accounts', d.id, 'private', 'credentials'));
          if (privSnap.exists()) {
            priv = privSnap.data() as Record<string, unknown>;
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, privPath);
        }

        return parseAccountDocs(d.id, pub, priv);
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
      const lookupPayload = buildLoginLookupPayload(acc);
      const idKey = makeLoginLookupDocId(acc.academyId);
      const userKey = makeLoginLookupDocId(acc.username);
      batch.set(doc(db, 'login_lookup', idKey), lookupPayload);
      if (userKey !== idKey) {
        batch.set(doc(db, 'login_lookup', userKey), lookupPayload);
      }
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
  isNew: boolean,
  isAdminWrite = false
): Promise<void> {
  const path = `accounts/${acc.id}`;
  try {
    const accRef = doc(db, 'accounts', acc.id);
    const privRef = doc(db, 'accounts', acc.id, 'private', 'credentials');

    if (isNew) {
      const batch = writeBatch(db);
      batch.set(accRef, buildPublicPayload(acc, true));
      batch.set(privRef, buildPrivatePayload(acc));
      if (isAdminWrite) {
        const lookupPayload = buildLoginLookupPayload(acc);
        const idKey = makeLoginLookupDocId(acc.academyId);
        const userKey = makeLoginLookupDocId(acc.username);
        const uidKey = acc.firebaseUid ? makeLoginLookupDocId(`uid_${acc.firebaseUid}`) : null;
        batch.set(doc(db, 'login_lookup', idKey), lookupPayload);
        if (userKey !== idKey) {
          batch.set(doc(db, 'login_lookup', userKey), lookupPayload);
        }
        if (uidKey && uidKey !== idKey && uidKey !== userKey) {
          batch.set(doc(db, 'login_lookup', uidKey), lookupPayload);
        }
      }
      await batch.commit();
      return;
    }

    const existingSnap = await getDoc(accRef);
    if (!existingSnap.exists()) {
      const batch = writeBatch(db);
      batch.set(accRef, buildPublicPayload(acc, true));
      batch.set(privRef, buildPrivatePayload(acc));
      if (isAdminWrite) {
        const lookupPayload = buildLoginLookupPayload(acc);
        const idKey = makeLoginLookupDocId(acc.academyId);
        const userKey = makeLoginLookupDocId(acc.username);
        const uidKey = acc.firebaseUid ? makeLoginLookupDocId(`uid_${acc.firebaseUid}`) : null;
        batch.set(doc(db, 'login_lookup', idKey), lookupPayload);
        if (userKey !== idKey) {
          batch.set(doc(db, 'login_lookup', userKey), lookupPayload);
        }
        if (uidKey && uidKey !== idKey && uidKey !== userKey) {
          batch.set(doc(db, 'login_lookup', uidKey), lookupPayload);
        }
      }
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

    if (isAdminWrite) {
      await saveLoginLookupEntries(acc);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveSecurityLogToFirestore(log: LoginSecurityLog): Promise<void> {
  const path = `security_logs/${log.id}`;
  try {
    const actorUid = auth.currentUser?.uid;
    if (!actorUid || !isFirebaseMemberAuthenticated()) return;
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
