import type {
  ChatContact,
  ChatCustomization,
  ChatThemeId,
  ChatWallpaperId,
  GroupMember,
  WatchPartyState,
} from '../types/chat';

export interface ChatThemeConfig {
  id: ChatThemeId;
  name: string;
  bubbleGradient: string;
  accentColor: string;
  ringClass: string;
  swatchGradient: string;
}

export interface ChatWallpaperConfig {
  id: ChatWallpaperId;
  name: string;
  category: 'gradient' | 'pattern' | 'photo';
  previewStyle: string;
  imageUrl?: string;
}

export interface WatchPartyPreset {
  id: string;
  title: string;
  subtitle: string;
  duration: number;
  palette: [string, string, string];
}

export const CHAT_THEMES: Record<ChatThemeId, ChatThemeConfig> = {
  ocean: {
    id: 'ocean',
    name: 'Azul Oceano',
    bubbleGradient: 'linear-gradient(135deg, #2563EB 0%, #06B6D4 100%)',
    accentColor: '#3B82F6',
    ringClass: 'ring-blue-500/40',
    swatchGradient: 'from-blue-600 to-cyan-500',
  },
  aurora: {
    id: 'aurora',
    name: 'Aurora Neon',
    bubbleGradient: 'linear-gradient(135deg, #1D4ED8 0%, #38BDF8 55%, #10B981 100%)',
    accentColor: '#38BDF8',
    ringClass: 'ring-sky-400/40',
    swatchGradient: 'from-blue-700 via-sky-400 to-emerald-400',
  },
  cosmic: {
    id: 'cosmic',
    name: 'Roxo Cósmico',
    bubbleGradient: 'linear-gradient(135deg, #3B82F6 0%, #6366F1 50%, #A855F7 100%)',
    accentColor: '#818CF8',
    ringClass: 'ring-indigo-400/40',
    swatchGradient: 'from-blue-500 via-indigo-500 to-purple-500',
  },
  cyberpunk: {
    id: 'cyberpunk',
    name: 'Ciano Cyberpunk',
    bubbleGradient: 'linear-gradient(135deg, #0284C7 0%, #06B6D4 50%, #22D3EE 100%)',
    accentColor: '#06B6D4',
    ringClass: 'ring-cyan-400/40',
    swatchGradient: 'from-sky-600 via-cyan-500 to-teal-300',
  },
};

export const CHAT_WALLPAPERS: Record<ChatWallpaperId, ChatWallpaperConfig> = {
  'aurora-night': {
    id: 'aurora-night',
    name: 'Aurora Noturna',
    category: 'gradient',
    previewStyle:
      'radial-gradient(circle at 18% 15%, rgba(37, 99, 235, 0.24), transparent 45%), radial-gradient(circle at 82% 78%, rgba(6, 182, 212, 0.18), transparent 48%), linear-gradient(180deg, #0A0F1D 0%, #0F172A 100%)',
  },
  'cobalt-mesh': {
    id: 'cobalt-mesh',
    name: 'Safira Profunda',
    category: 'gradient',
    previewStyle:
      'radial-gradient(circle at 80% 18%, rgba(59, 130, 246, 0.28), transparent 42%), radial-gradient(circle at 15% 85%, rgba(30, 64, 175, 0.35), transparent 52%), linear-gradient(160deg, #070B16 0%, #0E172E 100%)',
  },
  'geometric-grid': {
    id: 'geometric-grid',
    name: 'Malha Criptográfica',
    category: 'pattern',
    previewStyle:
      'linear-gradient(rgba(59, 130, 246, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(59, 130, 246, 0.08) 1px, transparent 1px), linear-gradient(180deg, #0A0F1D 0%, #0B1326 100%)',
  },
  'coastline-photo': {
    id: 'coastline-photo',
    name: 'Hora Azul Costeira',
    category: 'photo',
    previewStyle: 'linear-gradient(135deg, #0F172A, #1E3A8A)',
    imageUrl: '/src/assets/images/feed_coastline_1797272489992.jpg',
  },
  'prism-photo': {
    id: 'prism-photo',
    name: 'Prisma de Luz',
    category: 'photo',
    previewStyle: 'linear-gradient(135deg, #0A0F1D, #0284C7)',
    imageUrl: '/src/assets/images/feed_neon_prism_1797272489586.jpg',
  },
  'architecture-photo': {
    id: 'architecture-photo',
    name: 'Crepúsculo Urbano',
    category: 'photo',
    previewStyle: 'linear-gradient(135deg, #0F172A, #1D4ED8)',
    imageUrl: '/src/assets/images/feed_architecture_1797272490352.jpg',
  },
};

