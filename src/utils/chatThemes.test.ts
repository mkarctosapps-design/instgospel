import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canUserPostInChat,
  createInitialWatchPartyState,
  getDisplayContactName,
  isUserGroupAdmin,
  sortContactsWithPinned,
  toggleGroupMemberRole,
} from './chatThemes.ts';
import type { ChatContact, ChatCustomization, GroupMember } from '../types/chat';

const SAMPLE_CONTACTS: ChatContact[] = [
  {
    id: 'ai-guardian',
    name: 'Guardian AI',
    handle: '@guardian.core',
    role: 'Assistente',
    avatar: '/a.jpg',
    status: 'online',
    unread: 0,
    isVerified: true,
    fingerprint: '1111',
  },
  {
    id: 'sofia',
    name: 'Sofia Silva',
    handle: '@sofia.sec',
    role: 'Pesquisadora',
    avatar: '/s.jpg',
    status: 'online',
    unread: 0,
    isVerified: true,
    fingerprint: '2222',
  },
  {
    id: 'cyber-elite',
    name: 'CyberSec Elite',
    handle: '#cybersec',
    role: 'Grupo',
    avatar: '/g.jpg',
    status: 'encrypted',
    unread: 0,
    isGroup: true,
    onlyAdminsPost: true,
    members: [
      { id: 'me', name: 'Você', handle: '@voce.guardian', avatar: '/u.jpg', role: 'admin' },
      { id: 'sofia', name: 'Sofia', handle: '@sofia.sec', avatar: '/s.jpg', role: 'member' },
    ],
    isVerified: true,
    fingerprint: '3333',
  },
];

test('sortContactsWithPinned places pinned conversations first while preserving relative order', () => {
  const customizations: Record<string, ChatCustomization> = {
    sofia: {
      themeId: 'aurora',
      wallpaperId: 'aurora-night',
      nicknames: {},
      isPinned: true,
    },
  };

  const sorted = sortContactsWithPinned(SAMPLE_CONTACTS, customizations);
  assert.deepEqual(
    sorted.map((c) => c.id),
    ['sofia', 'ai-guardian', 'cyber-elite']
  );
});

test('getDisplayContactName prefers custom nickname when non-empty', () => {
  const contact = SAMPLE_CONTACTS[1];
  const withNick: ChatCustomization = {
    themeId: 'ocean',
    wallpaperId: 'aurora-night',
    nicknames: { sofia: 'Sofi (Cripto)' },
    isPinned: false,
  };
  assert.equal(getDisplayContactName(contact, withNick), 'Sofi (Cripto)');
  assert.equal(getDisplayContactName(contact, undefined), 'Sofia Silva');
});

test('canUserPostInChat enforces onlyAdminsPost for group members vs admins', () => {
  const group = SAMPLE_CONTACTS[2];
  assert.equal(isUserGroupAdmin(group, '@voce.guardian'), true);
  assert.equal(canUserPostInChat(group, '@voce.guardian'), true);
  assert.equal(canUserPostInChat(group, '@sofia.sec'), false);
});

test('toggleGroupMemberRole promotes/demotes while preventing zero admins', () => {
  const members: GroupMember[] = [
    { id: 'me', name: 'Você', handle: '@voce.guardian', avatar: '/u.jpg', role: 'admin' },
    { id: 'sofia', name: 'Sofia', handle: '@sofia.sec', avatar: '/s.jpg', role: 'member' },
  ];

  // Cannot demote the sole admin
  const keepSoleAdmin = toggleGroupMemberRole(members, 'me');
  assert.equal(keepSoleAdmin[0].role, 'admin');

  // Promote second member
  const twoAdmins = toggleGroupMemberRole(members, 'sofia');
  assert.equal(twoAdmins[1].role, 'admin');

  // Now demoting sofia works
  const backToOne = toggleGroupMemberRole(twoAdmins, 'sofia');
  assert.equal(backToOne[1].role, 'member');
});

test('createInitialWatchPartyState constructs active synchronized playback state', () => {
  const wp = createInitialWatchPartyState(1, '@sofia.sec');
  assert.equal(wp.isActive, true);
  assert.equal(wp.isPlaying, true);
  assert.equal(wp.mediaIndex, 1);
  assert.equal(wp.updatedBy, '@sofia.sec');
  assert.ok(wp.duration > 0);
});
