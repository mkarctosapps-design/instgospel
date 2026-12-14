import React, { useEffect, useState } from 'react';
import {
  Check,
  Image as ImageIcon,
  Palette,
  Pin,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import type {
  ChatContact,
  ChatCustomization,
  ChatThemeId,
  ChatWallpaperId,
} from '../types/chat';
import { CHAT_THEMES, CHAT_WALLPAPERS } from '../utils/chatThemes';

interface ChatCustomizationModalProps {
  isOpen: boolean;
  contact: ChatContact;
  customization: ChatCustomization;
  onClose: () => void;
  onSave: (next: ChatCustomization) => void;
}

export const ChatCustomizationModal: React.FC<ChatCustomizationModalProps> = ({
  isOpen,
  contact,
  customization,
  onClose,
  onSave,
}) => {
  const [themeId, setThemeId] = useState<ChatThemeId>(customization.themeId);
  const [wallpaperId, setWallpaperId] = useState<ChatWallpaperId>(customization.wallpaperId);
  const [isPinned, setIsPinned] = useState<boolean>(customization.isPinned);
  const [nicknames, setNicknames] = useState<Record<string, string>>(customization.nicknames);

  useEffect(() => {
    if (isOpen) {
      setThemeId(customization.themeId);
      setWallpaperId(customization.wallpaperId);
      setIsPinned(customization.isPinned);
      setNicknames(customization.nicknames);
    }
  }, [isOpen, customization]);

  if (!isOpen) return null;

  const nicknameTargets =
    contact.isGroup && contact.members && contact.members.length > 0
      ? contact.members.filter((m) => m.id !== 'me').map((m) => ({ id: m.id, original: m.name }))
      : [{ id: contact.id, original: contact.name }];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedNicknames: Record<string, string> = {};
    for (const [k, v] of Object.entries(nicknames)) {
      const trimmed = v.trim();
      if (trimmed) cleanedNicknames[k] = trimmed;
    }
    onSave({
      ...customization,
      themeId,
      wallpaperId,
      isPinned,
      nicknames: cleanedNicknames,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-chat-title"
      onClick={onClose}
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-black/5 dark:border-blue-400/20 w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-6 shadow-[0_24px_64px_-12px_rgba(2,6,23,0.75)] animate-sheet-up max-h-[90dvh] overflow-y-auto no-scrollbar space-y-5"
      >
        <div className="w-10 h-1 bg-zinc-300 dark:bg-slate-700 rounded-full mx-auto sm:hidden" />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl aurora-btn text-white flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 id="customize-chat-title" className="text-sm font-bold text-zinc-900 dark:text-white">
                Personalizar Conversa
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-slate-400">
                Tema, papel de parede e apelidos para {contact.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar personalização"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-400 hover:bg-zinc-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pin Chat Toggle */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-zinc-50 dark:bg-[#0A0F1D]/85 border border-black/5 dark:border-blue-400/15">
          <div className="flex items-center gap-2.5">
            <Pin className="w-4 h-4 text-cyan-500" />
            <div>
              <p className="text-xs font-semibold text-zinc-900 dark:text-white">
                Fixar conversa no topo
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-slate-400">
                Mantém este canal sempre no topo da lista Direct
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isPinned}
            aria-label="Fixar conversa no topo"
            onClick={() => setIsPinned((v) => !v)}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
              isPinned ? 'bg-blue-600' : 'bg-zinc-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                isPinned ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Chat Color Theme Selector */}
        <div className="space-y-2.5">
          <label className="text-xs font-semibold text-zinc-800 dark:text-slate-100 flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-blue-500" /> Tema de Cores dos Balões
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            {Object.values(CHAT_THEMES).map((theme) => {
              const active = themeId === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => setThemeId(theme.id)}
                  className={`flex items-center gap-2.5 p-3 rounded-2xl border text-left transition-all ${
                    active
                      ? 'border-cyan-400 bg-blue-600/12 shadow-md'
                      : 'border-black/5 dark:border-blue-400/15 bg-zinc-50 dark:bg-[#0A0F1D]/70 hover:bg-zinc-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full bg-gradient-to-tr ${theme.swatchGradient} shrink-0 shadow`}
                  />
                  <span className="text-xs font-semibold text-zinc-900 dark:text-slate-100 truncate">
                    {theme.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Wallpaper Picker */}
        <div className="space-y-2.5">
          <label className="text-xs font-semibold text-zinc-800 dark:text-slate-100 flex items-center gap-1.5">
            <ImageIcon className="w-3.5 h-3.5 text-cyan-500" /> Papel de Parede do Chat
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            {Object.values(CHAT_WALLPAPERS).map((wp) => {
              const active = wallpaperId === wp.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => setWallpaperId(wp.id)}
                  className={`group relative rounded-2xl overflow-hidden border-2 transition-all text-left h-20 ${
                    active ? 'border-cyan-400 scale-[1.02]' : 'border-transparent opacity-85 hover:opacity-100'
                  }`}
                >
                  {wp.imageUrl ? (
                    <img
                      src={wp.imageUrl}
                      alt={wp.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div
                      className="w-full h-full"
                      style={{
                        background: wp.previewStyle,
                        backgroundSize: wp.category === 'pattern' ? '18px 18px' : undefined,
                      }}
                    />
                  )}
                  <div className="absolute inset-x-0 bottom-0 px-2 py-1 bg-black/55 backdrop-blur-sm">
                    <p className="text-[10px] font-medium text-white truncate">{wp.name}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Nicknames */}
        <div className="space-y-2.5">
          <label className="text-xs font-semibold text-zinc-800 dark:text-slate-100 flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-blue-400" /> Apelidos nesta conversa
          </label>
          <div className="space-y-2">
            {nicknameTargets.map((target) => (
              <div key={target.id} className="flex items-center gap-2">
                <span className="text-xs text-zinc-500 dark:text-slate-400 w-28 truncate shrink-0">
                  {target.original}
                </span>
                <input
                  type="text"
                  value={nicknames[target.id] || ''}
                  onChange={(e) =>
                    setNicknames((prev) => ({ ...prev, [target.id]: e.target.value }))
                  }
                  placeholder={`Apelido para ${target.original}...`}
                  aria-label={`Apelido para ${target.original}`}
                  className="flex-1 px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-[#0A0F1D] border border-black/10 dark:border-blue-400/20 text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-2xl aurora-btn text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-[0.98]"
        >
          <Check className="w-4 h-4" /> Aplicar Personalização
        </button>
      </form>
    </div>
  );
};
