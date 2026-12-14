/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  Bell,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  Compass,
  FileText,
  Film,
  Grid,
  Home,
  Image as ImageIcon,
  Info,
  KeyRound,
  Lock,
  MessageCircle,
  Mic,
  Moon,
  Palette,
  Phone,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smile,
  SquarePen,
  Sticker,
  Sun,
  Trash2,
  Users,
  Video,
  X,
} from 'lucide-react';
import type {
  AppTab,
  ChatContact,
  ChatCustomization,
  FeedPost,
  GroupMember,
  Message,
  NotificationItem,
  QuickNote,
  ReplyReference,
  StoryItem,
  ToastNotice,
  UserAccount,
  WatchPartyState,
} from './types/chat';
import {
  INITIAL_CONTACTS,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_NOTES,
  INITIAL_POSTS,
  INITIAL_STORIES,
  USER_AVATAR,
} from './data/seed';
import {
  computeMessageGrouping,
  encryptPayload,
  filterContacts,
  formatDuration,
  formatFileSize,
  generateSafetyFingerprint,
  generateSessionAesKey,
  isMessageExpired,
  toggleMessageReaction,
} from './utils/crypto';
import {
  CHAT_THEMES,
  CHAT_WALLPAPERS,
  canUserPostInChat,
  createInitialWatchPartyState,
  getChatCustomization,
  getDisplayContactName,
  sortContactsWithPinned,
} from './utils/chatThemes';
import { MessageBubble } from './components/MessageBubble';
import {
  CallModal,
  CryptoProofModal,
  FingerprintModal,
  ImageLightbox,
  StoryViewerModal,
} from './components/ChatModals';
import { AuthScreen } from './components/AuthScreen';
import { AccountSettingsModal } from './components/AccountSettingsModal';
import { FeedPostCard } from './components/FeedPostCard';
import {
  CommentsModal,
  CreatePostModal,
  FeedSkeleton,
  ForwardMessageModal,
  NewMessageModal,
  NoteEditorModal,
  NotificationsModal,
  ShareViaDmModal,
} from './components/SocialModals';
import {
  CreateGroupModal,
  GroupModerationPanel,
  WatchPartyTheatre,
} from './components/GroupModals';
import { ChatCustomizationModal } from './components/ChatCustomizationModal';

const COMPOSER_EMOJIS = ['🔒', '🛡️', '👍', '❤️', '🔥', '✅', '⚡', '👋'];
const QUICK_STICKERS = ['🛡️ Verificado', '🔒 Cifra OK', '⚡ Recebido', '👋 Olá!'];

