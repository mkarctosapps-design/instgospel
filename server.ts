import express from 'express';
import { createServer } from 'http';
import crypto from 'crypto';
import { promisify } from 'util';
import { WebSocketServer, WebSocket } from 'ws';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import type { NotificationPreferences, UserAccount } from './src/types/chat';
import {
  isSafeImageSource,
  normalizeHandle,
  validateEmail,
  validateHandle,
  validateSignupForm,
} from './src/utils/account';

dotenv.config();

const scryptAsync = promisify(crypto.scrypt);

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const DEFAULT_AVATAR = '/src/assets/images/avatar_user_1797272051578.jpg';

const RESERVED_HANDLES = new Set([
  '@guardian.ai',
  '@sofia.crypt',
  '@marcos.dev',
  '@devsec.club',
  '@lucas.n',
  '@estudo.sec',
  '@admin',
  '@support',
  '@cipherguardian',
]);

interface StoredUser extends UserAccount {
  passwordHash: string;
}

const DEFAULT_NOTIFICATIONS: NotificationPreferences = {
  directMessages: true,
  voiceNotes: true,
  socialActivity: true,
  lockScreenPreview: false,
};

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${salt}:${derived.toString('hex')}`;
}

async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function toPublicUser(user: StoredUser): UserAccount {
  return {
    id: user.id,
    fullName: user.fullName,
    handle: user.handle,
    email: user.email,
    avatar: user.avatar,
    bio: user.bio,
    isDemo: user.isDemo,
    notifications: user.notifications,
    createdAt: user.createdAt,
  };
}

function extractGeminiError(error: any): {
  httpStatus: number;
  code: string;
  message: string;
} {
  const rawMessage = String(error?.message || error || '');
  const numericStatus = Number(error?.status || error?.code || 0);

  if (numericStatus === 403 || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('403')) {
    return {
      httpStatus: 403,
      code: 'PERMISSION_DENIED',
      message:
        'A API Gemini recusou o acesso (403). Verifique a chave configurada ou o faturamento do projeto em Settings > Secrets.',
    };
  }
  if (numericStatus === 429 || rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return {
      httpStatus: 429,
      code: 'RESOURCE_EXHAUSTED',
      message:
        'Limite de requisições da API Gemini atingido. Aguarde instantes ou selecione uma chave com faturamento em Settings > Secrets.',
    };
  }
  if (numericStatus === 400 || rawMessage.includes('API_KEY_INVALID')) {
    return {
      httpStatus: 400,
      code: 'API_KEY_INVALID',
      message:
        'Chave da API Gemini inválida ou mal configurada. Verifique Settings > Secrets.',
    };
  }
  if (numericStatus === 404 || rawMessage.includes('NOT_FOUND')) {
    return {
      httpStatus: 404,
      code: 'MODEL_NOT_FOUND',
      message: 'Modelo Gemini solicitado não disponível no momento.',
    };
  }
  return {
    httpStatus: 502,
    code: 'UPSTREAM_ERROR',
    message: 'Não foi possível obter resposta da Guardian AI agora. Tente novamente.',
  };
}

async function generateWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const status = Number(err?.status || err?.code || 0);
      const isTransient = status === 503 || status === 429;
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 350 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  const wss = new WebSocketServer({ server });

  app.use(express.json({ limit: '2mb' }));

  const sessionSecret = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
  const usersById = new Map<string, StoredUser>();
  const activeTokens = new Map<string, string>(); // token -> userId

  const createDemoUser = (): StoredUser => ({
    id: 'usr_demo_guardian',
    fullName: 'Você (Guardian)',
    handle: '@voce.guardian',
    email: 'demo@cipherguardian.app',
    avatar: DEFAULT_AVATAR,
    bio: 'Identidade verificada com chaves locais AES-256-GCM. Zero rastreadores, metadados minimizados e sincronização cifrada em tempo real.',
    isDemo: true,
    notifications: { ...DEFAULT_NOTIFICATIONS },
    createdAt: new Date().toISOString(),
    passwordHash: '',
  });

  usersById.set('usr_demo_guardian', createDemoUser());

  const issueSessionToken = (userId: string): string => {
    const payload = Buffer.from(
      JSON.stringify({
        sub: userId,
        iat: Date.now(),
        jti: crypto.randomBytes(12).toString('hex'),
      })
    ).toString('base64url');
    const sig = crypto.createHmac('sha256', sessionSecret).update(payload).digest('base64url');
    const token = `${payload}.${sig}`;
    activeTokens.set(token, userId);
    return token;
  };

  const verifyBearerToken = (authHeader?: string): StoredUser | null => {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    if (!token) return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', sessionSecret)
      .update(payload)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }
    const storedUserId = activeTokens.get(token);
    if (!storedUserId) return null;
    return usersById.get(storedUserId) || null;
  };

  const revokeUserTokens = (userId: string) => {
    for (const [token, uid] of activeTokens.entries()) {
      if (uid === userId) {
        activeTokens.delete(token);
      }
    }
  };

  const findUserByHandle = (normalizedHandle: string, excludeUserId?: string): StoredUser | undefined => {
    for (const user of usersById.values()) {
      if (user.id !== excludeUserId && user.handle === normalizedHandle) {
        return user;
      }
    }
    return undefined;
  };

  const findUserByEmail = (normalizedEmail: string): StoredUser | undefined => {
    for (const user of usersById.values()) {
      if (user.email === normalizedEmail) {
        return user;
      }
    }
    return undefined;
  };

  // Initialize Gemini AI client strictly on server
  const apiKey = process.env.GEMINI_API_KEY || '';
  const ai = apiKey
    ? new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      })
    : null;

  // --- Auth & Account Management Routes ---
  app.get('/api/auth/check-handle', (req, res) => {
    const raw = String(req.query.handle || '');
    const check = validateHandle(raw);
    if (!check.valid) {
      return res.json({
        available: false,
        normalized: check.normalized,
        reason: check.error,
      });
    }

    const currentUser = verifyBearerToken(req.headers.authorization);
    const isReserved =
      RESERVED_HANDLES.has(check.normalized) ||
      (check.normalized === '@voce.guardian' && currentUser?.handle !== '@voce.guardian');
    const existing = findUserByHandle(check.normalized, currentUser?.id);

    if (isReserved || existing) {
      return res.json({
        available: false,
        normalized: check.normalized,
        reason: 'Este @usuário já está em uso.',
      });
    }

    res.json({
      available: true,
      normalized: check.normalized,
    });
  });

  app.post('/api/auth/register', async (req, res) => {
    try {
      const { fullName, handle, email, password, acceptedTerms, avatar } = req.body || {};

      const errors = validateSignupForm({
        fullName: String(fullName || ''),
        handle: String(handle || ''),
        email: String(email || ''),
        password: String(password || ''),
        acceptedTerms: Boolean(acceptedTerms),
      });

      if (Object.keys(errors).length > 0) {
        return res.status(400).json({
          error: Object.values(errors)[0],
          fields: errors,
        });
      }

      const normalizedHandle = normalizeHandle(String(handle));
      const normalizedEmail = validateEmail(String(email)).normalized;

      if (RESERVED_HANDLES.has(normalizedHandle) || normalizedHandle === '@voce.guardian' || findUserByHandle(normalizedHandle)) {
        return res.status(409).json({
          error: 'Este nome de usuário (@handle) já está em uso.',
          fields: { handle: 'Este @usuário já está em uso.' },
        });
      }

      if (findUserByEmail(normalizedEmail)) {
        return res.status(409).json({
          error: 'Já existe uma conta cadastrada com este e-mail.',
          fields: { email: 'Este e-mail já está em uso.' },
        });
      }

      const safeAvatar =
        typeof avatar === 'string' && isSafeImageSource(avatar) ? avatar : DEFAULT_AVATAR;

      const passwordHash = await hashPassword(String(password));
      const user: StoredUser = {
        id: 'usr_' + crypto.randomUUID(),
        fullName: String(fullName).trim(),
        handle: normalizedHandle,
        email: normalizedEmail,
        avatar: safeAvatar,
        bio: 'Identidade verificada com chaves locais AES-256-GCM. Zero rastreadores e sincronização cifrada em tempo real.',
        notifications: { ...DEFAULT_NOTIFICATIONS },
        createdAt: new Date().toISOString(),
        passwordHash,
      };

      usersById.set(user.id, user);
      const token = issueSessionToken(user.id);

      return res.status(201).json({
        token,
        user: toPublicUser(user),
      });
    } catch {
      return res.status(500).json({ error: 'Não foi possível criar a conta no momento.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const identifierRaw = String(req.body?.identifier || '').trim().toLowerCase();
      const password = String(req.body?.password || '');

      if (!identifierRaw || !password) {
        return res.status(400).json({ error: 'Informe e-mail ou @usuário e senha.' });
      }

      const user = identifierRaw.startsWith('@')
        ? findUserByHandle(identifierRaw)
        : identifierRaw.includes('@')
        ? findUserByEmail(identifierRaw)
        : findUserByHandle(`@${identifierRaw}`);

      if (!user || !user.passwordHash) {
        return res.status(401).json({ error: 'Credenciais inválidas. Confira seus dados e tente novamente.' });
      }

      const valid = await verifyPassword(password, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ error: 'Credenciais inválidas. Confira seus dados e tente novamente.' });
      }

      const token = issueSessionToken(user.id);
      return res.json({
        token,
        user: toPublicUser(user),
      });
    } catch {
      return res.status(500).json({ error: 'Falha ao autenticar sessão.' });
    }
  });

  app.post('/api/auth/demo', (_req, res) => {
    let demo = usersById.get('usr_demo_guardian');
    if (!demo) {
      demo = createDemoUser();
      usersById.set(demo.id, demo);
    }
    const token = issueSessionToken(demo.id);
    res.json({
      token,
      user: toPublicUser(demo),
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      activeTokens.delete(authHeader.slice(7).trim());
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const user = verifyBearerToken(req.headers.authorization);
    if (!user) {
      return res.status(401).json({ error: 'Sessão não autenticada.' });
    }
    res.json({ user: toPublicUser(user) });
  });

  app.patch('/api/auth/profile', (req, res) => {
    const user = verifyBearerToken(req.headers.authorization);
    if (!user) {
      return res.status(401).json({ error: 'Sessão expirada ou inválida.' });
    }

    const { fullName, handle, bio, avatar, notifications } = req.body || {};

    if (typeof fullName === 'string') {
      const trimmed = fullName.trim();
      if (trimmed.length < 2 || trimmed.length > 80) {
        return res.status(400).json({ error: 'Nome completo deve ter entre 2 e 80 caracteres.' });
      }
      user.fullName = trimmed;
    }

    if (typeof handle === 'string') {
      const check = validateHandle(handle);
      if (!check.valid) {
        return res.status(400).json({ error: check.error });
      }
      if (
        (RESERVED_HANDLES.has(check.normalized) || findUserByHandle(check.normalized, user.id)) &&
        check.normalized !== user.handle
      ) {
        return res.status(409).json({ error: 'Este @usuário já está em uso.' });
      }
      user.handle = check.normalized;
    }

    if (typeof bio === 'string') {
      user.bio = bio.trim().slice(0, 220);
    }

    if (typeof avatar === 'string') {
      if (avatar === '') {
        user.avatar = DEFAULT_AVATAR;
      } else if (isSafeImageSource(avatar)) {
        user.avatar = avatar;
      } else {
        return res.status(400).json({ error: 'Formato de imagem inválido.' });
      }
    }

    if (notifications && typeof notifications === 'object') {
      user.notifications = {
        directMessages:
          typeof notifications.directMessages === 'boolean'
            ? notifications.directMessages
            : user.notifications.directMessages,
        voiceNotes:
          typeof notifications.voiceNotes === 'boolean'
            ? notifications.voiceNotes
            : user.notifications.voiceNotes,
        socialActivity:
          typeof notifications.socialActivity === 'boolean'
            ? notifications.socialActivity
            : user.notifications.socialActivity,
        lockScreenPreview:
          typeof notifications.lockScreenPreview === 'boolean'
            ? notifications.lockScreenPreview
            : user.notifications.lockScreenPreview,
      };
    }

    usersById.set(user.id, user);
    res.json({ user: toPublicUser(user) });
  });

  app.delete('/api/auth/account', async (req, res) => {
    const user = verifyBearerToken(req.headers.authorization);
    if (!user) {
      return res.status(401).json({ error: 'Sessão não autenticada.' });
    }

    const confirmation = String(req.body?.confirmation || '').trim();
    if (!confirmation) {
      return res.status(400).json({
        error: 'Digite sua senha atual ou a palavra EXCLUIR para confirmar.',
      });
    }

    const isKeywordMatch = confirmation.toUpperCase() === 'EXCLUIR';
    const isPasswordMatch = user.passwordHash
      ? await verifyPassword(confirmation, user.passwordHash)
      : false;

    if (!isKeywordMatch && !isPasswordMatch) {
      return res.status(403).json({
        error: 'Confirmação incorreta. Digite sua senha atual ou a palavra EXCLUIR.',
      });
    }

    revokeUserTokens(user.id);
    usersById.delete(user.id);

    res.json({
      ok: true,
      message: 'Conta excluída permanentemente.',
    });
  });

  // --- Gemini AI Routes (Server-Side Only, Honest Error Propagation) ---
  app.post('/api/ai-chat', async (req, res) => {
    try {
      const { message, history } = req.body || {};
      if (typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({
          error: 'Envie uma mensagem válida para a Guardian AI.',
          code: 'INVALID_INPUT',
        });
      }

      if (!ai) {
        return res.status(503).json({
          error: 'Guardian AI indisponível: configure GEMINI_API_KEY em Settings > Secrets.',
          code: 'API_KEY_MISSING',
        });
      }

      const contents = [
        ...(Array.isArray(history) ? history : []).slice(-12).map((h: { role: string; text: string }) => ({
          role: h.role === 'user' ? 'user' : 'model',
          parts: [{ text: String(h.text || '') }],
        })),
        { role: 'user', parts: [{ text: message.trim() }] },
      ];

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents,
          config: {
            systemInstruction:
              'You are Guardian AI, an elite cybersecurity and privacy assistant embedded inside CipherGuardian, an ultra-secure E2EE chat messenger. Give concise, helpful, security-conscious advice and natural conversation in the same language as the user (Portuguese or English).',
          },
        })
      );

      res.json({
        reply: response.text || 'Mensagem processada pela Guardian AI.',
      });
    } catch (error: any) {
      const mapped = extractGeminiError(error);
      res.status(mapped.httpStatus).json({
        error: mapped.message,
        code: mapped.code,
      });
    }
  });

  app.post('/api/ai-transcribe', async (req, res) => {
    try {
      const { audioBase64 } = req.body || {};
      if (typeof audioBase64 !== 'string' || !audioBase64.trim()) {
        return res.status(400).json({
          error: 'Áudio inválido para transcrição.',
          code: 'INVALID_AUDIO',
        });
      }

      if (!ai) {
        return res.status(503).json({
          error: 'Transcrição por IA indisponível: configure GEMINI_API_KEY em Settings > Secrets.',
          code: 'API_KEY_MISSING',
        });
      }

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: 'audio/webm',
                  data: audioBase64,
                },
              },
              {
                text: 'Transcribe this audio accurately in the spoken language.',
              },
            ],
          },
        })
      );

      res.json({
        transcript: response.text || 'Nota de voz transcrita.',
      });
    } catch (error: any) {
      const mapped = extractGeminiError(error);
      res.status(mapped.httpStatus).json({
        error: mapped.message,
        code: mapped.code,
      });
    }
  });

  // WebSocket connection handling for real-time messaging
  const clients = new Set<WebSocket>();

  wss.on('connection', (ws) => {
    clients.add(ws);

    ws.on('message', (data) => {
      try {
        const messageStr = data.toString();
        JSON.parse(messageStr);

        for (const client of clients) {
          if (client.readyState === WebSocket.OPEN) {
            client.send(messageStr);
          }
        }
      } catch (e) {
        console.error('WebSocket message parse error:', e);
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(resolve(__dirname, 'dist')));
    app.get('*', (_, res) => {
      res.sendFile(resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`CipherGuardian Server running on http://localhost:${PORT}`);
  });
}

startServer();
