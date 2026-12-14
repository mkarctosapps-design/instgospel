import type { ChatContact, Message } from '../types/chat';

function toHex(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function toBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function generateSessionAesKey(): Promise<CryptoKey> {
  return globalThis.crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
}

export async function sha256Digest(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data);
  const hex = toHex(hashBuffer);
  return `sha256-${hex.slice(0, 10)}...${hex.slice(-4)}`;
}

export async function encryptPayload(
  plaintext: string,
  key: CryptoKey
): Promise<{ ciphertextB64: string; ivB64: string; digest: string }> {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const encrypted = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );
  const ciphertextB64 = toBase64(new Uint8Array(encrypted));
  const ivB64 = toBase64(iv);
  const digest = await sha256Digest(`${ivB64}:${ciphertextB64}`);
  return { ciphertextB64, ivB64, digest };
}

export async function decryptPayload(
  ciphertextB64: string,
  ivB64: string,
  key: CryptoKey
): Promise<string> {
  const iv = fromBase64(ivB64);
  const ciphertext = fromBase64(ciphertextB64);
  const decrypted = await globalThis.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(iv) },
    key,
    new Uint8Array(ciphertext)
  );
  return new TextDecoder().decode(decrypted);
}

export function generateSafetyFingerprint(): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const hex = toHex(bytes).toUpperCase();
  const blocks: string[] = [];
  for (let i = 0; i < hex.length; i += 4) {
    blocks.push(hex.slice(i, i + 4));
  }
  return blocks.join(' ');
}

export function deriveFingerprintMatrix(fingerprint: string): number[] {
  const clean = fingerprint.replace(/[^A-F0-9]/gi, '');
  const matrix: number[] = [];
  for (let i = 0; i < 25; i++) {
    const ch = clean.charCodeAt(i % Math.max(1, clean.length)) || 48;
    matrix.push((ch + i * 7) % 3);
  }
  return matrix;
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isMessageExpired(message: Message, nowMs: number = Date.now()): boolean {
  return typeof message.expiresAt === 'number' && message.expiresAt <= nowMs;
}

export function filterContacts(contacts: ChatContact[], query: string): ChatContact[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return contacts;
  return contacts.filter(
    (c) =>
      c.name.toLowerCase().includes(normalized) ||
      c.role.toLowerCase().includes(normalized) ||
      c.handle.toLowerCase().includes(normalized)
  );
}

export function toggleMessageReaction(
  message: Message,
  emoji: string
): Message {
  const currentMine = message.myReactions || [];
  const hasReacted = currentMine.includes(emoji);
  const nextMine = hasReacted
    ? currentMine.filter((item) => item !== emoji)
    : [...currentMine, emoji];
  const currentCount = message.reactions[emoji] || 0;
  const nextCount = hasReacted ? Math.max(0, currentCount - 1) : currentCount + 1;

  const nextReactions = { ...message.reactions };
  if (nextCount === 0) {
    delete nextReactions[emoji];
  } else {
    nextReactions[emoji] = nextCount;
  }

  return {
    ...message,
    reactions: nextReactions,
    myReactions: nextMine,
  };
}

export interface GroupedMessageMeta {
  isFirstInGroup: boolean;
  isLastInGroup: boolean;
}

export function computeMessageGrouping(messages: Message[]): GroupedMessageMeta[] {
  return messages.map((msg, idx) => {
    const prev = idx > 0 ? messages[idx - 1] : null;
    const next = idx < messages.length - 1 ? messages[idx + 1] : null;

    const sameAsPrev =
      prev !== null &&
      prev.sender === msg.sender &&
      (prev.sender !== 'them' || prev.senderName === msg.senderName);

    const sameAsNext =
      next !== null &&
      next.sender === msg.sender &&
      (next.sender !== 'them' || next.senderName === msg.senderName);

    return {
      isFirstInGroup: !sameAsPrev,
      isLastInGroup: !sameAsNext,
    };
  });
}
