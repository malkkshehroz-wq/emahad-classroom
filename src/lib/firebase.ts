import { getApps, initializeApp } from 'firebase/app';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { ColorThemeId } from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

export const DEFAULT_ADMIN_GMAIL = 'malkkshehroz@gmail.com';
let configuredAdminGmail = DEFAULT_ADMIN_GMAIL;

export function getConfiguredAdminGmail(): string {
  return configuredAdminGmail;
}

export function setConfiguredAdminGmail(email?: string | null): string {
  const normalized = (email || '').trim().toLowerCase();
  configuredAdminGmail =
    normalized && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)
      ? normalized
      : DEFAULT_ADMIN_GMAIL;
  return configuredAdminGmail;
}

function getProvisioningAuth() {
  const existing = getApps().find((a) => a.name === 'provisioning-worker');
  const workerApp = existing || initializeApp(firebaseConfig, 'provisioning-worker');
  return getAuth(workerApp);
}

export function isFirebaseAdminUser(user: User | null = auth.currentUser): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      (user.email || '').trim().toLowerCase() === configuredAdminGmail
  );
}

export function isFirebaseMemberAuthenticated(user: User | null = auth.currentUser): boolean {
  return Boolean(
    user &&
      (user.emailVerified ||
        user.providerData.some((provider) => provider.providerId === 'password'))
  );
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Non-offline errors (e.g. unauthenticated permission-denied on boot) confirm network reachability
    return true;
  }
}

void testConnection();

export async function signInWithGooglePopup(): Promise<User> {
  const result = await signInWithPopup(auth, googleAuthProvider);
  return result.user;
}

export async function signInWithEmailPasswordFirebase(
  email: string,
  password: string
): Promise<User> {
  const result = await signInWithEmailAndPassword(
    auth,
    email.trim().toLowerCase(),
    password
  );
  return result.user;
}

export async function provisionMemberFirebaseAuth(
  email: string,
  password: string
): Promise<{
  ok: boolean;
  uid?: string;
  errorCode?: string;
  errorMessage?: string;
}> {
  const workerAuth = getProvisioningAuth();
  const cleanEmail = email.trim().toLowerCase();
  try {
    const cred = await createUserWithEmailAndPassword(
      workerAuth,
      cleanEmail,
      password
    );
    const uid = cred.user.uid;
    await signOut(workerAuth);
    return { ok: true, uid };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : undefined;
    if (code === 'auth/email-already-in-use') {
      try {
        const existingCred = await signInWithEmailAndPassword(
          workerAuth,
          cleanEmail,
          password
        );
        const uid = existingCred.user.uid;
        await signOut(workerAuth);
        return { ok: true, uid };
      } catch {
        // Fall through with original error if existing password differs
      }
    }
    await signOut(workerAuth).catch(() => undefined);
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, errorCode: code, errorMessage: msg };
  }
}

export async function reauthenticateMemberWithPassword(
  email: string,
  password: string
): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (auth.currentUser) {
    const credential = EmailAuthProvider.credential(cleanEmail, password);
    await reauthenticateWithCredential(auth.currentUser, credential);
    return;
  }
  await signInWithEmailAndPassword(auth, cleanEmail, password);
}

export async function updateCurrentUserFirebasePassword(
  newPassword: string
): Promise<void> {
  if (!auth.currentUser) return;
  await updatePassword(auth.currentUser, newPassword);
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export function subscribeFirebaseAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export interface AcademyConfigCloudPayload {
  academyName: string;
  academyDomain: string;
  activeColorTheme: ColorThemeId;
  allowStudentSelfEnrollment: boolean;
  nextTeacherSeq: number;
  nextStudentSeq: number;
  adminUid?: string;
  adminEmail?: string;
}

export async function saveAcademyConfigToFirestore(
  payload: AcademyConfigCloudPayload
): Promise<void> {
  const path = 'academy_config/main';
  try {
    const cleanName = String(payload.academyName || '').trim().slice(0, 120);
    const cleanDomain = String(payload.academyDomain || '').trim().slice(0, 120);
    if (!cleanName || !cleanDomain) {
      throw new Error('Invalid academy configuration payload.');
    }
    const adminUidVal = (payload.adminUid || auth.currentUser?.uid || '').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
    const rawAdminEmail = (payload.adminEmail || configuredAdminGmail || DEFAULT_ADMIN_GMAIL).trim().toLowerCase();
    const adminEmailVal = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawAdminEmail)
      ? rawAdminEmail.slice(0, 200)
      : DEFAULT_ADMIN_GMAIL;
    await setDoc(doc(db, 'academy_config', 'main'), {
      academyName: cleanName,
      academyDomain: cleanDomain,
      activeColorTheme: payload.activeColorTheme,
      allowStudentSelfEnrollment: Boolean(payload.allowStudentSelfEnrollment),
      nextTeacherSeq: Math.max(1, Math.min(1000000, Math.floor(payload.nextTeacherSeq))),
      nextStudentSeq: Math.max(1, Math.min(1000000, Math.floor(payload.nextStudentSeq))),
      ...(adminUidVal ? { adminUid: adminUidVal } : {}),
      adminEmail: adminEmailVal,
      updatedBy: auth.currentUser?.uid || 'admin',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAcademyConfigFromFirestore(): Promise<Partial<AcademyConfigCloudPayload> | null> {
  const path = 'academy_config/main';
  try {
    const snap = await getDoc(doc(db, 'academy_config', 'main'));
    if (!snap.exists()) return null;
    return snap.data() as Partial<AcademyConfigCloudPayload>;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