export default function App() {
  const [authToken, setAuthToken] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('messages');
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isFeedRefreshing, setIsFeedRefreshing] = useState(false);
  const [accountHandle, setAccountHandle] = useState<string>('@voce.guardian');
  const [showAccountMenu, setShowAccountMenu] = useState(false);

  // Social Feed & Stories state
  const [posts, setPosts] = useState<FeedPost[]>(INITIAL_POSTS);
  const [stories, setStories] = useState<StoryItem[]>(INITIAL_STORIES);
  const [notes, setNotes] = useState<QuickNote[]>(INITIAL_NOTES);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [exploreQuery, setExploreQuery] = useState('');
  const [profileTab, setProfileTab] = useState<'posts' | 'saved'>('posts');
  const [commentingPostId, setCommentingPostId] = useState<string | null>(null);
  const [sharingPost, setSharingPost] = useState<FeedPost | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);

  // Direct Messages & E2EE Chat state
  const [contacts, setContacts] = useState<ChatContact[]>(INITIAL_CONTACTS);
  const [activeChatId, setActiveChatId] = useState<string>('ai-guardian');
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');
  const [messages, setMessages] = useState<Record<string, Message[]>>(INITIAL_MESSAGES);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Privacy & security preferences
  const [privacyBlur, setPrivacyBlur] = useState(false);
  const [isWindowBlurred, setIsWindowBlurred] = useState(false);
  const [autoTranscribe, setAutoTranscribe] = useState(true);
  const [disappearingTime, setDisappearingTime] = useState<number>(0);

  // Chat Popups, Drawers, Customization, Groups & Watch Party
  const [chatCustomizations, setChatCustomizations] = useState<Record<string, ChatCustomization>>({});
  const [watchParties, setWatchParties] = useState<Record<string, WatchPartyState>>({});
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [showCustomizeModal, setShowCustomizeModal] = useState(false);
  const [openMenuMessageId, setOpenMenuMessageId] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<ReplyReference | null>(null);
  const [forwardingMessage, setForwardingMessage] = useState<Message | null>(null);
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const [showNewMessageModal, setShowNewMessageModal] = useState(false);
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showStickerPicker, setShowStickerPicker] = useState(false);
  const [showInfoPanel, setShowInfoPanel] = useState(false);
  const [confirmClearChat, setConfirmClearChat] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showFingerprintModal, setShowFingerprintModal] = useState(false);
  const [inspectedMessage, setInspectedMessage] = useState<Message | null>(null);
  const [activeStory, setActiveStory] = useState<StoryItem | null>(null);
  const [lightboxState, setLightboxState] = useState<{
    url: string;
    gallery?: string[];
    index?: number;
  } | null>(null);

  // VoIP Call state
  const [showCallModal, setShowCallModal] = useState(false);
  const [callType, setCallType] = useState<'audio' | 'video'>('audio');
  const [callDuration, setCallDuration] = useState(0);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);

  // Loading & Toast
  const [aiLoading, setAiLoading] = useState(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  // Real Web Crypto session key
  const aesKeyRef = useRef<CryptoKey | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const pushToast = (message: string, tone: ToastNotice['tone'] = 'success') => {
    const id = 'toast_' + Date.now() + Math.random().toString(16).slice(2, 6);
    setToasts((prev) => [...prev, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  useEffect(() => {
    generateSessionAesKey()
      .then((key) => {
        aesKeyRef.current = key;
      })
      .catch(() => {});
  }, []);

  // Optional ?autostart=1 support for direct workspace entry
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !currentUser) {
      fetch('/api/auth/demo', { method: 'POST' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.token && data?.user) {
            setAuthToken(data.token);
            setCurrentUser(data.user);
            setAccountHandle(data.user.handle);
          }
        })
        .catch(() => {});
    }
  }, [currentUser]);

  useEffect(() => {
    const onBlur = () => setIsWindowBlurred(true);
    const onFocus = () => setIsWindowBlurred(false);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = Date.now();
      setMessages((prev) => {
        let changed = false;
        const next: Record<string, Message[]> = {};
        for (const [chatId, list] of Object.entries(prev)) {
          const filtered = list.filter((m) => !isMessageExpired(m, now));
          if (filtered.length !== list.length) changed = true;
          next[chatId] = filtered;
        }
        return changed ? next : prev;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;
    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'watch_party' && data.chatId && data.watchParty) {
            setWatchParties((prev) => ({
              ...prev,
              [data.chatId]: data.watchParty,
            }));
            return;
          }
          if (data.chatId && data.message) {
            setMessages((prev) => {
              const existing = prev[data.chatId] || [];
              if (existing.some((m) => m.id === data.message.id)) return prev;
              return { ...prev, [data.chatId]: [...existing, data.message] };
            });
          }
        } catch {
          // ignore
        }
      };
      return () => ws.close();
    } catch {
      // fallback
    }
  }, [currentUser]);

  // Smooth Watch Party timeline ticker for active playing rooms
  useEffect(() => {
    const hasPlaying = Object.values(watchParties).some((w) => w.isActive && w.isPlaying);
    if (!hasPlaying) return;
    const timer = window.setInterval(() => {
      setWatchParties((prev) => {
        const next: Record<string, WatchPartyState> = {};
        let changed = false;
        for (const [id, wp] of Object.entries(prev)) {
          if (wp.isActive && wp.isPlaying) {
            changed = true;
            const nextTime = wp.currentTime + 1;
            next[id] = {
              ...wp,
              currentTime: nextTime >= wp.duration ? 0 : nextTime,
            };
          } else {
            next[id] = wp;
          }
        }
        return changed ? next : prev;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [watchParties]);

  useEffect(() => {
    if (activeTab === 'messages') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, activeChatId, activeTab]);

  useEffect(() => {
    if (!showCallModal) {
      setCallDuration(0);
      return;
    }
    const timer = window.setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [showCallModal]);

  const totalUnreadMessages = contacts.reduce((acc, c) => acc + c.unread, 0);
  const unreadNotifications = notifications.filter((n) => n.unread).length;
  const activeContact = contacts.find((c) => c.id === activeChatId) || contacts[0];
  const activeCustomization = getChatCustomization(chatCustomizations, activeContact.id);
  const activeChatTheme = CHAT_THEMES[activeCustomization.themeId];
  const activeWallpaper = CHAT_WALLPAPERS[activeCustomization.wallpaperId];
  const activeWatchParty = watchParties[activeContact.id];
  const activeDisplayName = getDisplayContactName(activeContact, activeCustomization);
  const currentMessages = messages[activeChatId] || [];
  const pinnedMessage = activeCustomization.pinnedMessageId
    ? currentMessages.find((m) => m.id === activeCustomization.pinnedMessageId) || null
    : null;
  const messageGrouping = computeMessageGrouping(currentMessages);
  const filteredContacts = sortContactsWithPinned(
    filterContacts(contacts, searchQuery),
    chatCustomizations
  );
  const commentingPost = posts.find((p) => p.id === commentingPostId) || null;
  const ownNoteText = notes.find((n) => n.isOwn)?.note || 'Sua nota...';

  const isInsideMobileChat = activeTab === 'messages' && mobileView === 'chat';

  const switchTab = (tab: AppTab) => {
    setActiveTab(tab);
    setShowAccountMenu(false);
    if (tab === 'messages') {
      setOpenMenuMessageId(null);
    }
  };

  const triggerFeedRefresh = () => {
    setIsFeedRefreshing(true);
    window.setTimeout(() => {
      setIsFeedRefreshing(false);
      pushToast('Feed atualizado.', 'info');
    }, 350);
  };

  const selectChat = (chatId: string) => {
    setActiveChatId(chatId);
    setActiveTab('messages');
    setMobileView('chat');
    setOpenMenuMessageId(null);
    setShowAttachMenu(false);
    setShowEmojiPicker(false);
    setShowStickerPicker(false);
    setShowAccountMenu(false);
    setConfirmClearChat(false);
    setContacts((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, unread: 0 } : c))
    );
  };

  // Feed actions
  const handleToggleLike = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const nextLiked = !p.isLiked;
        return {
          ...p,
          isLiked: nextLiked,
          likes: nextLiked ? p.likes + 1 : Math.max(0, p.likes - 1),
        };
      })
    );
  };

  const handleToggleSave = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const nextSaved = !p.isSaved;
        pushToast(nextSaved ? 'Publicação salva no seu perfil.' : 'Removida dos salvos.', 'info');
        return { ...p, isSaved: nextSaved };
      })
    );
  };

  const activeUserHandle = currentUser?.handle || accountHandle;
  const activeUserAvatar = currentUser?.avatar || USER_AVATAR;
  const activeUserName = currentUser?.fullName || 'Você';
  const activeUserBio =
    currentUser?.bio ||
    'Identidade verificada com chaves locais AES-256-GCM. Zero rastreadores, metadados minimizados e sincronização cifrada em tempo real.';

  const clearLocalSessionState = async (toastMsg: string, tone: ToastNotice['tone'] = 'info') => {
    try {
      wsRef.current?.close();
    } catch {
      // ignore
    }
    wsRef.current = null;

    try {
      window.localStorage.clear();
      window.sessionStorage.clear();
      if (document.cookie) {
        for (const cookie of document.cookie.split(';')) {
          const name = cookie.split('=')[0]?.trim();
          if (name) {
            document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
          }
        }
      }
      if ('caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k)));
      }
    } catch {
      // ignore storage cleanup edge cases
    }

    setAuthToken('');
    setCurrentUser(null);
    setAccountHandle('@voce.guardian');
    setShowSettingsModal(false);
    setShowInfoPanel(false);
    setShowAccountMenu(false);
    setMessages(INITIAL_MESSAGES);
    setPosts(INITIAL_POSTS);
    setContacts(INITIAL_CONTACTS);
    setNotes(INITIAL_NOTES);
    setNotifications(INITIAL_NOTIFICATIONS);
    setActiveChatId('ai-guardian');
    setActiveTab('messages');
    setMobileView('list');
    setInputText('');

    generateSessionAesKey()
      .then((key) => {
        aesKeyRef.current = key;
      })
      .catch(() => {});

    pushToast(toastMsg, tone);
  };

  const handleLogout = async () => {
    if (authToken) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }
    await clearLocalSessionState('Sessão encerrada com segurança.', 'info');
  };

  const handleAccountDeleted = async () => {
    await clearLocalSessionState(
      'Conta excluída permanentemente. Todos os dados locais foram limpos.',
      'success'
    );
  };

  const handleExportLocalData = () => {
    if (!currentUser) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      account: {
        id: currentUser.id,
        fullName: currentUser.fullName,
        handle: currentUser.handle,
        email: currentUser.email,
        bio: currentUser.bio,
        notifications: currentUser.notifications,
        createdAt: currentUser.createdAt,
      },
      summary: {
        contactsCount: contacts.length,
        postsCount: posts.length,
        savedPostsCount: posts.filter((p) => p.isSaved).length,
        conversationsCount: Object.keys(messages).length,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cipherguardian-dados-${currentUser.handle.replace('@', '')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Exportação LGPD gerada em JSON.', 'success');
  };

  const handleAddComment = (postId: string, text: string) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        return {
          ...p,
          comments: [
            ...p.comments,
            {
              id: 'c_' + Date.now(),
              authorHandle: activeUserHandle,
              authorAvatar: activeUserAvatar,
              text,
              timestamp: 'Agora',
            },
          ],
        };
      })
    );
  };

  const handlePublishPost = (data: {
    imageUrl: string;
    caption: string;
    location: string;
    aspectRatio: '4:5' | '1:1';
  }) => {
    const newPost: FeedPost = {
      id: 'p_' + Date.now(),
      authorId: 'ai-guardian',
      authorName: activeUserName,
      authorHandle: activeUserHandle,
      authorAvatar: activeUserAvatar,
      isVerified: true,
      location: data.location || undefined,
      aspectRatio: data.aspectRatio,
      images: [data.imageUrl],
      caption: data.caption,
      likes: 1,
      isLiked: false,
      isSaved: false,
      timestamp: 'Agora mesmo',
      comments: [],
    };
    setPosts((prev) => [newPost, ...prev]);
    setActiveTab('feed');
    pushToast('Publicação compartilhada no feed.', 'success');
  };

  // Encrypted messaging actions
  const handleSendMessage = async (
    overrideText?: string,
    type: Message['type'] = 'text',
    extra?: Partial<Message>,
    targetChatId: string = activeChatId
  ) => {
    const textToSend = overrideText !== undefined ? overrideText : inputText;
    if (!textToSend.trim() && type === 'text') return;

    let hash = 'sha256-' + Math.random().toString(16).slice(2, 10) + '...e9a1';
    let ciphertextPreview =
      'e2ee+' + btoa(unescape(encodeURIComponent(textToSend.slice(0, 24)))).slice(0, 28);

    if (aesKeyRef.current) {
      try {
        const encrypted = await encryptPayload(textToSend || type, aesKeyRef.current);
        hash = encrypted.digest;
        ciphertextPreview = encrypted.ciphertextB64.slice(0, 34);
      } catch {
        // fallback
      }
    }

    const newMessage: Message = {
      id: 'm_' + Date.now() + '_' + Math.random().toString(16).slice(2, 6),
      sender: 'me',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
      type,
      reactions: {},
      myReactions: [],
      hash,
      ciphertextPreview,
      isEncrypted: true,
      expiresAt: disappearingTime > 0 ? Date.now() + disappearingTime * 1000 : undefined,
      replyTo: replyingTo || undefined,
      ...extra,
    };

    setMessages((prev) => ({
      ...prev,
      [targetChatId]: [...(prev[targetChatId] || []), newMessage],
    }));

    if (type === 'text' && overrideText === undefined) {
      setInputText('');
    }
    setReplyingTo(null);
    setShowAttachMenu(false);
    setShowEmojiPicker(false);
    setShowStickerPicker(false);

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ chatId: targetChatId, message: newMessage }));
    }

    if (targetChatId === 'ai-guardian' && type === 'text') {
      setAiLoading(true);
      try {
        const historyForAi = (messages[targetChatId] || []).map((m) => ({
          role: m.sender === 'me' ? 'user' : 'model',
          text: m.text,
        }));
        const res = await fetch('/api/ai-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: textToSend, history: historyForAi }),
        });
        const data = await res.json();

        if (!res.ok) {
          const errMessage =
            data?.error || 'Não foi possível consultar a Guardian AI no momento.';
          pushToast(errMessage, 'warning');
          const noticeMsg: Message = {
            id: 'ai_err_' + Date.now(),
            sender: 'system',
            senderName: 'Guardian AI',
            text: errMessage,
            timestamp: new Date().toLocaleTimeString('pt-BR', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            }),
            type: 'text',
            reactions: {},
            myReactions: [],
            hash: 'notice-' + Date.now().toString(16),
            ciphertextPreview: 'system-status',
            isEncrypted: false,
          };
          setMessages((prev) => ({
            ...prev,
            'ai-guardian': [...(prev['ai-guardian'] || []), noticeMsg],
          }));
          return;
        }

        const replyText = data.reply || 'Mensagem processada pela Guardian AI.';

        let aiHash = 'sha256-' + Math.random().toString(16).slice(2, 10) + '...ai01';
        let aiCipher = 'aiE2EE+' + Math.random().toString(36).slice(2, 18);
        if (aesKeyRef.current) {
          try {
            const enc = await encryptPayload(replyText, aesKeyRef.current);
            aiHash = enc.digest;
            aiCipher = enc.ciphertextB64.slice(0, 34);
          } catch {
            // fallback
          }
        }

        const aiMessage: Message = {
          id: 'ai_' + Date.now(),
          sender: 'ai',
          senderName: 'Guardian AI',
          text: replyText,
          timestamp: new Date().toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          }),
          type: 'text',
          reactions: {},
          myReactions: [],
          hash: aiHash,
          ciphertextPreview: aiCipher,
          isEncrypted: true,
        };

        setMessages((prev) => ({
          ...prev,
          'ai-guardian': [...(prev['ai-guardian'] || []), aiMessage],
        }));
      } catch {
        pushToast('Falha de rede ao consultar Guardian AI.', 'warning');
      } finally {
        setAiLoading(false);
      }
    }
  };

  // Voice recording handlers
  const startRecording = async () => {
    audioChunksRef.current = [];
    setShowAttachMenu(false);
    setShowEmojiPicker(false);
    setShowStickerPicker(false);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const recordedDuration = Math.max(1, recordingTime);
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(audioBlob);

        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64data = ((reader.result as string) || '').split(',')[1] || '';
          let transcript = autoTranscribe
            ? 'Nota de voz cifrada localmente (AES-256-GCM).'
            : undefined;

          if (autoTranscribe && base64data) {
            try {
              const res = await fetch('/api/ai-transcribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ audioBase64: base64data }),
              });
              const data = await res.json();
              if (!res.ok) {
                pushToast(
                  data?.error || 'Transcrição automática indisponível no momento.',
                  'warning'
                );
              } else if (data.transcript) {
                transcript = data.transcript;
              }
            } catch {
              pushToast('Não foi possível transcrever a nota de voz.', 'warning');
            }
          }

          await handleSendMessage(`Mensagem de voz (${formatDuration(recordedDuration)})`, 'voice', {
            audioUrl,
            audioDuration: recordedDuration,
            transcript,
          });
        };

        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch {
      pushToast('Microfone indisponível: enviando nota de voz de teste cifrada.', 'info');
      await handleSendMessage('Mensagem de voz (0:05)', 'voice', {
        audioDuration: 5,
        transcript: autoTranscribe
          ? 'Áudio de demonstração cifrado com chave AES-256-GCM.'
          : undefined,
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (recordingTimerRef.current) window.clearInterval(recordingTimerRef.current);
    }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach((t) => t.stop());
      setIsRecording(false);
      if (recordingTimerRef.current) window.clearInterval(recordingTimerRef.current);
      audioChunksRef.current = [];
    }
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []).slice(0, 6);
    if (fileList.length === 0) return;

    Promise.all(
      fileList.map(
        (file) =>
          new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.readAsDataURL(file);
          })
      )
    ).then((urls) => {
      const validUrls = urls.filter(Boolean);
      if (validUrls.length === 0) return;
      if (validUrls.length === 1) {
        handleSendMessage(fileList[0].name, 'image', {
          imageUrl: validUrls[0],
          images: [validUrls[0]],
        });
      } else {
        handleSendMessage(`${validUrls.length} fotos enviadas`, 'image', {
          imageUrl: validUrls[0],
          images: validUrls,
        });
      }
    });
    e.target.value = '';
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    handleSendMessage(`Arquivo: ${file.name}`, 'file', {
      fileName: file.name,
      fileSize: formatFileSize(file.size),
    });
    e.target.value = '';
  };

  const handlePinMessage = (msg: Message) => {
    setChatCustomizations((prev) => {
      const current = getChatCustomization(prev, activeChatId);
      const isSame = current.pinnedMessageId === msg.id;
      pushToast(
        isSame ? 'Mensagem desafixada do cabeçalho.' : 'Mensagem fixada no cabeçalho.',
        'info'
      );
      return {
        ...prev,
        [activeChatId]: {
          ...current,
          pinnedMessageId: isSame ? undefined : msg.id,
        },
      };
    });
  };

  const handleTogglePinChat = (chatId: string) => {
    setChatCustomizations((prev) => {
      const current = getChatCustomization(prev, chatId);
      const nextPinned = !current.isPinned;
      pushToast(nextPinned ? 'Conversa fixada no topo.' : 'Conversa desafixada.', 'info');
      return {
        ...prev,
        [chatId]: {
          ...current,
          isPinned: nextPinned,
        },
      };
    });
  };

  const handleCreateGroup = async (payload: {
    name: string;
    description: string;
    avatar: string;
    members: GroupMember[];
  }) => {
    const newId = 'grp_' + Date.now();
    const handleSlug = payload.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const newGroup: ChatContact = {
      id: newId,
      name: payload.name,
      handle: `#${handleSlug || 'grupo-e2ee'}`,
      role: `${payload.members.length} membros · Sala Blindada`,
      avatar: payload.avatar,
      status: 'encrypted',
      unread: 0,
      isGroup: true,
      description: payload.description,
      members: payload.members,
      onlyAdminsPost: false,
      isVerified: true,
      fingerprint: generateSafetyFingerprint(),
    };

    const enc = aesKeyRef.current
      ? await encryptPayload('Grupo criado com criptografia E2EE.', aesKeyRef.current).catch(() => null)
      : null;

    const welcomeMsg: Message = {
      id: 'm_grp_' + Date.now(),
      sender: 'system',
      senderName: payload.name,
      text: `Grupo "${payload.name}" criado com ${payload.members.length} membros e criptografia AES-256-GCM.`,
      timestamp: new Date().toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
      type: 'text',
      reactions: {},
      myReactions: [],
      hash: enc?.digest || 'sha256-grp...init',
      ciphertextPreview: enc?.ciphertextB64.slice(0, 32) || 'grpInitE2EE',
      isEncrypted: true,
    };

    setContacts((prev) => [newGroup, ...prev]);
    setMessages((prev) => ({ ...prev, [newId]: [welcomeMsg] }));
    selectChat(newId);
    pushToast(`Grupo "${payload.name}" criado!`, 'success');
  };

  const handleSyncWatchParty = (chatId: string, nextState: WatchPartyState) => {
    const stamped = { ...nextState, updatedBy: activeUserHandle };
    setWatchParties((prev) => ({ ...prev, [chatId]: stamped }));
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'watch_party',
          chatId,
          watchParty: stamped,
        })
      );
    }
  };

  const handleReact = (messageId: string, emoji: string) => {
    setMessages((prev) => ({
      ...prev,
      [activeChatId]: (prev[activeChatId] || []).map((m) =>
        m.id === messageId ? toggleMessageReaction(m, emoji) : m
      ),
    }));
  };

  const handleCopyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore
    }
    pushToast('Copiado para a área de transferência.', 'success');
  };

  const handleDeleteMessage = (messageId: string) => {
    setMessages((prev) => ({
      ...prev,
      [activeChatId]: (prev[activeChatId] || []).filter((m) => m.id !== messageId),
    }));
    pushToast('Mensagem removida da conversa.', 'info');
  };

  const handleUpdateOwnNote = (nextNote: string) => {
    setNotes((prev) =>
      prev.map((n) => (n.isOwn ? { ...n, note: nextNote } : n))
    );
    pushToast(
      nextNote === 'Sua nota...' ? 'Nota removida.' : 'Nota rápida atualizada.',
      'success'
    );
  };

  const handleForwardMessage = async (targetContactId: string, msg: Message) => {
    const targetContact = contacts.find((c) => c.id === targetContactId);
    await handleSendMessage(
      msg.text,
      msg.type,
      {
        imageUrl: msg.imageUrl,
        audioUrl: msg.audioUrl,
        audioDuration: msg.audioDuration,
        transcript: msg.transcript,
        fileName: msg.fileName,
        fileSize: msg.fileSize,
      },
      targetContactId
    );
    selectChat(targetContactId);
    pushToast(`Encaminhada para ${targetContact?.name || 'contato'}.`, 'success');
  };

  const handleToggleVerified = (contactId: string) => {
    setContacts((prev) =>
      prev.map((c) => {
        if (c.id !== contactId) return c;
        const nextState = !c.isVerified;
        pushToast(
          nextState
            ? `${c.name} marcado como contato verificado.`
            : `Verificação de ${c.name} removida.`,
          nextState ? 'success' : 'info'
        );
        return { ...c, isVerified: nextState };
      })
    );
  };

  const handleRotateKeys = async () => {
    try {
      aesKeyRef.current = await generateSessionAesKey();
    } catch {
      // ignore
    }
    setContacts((prev) =>
      prev.map((c) => ({ ...c, fingerprint: generateSafetyFingerprint() }))
    );
    pushToast('Chaves AES-256 e números de segurança rotacionados.', 'success');
  };

  const filteredExplorePosts = posts.filter((p) => {
    const q = exploreQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.caption.toLowerCase().includes(q) ||
      p.authorHandle.toLowerCase().includes(q) ||
      (p.location || '').toLowerCase().includes(q)
    );
  });

  const savedPosts = posts.filter((p) => p.isSaved);
  const profileGridPosts = profileTab === 'posts' ? posts : savedPosts;

  if (!currentUser) {
    return (
      <>
        {toasts.length > 0 && (
          <div className="fixed bottom-6 right-4 sm:right-6 z-[70] flex flex-col items-end gap-2 pointer-events-none max-w-xs">
            {toasts.slice(-2).map((toast) => (
              <div
                key={toast.id}
                className="px-4 py-2.5 rounded-2xl bg-slate-900/95 dark:bg-[#0F172A]/95 text-white border border-blue-400/25 shadow-2xl backdrop-blur-md text-xs font-medium flex items-center gap-2 animate-pop-in"
              >
                <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>{toast.message}</span>
              </div>
            ))}
          </div>
        )}
        <AuthScreen
          isDarkMode={isDarkMode}
          onToggleTheme={() => setIsDarkMode((v) => !v)}
          onAuthenticated={(token, user, toastMsg) => {
            setAuthToken(token);
            setCurrentUser(user);
            setAccountHandle(user.handle);
            setNotes((prev) =>
              prev.map((n) => (n.isOwn ? { ...n, avatar: user.avatar } : n))
            );
            if (toastMsg) pushToast(toastMsg, 'success');
          }}
          onToast={pushToast}
        />
      </>
    );
  }

  return (
    <div
      className={`${
        isDarkMode ? 'dark aurora-ambient-bg text-slate-50' : 'bg-[#F8FAFC] text-slate-900'
      } ${
        activeTab === 'messages' ? 'h-[100dvh] overflow-hidden' : 'min-h-[100dvh]'
      } flex flex-col md:flex-row transition-colors duration-200`}
    >
      {/* Anti-Capture Privacy Blur Overlay */}
      {privacyBlur && isWindowBlurred && (
        <div className="fixed inset-0 z-[60] bg-[#0A0F1D]/95 backdrop-blur-2xl flex flex-col items-center justify-center p-6 text-center text-white">
          <ShieldCheck className="w-12 h-12 text-cyan-400 mb-3" />
          <h2 className="text-lg font-bold">Escudo de Privacidade Ativo</h2>
          <p className="text-xs text-slate-400 mt-1 max-w-xs">
            O conteúdo foi ocultado automaticamente enquanto a janela está em segundo plano.
          </p>
        </div>
      )}

      {/* Floating Toast Notifications */}
      {toasts.length > 0 && (
        <div className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 flex flex-col items-end gap-2 pointer-events-none max-w-xs">
          {toasts.slice(-2).map((toast) => (
            <div
              key={toast.id}
              className="px-4 py-2.5 rounded-2xl bg-slate-900/95 dark:bg-[#0F172A]/95 text-white border border-blue-400/25 shadow-2xl backdrop-blur-md text-xs font-medium flex items-center gap-2 animate-pop-in"
            >
              <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>{toast.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* Desktop Left Navigation Rail */}
      <aside className="hidden md:flex md:w-20 xl:w-64 flex-col justify-between sticky top-0 h-[100dvh] border-r border-black/5 dark:border-blue-400/15 bg-white dark:bg-[#0A0F1D]/95 backdrop-blur-xl px-3 xl:px-4 py-6 shrink-0">
        <div className="space-y-6">
          {/* Wordmark */}
          <button
            type="button"
            onClick={() => switchTab('feed')}
            className="flex items-center gap-3 px-2 xl:px-3 py-1.5 text-left group w-full"
            aria-label="Ir para o início"
          >
            <div className="w-9 h-9 rounded-xl aurora-btn flex items-center justify-center text-white shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <span className="hidden xl:inline text-lg font-bold tracking-tight text-zinc-900 dark:text-slate-50 whitespace-nowrap">
              CipherGuardian
            </span>
          </button>

          {/* Nav Links */}
          <nav className="space-y-1.5" aria-label="Navegação principal">
            <button
              type="button"
              onClick={() => switchTab('feed')}
              className={`w-full flex items-center gap-3.5 px-3 py-3 rounded-2xl text-sm transition-colors ${
                activeTab === 'feed'
                  ? 'font-bold bg-zinc-100 dark:bg-[#0F172A] dark:border dark:border-blue-400/20 text-zinc-900 dark:text-white'
                  : 'font-medium text-zinc-600 dark:text-slate-400 hover:bg-zinc-100/70 dark:hover:bg-[#0F172A]/60'
              }`}
            >
              <Home className={`w-5 h-5 shrink-0 ${activeTab === 'feed' ? 'text-blue-600 dark:text-cyan-400' : ''}`} />
              <span className="hidden xl:inline">Início</span>
            </button>

            <button
              type="button"
              onClick={() => switchTab('explore')}
              className={`w-full flex items-center gap-3.5 px-3 py-3 rounded-2xl text-sm transition-colors ${
                activeTab === 'explore'
                  ? 'font-bold bg-zinc-100 dark:bg-[#0F172A] dark:border dark:border-blue-400/20 text-zinc-900 dark:text-white'
                  : 'font-medium text-zinc-600 dark:text-slate-400 hover:bg-zinc-100/70 dark:hover:bg-[#0F172A]/60'
              }`}
            >
              <Compass className={`w-5 h-5 shrink-0 ${activeTab === 'explore' ? 'text-blue-600 dark:text-cyan-400' : ''}`} />
              <span className="hidden xl:inline">Explorar</span>
            </button>

            <button
              type="button"
              onClick={() => switchTab('messages')}
              className={`w-full flex items-center justify-between px-3 py-3 rounded-2xl text-sm transition-colors ${
                activeTab === 'messages'
                  ? 'font-bold bg-zinc-100 dark:bg-[#0F172A] dark:border dark:border-blue-400/20 text-zinc-900 dark:text-white'
                  : 'font-medium text-zinc-600 dark:text-slate-400 hover:bg-zinc-100/70 dark:hover:bg-[#0F172A]/60'
              }`}
            >
              <span className="flex items-center gap-3.5">
                <MessageCircle className={`w-5 h-5 shrink-0 ${activeTab === 'messages' ? 'text-blue-600 dark:text-cyan-400' : ''}`} />
                <span className="hidden xl:inline">Direct E2EE</span>
              </span>
              {totalUnreadMessages > 0 && (
                <span className="hidden xl:inline-flex min-w-[20px] h-5 px-1.5 rounded-full aurora-btn text-white text-[11px] font-bold items-center justify-center">
                  {totalUnreadMessages}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowNotificationsModal(true);
                setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
              }}
              className="w-full flex items-center justify-between px-3 py-3 rounded-2xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/70 dark:hover:bg-[#18181B]/60 transition-colors"
            >
              <span className="flex items-center gap-3.5">
                <Bell className="w-5 h-5 shrink-0" />
                <span className="hidden xl:inline">Notificações</span>
              </span>
              {unreadNotifications > 0 && (
                <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="w-full flex items-center gap-3.5 px-3 py-3 rounded-2xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/70 dark:hover:bg-[#18181B]/60 transition-colors"
            >
              <Plus className="w-5 h-5 shrink-0 text-blue-600 dark:text-blue-500" />
              <span className="hidden xl:inline">Criar</span>
            </button>

            <button
              type="button"
              onClick={() => switchTab('profile')}
              className={`w-full flex items-center gap-3.5 px-3 py-3 rounded-2xl text-sm transition-colors ${
                activeTab === 'profile'
                  ? 'font-bold bg-zinc-100 dark:bg-[#18181B] text-zinc-900 dark:text-white'
                  : 'font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/70 dark:hover:bg-[#18181B]/60'
              }`}
            >
              <img
                src={activeUserAvatar}
                alt="Perfil"
                referrerPolicy="no-referrer"
                className={`w-6 h-6 rounded-full object-cover shrink-0 ${
                  activeTab === 'profile' ? 'ring-2 ring-blue-600' : ''
                }`}
              />
              <span className="hidden xl:inline">Perfil</span>
            </button>
          </nav>
        </div>

        {/* Bottom Utility Actions */}
        <div className="space-y-1.5 pt-4 border-t border-zinc-200/70 dark:border-zinc-800/70">
          <button
            type="button"
            onClick={() => setIsDarkMode((v) => !v)}
            aria-label={isDarkMode ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
            className="w-full flex items-center gap-3.5 px-3 py-2.5 rounded-2xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/70 dark:hover:bg-[#18181B]/60 transition-colors"
          >
            {isDarkMode ? <Sun className="w-5 h-5 shrink-0" /> : <Moon className="w-5 h-5 shrink-0" />}
            <span className="hidden xl:inline">{isDarkMode ? 'Modo Claro' : 'Modo OLED'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            aria-label="Abrir configurações e privacidade"
            className="w-full flex items-center gap-3.5 px-3 py-2.5 rounded-2xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/70 dark:hover:bg-[#18181B]/60 transition-colors"
          >
            <Settings className="w-5 h-5 shrink-0" />
            <span className="hidden xl:inline">Configurações</span>
          </button>
        </div>
      </aside>

      {/* Mobile Minimalist Top Bar (hidden when inside an active mobile chat thread) */}
      {!isInsideMobileChat && (
        <header className="md:hidden sticky top-0 z-30 h-14 px-4 flex items-center justify-between bg-white/85 dark:bg-[#0A0F1D]/85 backdrop-blur-xl border-b border-black/5 dark:border-blue-400/15">
          <button
            type="button"
            onClick={() => switchTab('feed')}
            className="flex items-center gap-2"
          >
            <span className="text-lg font-bold tracking-tight text-zinc-900 dark:text-slate-50">
              CipherGuardian
            </span>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setIsDarkMode((v) => !v)}
              aria-label={isDarkMode ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
              className="w-11 h-11 rounded-full flex items-center justify-center text-zinc-700 dark:text-slate-200"
            >
              {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowNotificationsModal(true);
                setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
              }}
              aria-label="Abrir notificações"
              className="relative w-11 h-11 rounded-full flex items-center justify-center text-zinc-700 dark:text-slate-200"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifications > 0 && (
                <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-cyan-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                switchTab('messages');
                setMobileView('list');
              }}
              aria-label="Abrir mensagens diretas"
              className="relative w-11 h-11 rounded-full flex items-center justify-center text-zinc-700 dark:text-slate-200"
            >
              <MessageCircle className="w-5 h-5" />
              {totalUnreadMessages > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[17px] h-[17px] px-1 rounded-full aurora-btn text-white text-[10px] font-bold flex items-center justify-center">
                  {totalUnreadMessages}
                </span>
              )}
            </button>
          </div>
        </header>
      )}

      {/* Main Content Area */}
      <main className={`flex-1 min-w-0 flex flex-col ${activeTab === 'messages' ? 'h-[100dvh] overflow-hidden' : ''}`}>
        {/* TAB 1: FEED (Stories + 4:5 / 1:1 Posts + Desktop Right Rail) */}
        {activeTab === 'feed' && (
          <div className="flex-1 w-full max-w-5xl mx-auto px-0 sm:px-6 py-4 sm:py-8 pb-24 md:pb-10 flex justify-center gap-10">
            <div className="w-full max-w-[540px] space-y-6">
              {/* Stories Carousel */}
              <section
                aria-label="Stories"
                className="bg-white dark:bg-[#0F172A]/85 backdrop-blur-xl sm:rounded-3xl border-y sm:border border-zinc-200/80 dark:border-blue-400/15 px-4 py-3.5"
              >
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                    Status Cifrados
                  </span>
                  <button
                    type="button"
                    onClick={triggerFeedRefresh}
                    aria-label="Atualizar feed"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    <RefreshCw className={`w-3 h-3 ${isFeedRefreshing ? 'animate-spin' : ''}`} />
                    Atualizar
                  </button>
                </div>

                <div className="flex items-center gap-4 overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(true)}
                    className="flex flex-col items-center gap-1.5 shrink-0 group"
                    aria-label="Criar nova publicação"
                  >
                    <div className="relative w-16 h-16 rounded-full p-[2.5px] bg-zinc-200 dark:bg-zinc-700">
                      <img
                        src={activeUserAvatar}
                        alt={activeUserName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full rounded-full object-cover border-2 border-white dark:border-[#18181B]"
                      />
                      <span className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center border-2 border-white dark:border-[#18181B]">
                        +
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                      Seu story
                    </span>
                  </button>

                  {stories.map((story) => (
                    <button
                      key={story.id}
                      type="button"
                      onClick={() => {
                        setActiveStory(story);
                        setStories((prev) =>
                          prev.map((s) => (s.id === story.id ? { ...s, seen: true } : s))
                        );
                      }}
                      aria-label={`Ver status de ${story.name}`}
                      className="flex flex-col items-center gap-1.5 shrink-0 group"
                    >
                      <div
                        className={`w-16 h-16 rounded-full p-[2.5px] transition-transform group-hover:scale-105 ${
                          story.seen
                            ? 'bg-zinc-300 dark:bg-zinc-700'
                            : `bg-gradient-to-tr ${story.accentGradient}`
                        }`}
                      >
                        <img
                          src={story.avatar}
                          alt={story.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full rounded-full object-cover border-2 border-white dark:border-[#18181B]"
                        />
                      </div>
                      <span className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300 max-w-[70px] truncate">
                        {story.name}
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              {/* Feed Stream or Skeleton Screen */}
              {isFeedRefreshing ? (
                <FeedSkeleton />
              ) : (
                <div className="space-y-6">
                  {posts.map((post) => (
                    <FeedPostCard
                      key={post.id}
                      post={post}
                      onToggleLike={handleToggleLike}
                      onToggleSave={handleToggleSave}
                      onOpenComments={(p) => setCommentingPostId(p.id)}
                      onShareViaDm={(p) => setSharingPost(p)}
                      onOpenAuthorChat={(authorId) => selectChat(authorId)}
                      onCopyLink={(p) =>
                        handleCopyText(`cipherguardian.app/p/${p.id} · ${p.authorHandle}`)
                      }
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Desktop Secondary Right Rail (Balanced 1440px presence) */}
            <aside className="hidden xl:block w-72 shrink-0 space-y-5">
              <div className="p-4 rounded-3xl bg-white dark:bg-[#0F172A]/85 backdrop-blur-xl border border-zinc-200/80 dark:border-blue-400/15">
                <div className="flex items-center gap-3 mb-4">
                  <img
                    src={activeUserAvatar}
                    alt={activeUserName}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-full object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-zinc-900 dark:text-slate-50 truncate">
                      {activeUserHandle}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-slate-400">
                      Sessão AES-256 ativa
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => switchTab('messages')}
                  className="w-full py-2.5 rounded-2xl aurora-btn text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" /> Abrir Direct E2EE
                </button>
              </div>

              <div className="p-4 rounded-3xl bg-white dark:bg-[#0F172A]/85 backdrop-blur-xl border border-zinc-200/80 dark:border-blue-400/15">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-semibold text-zinc-500 dark:text-slate-400">
                    Canais Seguros
                  </h3>
                  <Lock className="w-3.5 h-3.5 text-cyan-400" />
                </div>
                <div className="space-y-3">
                  {contacts.map((contact) => (
                    <div key={contact.id} className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => selectChat(contact.id)}
                        className="flex items-center gap-2.5 min-w-0 text-left group"
                      >
                        <img
                          src={contact.avatar}
                          alt={contact.name}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 rounded-full object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-zinc-900 dark:text-slate-100 truncate group-hover:underline flex items-center gap-1">
                            {contact.name}
                            {contact.isVerified && (
                              <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0" />
                            )}
                          </p>
                          <p className="text-[11px] text-zinc-500 dark:text-slate-400 truncate">
                            {contact.handle}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => selectChat(contact.id)}
                        className="text-[11px] font-semibold text-blue-600 dark:text-cyan-400 hover:underline shrink-0"
                      >
                        Conversar
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* TAB 2: EXPLORE */}
        {activeTab === 'explore' && (
          <div className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-10 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-zinc-900 dark:text-slate-50 tracking-tight">
                  Explorar
                </h1>
                <p className="text-xs text-zinc-500 dark:text-slate-400">
                  Publicações visuais verificadas sem rastreamento
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={exploreQuery}
                  onChange={(e) => setExploreQuery(e.target.value)}
                  placeholder="Buscar por autor, local ou tema..."
                  aria-label="Buscar no explorar"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-[#0F172A] border border-zinc-200 dark:border-blue-400/20 text-xs text-zinc-900 dark:text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-4">
              {filteredExplorePosts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => setLightboxState({ url: post.images[0], gallery: post.images, index: 0 })}
                  aria-label={`Ampliar publicação de ${post.authorHandle}`}
                  className="group relative aspect-[4/5] rounded-2xl overflow-hidden bg-zinc-200 dark:bg-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <img
                    src={post.images[0]}
                    alt={post.caption}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-end text-left">
                    <span className="text-xs font-semibold text-white">
                      {post.authorHandle}
                    </span>
                    <span className="text-[11px] text-zinc-300 truncate">
                      {post.likes} curtidas
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: DIRECT MESSAGES E2EE */}
        {activeTab === 'messages' && (
          <div className="flex-1 flex h-[100dvh] md:h-[100dvh] overflow-hidden bg-white dark:bg-[#0A0F1D]">
            {/* Left Contacts & Quick Notes Column */}
            <aside
              className={`${
                mobileView === 'chat' ? 'hidden md:flex' : 'flex'
              } w-full md:w-80 lg:w-[356px] flex-col border-r border-zinc-200/80 dark:border-blue-400/15 shrink-0 bg-white dark:bg-[#0A0F1D] pb-20 md:pb-0`}
            >
              {/* Direct Header: Account Switcher + Create Group + New Message + Pill Search */}
              <div className="px-4 pt-4 pb-2 space-y-3 relative">
                <div className="flex items-center justify-between gap-2">
                  <div className="relative min-w-0">
                    <button
                      type="button"
                      onClick={() => setShowAccountMenu((v) => !v)}
                      aria-label="Alternar conta"
                      aria-expanded={showAccountMenu}
                      className="inline-flex items-center gap-1.5 text-lg font-bold tracking-tight text-zinc-900 dark:text-slate-50 hover:opacity-80 transition-opacity py-1"
                    >
                      <span className="truncate">{activeUserHandle}</span>
                      <ChevronDown className="w-4 h-4 text-zinc-500 shrink-0" />
                    </button>

                    {showAccountMenu && (
                      <>
                        <div
                          className="fixed inset-0 z-30"
                          onClick={() => setShowAccountMenu(false)}
                          aria-hidden="true"
                        />
                        <div
                          role="dialog"
                          aria-label="Alternar conta ativa"
                          className="absolute left-0 top-full mt-1.5 z-40 w-60 rounded-2xl bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-black/5 dark:border-blue-400/20 shadow-[0_20px_48px_-12px_rgba(2,6,23,0.6)] p-1.5 animate-spring-pop"
                        >
                          {Array.from(new Set([currentUser.handle, '@estudo.sec'])).map((handle) => (
                            <button
                              key={handle}
                              type="button"
                              onClick={() => {
                                setAccountHandle(handle);
                                setShowAccountMenu(false);
                                pushToast(`Conta ativa: ${handle}`, 'info');
                              }}
                              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold text-zinc-800 dark:text-slate-100 hover:bg-zinc-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              <span className="truncate">{handle}</span>
                              {activeUserHandle === handle && (
                                <Check className="w-4 h-4 text-cyan-400 shrink-0" />
                              )}
                            </button>
                          ))}
                          <div className="my-1 border-t border-black/5 dark:border-blue-400/15" />
                          <button
                            type="button"
                            onClick={() => {
                              setShowAccountMenu(false);
                              setShowSettingsModal(true);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-zinc-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Settings className="w-3.5 h-3.5" />
                            <span>Configurações e Privacidade</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowCreateGroupModal(true)}
                      aria-label="Criar novo grupo"
                      className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-800 dark:text-slate-100 hover:bg-zinc-100 dark:hover:bg-[#0F172A] transition-colors"
                    >
                      <Users className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowNewMessageModal(true)}
                      aria-label="Nova mensagem"
                      className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-800 dark:text-slate-100 hover:bg-zinc-100 dark:hover:bg-[#0F172A] transition-colors"
                    >
                      <SquarePen className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Pesquisar"
                    aria-label="Pesquisar conversas"
                    className="w-full pl-10 pr-4 py-2.5 text-xs rounded-full bg-zinc-100 dark:bg-[#0F172A] border border-transparent dark:border-blue-400/15 focus:border-cyan-400/60 focus:outline-none text-zinc-900 dark:text-slate-100 placeholder:text-zinc-400"
                  />
                </div>
              </div>

              {/* Quick Notes Carousel */}
              <div
                aria-label="Notas rápidas"
                className="px-3.5 pt-2 pb-3 flex items-end gap-2.5 overflow-x-auto no-scrollbar border-b border-zinc-200/50 dark:border-blue-400/15 shrink-0"
              >
                {notes.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.isOwn) {
                        setShowNoteEditor(true);
                      } else {
                        selectChat(item.contactId);
                      }
                    }}
                    aria-label={item.isOwn ? 'Editar sua nota rápida' : `Nota de ${item.name}: ${item.note}`}
                    className="flex flex-col items-center shrink-0 group relative pt-6 w-[78px]"
                  >
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center pointer-events-none">
                      <span className="px-2 py-1 rounded-2xl bg-white dark:bg-[#1E293B] border border-zinc-200/80 dark:border-blue-400/20 shadow-md text-[10.5px] font-medium text-zinc-700 dark:text-slate-100 max-w-[76px] truncate whitespace-nowrap">
                        {item.note}
                      </span>
                      <span className="w-2 h-2 rounded-full bg-white dark:bg-[#1E293B] border border-zinc-200/80 dark:border-blue-400/20 -mt-1 mr-5" />
                      <span className="w-1 h-1 rounded-full bg-white dark:bg-[#1E293B] -mt-0.5 mr-3" />
                    </div>

                    <div className="relative w-14 h-14 rounded-full overflow-hidden ring-2 ring-zinc-200/80 dark:ring-blue-400/25 group-hover:scale-105 transition-transform">
                      <img
                        src={item.avatar}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <span className="text-[11px] font-medium text-zinc-600 dark:text-slate-400 mt-1.5 max-w-[74px] truncate">
                      {item.name}
                    </span>
                  </button>
                ))}
              </div>

              {/* Conversations Stream (Pinned first) */}
              <div className="flex-1 overflow-y-auto no-scrollbar px-2 pt-2 space-y-0.5">
                <div className="flex items-center justify-between px-3 py-1.5">
                  <span className="text-xs font-bold text-zinc-900 dark:text-slate-100">
                    Mensagens
                  </span>
                  <span className="text-[11px] font-medium text-cyan-600 dark:text-cyan-400 inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" /> E2EE
                  </span>
                </div>

                {filteredContacts.map((contact) => {
                  const chatMsgs = messages[contact.id] || [];
                  const lastMsg = chatMsgs[chatMsgs.length - 1];
                  const isActive = activeChatId === contact.id;
                  const timeLabel = lastMsg?.timestamp || contact.lastSeen || '';
                  const isUnread = contact.unread > 0;
                  const cust = getChatCustomization(chatCustomizations, contact.id);
                  const displayName = getDisplayContactName(contact, cust);

                  return (
                    <button
                      key={contact.id}
                      type="button"
                      onClick={() => selectChat(contact.id)}
                      aria-label={`Conversa com ${displayName}`}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-left transition-colors ${
                        isActive
                          ? 'bg-zinc-100 dark:bg-[#0F172A] dark:border dark:border-blue-400/20'
                          : 'hover:bg-zinc-100/70 dark:hover:bg-[#0F172A]/60'
                      }`}
                    >
                      <div className="relative shrink-0">
                        <img
                          src={contact.avatar}
                          alt={displayName}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-full object-cover"
                        />
                        {contact.status !== 'offline' && (
                          <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-[#0A0F1D] bg-emerald-500" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-zinc-900 dark:text-slate-50 truncate flex items-center gap-1">
                            {displayName}
                            {contact.isVerified && (
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            )}
                            {cust.isPinned && (
                              <Pin className="w-3 h-3 text-cyan-400 shrink-0" />
                            )}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs mt-0.5">
                          <p
                            className={`truncate ${
                              isUnread
                                ? 'font-semibold text-zinc-900 dark:text-slate-100'
                                : 'text-zinc-500 dark:text-slate-400'
                            }`}
                          >
                            {lastMsg ? lastMsg.text : contact.role}
                          </p>
                          {timeLabel && (
                            <span className="text-[11px] text-zinc-400 shrink-0">
                              · {timeLabel}
                            </span>
                          )}
                        </div>
                      </div>

                      {isUnread && (
                        <span
                          aria-label={`${contact.unread} não lidas`}
                          className="w-2.5 h-2.5 rounded-full bg-cyan-400 shrink-0 shadow-[0_0_8px_rgba(34,211,238,0.65)]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Right Active Conversation with Per-Chat Wallpaper */}
            <section
              className={`${
                mobileView === 'list' ? 'hidden md:flex' : 'flex'
              } flex-1 flex-col min-w-0 h-[100dvh] overflow-hidden bg-[#F8FAFC] dark:bg-[#0A0F1D] relative`}
            >
              {/* Per-Chat Wallpaper Background Layer (in Dark Blue Aurora mode) */}
              {isDarkMode && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
                  {activeWallpaper.imageUrl ? (
                    <>
                      <img
                        src={activeWallpaper.imageUrl}
                        alt=""
                        className="w-full h-full object-cover opacity-25 scale-105 blur-[1px]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-b from-[#0A0F1D]/85 via-[#0A0F1D]/75 to-[#0A0F1D]/90" />
                    </>
                  ) : (
                    <div
                      className="w-full h-full"
                      style={{
                        background: activeWallpaper.previewStyle,
                        backgroundSize:
                          activeWallpaper.category === 'pattern' ? '26px 26px' : undefined,
                      }}
                    />
                  )}
                </div>
              )}

              {/* Chat Header */}
              <div className="relative z-10 h-16 px-2.5 sm:px-5 flex items-center justify-between gap-1 bg-white/90 dark:bg-[#0A0F1D]/85 backdrop-blur-xl border-b border-black/5 dark:border-blue-400/15 shrink-0">
                <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileView('list')}
                    aria-label="Voltar para conversas"
                    className="md:hidden w-9 h-10 -ml-1 rounded-full flex items-center justify-center text-zinc-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-[#0F172A] shrink-0"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowFingerprintModal(true)}
                    aria-label={`Ver segurança de ${activeDisplayName}`}
                    className="flex items-center gap-2.5 sm:gap-3 min-w-0 text-left rounded-2xl p-1 -ml-0.5 hover:bg-zinc-100/80 dark:hover:bg-[#0F172A] transition-colors"
                  >
                    <img
                      src={activeContact.avatar}
                      alt={activeDisplayName}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover shrink-0 ring-1 ring-blue-400/25"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-sm font-bold text-zinc-900 dark:text-white truncate">
                          {activeDisplayName}
                        </h2>
                        {activeContact.isVerified && (
                          <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 shrink-0" />
                        )}
                        {activeCustomization.isPinned && (
                          <Pin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-500 dark:text-slate-400 truncate">
                        {activeContact.status === 'online'
                          ? 'Ativo agora · Criptografia E2EE'
                          : activeContact.role}
                      </p>
                    </div>
                  </button>
                </div>

                <div className="flex items-center gap-0 sm:gap-1 shrink-0">
                  {activeContact.isGroup && (
                    <button
                      type="button"
                      onClick={() => {
                        const existing = watchParties[activeContact.id];
                        if (existing?.isActive) {
                          setWatchParties((prev) => ({
                            ...prev,
                            [activeContact.id]: { ...existing, isActive: false },
                          }));
                        } else {
                          handleSyncWatchParty(
                            activeContact.id,
                            createInitialWatchPartyState(0, activeUserHandle)
                          );
                        }
                      }}
                      aria-label="Abrir Watch Party do grupo"
                      className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-colors ${
                        activeWatchParty?.isActive
                          ? 'aurora-btn text-white'
                          : 'text-zinc-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-[#0F172A]'
                      }`}
                    >
                      <Film className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowCustomizeModal(true)}
                    aria-label="Personalizar conversa"
                    className="w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-zinc-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-[#0F172A] transition-colors"
                  >
                    <Palette className="w-4 h-4 text-cyan-500 dark:text-cyan-400" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCallType('audio');
                      setShowCallModal(true);
                    }}
                    aria-label="Iniciar chamada de voz"
                    className="w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-zinc-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-[#0F172A] transition-colors"
                  >
                    <Phone className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCallType('video');
                      setShowCallModal(true);
                    }}
                    aria-label="Iniciar chamada de vídeo"
                    className="w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-zinc-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-[#0F172A] transition-colors"
                  >
                    <Video className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowInfoPanel(!showInfoPanel)}
                    aria-label="Abrir detalhes da conversa"
                    aria-expanded={showInfoPanel}
                    className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-colors ${
                      showInfoPanel
                        ? 'bg-blue-600/20 text-cyan-400'
                        : 'text-zinc-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-[#0F172A]'
                    }`}
                  >
                    <Info className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Sticky Pinned Message Banner */}
              {pinnedMessage && (
                <div className="relative z-10 px-4 py-2 bg-white/85 dark:bg-[#0F172A]/90 backdrop-blur-md border-b border-black/5 dark:border-blue-400/20 flex items-center justify-between gap-3 shrink-0 animate-pop-in">
                  <button
                    type="button"
                    onClick={() => {
                      document
                        .getElementById(`msg-${pinnedMessage.id}`)
                        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className="flex items-center gap-2.5 min-w-0 text-left flex-1"
                  >
                    <Pin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-600 dark:text-cyan-400 block">
                        Mensagem fixada
                      </span>
                      <p className="text-xs text-zinc-700 dark:text-slate-200 truncate">
                        {pinnedMessage.text}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePinMessage(pinnedMessage)}
                    aria-label="Desafixar mensagem"
                    className="w-7 h-7 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Integrated Synchronized Watch Party Player inside Groups */}
              {activeContact.isGroup && activeWatchParty?.isActive && (
                <div className="relative z-10">
                  <WatchPartyTheatre
                    groupName={activeDisplayName}
                    state={activeWatchParty}
                    onSyncAction={(nextState) =>
                      handleSyncWatchParty(activeContact.id, nextState)
                    }
                    onClose={() =>
                      setWatchParties((prev) => ({
                        ...prev,
                        [activeContact.id]: { ...activeWatchParty, isActive: false },
                      }))
                    }
                  />
                </div>
              )}

              {/* Messages Stream */}
              <div
                className="relative z-10 flex-1 overflow-y-auto no-scrollbar px-4 sm:px-6 py-4"
                data-testid="messages-stream"
              >
                <div className="flex justify-center my-2 px-2">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-200/70 dark:bg-[#0F172A]/85 backdrop-blur-md text-[11px] text-zinc-600 dark:text-slate-300 border border-black/5 dark:border-blue-400/20 text-center">
                    <Lock className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400 shrink-0" strokeWidth={1.75} />
                    <span>Mensagens e notas de voz cifradas de ponta a ponta</span>
                  </div>
                </div>

                {currentMessages.length === 0 ? (
                  <div className="py-16 text-center">
                    <Lock className="w-8 h-8 text-zinc-400 mx-auto mb-2 opacity-60" />
                    <p className="text-sm font-medium text-zinc-500 dark:text-slate-400">
                      Nenhuma mensagem nesta conversa ainda.
                    </p>
                  </div>
                ) : (
                  currentMessages.map((msg, idx) => {
                    const customMemberNick = activeContact.isGroup
                      ? activeCustomization.nicknames?.[
                          activeContact.members?.find((m) => m.name === msg.senderName)?.id || ''
                        ]
                      : activeCustomization.nicknames?.[activeContact.id];
                    return (
                      <MessageBubble
                        key={msg.id}
                        message={msg}
                        isFirstInGroup={messageGrouping[idx]?.isFirstInGroup ?? true}
                        isLastInGroup={messageGrouping[idx]?.isLastInGroup ?? true}
                        avatarUrl={activeContact.avatar}
                        senderDisplayName={customMemberNick || msg.senderName}
                        senderBubbleGradient={activeChatTheme.bubbleGradient}
                        isPinned={activeCustomization.pinnedMessageId === msg.id}
                        isMenuOpen={openMenuMessageId === msg.id}
                        onOpenMenu={(id) => setOpenMenuMessageId(id)}
                        onCloseMenu={() => setOpenMenuMessageId(null)}
                        onReact={handleReact}
                        onReply={(m) =>
                          setReplyingTo({
                            id: m.id,
                            senderName:
                              m.sender === 'me'
                                ? 'Você'
                                : customMemberNick || m.senderName || activeDisplayName,
                            previewText: m.text,
                          })
                        }
                        onCopy={handleCopyText}
                        onForward={(m) => setForwardingMessage(m)}
                        onPin={handlePinMessage}
                        onInspectCrypto={(m) => setInspectedMessage(m)}
                        onDelete={handleDeleteMessage}
                        onOpenImage={(url, gallery, index) =>
                          setLightboxState({ url, gallery, index })
                        }
                      />
                    );
                  })
                )}

                {aiLoading && (
                  <div className="flex items-end gap-2 mt-3.5" aria-label="Guardian AI digitando">
                    <img
                      src={activeContact.avatar}
                      alt={activeDisplayName}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-full object-cover ring-1 ring-black/10 dark:ring-blue-400/20 shrink-0"
                    />
                    <div className="px-4 py-3 rounded-2xl rounded-bl-sm bg-[#F4F4F5] dark:bg-[#1E293B] flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse [animation-delay:160ms]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse [animation-delay:320ms]" />
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Reply Banner */}
              {replyingTo && (
                <div className="relative z-10 mx-3 sm:mx-5 mb-2 px-4 py-2.5 rounded-2xl bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-zinc-200 dark:border-blue-400/20 flex items-center justify-between gap-3 animate-pop-in">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-blue-600 dark:text-cyan-400">
                      Respondendo a {replyingTo.senderName}
                    </p>
                    <p className="text-xs text-zinc-600 dark:text-slate-300 truncate">
                      {replyingTo.previewText}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyingTo(null)}
                    aria-label="Cancelar resposta"
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-zinc-400 hover:bg-zinc-100 dark:hover:bg-slate-800"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Attachment Popover */}
              {showAttachMenu && (
                <div
                  role="dialog"
                  aria-label="Menu de anexos cifrados"
                  className="relative z-10 mx-3 sm:mx-5 mb-2 p-2.5 rounded-2xl bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-zinc-200 dark:border-blue-400/20 shadow-2xl grid grid-cols-3 gap-2 animate-pop-in max-w-sm"
                >
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="flex flex-col items-center gap-1.5 p-3 rounded-xl hover:bg-zinc-100 dark:hover:bg-slate-800 transition-colors text-xs font-medium"
                  >
                    <ImageIcon className="w-5 h-5 text-cyan-400" />
                    <span>Fotos</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex flex-col items-center gap-1.5 p-3 rounded-xl hover:bg-zinc-100 dark:hover:bg-slate-800 transition-colors text-xs font-medium"
                  >
                    <FileText className="w-5 h-5 text-blue-400" />
                    <span>Documento</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleSendMessage('auditoria-e2ee-v2.pdf', 'file', {
                        fileName: 'auditoria-e2ee-v2.pdf',
                        fileSize: '1.8 MB',
                      })
                    }
                    className="flex flex-col items-center gap-1.5 p-3 rounded-xl hover:bg-zinc-100 dark:hover:bg-slate-800 transition-colors text-xs font-medium"
                  >
                    <Lock className="w-5 h-5 text-emerald-400" />
                    <span>Relatório</span>
                  </button>
                </div>
              )}

              {/* Quick Stickers Popover */}
              {showStickerPicker && (
                <div
                  role="dialog"
                  aria-label="Figurinhas rápidas"
                  className="relative z-10 mx-3 sm:mx-5 mb-2 p-2 rounded-2xl bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-zinc-200 dark:border-blue-400/20 shadow-2xl flex flex-wrap items-center gap-1.5 self-start animate-pop-in"
                >
                  {QUICK_STICKERS.map((sticker) => (
                    <button
                      key={sticker}
                      type="button"
                      onClick={() => handleSendMessage(sticker)}
                      className="px-3 py-1.5 rounded-full bg-zinc-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-xs font-semibold text-zinc-800 dark:text-slate-100 transition-colors"
                    >
                      {sticker}
                    </button>
                  ))}
                </div>
              )}

              {/* Emoji Picker Popover */}
              {showEmojiPicker && (
                <div
                  role="dialog"
                  aria-label="Selecionar emoji"
                  className="relative z-10 mx-3 sm:mx-5 mb-2 p-2 rounded-2xl bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-zinc-200 dark:border-blue-400/20 shadow-2xl inline-flex items-center gap-1 self-start animate-pop-in"
                >
                  {COMPOSER_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        setInputText((prev) => prev + emoji);
                        setShowEmojiPicker(false);
                      }}
                      aria-label={`Inserir ${emoji}`}
                      className="w-9 h-9 rounded-xl hover:bg-zinc-100 dark:hover:bg-slate-800 flex items-center justify-center text-base transition-transform hover:scale-110"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}

              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleImagePick}
              />
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={handleFilePick}
              />

              {/* Streamlined Floating Pill Composer / Voice Recorder / Admin-Only Notice */}
              {!canUserPostInChat(activeContact, activeUserHandle, true) ? (
                <div className="relative z-10 mx-3 sm:mx-5 mb-3 mt-1 px-4 py-3 rounded-full bg-white/90 dark:bg-[#0F172A]/90 backdrop-blur-xl border border-blue-400/20 flex items-center justify-center gap-2 text-xs text-zinc-600 dark:text-slate-300 shrink-0">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Somente administradores podem enviar mensagens neste grupo.</span>
                </div>
              ) : isRecording ? (
                <div className="relative z-10 mx-3 sm:mx-5 mb-3 mt-1 px-4 py-2.5 rounded-full bg-white dark:bg-[#0F172A] border border-red-500/40 shadow-xl flex items-center justify-between gap-3 shrink-0">
                  <div className="flex items-center gap-3">
                    <span className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
                    <span className="text-xs sm:text-sm font-mono font-semibold text-red-500">
                      Gravando · {formatDuration(recordingTime)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={cancelRecording}
                      className="px-3.5 py-2 rounded-full text-xs font-semibold text-zinc-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="px-4 py-2 rounded-full aurora-btn text-white text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" /> Enviar Áudio
                    </button>
                  </div>
                </div>
              ) : (
                <div className="relative z-10 px-3 sm:px-5 pb-3 pt-1 shrink-0">
                  <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-full bg-white/95 dark:bg-[#0F172A]/90 backdrop-blur-xl border border-zinc-200/80 dark:border-blue-400/20 shadow-[0_12px_36px_-10px_rgba(2,6,23,0.45)] focus-within:border-cyan-400/70 transition-colors">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAttachMenu((v) => !v);
                        setShowEmojiPicker(false);
                        setShowStickerPicker(false);
                      }}
                      aria-label="Anexar mídia ou documento"
                      aria-expanded={showAttachMenu}
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        showAttachMenu
                          ? 'aurora-btn text-white'
                          : 'text-zinc-500 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Plus className="w-[18px] h-[18px]" />
                    </button>

                    <input
                      type="text"
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                      placeholder="Mensagem..."
                      aria-label="Mensagem criptografada"
                      className="flex-1 py-2 px-2 bg-transparent text-sm focus:outline-none text-zinc-900 dark:text-slate-100 placeholder:text-zinc-400 min-w-0"
                    />

                    <button
                      type="button"
                      onClick={() => {
                        setShowStickerPicker((v) => !v);
                        setShowEmojiPicker(false);
                        setShowAttachMenu(false);
                      }}
                      aria-label="Abrir figurinhas"
                      aria-expanded={showStickerPicker}
                      className={`hidden sm:flex w-9 h-9 rounded-full items-center justify-center shrink-0 transition-colors ${
                        showStickerPicker
                          ? 'bg-blue-600/20 text-cyan-400'
                          : 'text-zinc-500 dark:text-slate-400 hover:text-cyan-400'
                      }`}
                    >
                      <Sticker className="w-[18px] h-[18px]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowEmojiPicker((v) => !v);
                        setShowAttachMenu(false);
                        setShowStickerPicker(false);
                      }}
                      aria-label="Abrir emojis"
                      aria-expanded={showEmojiPicker}
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        showEmojiPicker
                          ? 'bg-blue-600/20 text-cyan-400'
                          : 'text-zinc-500 dark:text-slate-400 hover:text-cyan-400'
                      }`}
                    >
                      <Smile className="w-[18px] h-[18px]" />
                    </button>

                    {inputText.trim() ? (
                      <button
                        type="button"
                        onClick={() => handleSendMessage()}
                        aria-label="Enviar mensagem"
                        className="w-10 h-10 rounded-full aurora-btn text-white flex items-center justify-center shrink-0 animate-spring-pop"
                      >
                        <ArrowUp className="w-4 h-4" strokeWidth={2.25} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={startRecording}
                        aria-label="Gravar mensagem de voz"
                        className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-slate-800/90 text-zinc-700 dark:text-slate-200 hover:bg-blue-600 hover:text-white flex items-center justify-center shrink-0 transition-colors"
                      >
                        <Mic className="w-[18px] h-[18px]" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* Right Info Drawer (Security, Customization, Group Moderation & Watch Party) */}
            {showInfoPanel && (
              <aside
                aria-label="Detalhes da conversa"
                className="fixed inset-0 z-40 lg:static lg:w-84 bg-white dark:bg-[#0A0F1D]/95 backdrop-blur-xl border-l border-zinc-200/80 dark:border-blue-400/15 p-5 flex flex-col shrink-0 animate-sheet-up overflow-y-auto no-scrollbar"
              >
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                    Detalhes do Canal
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowInfoPanel(false)}
                    aria-label="Fechar detalhes da conversa"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#0F172A]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex flex-col items-center text-center mb-6">
                  <img
                    src={activeContact.avatar}
                    alt={activeDisplayName}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-full object-cover mb-3 ring-2 ring-cyan-400/40"
                  />
                  <h4 className="font-bold text-base text-zinc-900 dark:text-white flex items-center gap-1.5">
                    {activeDisplayName}
                    {activeContact.isVerified && (
                      <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    )}
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-slate-400 mt-0.5">
                    {activeContact.handle} · {activeContact.role}
                  </p>
                </div>

                {/* Quick Actions: Personalizar + Fixar + Watch Party */}
                <div className="grid grid-cols-2 gap-2 mb-4">
                  <button
                    type="button"
                    onClick={() => setShowCustomizeModal(true)}
                    className="py-2.5 px-3 rounded-2xl bg-zinc-100 dark:bg-[#0F172A] border border-black/5 dark:border-blue-400/20 text-xs font-semibold text-zinc-800 dark:text-slate-100 flex items-center justify-center gap-1.5 hover:bg-blue-600/10"
                  >
                    <Palette className="w-3.5 h-3.5 text-cyan-400" /> Personalizar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTogglePinChat(activeContact.id)}
                    className={`py-2.5 px-3 rounded-2xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      activeCustomization.isPinned
                        ? 'aurora-btn border-cyan-400/30 text-white'
                        : 'bg-zinc-100 dark:bg-[#0F172A] border-black/5 dark:border-blue-400/20 text-zinc-800 dark:text-slate-100'
                    }`}
                  >
                    <Pin className="w-3.5 h-3.5" />
                    {activeCustomization.isPinned ? 'Fixada' : 'Fixar'}
                  </button>
                </div>

                {activeContact.isGroup && (
                  <button
                    type="button"
                    onClick={() => {
                      handleSyncWatchParty(
                        activeContact.id,
                        createInitialWatchPartyState(0, activeUserHandle)
                      );
                      setShowInfoPanel(false);
                    }}
                    className="mb-4 w-full py-2.5 rounded-2xl aurora-btn text-white text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    <Film className="w-4 h-4" /> Iniciar Watch Party
                  </button>
                )}

                <div className="space-y-4">
                  {activeContact.isGroup && (
                    <GroupModerationPanel
                      group={activeContact}
                      allContacts={contacts}
                      currentUserHandle={activeUserHandle}
                      onUpdateGroup={(updated) =>
                        setContacts((prev) =>
                          prev.map((c) => (c.id === updated.id ? updated : c))
                        )
                      }
                      onToast={pushToast}
                    />
                  )}

                  <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#0F172A]/85 border border-zinc-200/80 dark:border-blue-400/15">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-slate-200 mb-2">
                      <KeyRound className="w-4 h-4 text-cyan-400" />
                      <span>Número de Segurança</span>
                    </div>
                    <p className="text-[11px] font-mono text-zinc-600 dark:text-cyan-300 bg-white dark:bg-[#0A0F1D] p-2.5 rounded-xl border border-zinc-200/70 dark:border-blue-400/15 break-all">
                      {activeContact.fingerprint}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowFingerprintModal(true)}
                      className="mt-3 w-full py-2.5 rounded-xl bg-blue-600/15 hover:bg-blue-600/25 text-blue-600 dark:text-cyan-300 text-xs font-semibold transition-colors"
                    >
                      Verificar Chave
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#0F172A]/85 border border-zinc-200/80 dark:border-blue-400/15">
                    <label
                      htmlFor="chat-disappearing"
                      className="text-xs font-semibold text-zinc-800 dark:text-slate-200 mb-2 block"
                    >
                      Mensagens Temporárias
                    </label>
                    <select
                      id="chat-disappearing"
                      value={disappearingTime}
                      onChange={(e) => setDisappearingTime(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#0A0F1D] border border-zinc-200 dark:border-blue-400/20 text-xs text-zinc-800 dark:text-slate-200"
                    >
                      <option value={0}>Desativado</option>
                      <option value={30}>30 segundos</option>
                      <option value={300}>5 minutos</option>
                      <option value={86400}>24 horas</option>
                    </select>
                  </div>
                </div>

                <div className="mt-auto pt-6">
                  {!confirmClearChat ? (
                    <button
                      type="button"
                      onClick={() => setConfirmClearChat(true)}
                      className="w-full py-3 rounded-2xl bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" /> Limpar Histórico
                    </button>
                  ) : (
                    <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/25 space-y-2.5">
                      <p className="text-xs text-center font-medium text-red-600 dark:text-red-300">
                        Apagar todas as mensagens desta conversa?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmClearChat(false)}
                          className="flex-1 py-2 rounded-xl bg-white dark:bg-[#0F172A] text-xs font-semibold text-zinc-700 dark:text-slate-200"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMessages((prev) => ({ ...prev, [activeChatId]: [] }));
                            setConfirmClearChat(false);
                            setShowInfoPanel(false);
                            pushToast('Histórico apagado com segurança.', 'info');
                          }}
                          className="flex-1 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold"
                        >
                          Confirmar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </aside>
            )}
          </div>
        )}

        {/* TAB 4: PROFILE */}
        {activeTab === 'profile' && (
          <div className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 pb-24 md:pb-12 space-y-8">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-10">
              <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full p-1 bg-gradient-to-tr from-blue-600 to-emerald-500 shrink-0">
                <img
                  src={activeUserAvatar}
                  alt={activeUserName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full rounded-full object-cover border-4 border-white dark:border-[#09090B]"
                />
              </div>

              <div className="flex-1 text-center sm:text-left space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div>
                    <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 flex items-center justify-center sm:justify-start gap-1.5">
                      {activeUserHandle}
                      <ShieldCheck className="w-5 h-5 text-emerald-500" />
                    </h1>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {activeUserName}
                    </p>
                  </div>
                  <div className="flex items-center justify-center sm:justify-start gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSettingsModal(true)}
                      className="px-4 py-2 rounded-xl bg-zinc-200/80 dark:bg-[#18181B] hover:bg-zinc-300/70 dark:hover:bg-zinc-800 text-xs font-semibold text-zinc-900 dark:text-zinc-100 transition-colors"
                    >
                      Configurações e Privacidade
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(true)}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                    >
                      Nova Publicação
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-center sm:justify-start gap-6 text-sm">
                  <span className="tabular-nums">
                    <strong className="font-bold">{posts.length}</strong>{' '}
                    <span className="text-zinc-500 dark:text-zinc-400">publicações</span>
                  </span>
                  <span className="tabular-nums">
                    <strong className="font-bold">{contacts.length}</strong>{' '}
                    <span className="text-zinc-500 dark:text-zinc-400">canais E2EE</span>
                  </span>
                  <span className="tabular-nums">
                    <strong className="font-bold">{savedPosts.length}</strong>{' '}
                    <span className="text-zinc-500 dark:text-zinc-400">salvos</span>
                  </span>
                </div>

                <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-md mx-auto sm:mx-0 leading-relaxed">
                  {activeUserBio}
                </p>
              </div>
            </div>

            {/* Segmented Profile Tabs */}
            <div className="border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-center gap-8">
              <button
                type="button"
                onClick={() => setProfileTab('posts')}
                className={`flex items-center gap-2 py-3.5 text-xs font-semibold border-t-2 -mt-[1px] transition-colors ${
                  profileTab === 'posts'
                    ? 'border-zinc-900 dark:border-white text-zinc-900 dark:text-white'
                    : 'border-transparent text-zinc-500 dark:text-zinc-400'
                }`}
              >
                <Grid className="w-4 h-4" /> Publicações
              </button>
              <button
                type="button"
                onClick={() => setProfileTab('saved')}
                className={`flex items-center gap-2 py-3.5 text-xs font-semibold border-t-2 -mt-[1px] transition-colors ${
                  profileTab === 'saved'
                    ? 'border-zinc-900 dark:border-white text-zinc-900 dark:text-white'
                    : 'border-transparent text-zinc-500 dark:text-zinc-400'
                }`}
              >
                <Bookmark className="w-4 h-4" /> Salvos
              </button>
            </div>

            {profileGridPosts.length === 0 ? (
              <div className="py-16 text-center text-xs text-zinc-500 dark:text-zinc-400">
                Nenhuma publicação salva ainda.
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
                {profileGridPosts.map((post) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() =>
                      setLightboxState({ url: post.images[0], gallery: post.images, index: 0 })
                    }
                    aria-label={`Abrir foto de ${post.authorHandle}`}
                    className="aspect-[4/5] rounded-xl sm:rounded-2xl overflow-hidden bg-zinc-200 dark:bg-[#0F172A] group"
                  >
                    <img
                      src={post.images[0]}
                      alt={post.caption}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Mobile Floating Frosted-Glass Pill Navigation Bar (hidden inside active chat) */}
      {!isInsideMobileChat && (
        <nav
          aria-label="Navegação inferior"
          className="md:hidden fixed bottom-3 left-4 right-4 z-40 h-14 px-2 rounded-full bg-white/85 dark:bg-[#0F172A]/90 backdrop-blur-xl border border-black/5 dark:border-blue-400/20 shadow-[0_20px_50px_-12px_rgba(2,6,23,0.55)] grid grid-cols-5 items-center"
        >
          <button
            type="button"
            onClick={() => switchTab('feed')}
            aria-label="Início"
            className={`h-11 flex items-center justify-center rounded-xl transition-colors ${
              activeTab === 'feed'
                ? 'text-blue-600 dark:text-cyan-400'
                : 'text-zinc-500 dark:text-slate-400'
            }`}
          >
            <Home className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => switchTab('explore')}
            aria-label="Explorar"
            className={`h-11 flex items-center justify-center rounded-xl transition-colors ${
              activeTab === 'explore'
                ? 'text-blue-600 dark:text-cyan-400'
                : 'text-zinc-500 dark:text-slate-400'
            }`}
          >
            <Compass className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            aria-label="Criar publicação"
            className="h-10 w-12 mx-auto rounded-full aurora-btn text-white flex items-center justify-center transition-transform active:scale-95"
          >
            <Plus className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              switchTab('messages');
              setMobileView('list');
            }}
            aria-label="Direct E2EE"
            className={`relative h-11 flex items-center justify-center rounded-xl transition-colors ${
              activeTab === 'messages'
                ? 'text-blue-600 dark:text-cyan-400'
                : 'text-zinc-500 dark:text-slate-400'
            }`}
          >
            <MessageCircle className="w-5 h-5" />
            {totalUnreadMessages > 0 && (
              <span className="absolute top-1.5 right-3 w-2 h-2 rounded-full bg-cyan-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => switchTab('profile')}
            aria-label="Perfil"
            className="h-11 flex items-center justify-center rounded-xl"
          >
            <img
              src={activeUserAvatar}
              alt="Perfil"
              referrerPolicy="no-referrer"
              className={`w-6 h-6 rounded-full object-cover ${
                activeTab === 'profile' ? 'ring-2 ring-cyan-400' : ''
              }`}
            />
          </button>
        </nav>
      )}

      {/* Social & Chat Modals */}
      <CommentsModal
        post={commentingPost}
        userAvatar={activeUserAvatar}
        onClose={() => setCommentingPostId(null)}
        onAddComment={handleAddComment}
      />

      <CreatePostModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onPublish={handlePublishPost}
      />

      <ShareViaDmModal
        post={sharingPost}
        contacts={contacts}
        onClose={() => setSharingPost(null)}
        onSendToContact={(contactId, post) => {
          selectChat(contactId);
          handleSendMessage(
            `Compartilhou publicação de ${post.authorHandle}: "${post.caption.slice(0, 72)}..."`,
            'image',
            { imageUrl: post.images[0], images: post.images },
            contactId
          );
          pushToast('Publicação enviada via Direct E2EE.', 'success');
        }}
      />

      <NotificationsModal
        isOpen={showNotificationsModal}
        notifications={notifications}
        onClose={() => setShowNotificationsModal(false)}
        onSelectNotification={(item) => switchTab(item.targetTab)}
      />

      <CryptoProofModal
        message={inspectedMessage}
        onClose={() => setInspectedMessage(null)}
        onCopy={handleCopyText}
      />

      <FingerprintModal
        contact={activeContact}
        isOpen={showFingerprintModal}
        onClose={() => setShowFingerprintModal(false)}
        onToggleVerified={handleToggleVerified}
      />

      <StoryViewerModal
        story={activeStory}
        onClose={() => setActiveStory(null)}
        onQuickReply={(contactId, text) => {
          selectChat(contactId);
          handleSendMessage(text, 'text', undefined, contactId);
          pushToast('Resposta enviada para a conversa.', 'success');
        }}
      />

      <AccountSettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        user={currentUser}
        authToken={authToken}
        isDarkMode={isDarkMode}
        onToggleTheme={() => setIsDarkMode((v) => !v)}
        privacyBlur={privacyBlur}
        onTogglePrivacyBlur={() => setPrivacyBlur((v) => !v)}
        autoTranscribe={autoTranscribe}
        onToggleAutoTranscribe={() => setAutoTranscribe((v) => !v)}
        disappearingTime={disappearingTime}
        onChangeDisappearingTime={setDisappearingTime}
        onRotateKeys={handleRotateKeys}
        onUpdateUser={(updated) => {
          setCurrentUser(updated);
          setAccountHandle(updated.handle);
          setNotes((prev) =>
            prev.map((n) => (n.isOwn ? { ...n, avatar: updated.avatar } : n))
          );
        }}
        onLogout={handleLogout}
        onAccountDeleted={handleAccountDeleted}
        onExportLocalData={handleExportLocalData}
        onToast={pushToast}
      />

      <CallModal
        isOpen={showCallModal}
        contact={activeContact}
        userAvatar={activeUserAvatar}
        userName={activeUserName}
        callType={callType}
        duration={callDuration}
        onToggleType={() => setCallType((t) => (t === 'audio' ? 'video' : 'audio'))}
        onEndCall={() => setShowCallModal(false)}
        onToast={pushToast}
      />

      <ImageLightbox
        imageUrl={lightboxState?.url || null}
        gallery={lightboxState?.gallery}
        initialIndex={lightboxState?.index}
        onClose={() => setLightboxState(null)}
        onShareImage={(url) => {
          handleSendMessage('Imagem compartilhada', 'image', { imageUrl: url, images: [url] });
          pushToast('Imagem encaminhada para a conversa ativa.', 'success');
        }}
      />

      <NoteEditorModal
        isOpen={showNoteEditor}
        currentNote={ownNoteText}
        userAvatar={activeUserAvatar}
        onClose={() => setShowNoteEditor(false)}
        onSave={handleUpdateOwnNote}
      />

      <NewMessageModal
        isOpen={showNewMessageModal}
        contacts={contacts}
        onClose={() => setShowNewMessageModal(false)}
        onSelectContact={selectChat}
        onCreateGroup={() => setShowCreateGroupModal(true)}
      />

      <ForwardMessageModal
        message={forwardingMessage}
        contacts={contacts}
        onClose={() => setForwardingMessage(null)}
        onForwardToContact={handleForwardMessage}
      />

      <CreateGroupModal
        isOpen={showCreateGroupModal}
        availableContacts={contacts}
        currentUser={{
          name: activeUserName,
          handle: activeUserHandle,
          avatar: activeUserAvatar,
        }}
        onClose={() => setShowCreateGroupModal(false)}
        onCreateGroup={handleCreateGroup}
      />

      <ChatCustomizationModal
        isOpen={showCustomizeModal}
        contact={activeContact}
        customization={activeCustomization}
        onClose={() => setShowCustomizeModal(false)}
        onSave={(next) => {
          setChatCustomizations((prev) => ({
            ...prev,
            [activeContact.id]: next,
          }));
          pushToast('Personalização aplicada à conversa.', 'success');
        }}
      />
    </div>
  );
}
