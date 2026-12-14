import React, { useEffect, useRef, useState } from 'react';
import {
  Forward,
  Image as ImageIcon,
  Lock,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type { ChatContact, FeedPost, Message, NotificationItem } from '../types/chat';
import { USER_AVATAR } from '../data/seed';

/* Skeleton Loader Cards with Shimmer */
export const FeedSkeleton: React.FC = () => (
  <div className="space-y-6" aria-label="Carregando publicações">
    {[1, 2].map((i) => (
      <div
        key={i}
        className="bg-white dark:bg-[#18181B] sm:rounded-3xl border border-black/5 dark:border-white/10 overflow-hidden shadow-[0_12px_32px_-12px_rgba(0,0,0,0.08)]"
      >
        <div className="flex items-center gap-3 p-4">
          <div className="w-9 h-9 rounded-full skeleton-shimmer" />
          <div className="space-y-2 flex-1">
            <div className="h-3 w-28 rounded-full skeleton-shimmer" />
            <div className="h-2.5 w-20 rounded-full skeleton-shimmer" />
          </div>
        </div>
        <div className="aspect-[4/5] skeleton-shimmer" />
        <div className="p-4 space-y-2.5">
          <div className="h-3 w-24 rounded-full skeleton-shimmer" />
          <div className="h-3 w-3/4 rounded-full skeleton-shimmer" />
        </div>
      </div>
    ))}
  </div>
);

/* Comments Sheet / Modal */
interface CommentsModalProps {
  post: FeedPost | null;
  userAvatar?: string;
  onClose: () => void;
  onAddComment: (postId: string, text: string) => void;
}

export const CommentsModal: React.FC<CommentsModalProps> = ({
  post,
  userAvatar = USER_AVATAR,
  onClose,
  onAddComment,
}) => {
  const [commentText, setCommentText] = useState('');

  if (!post) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    onAddComment(post.id, commentText.trim());
    setCommentText('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="comments-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-black/5 dark:border-blue-400/20 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-[0_24px_64px_-12px_rgba(0,0,0,0.45)] animate-sheet-up flex flex-col max-h-[82vh]"
      >
        <div className="w-10 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto mt-3 sm:hidden" />
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <h3 id="comments-modal-title" className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
            Comentários ({post.comments.length})
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar comentários"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {post.comments.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400 text-center py-8">
              Seja o primeiro a comentar nesta publicação.
            </p>
          ) : (
            post.comments.map((c) => (
              <div key={c.id} className="flex items-start gap-3">
                <img
                  src={c.authorAvatar}
                  alt={c.authorHandle}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] text-zinc-800 dark:text-zinc-200 leading-relaxed">
                    <span className="font-semibold text-zinc-900 dark:text-white mr-1.5">
                      {c.authorHandle}
                    </span>
                    {c.text}
                  </p>
                  <span className="text-[11px] text-zinc-400 mt-0.5 block">
                    {c.timestamp}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={submit}
          className="p-3.5 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-2.5 bg-zinc-50 dark:bg-[#09090B]"
        >
          <img
            src={userAvatar}
            alt="Seu avatar"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-full object-cover shrink-0"
          />
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Adicione um comentário..."
            aria-label="Adicione um comentário"
            className="flex-1 px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={!commentText.trim()}
            className="px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-semibold transition-colors shrink-0"
          >
            Publicar
          </button>
        </form>
      </div>
    </div>
  );
};

/* Create Post Modal */
interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPublish: (data: {
    imageUrl: string;
    caption: string;
    location: string;
    aspectRatio: '4:5' | '1:1';
  }) => void;
}

const PRESET_GALLERY = [
  { label: 'Arquitetura', url: '/src/assets/images/feed_architecture_1797272490352.jpg' },
  { label: 'Workspace', url: '/src/assets/images/feed_workspace_1797272491708.jpg' },
  { label: 'Prisma Óptico', url: '/src/assets/images/feed_neon_prism_1797272489586.jpg' },
  { label: 'Costa Atlântica', url: '/src/assets/images/feed_coastline_1797272489992.jpg' },
];

export const CreatePostModal: React.FC<CreatePostModalProps> = ({
  isOpen,
  onClose,
  onPublish,
}) => {
  const [imageUrl, setImageUrl] = useState(PRESET_GALLERY[0].url);
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'4:5' | '1:1'>('4:5');
  const uploadRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImageUrl(reader.result as string);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!caption.trim()) return;
    onPublish({
      imageUrl,
      caption: caption.trim(),
      location: location.trim(),
      aspectRatio,
    });
    setCaption('');
    setLocation('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-post-title"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-black/5 dark:border-blue-400/20 w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-6 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.45)] animate-sheet-up max-h-[90vh] overflow-y-auto"
      >
        <div className="w-10 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto mb-3 sm:hidden" />
        <div className="flex items-center justify-between mb-4">
          <h3 id="create-post-title" className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
            Nova Publicação
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar criação de publicação"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Preview + Aspect Ratio Selector */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900">
            {(['4:5', '1:1'] as const).map((ratio) => (
              <button
                key={ratio}
                type="button"
                onClick={() => setAspectRatio(ratio)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                  aspectRatio === ratio
                    ? 'bg-white dark:bg-[#18181B] text-zinc-900 dark:text-white shadow-sm'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {ratio}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => uploadRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-medium text-zinc-800 dark:text-zinc-200"
          >
            <Upload className="w-3.5 h-3.5" /> Enviar foto
          </button>
          <input
            ref={uploadRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFile}
          />
        </div>

        <div
          className={`rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-900 mb-3 max-h-60 flex items-center justify-center ${
            aspectRatio === '4:5' ? 'aspect-[4/5] mx-auto w-48' : 'aspect-square mx-auto w-56'
          }`}
        >
          <img
            src={imageUrl}
            alt="Prévia da publicação"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        {/* Preset Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-3 no-scrollbar">
          {PRESET_GALLERY.map((item) => (
            <button
              key={item.url}
              type="button"
              onClick={() => setImageUrl(item.url)}
              className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs transition-colors ${
                imageUrl === item.url
                  ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                  : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="space-y-3">
          <textarea
            rows={3}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Escreva uma legenda limpa e direta..."
            aria-label="Legenda da publicação"
            required
            className="w-full p-3.5 rounded-2xl bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-blue-500 resize-none"
          />
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Localização (opcional)"
            aria-label="Localização"
            className="w-full px-3.5 py-2.5 rounded-2xl bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-blue-500"
          />
        </div>

        <button
          type="submit"
          className="mt-4 w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-lg shadow-blue-600/20 transition-colors"
        >
          Compartilhar no Feed
        </button>
      </form>
    </div>
  );
};

/* Share Post via Encrypted DM Sheet */
interface ShareViaDmModalProps {
  post: FeedPost | null;
  contacts: ChatContact[];
  onClose: () => void;
  onSendToContact: (contactId: string, post: FeedPost) => void;
}

export const ShareViaDmModal: React.FC<ShareViaDmModalProps> = ({
  post,
  contacts,
  onClose,
  onSendToContact,
}) => {
  if (!post) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-dm-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-black/5 dark:border-blue-400/20 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.45)] animate-sheet-up"
      >
        <div className="w-10 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto mb-3 sm:hidden" />
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-emerald-500" />
            <h3 id="share-dm-title" className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
              Compartilhar via Direct E2EE
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar compartilhamento"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-1.5 max-h-72 overflow-y-auto">
          {contacts.map((contact) => (
            <button
              key={contact.id}
              type="button"
              onClick={() => {
                onSendToContact(contact.id, post);
                onClose();
              }}
              className="w-full flex items-center justify-between p-2.5 rounded-2xl hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-colors text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={contact.avatar}
                  alt={contact.name}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-full object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 flex items-center gap-1 truncate">
                    {contact.name}
                    {contact.isVerified && (
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    )}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {contact.handle}
                  </p>
                </div>
              </div>
              <span className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0">
                <Send className="w-3 h-3" /> Enviar
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* Notifications Modal */
interface NotificationsModalProps {
  isOpen: boolean;
  notifications: NotificationItem[];
  onClose: () => void;
  onSelectNotification: (item: NotificationItem) => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  notifications,
  onClose,
  onSelectNotification,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notifications-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-black/5 dark:border-blue-400/20 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.45)] animate-sheet-up"
      >
        <div className="w-10 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto mb-3 sm:hidden" />
        <div className="flex items-center justify-between mb-4">
          <h3 id="notifications-title" className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
            Notificações
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar notificações"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          {notifications.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                onSelectNotification(n);
                onClose();
              }}
              className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-zinc-100 dark:hover:bg-zinc-800/70 text-left transition-colors"
            >
              <img
                src={n.actorAvatar}
                alt={n.actorName}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed">
                  <span className="font-semibold text-zinc-900 dark:text-white mr-1">
                    {n.actorName}
                  </span>
                  {n.action}
                </p>
                <span className="text-[11px] text-zinc-400">{n.timestamp}</span>
              </div>
              {n.unread && (
                <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* Quick Note Editor Modal */
interface NoteEditorModalProps {
  isOpen: boolean;
  currentNote: string;
  userAvatar?: string;
  onClose: () => void;
  onSave: (note: string) => void;
}

const NOTE_PRESETS = ['Online para E2EE 🔒', 'Focado ☕', 'Auditando chaves ⚡', 'Disponível 👋'];

export const NoteEditorModal: React.FC<NoteEditorModalProps> = ({
  isOpen,
  currentNote,
  userAvatar = USER_AVATAR,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState(currentNote === 'Sua nota...' ? '' : currentNote);

  useEffect(() => {
    if (isOpen) {
      setDraft(currentNote === 'Sua nota...' ? '' : currentNote);
    }
  }, [isOpen, currentNote]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim().slice(0, 60);
    onSave(cleaned || 'Sua nota...');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-editor-title"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl animate-sheet-up"
      >
        <div className="w-10 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto mb-3 sm:hidden" />
        <div className="flex items-center justify-between mb-4">
          <h3 id="note-editor-title" className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
            Sua Nota Rápida
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar editor de nota"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col items-center mb-4">
          <div className="mb-1.5 px-3.5 py-2 rounded-2xl bg-zinc-100 dark:bg-[#27272A] text-xs font-medium text-zinc-800 dark:text-zinc-100 shadow-sm max-w-[220px] truncate">
            {draft.trim() || 'Compartilhe o que está pensando...'}
          </div>
          <img
            src={userAvatar}
            alt="Seu avatar"
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-full object-cover ring-2 ring-blue-500/30"
          />
        </div>

        <div className="space-y-3">
          <div>
            <input
              type="text"
              value={draft}
              maxLength={60}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Escreva uma nota curta..."
              aria-label="Texto da sua nota"
              autoFocus
              className="w-full px-4 py-2.5 rounded-2xl bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-blue-500"
            />
            <div className="flex justify-end mt-1">
              <span className="text-[11px] font-mono text-zinc-400 tabular-nums">
                {draft.length}/60
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {NOTE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setDraft(preset)}
                className="px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-[11px] text-zinc-700 dark:text-zinc-300 transition-colors"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2">
          {currentNote !== 'Sua nota...' && (
            <button
              type="button"
              onClick={() => {
                onSave('Sua nota...');
                onClose();
              }}
              aria-label="Limpar nota atual"
              className="px-3.5 py-2.5 rounded-2xl bg-zinc-100 dark:bg-zinc-800 hover:bg-red-500/15 text-zinc-600 dark:text-zinc-300 hover:text-red-500 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" /> Limpar
            </button>
          )}
          <button
            type="submit"
            className="flex-1 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-lg shadow-blue-600/20 transition-colors"
          >
            Compartilhar Nota
          </button>
        </div>
      </form>
    </div>
  );
};

/* New Direct Message Contact Picker Modal */
interface NewMessageModalProps {
  isOpen: boolean;
  contacts: ChatContact[];
  onClose: () => void;
  onSelectContact: (contactId: string) => void;
  onCreateGroup?: () => void;
}

export const NewMessageModal: React.FC<NewMessageModalProps> = ({
  isOpen,
  contacts,
  onClose,
  onSelectContact,
  onCreateGroup,
}) => {
  const [query, setQuery] = useState('');

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();
  const filtered = contacts.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.handle.toLowerCase().includes(q) ||
      c.role.toLowerCase().includes(q)
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-message-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#0F172A] border border-zinc-200 dark:border-blue-400/20 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl animate-sheet-up"
      >
        <div className="w-10 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto mb-3 sm:hidden" />
        <div className="flex items-center justify-between mb-4">
          <h3 id="new-message-title" className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
            Nova Mensagem Direta
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar nova mensagem"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {onCreateGroup && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onCreateGroup();
            }}
            className="w-full mb-3 flex items-center justify-between p-3 rounded-2xl bg-blue-600/10 hover:bg-blue-600/15 border border-blue-500/25 text-left transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full aurora-btn text-white flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-zinc-900 dark:text-white">
                  Criar novo grupo seguro
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-slate-400">
                  Administração, moderação e Watch Party integrado
                </p>
              </div>
            </div>
          </button>
        )}

        <div className="relative mb-3">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Para: buscar por nome ou @usuário..."
            aria-label="Buscar contato para nova mensagem"
            className="w-full pl-10 pr-4 py-2.5 rounded-full bg-zinc-100 dark:bg-[#0A0F1D] border border-transparent dark:border-blue-400/15 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          />
        </div>

        <div className="space-y-1 max-h-72 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400 text-center py-6">
              Nenhum contato encontrado.
            </p>
          ) : (
            filtered.map((contact) => (
              <button
                key={contact.id}
                type="button"
                onClick={() => {
                  onSelectContact(contact.id);
                  setQuery('');
                  onClose();
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-2xl hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-colors text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <img
                      src={contact.avatar}
                      alt={contact.name}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-full object-cover"
                    />
                    {contact.status === 'online' && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-[#18181B]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 flex items-center gap-1 truncate">
                      {contact.name}
                      {contact.isVerified && (
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      )}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                      {contact.handle}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                  Conversar
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

/* Forward Encrypted Message Modal */
interface ForwardMessageModalProps {
  message: Message | null;
  contacts: ChatContact[];
  onClose: () => void;
  onForwardToContact: (contactId: string, message: Message) => void;
}

export const ForwardMessageModal: React.FC<ForwardMessageModalProps> = ({
  message,
  contacts,
  onClose,
  onForwardToContact,
}) => {
  if (!message) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="forward-msg-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl animate-sheet-up"
      >
        <div className="w-10 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto mb-3 sm:hidden" />
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Forward className="w-4 h-4 text-blue-500" />
            <h3 id="forward-msg-title" className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
              Encaminhar Mensagem E2EE
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar encaminhamento"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mb-4 px-3.5 py-2.5 rounded-2xl bg-zinc-100 dark:bg-[#09090B] border border-zinc-200/70 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300">
          <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block mb-0.5">
            Prévia protegida
          </span>
          <p className="line-clamp-2">{message.text}</p>
        </div>

        <div className="space-y-1.5 max-h-64 overflow-y-auto">
          {contacts.map((contact) => (
            <button
              key={contact.id}
              type="button"
              onClick={() => {
                onForwardToContact(contact.id, message);
                onClose();
              }}
              className="w-full flex items-center justify-between p-2.5 rounded-2xl hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-colors text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={contact.avatar}
                  alt={contact.name}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 flex items-center gap-1 truncate">
                    {contact.name}
                    {contact.isVerified && (
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    )}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {contact.handle}
                  </p>
                </div>
              </div>
              <span className="px-3.5 py-1.5 rounded-full bg-blue-600 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0">
                <Send className="w-3 h-3" /> Enviar
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
