import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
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
    await setDoc(doc(db, 'academy_config', 'main'), {
      academyName: cleanName,
      academyDomain: cleanDomain,
      activeColorTheme: payload.activeColorTheme,
      allowStudentSelfEnrollment: Boolean(payload.allowStudentSelfEnrollment),
      nextTeacherSeq: Math.max(1, Math.min(1000000, Math.floor(payload.nextTeacherSeq))),
      nextStudentSeq: Math.max(1, Math.min(1000000, Math.floor(payload.nextStudentSeq))),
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