export const WATCH_PARTY_PRESETS: WatchPartyPreset[] = [
  {
    id: 'wp-aurora',
    title: 'Aurora Protocol · Episódio 01',
    subtitle: 'Documentário visual em alta definição · Sala E2EE',
    duration: 185,
    palette: ['#1D4ED8', '#06B6D4', '#38BDF8'],
  },
  {
    id: 'wp-zero-trust',
    title: 'Zero-Knowledge Architecture',
    subtitle: 'Keynote técnico sincronizado · Baixa latência',
    duration: 240,
    palette: ['#2563EB', '#6366F1', '#22D3EE'],
  },
  {
    id: 'wp-blue-hour',
    title: 'Atlântico Sul · Filme Curto 4K',
    subtitle: 'Sessão relaxante compartilhada com o grupo',
    duration: 140,
    palette: ['#0369A1', '#0EA5E9', '#34D399'],
  },
];

export const DEFAULT_CUSTOMIZATION: ChatCustomization = {
  themeId: 'ocean',
  wallpaperId: 'aurora-night',
  nicknames: {},
  isPinned: false,
  pinnedMessageId: undefined,
};

export function getChatCustomization(
  customizations: Record<string, ChatCustomization>,
  chatId: string
): ChatCustomization {
  return customizations[chatId] || DEFAULT_CUSTOMIZATION;
}

export function sortContactsWithPinned(
  contacts: ChatContact[],
  customizations: Record<string, ChatCustomization>
): ChatContact[] {
  const indexed = contacts.map((contact, idx) => ({
    contact,
    idx,
    pinned: Boolean(customizations[contact.id]?.isPinned),
  }));

  indexed.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return a.idx - b.idx;
  });

  return indexed.map((item) => item.contact);
}

export function getDisplayContactName(
  contact: ChatContact,
  customization?: ChatCustomization
): string {
  const customNick = customization?.nicknames?.[contact.id]?.trim();
  return customNick || contact.name;
}

export function isUserGroupAdmin(
  contact: ChatContact,
  userHandle: string,
  fallbackToMe = false
): boolean {
  if (!contact.isGroup || !contact.members) return true;
  const normalized = userHandle.trim().toLowerCase();
  const byHandle = contact.members.find(
    (m) => m.handle.trim().toLowerCase() === normalized
  );
  if (byHandle) return byHandle.role === 'admin';
  if (fallbackToMe) {
    const me = contact.members.find((m) => m.id === 'me');
    return me ? me.role === 'admin' : false;
  }
  return false;
}

export function canUserPostInChat(
  contact: ChatContact,
  userHandle: string,
  fallbackToMe = false
): boolean {
  if (!contact.isGroup || !contact.onlyAdminsPost) return true;
  return isUserGroupAdmin(contact, userHandle, fallbackToMe);
}

export function toggleGroupMemberRole(
  members: GroupMember[],
  memberId: string
): GroupMember[] {
  const target = members.find((m) => m.id === memberId);
  if (!target) return members;

  if (target.role === 'admin') {
    const adminCount = members.filter((m) => m.role === 'admin').length;
    if (adminCount <= 1) return members; // always preserve at least one admin
  }

  return members.map((m) =>
    m.id === memberId
      ? { ...m, role: m.role === 'admin' ? 'member' : 'admin' }
      : m
  );
}

export function createInitialWatchPartyState(
  mediaIndex = 0,
  updatedBy = '@voce.guardian'
): WatchPartyState {
  const preset = WATCH_PARTY_PRESETS[mediaIndex] || WATCH_PARTY_PRESETS[0];
  return {
    isActive: true,
    mediaIndex,
    videoTitle: preset.title,
    isPlaying: true,
    currentTime: 0,
    duration: preset.duration,
    updatedBy,
  };
}
