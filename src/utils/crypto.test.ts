import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateSessionAesKey,
  encryptPayload,
  decryptPayload,
  generateSafetyFingerprint,
  deriveFingerprintMatrix,
  formatDuration,
  formatFileSize,
  isMessageExpired,
  filterContacts,
  toggleMessageReaction,
} from './crypto';
import type { ChatContact, Message } from '../types/chat';

test('AES-GCM encrypts and decrypts message payload round-trip', async () => {
  const key = await generateSessionAesKey();
  const original = 'Chave secreta E2EE: Olá CipherGuardian!';
  const { ciphertextB64, ivB64, digest } = await encryptPayload(original, key);

  assert.ok(ciphertextB64.length > 0);
  assert.ok(ivB64.length > 0);
  assert.ok(digest.startsWith('sha256-'));

  const decrypted = await decryptPayload(ciphertextB64, ivB64, key);
  assert.equal(decrypted, original);
});

test('generateSafetyFingerprint produces 8 blocks of 4 hex characters', () => {
  const fp = generateSafetyFingerprint();
  const parts = fp.split(' ');
  assert.equal(parts.length, 8);
  for (const part of parts) {
    assert.match(part, /^[0-9A-F]{4}$/);
  }
});

test('deriveFingerprintMatrix returns 25 deterministic cells in range 0..2', () => {
  const matrixA = deriveFingerprintMatrix('9F8E 4C21 A7B3 8810 E3F2 5069 C412 8A91');
  const matrixB = deriveFingerprintMatrix('9F8E 4C21 A7B3 8810 E3F2 5069 C412 8A91');
  assert.equal(matrixA.length, 25);
  assert.deepEqual(matrixA, matrixB);
  assert.ok(matrixA.every((v) => v >= 0 && v <= 2));
});

test('formatDuration and formatFileSize format cleanly', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(5), '0:05');
  assert.equal(formatDuration(125), '2:05');
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(2 * 1024 * 1024), '2.0 MB');
});

test('isMessageExpired detects expired disappearing messages', () => {
  const base: Message = {
    id: 'm1',
    sender: 'me',
    text: 'hi',
    timestamp: '10:00',
    type: 'text',
    reactions: {},
    hash: 'sha256-123',
    ciphertextPreview: 'abc',
    isEncrypted: true,
  };
  assert.equal(isMessageExpired(base, 1000), false);
  assert.equal(isMessageExpired({ ...base, expiresAt: 2000 }, 1500), false);
  assert.equal(isMessageExpired({ ...base, expiresAt: 2000 }, 2000), true);
});

test('filterContacts filters by name, role, or handle', () => {
  const contacts: ChatContact[] = [
    {
      id: '1',
      name: 'Sofia Silva',
      handle: '@sofia.sec',
      role: 'Security Researcher',
      avatar: '',
      status: 'online',
      unread: 0,
      isVerified: true,
      fingerprint: 'AAAA',
    },
    {
      id: '2',
      name: 'Lucas Mendes',
      handle: '@lucas.crypto',
      role: 'Cryptography Engineer',
      avatar: '',
      status: 'offline',
      unread: 0,
      isVerified: false,
      fingerprint: 'BBBB',
    },
  ];
  assert.equal(filterContacts(contacts, '').length, 2);
  assert.equal(filterContacts(contacts, 'sofia').length, 1);
  assert.equal(filterContacts(contacts, 'crypto').length, 1);
  assert.equal(filterContacts(contacts, 'missing').length, 0);
});

test('toggleMessageReaction increments and decrements user reaction cleanly', () => {
  const msg: Message = {
    id: 'm1',
    sender: 'them',
    text: 'hello',
    timestamp: '10:00',
    type: 'text',
    reactions: { '👍': 2 },
    myReactions: [],
    hash: 'sha256-1',
    ciphertextPreview: 'xyz',
    isEncrypted: true,
  };

  const added = toggleMessageReaction(msg, '❤️');
  assert.equal(added.reactions['❤️'], 1);
  assert.deepEqual(added.myReactions, ['❤️']);

  const removed = toggleMessageReaction(added, '❤️');
  assert.equal(removed.reactions['❤️'], undefined);
  assert.deepEqual(removed.myReactions, []);
});

import { computeMessageGrouping } from './crypto';

test('computeMessageGrouping groups consecutive messages from same sender', () => {
  const base: Omit<Message, 'id' | 'sender' | 'senderName'> = {
    text: 'msg',
    timestamp: '10:00',
    type: 'text',
    reactions: {},
    hash: 'h',
    ciphertextPreview: 'c',
    isEncrypted: true,
  };
  const msgs: Message[] = [
    { ...base, id: '1', sender: 'me' },
    { ...base, id: '2', sender: 'me' },
    { ...base, id: '3', sender: 'them', senderName: 'Sofia' },
    { ...base, id: '4', sender: 'them', senderName: 'Lucas' },
  ];

  const grouped = computeMessageGrouping(msgs);
  assert.deepEqual(grouped[0], { isFirstInGroup: true, isLastInGroup: false });
  assert.deepEqual(grouped[1], { isFirstInGroup: false, isLastInGroup: true });
  assert.deepEqual(grouped[2], { isFirstInGroup: true, isLastInGroup: true });
  assert.deepEqual(grouped[3], { isFirstInGroup: true, isLastInGroup: true });
});
