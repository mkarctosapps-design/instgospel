export type MessageSender = 'me' | 'them' | 'ai' | 'system';
export type MessageType = 'text' | 'voice' | 'image' | 'file';
export type AppTab = 'feed' | 'explore' | 'messages' | 'profile';

export type ChatThemeId = 'ocean' | 'aurora' | 'cosmic' | 'cyberpunk';
export type ChatWallpaperId =
  | 'aurora-night'
  | 'cobalt-mesh'
  | 'geometric-grid'
  | 'coastline-photo'
  | 'prism-photo'
  | 'architecture-photo';

export interface ChatCustomization {
  themeId: ChatThemeId;
  wallpaperId: ChatWallpaperId;
  nicknames: Record<string, string>;
  isPinned: boolean;
  pinnedMessageId?: string;
}

export interface GroupMember {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  role: 'admin' | 'member';
}

export interface WatchPartyState {
  isActive: boolean;
  mediaIndex: number;
  customVideoUrl?: string;
  videoTitle: string;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  updatedBy: string;
}

export interface ReplyReference {
  id: string;
  senderName: string;
  previewText: string;
}

export interface Message {
  id: string;
  sender: MessageSender;
  senderName?: string;
  text: string;
  timestamp: string;
  type: MessageType;
  audioUrl?: string;
  audioDuration?: number;
  waveform?: number[];
  transcript?: string;
  imageUrl?: string;
  images?: string[];
  fileName?: string;
  fileSize?: string;
  reactions: Record<string, number>;
  myReactions?: string[];
  hash: string;
  ciphertextPreview: string;
  isEncrypted: boolean;
  expiresAt?: number;
  replyTo?: ReplyReference;
}

export interface ChatContact {
  id: string;
  name: string;
  handle: string;
  role: string;
  avatar: string;
  status: 'online' | 'offline' | 'encrypted';
  lastSeen?: string;
  unread: number;
  isGroup?: boolean;
  description?: string;
  members?: GroupMember[];
  onlyAdminsPost?: boolean;
  isVerified: boolean;
  fingerprint: string;
}

export interface StoryItem {
  id: string;
  contactId: string;
  name: string;
  avatar: string;
  caption: string;
  timestamp: string;
  cipherTag: string;
  accentGradient: string;
  seen?: boolean;
}

export interface QuickNote {
  id: string;
  contactId: string;
  name: string;
  avatar: string;
  note: string;
  isOwn?: boolean;
}

export interface PostComment {
  id: string;
  authorHandle: string;
  authorAvatar: string;
  text: string;
  timestamp: string;
}

export interface FeedPost {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorAvatar: string;
  isVerified: boolean;
  location?: string;
  aspectRatio: '4:5' | '1:1';
  images: string[];
  caption: string;
  likes: number;
  isLiked: boolean;
  isSaved: boolean;
  timestamp: string;
  comments: PostComment[];
}

export interface NotificationItem {
  id: string;
  actorName: string;
  actorAvatar: string;
  action: string;
  timestamp: string;
  unread: boolean;
  targetTab: AppTab;
}

export interface ToastNotice {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'warning';
}

export interface NotificationPreferences {
  directMessages: boolean;
  voiceNotes: boolean;
  socialActivity: boolean;
  lockScreenPreview: boolean;
}

export interface UserAccount {
  id: string;
  fullName: string;
  handle: string;
  email: string;
  avatar: string;
  bio: string;
  isDemo?: boolean;
  notifications: NotificationPreferences;
  createdAt: string;
}

export type AuthMode = 'signup' | 'login';
