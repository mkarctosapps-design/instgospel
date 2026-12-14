import React, { useState } from 'react';
import {
  CheckCheck,
  Copy,
  Download,
  FileText,
  Forward,
  Lock,
  MoreHorizontal,
  Pin,
  Plus,
  Reply,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { Message } from '../types/chat';
import { VoicePlayer } from './VoicePlayer';

const QUICK_REACTIONS = ['❤️', '😂', '😮', '😢', '🙏', '👍'];
const FULL_EMOJI_GRID = [
  '❤️', '😂', '😮', '😢', '🙏', '👍',
  '🔥', '🎉', '👏', '🤯', '🛡️', '🔒',
  '⚡', '✅', '👀', '💯', '🚀', '✨',
];

interface MessageBubbleProps {
  message: Message;
  isFirstInGroup: boolean;
  isLastInGroup: boolean;
  avatarUrl: string;
  senderDisplayName?: string;
  senderBubbleGradient?: string;
  isPinned?: boolean;
  isMenuOpen: boolean;
  onOpenMenu: (id: string) => void;
  onCloseMenu: () => void;
  onReact: (id: string, emoji: string) => void;
  onReply: (message: Message) => void;
  onCopy: (text: string) => void;
  onForward: (message: Message) => void;
  onPin?: (message: Message) => void;
  onInspectCrypto: (message: Message) => void;
  onDelete: (id: string) => void;
  onOpenImage: (url: string, gallery?: string[], index?: number) => void;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isFirstInGroup,
  isLastInGroup,
  avatarUrl,
  senderDisplayName,
  senderBubbleGradient = 'linear-gradient(135deg, #2563EB 0%, #06B6D4 100%)',
  isPinned = false,
  isMenuOpen,
  onOpenMenu,
  onCloseMenu,
  onReact,
  onReply,
  onCopy,
  onForward,
  onPin,
  onInspectCrypto,
  onDelete,
  onOpenImage,
}) => {
  const [showFullEmojiGrid, setShowFullEmojiGrid] = useState(false);

  const isMe = message.sender === 'me';
  const isAi = message.sender === 'ai';
  const reactionEntries = Object.entries(message.reactions).filter(([, count]) => count > 0);
  const galleryImages =
    message.images && message.images.length > 0
      ? message.images
      : message.imageUrl
      ? [message.imageUrl]
      : [];

  // Smart Instagram Direct grouping spacing: 4px within same sender block, 14px between blocks
  const topSpacing = isFirstInGroup ? 'mt-3.5' : 'mt-1';

  // Bubble corner geometry tailored for grouped sequences
  const bubbleRadius = isMe
    ? `rounded-2xl ${isLastInGroup ? 'rounded-br-sm' : 'rounded-br-md'} ${!isFirstInGroup ? 'rounded-tr-md' : ''}`
    : `rounded-2xl ${isLastInGroup ? 'rounded-bl-sm' : 'rounded-bl-md'} ${!isFirstInGroup ? 'rounded-tl-md' : ''}`;

  return (
    <div
      id={`msg-${message.id}`}
      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} ${topSpacing} group relative`}
      data-testid={`message-row-${message.id}`}
    >
      {/* Dim Overlay (40%) when this message's contextual menu is open */}
      {isMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] transition-opacity"
          onClick={() => {
            setShowFullEmojiGrid(false);
            onCloseMenu();
          }}
          aria-hidden="true"
        />
      )}

      <div
        className={`flex items-end gap-2 max-w-[85%] sm:max-w-[70%] ${
          isMe ? 'flex-row-reverse' : 'flex-row'
        } ${isMenuOpen ? 'relative z-50' : ''}`}
      >
        {/* Incoming Avatar (only shown on the last message of a consecutive group) */}
        {!isMe && (
          <div className="w-7 shrink-0">
            {isLastInGroup && (
              <img
                src={avatarUrl}
                alt={senderDisplayName || message.senderName || 'Contato'}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-full object-cover ring-1 ring-black/10 dark:ring-blue-400/20"
              />
            )}
          </div>
        )}

        <div className="relative flex flex-col">
          {/* Frosted Glass Long-Press Reaction Pill (Directly Above Bubble) */}
          {isMenuOpen && (
            <div
              role="toolbar"
              aria-label="Reações rápidas"
              className={`absolute bottom-full mb-2 z-50 ${
                isMe ? 'right-0' : 'left-0'
              } animate-spring-pop`}
            >
              {!showFullEmojiGrid ? (
                <div className="inline-flex items-center gap-0.5 px-2 py-1.5 rounded-full bg-white/90 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-black/5 dark:border-blue-400/20 shadow-[0_20px_50px_-12px_rgba(2,6,23,0.55)]">
                  {QUICK_REACTIONS.map((emoji) => {
                    const active = (message.myReactions || []).includes(emoji);
                    return (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => {
                          onReact(message.id, emoji);
                          setShowFullEmojiGrid(false);
                          onCloseMenu();
                        }}
                        aria-label={`Reagir com ${emoji}`}
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-lg transition-transform duration-150 hover:scale-125 active:scale-95 ${
                          active ? 'bg-blue-600/15 ring-1 ring-blue-500/40' : ''
                        }`}
                      >
                        {emoji}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setShowFullEmojiGrid(true)}
                    aria-label="Mais emojis"
                    className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 flex items-center justify-center ml-0.5 transition-colors"
                  >
                    <Plus className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                </div>
              ) : (
                <div className="p-2 rounded-2xl bg-white/95 dark:bg-[#18181B]/95 backdrop-blur-xl border border-black/5 dark:border-white/10 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.45)] grid grid-cols-6 gap-1 w-60 animate-pop-in">
                  {FULL_EMOJI_GRID.map((emoji) => {
                    const active = (message.myReactions || []).includes(emoji);
                    return (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => {
                          onReact(message.id, emoji);
                          setShowFullEmojiGrid(false);
                          onCloseMenu();
                        }}
                        aria-label={`Reagir com ${emoji}`}
                        className={`w-9 h-9 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center text-lg transition-transform hover:scale-110 ${
                          active ? 'bg-blue-600/15 ring-1 ring-blue-500/40' : ''
                        }`}
                      >
                        {emoji}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Bubble Surface */}
          <div
            onDoubleClick={() => onReact(message.id, '❤️')}
            style={isMe ? { background: senderBubbleGradient } : undefined}
            className={`px-4 py-2.5 relative transition-all duration-150 ${bubbleRadius} ${
              isMe
                ? 'text-white shadow-[0_8px_24px_-6px_rgba(37,99,235,0.45)]'
                : 'bg-[#F4F4F5] dark:bg-[#1E293B]/90 backdrop-blur-md border border-transparent dark:border-blue-400/15 text-zinc-900 dark:text-slate-50'
            } ${isMenuOpen ? 'ring-2 ring-cyan-400/60 scale-[1.01]' : ''} ${
              isPinned ? 'ring-1 ring-cyan-400/50' : ''
            }`}
          >
            {(senderDisplayName || message.senderName) && !isMe && isFirstInGroup && (
              <div className="flex items-center gap-1.5 mb-1">
                <span
                  className={`text-[11px] font-semibold tracking-tight ${
                    isAi ? 'text-cyan-500 dark:text-cyan-400' : 'text-blue-600 dark:text-blue-400'
                  }`}
                >
                  {senderDisplayName || message.senderName}
                </span>
              </div>
            )}

            {/* Quoted Reply Block */}
            {message.replyTo && (
              <div
                className={`mb-2 px-3 py-1.5 rounded-xl text-xs ${
                  isMe
                    ? 'bg-black/20 text-white/90'
                    : 'bg-zinc-200/70 dark:bg-[#0A0F1D]/70 text-zinc-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center gap-1 font-semibold text-[11px] mb-0.5 opacity-90">
                  <Reply className="w-3 h-3" />
                  <span>{message.replyTo.senderName}</span>
                </div>
                <p className="truncate opacity-80">{message.replyTo.previewText}</p>
              </div>
            )}

            {/* Message Payload */}
            {message.type === 'text' && (
              <p className="text-[14px] leading-relaxed whitespace-pre-wrap break-words">
                {message.text}
              </p>
            )}

            {message.type === 'voice' && (
              <VoicePlayer
                messageId={message.id}
                audioUrl={message.audioUrl}
                duration={message.audioDuration}
                waveform={message.waveform}
                transcript={message.transcript}
                isMe={isMe}
              />
            )}

            {message.type === 'image' && galleryImages.length > 0 && (
              <div className="space-y-2">
                {galleryImages.length === 1 ? (
                  <button
                    type="button"
                    onClick={() => onOpenImage(galleryImages[0], galleryImages, 0)}
                    aria-label="Ampliar imagem criptografada"
                    className="block rounded-2xl overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <img
                      src={galleryImages[0]}
                      alt={message.text || 'Imagem criptografada'}
                      referrerPolicy="no-referrer"
                      className="max-h-72 w-full object-cover hover:scale-[1.02] transition-transform duration-200"
                    />
                  </button>
                ) : (
                  <div
                    className={`grid gap-1.5 rounded-2xl overflow-hidden ${
                      galleryImages.length === 2 ? 'grid-cols-2' : 'grid-cols-2'
                    }`}
                  >
                    {galleryImages.slice(0, 4).map((imgUrl, idx) => {
                      const isSpanFull = galleryImages.length === 3 && idx === 0;
                      const extraCount = galleryImages.length - 4;
                      return (
                        <button
                          key={`${imgUrl}-${idx}`}
                          type="button"
                          onClick={() => onOpenImage(imgUrl, galleryImages, idx)}
                          aria-label={`Ampliar foto ${idx + 1} de ${galleryImages.length}`}
                          className={`relative overflow-hidden bg-slate-900/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                            isSpanFull ? 'col-span-2 aspect-[16/10]' : 'aspect-square'
                          }`}
                        >
                          <img
                            src={imgUrl}
                            alt={`Anexo ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                          />
                          {idx === 3 && extraCount > 0 && (
                            <span className="absolute inset-0 bg-black/55 backdrop-blur-[2px] flex items-center justify-center text-white font-bold text-base">
                              +{extraCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
                {message.text && <p className="text-xs opacity-90">{message.text}</p>}
              </div>
            )}

            {message.type === 'file' && (
              <div
                className={`flex items-center gap-3 p-2.5 rounded-xl min-w-[210px] ${
                  isMe
                    ? 'bg-black/20'
                    : 'bg-white dark:bg-[#18181B]'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isMe ? 'bg-white/20 text-white' : 'bg-blue-600/15 text-blue-600 dark:text-blue-400'
                  }`}
                >
                  <FileText className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold truncate">{message.fileName || message.text}</p>
                  <p className="text-[11px] opacity-75 font-mono">
                    {message.fileSize || '1.2 MB'} · AES-256
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onCopy(`${message.fileName || message.text} (${message.hash})`)}
                  aria-label="Copiar metadados do arquivo"
                  className="p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Subtle Footer (Timestamp + E2EE Lock + Read Check on Last in Group) */}
            {(isLastInGroup || message.type !== 'text') && (
              <div
                className={`flex items-center justify-end gap-1 text-[10px] mt-1 font-mono ${
                  isMe ? 'text-blue-100/85' : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onInspectCrypto(message)}
                  aria-label="Inspecionar prova criptográfica"
                  className="inline-flex items-center gap-0.5 hover:opacity-100 opacity-75 transition-opacity"
                >
                  <Lock className="w-2.5 h-2.5" />
                </button>
                <span>{message.timestamp}</span>
                {isMe && <CheckCheck className="w-3.5 h-3.5 text-blue-100" />}
              </div>
            )}
          </div>

          {/* Applied Reaction Chips */}
          {reactionEntries.length > 0 && (
            <div
              className={`flex flex-wrap items-center gap-1 -mt-2 z-10 px-1.5 ${
                isMe ? 'justify-end' : 'justify-start'
              }`}
            >
              {reactionEntries.map(([emoji, count]) => {
                const mine = (message.myReactions || []).includes(emoji);
                return (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => onReact(message.id, emoji)}
                    aria-label={`Reação ${emoji} (${count})`}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border shadow-sm transition-transform active:scale-95 ${
                      mine
                        ? 'bg-blue-600/15 border-blue-500/40 text-blue-700 dark:text-blue-300'
                        : 'bg-white dark:bg-[#18181B] border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200'
                    }`}
                  >
                    <span>{emoji}</span>
                    {count > 1 && <span className="font-mono text-[10px]">{count}</span>}
                  </button>
                );
              })}
            </div>
          )}

          {/* Desktop Translucent Dropdown Action Menu */}
          {isMenuOpen && (
            <div
              role="dialog"
              aria-label="Opções da mensagem"
              className={`hidden sm:block absolute top-full mt-2 z-50 w-56 rounded-2xl bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-black/5 dark:border-blue-400/20 shadow-[0_24px_60px_-15px_rgba(2,6,23,0.65)] overflow-hidden animate-spring-pop ${
                isMe ? 'right-0' : 'left-0'
              }`}
            >
              <div className="p-1.5 space-y-0.5 text-[13px]">
                <button
                  type="button"
                  onClick={() => {
                    onReply(message);
                    onCloseMenu();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-zinc-800 dark:text-slate-100 hover:bg-zinc-100 dark:hover:bg-slate-800/80 transition-colors"
                >
                  <span>Responder</span>
                  <Reply className="w-[18px] h-[18px] text-zinc-500" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCopy(message.text);
                    onCloseMenu();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-zinc-800 dark:text-slate-100 hover:bg-zinc-100 dark:hover:bg-slate-800/80 transition-colors"
                >
                  <span>Copiar</span>
                  <Copy className="w-[18px] h-[18px] text-zinc-500" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onForward(message);
                    onCloseMenu();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-zinc-800 dark:text-slate-100 hover:bg-zinc-100 dark:hover:bg-slate-800/80 transition-colors"
                >
                  <span>Encaminhar</span>
                  <Forward className="w-[18px] h-[18px] text-zinc-500" />
                </button>
                {onPin && (
                  <button
                    type="button"
                    onClick={() => {
                      onPin(message);
                      onCloseMenu();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-zinc-800 dark:text-slate-100 hover:bg-zinc-100 dark:hover:bg-slate-800/80 transition-colors"
                  >
                    <span>{isPinned ? 'Desafixar mensagem' : 'Fixar no cabeçalho'}</span>
                    <Pin className={`w-[18px] h-[18px] ${isPinned ? 'text-cyan-400' : 'text-zinc-500'}`} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onInspectCrypto(message);
                    onCloseMenu();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-zinc-800 dark:text-slate-100 hover:bg-zinc-100 dark:hover:bg-slate-800/80 transition-colors"
                >
                  <span>Prova E2EE</span>
                  <ShieldCheck className="w-[18px] h-[18px] text-emerald-500" />
                </button>
              </div>
              <div className="border-t border-zinc-200/60 dark:border-blue-400/15 p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onDelete(message.id);
                    onCloseMenu();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors text-[13px] font-medium"
                >
                  <span>Excluir</span>
                  <Trash2 className="w-[18px] h-[18px]" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Subtle Context Action Trigger */}
        <button
          type="button"
          onClick={() => (isMenuOpen ? onCloseMenu() : onOpenMenu(message.id))}
          aria-label={`Abrir ações para mensagem de ${message.sender === 'me' ? 'você' : senderDisplayName || message.senderName || 'contato'}`}
          aria-expanded={isMenuOpen}
          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mb-0.5 transition-all ${
            isMenuOpen
              ? 'opacity-100 aurora-btn text-white shadow-md'
              : 'opacity-70 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 text-zinc-400 hover:text-zinc-700 dark:hover:text-slate-200 hover:bg-zinc-200/60 dark:hover:bg-slate-800'
          }`}
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>
      </div>

      {/* Mobile Bottom Sheet Action Menu */}
      {isMenuOpen && (
        <div
          role="dialog"
          aria-label="Opções da mensagem no celular"
          className="sm:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border-t border-black/5 dark:border-blue-400/20 rounded-t-3xl p-4 pb-6 shadow-[0_-20px_50px_-12px_rgba(2,6,23,0.65)] animate-sheet-up"
        >
          <div className="w-10 h-1 bg-zinc-300 dark:bg-slate-700 rounded-full mx-auto mb-4" />
          <div className="space-y-1 text-sm">
            <button
              type="button"
              onClick={() => {
                onReply(message);
                onCloseMenu();
              }}
              className="w-full flex items-center justify-between px-4 py-3 rounded-2xl text-zinc-900 dark:text-slate-100 hover:bg-zinc-100 dark:hover:bg-slate-800"
            >
              <span>Responder</span>
              <Reply className="w-[18px] h-[18px] text-zinc-500" />
            </button>
            <button
              type="button"
              onClick={() => {
                onCopy(message.text);
                onCloseMenu();
              }}
              className="w-full flex items-center justify-between px-4 py-3 rounded-2xl text-zinc-900 dark:text-slate-100 hover:bg-zinc-100 dark:hover:bg-slate-800"
            >
              <span>Copiar</span>
              <Copy className="w-[18px] h-[18px] text-zinc-500" />
            </button>
            <button
              type="button"
              onClick={() => {
                onForward(message);
                onCloseMenu();
              }}
              className="w-full flex items-center justify-between px-4 py-3 rounded-2xl text-zinc-900 dark:text-slate-100 hover:bg-zinc-100 dark:hover:bg-slate-800"
            >
              <span>Encaminhar</span>
              <Forward className="w-[18px] h-[18px] text-zinc-500" />
            </button>
            {onPin && (
              <button
                type="button"
                onClick={() => {
                  onPin(message);
                  onCloseMenu();
                }}
                className="w-full flex items-center justify-between px-4 py-3 rounded-2xl text-zinc-900 dark:text-slate-100 hover:bg-zinc-100 dark:hover:bg-slate-800"
              >
                <span>{isPinned ? 'Desafixar mensagem' : 'Fixar no cabeçalho'}</span>
                <Pin className={`w-[18px] h-[18px] ${isPinned ? 'text-cyan-400' : 'text-zinc-500'}`} />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onInspectCrypto(message);
                onCloseMenu();
              }}
              className="w-full flex items-center justify-between px-4 py-3 rounded-2xl text-zinc-900 dark:text-slate-100 hover:bg-zinc-100 dark:hover:bg-slate-800"
            >
              <span>Prova E2EE</span>
              <ShieldCheck className="w-[18px] h-[18px] text-emerald-500" />
            </button>
            <div className="my-1 border-t border-zinc-200/60 dark:border-blue-400/15" />
            <button
              type="button"
              onClick={() => {
                onDelete(message.id);
                onCloseMenu();
              }}
              className="w-full flex items-center justify-between px-4 py-3 rounded-2xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 font-medium"
            >
              <span>Excluir</span>
              <Trash2 className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
