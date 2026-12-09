import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { AccessToken } from 'livekit-server-sdk';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseConfigRaw = fs.readFileSync(firebaseConfigPath, 'utf8');
const firebaseConfig = JSON.parse(firebaseConfigRaw) as { projectId?: string };
const FIREBASE_PROJECT_ID = String(firebaseConfig.projectId || '').trim();

interface CachedCerts {
  certs: Record<string, string>;
  expiresAtMs: number;
}

let cachedFirebaseCerts: CachedCerts | null = null;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedFirebaseCerts && cachedFirebaseCerts.expiresAtMs > now) {
    return cachedFirebaseCerts.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error(`Failed to fetch Firebase auth certificates (${resp.status})`);
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) : 300;
  cachedFirebaseCerts = {
    certs,
    expiresAtMs: now + maxAgeSec * 1000,
  };
  return certs;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLen);
  return JSON.parse(Buffer.from(padded, 'base64').toString('utf8')) as T;
}

function decodeBase64UrlBuffer(segment: string): Buffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLen);
  return Buffer.from(padded, 'base64');
}

interface VerifiedFirebaseToken {
  uid: string;
  email?: string;
  provider?: string;
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseToken> {
  if (!FIREBASE_PROJECT_ID) {
    throw new Error('Firebase project ID is missing');
  }
  const parts = idToken.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed bearer token');
  }
  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported token algorithm or key ID');
  }

  const certs = await getFirebasePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) {
    throw new Error('Unknown signing certificate');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const sigBuf = decodeBase64UrlBuffer(signatureB64);
  if (!verifier.verify(certPem, sigBuf)) {
    throw new Error('Invalid token signature');
  }

  const payload = decodeBase64UrlJson<{
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    firebase?: { sign_in_provider?: string };
  }>(payloadB64);

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.aud !== FIREBASE_PROJECT_ID) {
    throw new Error('Token audience mismatch');
  }
  if (payload.iss !== `https://securetoken.googleapis.com/${FIREBASE_PROJECT_ID}`) {
    throw new Error('Token issuer mismatch');
  }
  if (!payload.sub || typeof payload.sub !== 'string' || payload.sub.length > 128) {
    throw new Error('Invalid token subject');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Token expired');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    throw new Error('Token issued in the future');
  }
  const provider = payload.firebase?.sign_in_provider;
  if (!provider || provider === 'anonymous') {
    throw new Error('Authenticated academy member account required');
  }

  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : undefined,
    provider,
  };
}

function getLiveKitServerConfig() {
  const url = String(process.env.LIVEKIT_URL || '').trim();
  const apiKey = String(process.env.LIVEKIT_API_KEY || '').trim();
  const apiSecret = String(process.env.LIVEKIT_API_SECRET || '').trim();
  return {
    url,
    apiKey,
    apiSecret,
    configured: Boolean(url && apiKey && apiSecret),
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/livekit/status', (_req: Request, res: Response) => {
    const cfg = getLiveKitServerConfig();
    res.json({
      configured: cfg.configured,
    });
  });

  app.post('/api/livekit/token', async (req: Request, res: Response) => {
    const cfg = getLiveKitServerConfig();
    if (!cfg.configured) {
      res.status(503).json({
        error: 'LiveKit credentials are not configured on the server.',
      });
      return;
    }

    const authHeader = String(req.headers.authorization || '');
    const bearerToken = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';
    if (!bearerToken) {
      res.status(401).json({ error: 'Missing Authorization bearer token.' });
      return;
    }

    let verified: VerifiedFirebaseToken;
    try {
      verified = await verifyFirebaseIdToken(bearerToken);
    } catch {
      res.status(401).json({ error: 'Invalid or expired Firebase authentication token.' });
      return;
    }

    const body = (req.body || {}) as {
      classId?: unknown;
      participantName?: unknown;
      isObserver?: unknown;
    };
    const rawClassId = typeof body.classId === 'string' ? body.classId.trim() : '';
    if (!/^[a-zA-Z0-9_-]{1,80}$/.test(rawClassId)) {
      res.status(400).json({ error: 'Invalid classroom identifier.' });
      return;
    }

    const participantName =
      typeof body.participantName === 'string' && body.participantName.trim()
        ? body.participantName.trim().slice(0, 80)
        : 'Academy Member';
    const isObserver = Boolean(body.isObserver);
    const safeIdentity = verified.uid.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
    const roomName = `emahad-class-${rawClassId}`;

    try {
      const at = new AccessToken(cfg.apiKey, cfg.apiSecret, {
        identity: safeIdentity,
        name: participantName,
        ttl: '2h',
      });
      at.addGrant({
        roomJoin: true,
        room: roomName,
        canPublish: !isObserver,
        canPublishData: !isObserver,
        canSubscribe: true,
      });

      const token = await at.toJwt();
      res.json({
        token,
        url: cfg.url,
        roomName,
        identity: safeIdentity,
      });
    } catch {
      res.status(500).json({ error: 'Unable to issue classroom media token.' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use('/emahad-classroom', express.static(distDir));
    app.use(express.static(distDir));
    app.use((req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
