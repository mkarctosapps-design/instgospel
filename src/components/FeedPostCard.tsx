import React, { useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Copy,
  Heart,
  Lock,
  MessageCircle,
  MoreHorizontal,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type { FeedPost } from '../types/chat';

interface FeedPostCardProps {
  post: FeedPost;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onOpenComments: (post: FeedPost) => void;
  onShareViaDm: (post: FeedPost) => void;
  onOpenAuthorChat: (authorId: string) => void;
  onCopyLink: (post: FeedPost) => void;
}

export const FeedPostCard: React.FC<FeedPostCardProps> = ({
  post,
  onToggleLike,
  onToggleSave,
  onOpenComments,
  onShareViaDm,
  onOpenAuthorChat,
  onCopyLink,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const [expandedCaption, setExpandedCaption] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleDoubleTap = () => {
    if (!post.isLiked) {
      onToggleLike(post.id);
    }
    setShowHeartBurst(true);
    window.setTimeout(() => setShowHeartBurst(false), 720);
  };

  const hasCarousel = post.images.length > 1;
  const shouldTruncate = post.caption.length > 110 && !expandedCaption;

  return (
    <article
      className="bg-white dark:bg-[#0F172A]/85 backdrop-blur-xl sm:rounded-3xl border-b sm:border border-black/5 dark:border-blue-400/15 sm:shadow-[0_12px_36px_-14px_rgba(0,0,0,0.08)] dark:sm:shadow-[0_18px_42px_-16px_rgba(2,6,23,0.65)] overflow-visible transition-colors"
      data-testid={`feed-post-${post.id}`}
    >
      {/* Clean Header: 36px Avatar, @handle, Optional Location, Discrete 3-dots */}
      <div className="flex items-center justify-between px-4 py-3 relative">
        <button
          type="button"
          onClick={() => onOpenAuthorChat(post.authorId)}
          className="flex items-center gap-3 text-left min-w-0 group"
          aria-label={`Conversar com ${post.authorName}`}
        >
          <img
            src={post.authorAvatar}
            alt={post.authorName}
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-full object-cover shrink-0 ring-1 ring-zinc-200 dark:ring-zinc-700"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-50 group-hover:underline truncate">
                {post.authorHandle}
              </span>
              {post.isVerified && (
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              )}
            </div>
            {post.location && (
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                {post.location}
              </p>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label={`Mais opções para publicação de ${post.authorHandle}`}
          aria-expanded={menuOpen}
          className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        >
          <MoreHorizontal className="w-5 h-5" />
        </button>

        {menuOpen && (
          <>
            <div
              className="fixed inset-0 z-10"
              onClick={() => setMenuOpen(false)}
              aria-hidden="true"
            />
            <div
              role="dialog"
              aria-label="Opções da publicação"
              className="absolute right-4 top-12 z-20 w-52 p-1.5 rounded-2xl bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-black/5 dark:border-blue-400/20 shadow-[0_20px_48px_-12px_rgba(0,0,0,0.35)] animate-spring-pop text-xs"
            >
            <button
              type="button"
              onClick={() => {
                onShareViaDm(post);
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <Lock className="w-4 h-4 text-emerald-500" />
              <span>Enviar no Direct E2EE</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onToggleSave(post.id);
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <Bookmark className="w-4 h-4 text-blue-500" />
              <span>{post.isSaved ? 'Remover dos salvos' : 'Salvar publicação'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onCopyLink(post);
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <Copy className="w-4 h-4 text-zinc-400" strokeWidth={1.75} />
              <span>Copiar referência</span>
            </button>
          </div>
          </>
        )}
      </div>

      {/* Media Container (4:5 or 1:1) with Double-Tap Heart Pop-up */}
      <div
        className={`relative bg-zinc-100 dark:bg-zinc-900 overflow-hidden select-none ${
          post.aspectRatio === '4:5' ? 'aspect-[4/5]' : 'aspect-square'
        }`}
        onDoubleClick={handleDoubleTap}
      >
        <img
          src={post.images[slideIdx]}
          alt={post.caption}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-opacity duration-200"
        />

        {showHeartBurst && (
          <div
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
            aria-hidden="true"
          >
            <Heart className="w-24 h-24 text-white fill-white drop-shadow-2xl animate-heart-burst" />
          </div>
        )}

        {hasCarousel && (
          <>
            {slideIdx > 0 && (
              <button
                type="button"
                onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                aria-label="Foto anterior"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/75 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            {slideIdx < post.images.length - 1 && (
              <button
                type="button"
                onClick={() => setSlideIdx((i) => Math.min(post.images.length - 1, i + 1))}
                aria-label="Próxima foto"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/75 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md">
              {post.images.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === slideIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/45'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Aligned Action Row */}
      <div className="px-4 pt-3 pb-4">
        <div className="flex items-center justify-between -mx-2 mb-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleLike(post.id)}
              aria-label={post.isLiked ? 'Descurtir publicação' : 'Curtir publicação'}
              className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-transform active:scale-90"
            >
              <Heart
                className={`w-6 h-6 transition-colors ${
                  post.isLiked
                    ? 'text-blue-600 dark:text-blue-500 fill-blue-600 dark:fill-blue-500'
                    : 'text-zinc-900 dark:text-zinc-100'
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => onOpenComments(post)}
              aria-label={`Comentar na publicação de ${post.authorHandle}`}
              className="w-11 h-11 rounded-full flex items-center justify-center text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-transform active:scale-90"
            >
              <MessageCircle className="w-6 h-6" />
            </button>

            <button
              type="button"
              onClick={() => onShareViaDm(post)}
              aria-label="Compartilhar por mensagem direta criptografada"
              className="w-11 h-11 rounded-full flex items-center justify-center text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-transform active:scale-90"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onToggleSave(post.id)}
            aria-label={post.isSaved ? 'Remover dos salvos' : 'Salvar publicação'}
            className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-transform active:scale-90"
          >
            <Bookmark
              className={`w-6 h-6 transition-colors ${
                post.isSaved
                  ? 'text-blue-600 dark:text-blue-500 fill-blue-600 dark:fill-blue-500'
                  : 'text-zinc-900 dark:text-zinc-100'
              }`}
            />
          </button>
        </div>

        {/* Likes Count (tabular-nums) */}
        <p className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-50 tabular-nums mb-1.5">
          {post.likes.toLocaleString('pt-BR')} curtidas
        </p>

        {/* Caption with Expandable "mais" */}
        <p className="text-[14px] leading-relaxed text-zinc-800 dark:text-zinc-200">
          <span className="font-semibold text-zinc-900 dark:text-white mr-1.5">
            {post.authorHandle}
          </span>
          {shouldTruncate ? `${post.caption.slice(0, 110)}...` : post.caption}
          {shouldTruncate && (
            <button
              type="button"
              onClick={() => setExpandedCaption(true)}
              className="ml-1.5 text-zinc-500 dark:text-zinc-400 font-medium hover:text-zinc-900 dark:hover:text-zinc-200"
            >
              mais
            </button>
          )}
        </p>

        {/* Comment Preview */}
        {post.comments.length > 0 && (
          <div className="mt-2 space-y-1">
            {post.comments.length > 1 && (
              <button
                type="button"
                onClick={() => onOpenComments(post)}
                className="text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 block"
              >
                Ver todos os {post.comments.length} comentários
              </button>
            )}
            <p className="text-[13px] text-zinc-700 dark:text-zinc-300">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100 mr-1.5">
                {post.comments[post.comments.length - 1].authorHandle}
              </span>
              {post.comments[post.comments.length - 1].text}
            </p>
          </div>
        )}

        <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-2">
          {post.timestamp}
        </p>
      </div>
    </article>
  );
};
