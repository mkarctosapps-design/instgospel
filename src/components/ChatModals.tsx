import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Forward,
  KeyRound,
  Lock,
  Mic,
  MicOff,
  Monitor,
  MonitorOff,
  Phone,
  PhoneOff,
  RefreshCw,
  Send,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  SunMedium,
  Volume2,
  Video,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ChatContact, Message, StoryItem } from '../types/chat';
import { deriveFingerprintMatrix, formatDuration } from '../utils/crypto';

/* 1. Cryptographic Proof Inspector Modal */
interface CryptoProofModalProps {
  message: Message | null;
  onClose: () => void;
  onCopy: (text: string) => void;
}

export const CryptoProofModal: React.FC<CryptoProofModalProps> = ({
  message,
  onClose,
  onCopy,
}) => {
  if (!message) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crypto-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-black/5 dark:border-blue-400/20 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-[0_24px_64px_-12px_rgba(2,6,23,0.75)] animate-sheet-up"
      >
        <div className="w-10 h-1 bg-zinc-300 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/12 text-cyan-500 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div>
              <h3 id="crypto-modal-title" className="text-sm font-bold text-zinc-900 dark:text-slate-50">
                Prova Criptográfica E2EE
              </h3>
              <p className="text-xs text-zinc-500 dark:text-slate-400">
                Assinatura e cifragem local verificadas
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar prova criptográfica"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-400 hover:bg-zinc-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div className="p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#0A0F1D]/85 border border-black/5 dark:border-blue-400/15">
            <span className="text-zinc-500 dark:text-slate-400 block mb-1">Suíte de Cifra</span>
            <span className="font-mono font-semibold text-cyan-600 dark:text-cyan-400">
              AES-256-GCM · ECDH P-256 · HKDF-SHA256
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#0A0F1D]/85 border border-black/5 dark:border-blue-400/15">
            <div className="flex items-center justify-between mb-1">
              <span className="text-zinc-500 dark:text-slate-400">Digest de Integridade</span>
              <button
                type="button"
                onClick={() => onCopy(message.hash)}
                className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold hover:underline"
              >
                <Copy className="w-3 h-3" strokeWidth={1.75} /> Copiar
              </button>
            </div>
            <p className="font-mono text-zinc-800 dark:text-slate-200 break-all">
              {message.hash}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#0A0F1D]/85 border border-black/5 dark:border-blue-400/15">
            <span className="text-zinc-500 dark:text-slate-400 block mb-1">
              Payload Cifrado (Base64 Preview)
            </span>
            <p className="font-mono text-[11px] text-zinc-600 dark:text-slate-300 break-all leading-relaxed">
              {message.ciphertextPreview}==
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full py-3 rounded-2xl aurora-btn text-white text-xs font-semibold transition-all active:scale-[0.98]"
        >
          Concluir Inspeção
        </button>
      </div>
    </div>
  );
};

/* 2. Safety Number Verification Modal */
interface FingerprintModalProps {
  contact: ChatContact;
  isOpen: boolean;
  onClose: () => void;
  onToggleVerified: (contactId: string) => void;
}

export const FingerprintModal: React.FC<FingerprintModalProps> = ({
  contact,
  isOpen,
  onClose,
  onToggleVerified,
}) => {
  if (!isOpen) return null;

  const matrix = deriveFingerprintMatrix(contact.fingerprint);
  const blocks = contact.fingerprint.split(' ');

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="safety-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-black/5 dark:border-blue-400/20 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-[0_24px_64px_-12px_rgba(2,6,23,0.75)] animate-sheet-up"
      >
        <div className="w-10 h-1 bg-zinc-300 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/15 text-blue-400 flex items-center justify-center">
              <KeyRound className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div>
              <h3 id="safety-modal-title" className="text-sm font-bold text-zinc-900 dark:text-slate-50">
                Número de Segurança
              </h3>
              <p className="text-xs text-zinc-500 dark:text-slate-400">
                Canal com {contact.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar verificação de chave"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-400 hover:bg-zinc-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Deterministic Cryptographic Visual Matrix */}
        <div className="flex justify-center my-4">
          <div className="p-4 rounded-3xl bg-[#F8FAFC] dark:bg-[#0A0F1D] border border-black/5 dark:border-blue-400/15">
            <div className="grid grid-cols-5 gap-1.5 w-28 h-28" aria-hidden="true">
              {matrix.map((level, idx) => (
                <span
                  key={idx}
                  className={`rounded-md ${
                    level === 2
                      ? 'bg-cyan-400'
                      : level === 1
                      ? 'bg-blue-500/80'
                      : 'bg-zinc-200 dark:bg-slate-800'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        <p className="text-xs text-center text-zinc-600 dark:text-slate-400 mb-4 leading-relaxed">
          Compare a grade visual ou os 8 blocos abaixo com o aparelho de {contact.name}.
        </p>

        <div className="grid grid-cols-4 gap-2 p-3.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#0A0F1D]/85 border border-black/5 dark:border-blue-400/15 font-mono text-xs font-semibold text-center text-zinc-800 dark:text-cyan-300 mb-5">
          {blocks.map((block, idx) => (
            <span key={idx} className="py-1.5 rounded-xl bg-white dark:bg-[#1E293B]">
              {block}
            </span>
          ))}
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-2xl bg-zinc-100 dark:bg-white/[0.06] text-zinc-700 dark:text-slate-200 text-xs font-semibold hover:bg-zinc-200 dark:hover:bg-white/10 transition-colors"
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={() => {
              onToggleVerified(contact.id);
              onClose();
            }}
            className={`flex-1 py-3 rounded-2xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] ${
              contact.isVerified
                ? 'bg-zinc-200 dark:bg-slate-800 text-zinc-800 dark:text-slate-100 hover:bg-zinc-300 dark:hover:bg-slate-700'
                : 'aurora-btn text-white'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
            {contact.isVerified ? 'Remover Verificação' : 'Marcar Verificado'}
          </button>
        </div>
      </div>
    </div>
  );
};

/* 3. Story Viewer Modal */
interface StoryViewerModalProps {
  story: StoryItem | null;
  onClose: () => void;
  onQuickReply: (contactId: string, text: string) => void;
}

export const StoryViewerModal: React.FC<StoryViewerModalProps> = ({
  story,
  onClose,
  onQuickReply,
}) => {
  const [reply, setReply] = useState('');

  if (!story) return null;

  const submitReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reply.trim()) return;
    onQuickReply(story.contactId, `Em resposta ao seu status: "${reply.trim()}"`);
    setReply('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-modal-author"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm rounded-3xl overflow-hidden bg-[#0F172A] border border-blue-400/20 shadow-[0_24px_64px_-12px_rgba(2,6,23,0.85)] animate-pop-in"
      >
        <div className="p-3 pb-0">
          <div className="h-1 w-full bg-white/15 rounded-full overflow-hidden">
            <div className="h-full w-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full" />
          </div>
        </div>

        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <img
              src={story.avatar}
              alt={story.name}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover ring-2 ring-cyan-400/60"
            />
            <div>
              <h3 id="story-modal-author" className="text-sm font-bold text-white">
                {story.name}
              </h3>
              <p className="text-[11px] text-slate-400 font-mono">
                {story.timestamp} · {story.cipherTag}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar status"
            className="w-9 h-9 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="px-6 py-14 flex flex-col items-center text-center bg-gradient-to-br from-[#0A0F1D] via-[#0F172A] to-[#0A0F1D] border-y border-blue-400/15">
          <div className={`w-20 h-20 rounded-full p-[3px] bg-gradient-to-tr ${story.accentGradient} mb-5`}>
            <img
              src={story.avatar}
              alt={story.name}
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-full object-cover border-2 border-[#0A0F1D]"
            />
          </div>
          <p className="text-base font-medium text-white leading-relaxed max-w-xs">
            {story.caption}
          </p>
          <span className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-mono text-cyan-400">
            <Lock className="w-3 h-3" strokeWidth={1.75} /> Status Cifrado Temporário
          </span>
        </div>

        <form onSubmit={submitReply} className="p-3.5 flex items-center gap-2 bg-[#0A0F1D]">
          <input
            type="text"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder={`Responder para ${story.name}...`}
            aria-label={`Responder status de ${story.name}`}
            className="flex-1 px-4 py-2.5 rounded-full bg-white/[0.07] border border-blue-400/20 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            aria-label="Enviar resposta ao status"
            className="w-10 h-10 rounded-full aurora-btn text-white flex items-center justify-center shrink-0 transition-all active:scale-95"
          >
            <Send className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </form>
      </div>
    </div>
  );
};

/* 4. Settings & Privacy Modal (kept for direct compatibility) */
interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  privacyBlur: boolean;
  onTogglePrivacyBlur: () => void;
  autoTranscribe: boolean;
  onToggleAutoTranscribe: () => void;
  disappearingTime: number;
  onChangeDisappearingTime: (sec: number) => void;
  onRotateKeys: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  isDarkMode,
  onToggleTheme,
  privacyBlur,
  onTogglePrivacyBlur,
  autoTranscribe,
  onToggleAutoTranscribe,
  disappearingTime,
  onChangeDisappearingTime,
  onRotateKeys,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-black/5 dark:border-blue-400/20 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-[0_24px_64px_-12px_rgba(2,6,23,0.75)] animate-sheet-up max-h-[90vh] overflow-y-auto no-scrollbar"
      >
        <div className="w-10 h-1 bg-zinc-300 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600/15 text-blue-500 flex items-center justify-center">
              <Shield className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div>
              <h3 id="settings-modal-title" className="text-sm font-bold text-zinc-900 dark:text-slate-50">
                Privacidade & Protocolo
              </h3>
              <p className="text-xs text-zinc-500 dark:text-slate-400">
                Preferências de sessão criptografada
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-400 hover:bg-zinc-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#0A0F1D]/80 border border-black/5 dark:border-blue-400/15">
            <div>
              <p className="font-semibold text-xs text-zinc-900 dark:text-slate-100">Modo Blue Aurora</p>
              <p className="text-[11px] text-zinc-500 dark:text-slate-400">Azul noite profundo com vidro fosco</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isDarkMode}
              aria-label="Alternar tema escuro"
              onClick={onToggleTheme}
              className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                isDarkMode ? 'bg-blue-600' : 'bg-zinc-300'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  isDarkMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#0A0F1D]/80 border border-black/5 dark:border-blue-400/15">
            <div>
              <p className="font-semibold text-xs text-zinc-900 dark:text-slate-100">Escudo Anti-Captura</p>
              <p className="text-[11px] text-zinc-500 dark:text-slate-400">Oculta mensagens quando a aba perde foco</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={privacyBlur}
              aria-label="Alternar escudo anti-captura"
              onClick={onTogglePrivacyBlur}
              className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                privacyBlur ? 'bg-blue-600' : 'bg-zinc-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  privacyBlur ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#0A0F1D]/80 border border-black/5 dark:border-blue-400/15">
            <div>
              <p className="font-semibold text-xs text-zinc-900 dark:text-slate-100">Transcrição Segura de Voz</p>
              <p className="text-[11px] text-zinc-500 dark:text-slate-400">Converte áudios recebidos em texto legível</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoTranscribe}
              aria-label="Alternar transcrição de voz"
              onClick={onToggleAutoTranscribe}
              className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                autoTranscribe ? 'bg-blue-600' : 'bg-zinc-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  autoTranscribe ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#0A0F1D]/80 border border-black/5 dark:border-blue-400/15">
            <label htmlFor="default-timer" className="font-semibold text-xs text-zinc-900 dark:text-slate-100 block mb-2">
              Autodestruição Padrão
            </label>
            <select
              id="default-timer"
              value={disappearingTime}
              onChange={(e) => onChangeDisappearingTime(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0F172A] border border-black/10 dark:border-blue-400/20 text-xs text-zinc-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value={0}>Desativado</option>
              <option value={30}>30 segundos</option>
              <option value={300}>5 minutos</option>
              <option value={86400}>24 horas</option>
            </select>
          </div>

          <button
            type="button"
            onClick={onRotateKeys}
            className="w-full py-3 rounded-2xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <RefreshCw className="w-4 h-4" strokeWidth={1.75} /> Rotacionar Chaves AES-256 da Sessão
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full py-3 rounded-2xl aurora-btn text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-[0.98]"
        >
          <Check className="w-4 h-4" strokeWidth={1.75} /> Concluir
        </button>
      </div>
    </div>
  );
};

/* 5. Next-Gen Encrypted VoIP & Video Call Modal (Speaker Focus, Screen Share, Live Filters) */
type VideoColorFilter = 'none' | 'nordic' | 'sunset' | 'noir' | 'teal-orange';

const VIDEO_COLOR_FILTERS: {
  id: VideoColorFilter;
  label: string;
  cssFilter: string;
  swatch: string;
}[] = [
  { id: 'none', label: 'Original', cssFilter: '', swatch: 'from-slate-400 to-slate-600' },
  {
    id: 'nordic',
    label: 'Frio Nórdico',
    cssFilter: 'saturate(0.85) contrast(1.08) hue-rotate(8deg) brightness(1.04)',
    swatch: 'from-sky-400 to-indigo-600',
  },
  {
    id: 'sunset',
    label: 'Pôr do Sol Quente',
    cssFilter: 'sepia(0.24) saturate(1.28) contrast(1.06) brightness(1.04)',
    swatch: 'from-amber-400 to-rose-500',
  },
  {
    id: 'noir',
    label: 'Noir Contraste',
    cssFilter: 'grayscale(1) contrast(1.32) brightness(1.02)',
    swatch: 'from-zinc-200 to-zinc-800',
  },
  {
    id: 'teal-orange',
    label: 'Teal & Orange',
    cssFilter: 'contrast(1.16) saturate(1.32) hue-rotate(-8deg)',
    swatch: 'from-cyan-400 to-orange-500',
  },
];

interface CallModalProps {
  isOpen: boolean;
  contact: ChatContact;
  userAvatar?: string;
  userName?: string;
  callType: 'audio' | 'video';
  duration: number;
  onToggleType: () => void;
  onEndCall: () => void;
  onToast?: (msg: string, tone?: 'success' | 'info' | 'warning') => void;
}

export const CallModal: React.FC<CallModalProps> = ({
  isOpen,
  contact,
  userAvatar = '/src/assets/images/avatar_user_1797272051578.jpg',
  userName = 'Você',
  callType,
  duration,
  onToggleType,
  onEndCall,
  onToast,
}) => {
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(true);
  const [showEffectsBar, setShowEffectsBar] = useState(false);
  const [portraitBlur, setPortraitBlur] = useState(false);
  const [studioLight, setStudioLight] = useState(false);
  const [colorFilter, setColorFilter] = useState<VideoColorFilter>('none');
  const [focusedSpeakerId, setFocusedSpeakerId] = useState<string>(contact.id);

  // Live Camera & Screen Sharing streams
  const [hasCameraStream, setHasCameraStream] = useState(false);
  const [isSharingScreen, setIsSharingScreen] = useState(false);
  const [isSimulatedScreen, setIsSimulatedScreen] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const screenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    setFocusedSpeakerId(contact.id);
  }, [contact.id, isOpen]);

  // Attempt live camera preview when in video mode
  useEffect(() => {
    if (!isOpen || callType !== 'video') {
      if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach((t) => t.stop());
        cameraStreamRef.current = null;
      }
      setHasCameraStream(false);
      return;
    }

    let cancelled = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 } }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        cameraStreamRef.current = stream;
        setHasCameraStream(true);
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      })
      .catch(() => {
        setHasCameraStream(false);
      });

    return () => {
      cancelled = true;
      if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach((t) => t.stop());
        cameraStreamRef.current = null;
      }
      setHasCameraStream(false);
    };
  }, [isOpen, callType]);

  // Clean up screen share on close
  useEffect(() => {
    if (!isOpen && isSharingScreen) {
      stopScreenShare();
    }
  }, [isOpen]);

  // Simulated presentation canvas stream when getDisplayMedia is unavailable/headless
  useEffect(() => {
    if (!isSharingScreen || !isSimulatedScreen) return;
    const canvas = screenCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frame = 0;
    let raf = 0;
    const render = () => {
      frame += 1;
      const w = canvas.width;
      const h = canvas.height;
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#0A0F1D');
      grad.addColorStop(0.55, '#1E3A8A');
      grad.addColorStop(1, '#0F172A');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle architectural grid & live telemetry preview window
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Animated waveform / presentation bars
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(48, 44, w - 96, h - 88);
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.35)';
      ctx.strokeRect(48, 44, w - 96, h - 88);

      ctx.fillStyle = '#38BDF8';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('Apresentação Compartilhada · Canal E2EE', 76, 86);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '12px monospace';
      ctx.fillText('SRTP Screen Stream · Latência 11ms · AES-256-GCM', 76, 112);

      for (let i = 0; i < 14; i++) {
        const barH = 30 + Math.abs(Math.sin(frame * 0.05 + i * 0.6)) * 110;
        const barGrad = ctx.createLinearGradient(0, 290 - barH, 0, 290);
        barGrad.addColorStop(0, '#06B6D4');
        barGrad.addColorStop(1, '#2563EB');
        ctx.fillStyle = barGrad;
        ctx.fillRect(84 + i * 34, 290 - barH, 20, barH);
      }

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [isSharingScreen, isSimulatedScreen]);

  const stopScreenShare = () => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    setIsSharingScreen(false);
    setIsSimulatedScreen(false);
  };

  const toggleScreenShare = async () => {
    if (isSharingScreen) {
      stopScreenShare();
      onToast?.('Compartilhamento de tela encerrado.', 'info');
      return;
    }

    try {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        throw new Error('DisplayMedia unsupported');
      }
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      screenStreamRef.current = stream;
      setIsSimulatedScreen(false);
      setIsSharingScreen(true);
      if (screenVideoRef.current) {
        screenVideoRef.current.srcObject = stream;
      }
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        stopScreenShare();
      });
      onToast?.('Tela compartilhada em tempo real (SRTP).', 'success');
    } catch {
      // Headless / sandbox fallback with live HTML5 Canvas stream
      setIsSimulatedScreen(true);
      setIsSharingScreen(true);
      onToast?.('Prévia de tela compartilhada ativada.', 'info');
    }
  };

  if (!isOpen) return null;

  const activeFilterObj =
    VIDEO_COLOR_FILTERS.find((f) => f.id === colorFilter) || VIDEO_COLOR_FILTERS[0];

  const studioCss = studioLight ? 'brightness(1.18) contrast(1.07)' : '';
  const combinedFilterStyle = [activeFilterObj.cssFilter, studioCss].filter(Boolean).join(' ') || 'none';

  const groupParticipants =
    contact.isGroup && contact.members && contact.members.length > 0
      ? contact.members.filter((m) => m.id !== 'me')
      : [
          {
            id: contact.id,
            name: contact.name,
            handle: contact.handle,
            avatar: contact.avatar,
            role: 'admin' as const,
          },
        ];

  const focusedParticipant =
    groupParticipants.find((p) => p.id === focusedSpeakerId) || groupParticipants[0];

  return (
    <div
      className="fixed inset-0 z-50 aurora-ambient-bg backdrop-blur-2xl flex flex-col justify-between p-4 sm:p-6 text-white animate-pop-in overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`Chamada com ${contact.name}`}
    >
      {/* Top Status Bar */}
      <div className="flex items-center justify-between gap-3 shrink-0">
        <div className="inline-flex items-center gap-2 text-xs font-mono text-cyan-300 bg-blue-500/15 border border-blue-400/25 px-3.5 py-1.5 rounded-full backdrop-blur-md">
          <Lock className="w-3.5 h-3.5" strokeWidth={1.75} />
          <span>SRTP · Criptografia Ponta a Ponta</span>
        </div>

        <div className="flex items-center gap-2">
          {callType === 'video' && (
            <button
              type="button"
              onClick={() => setShowEffectsBar((v) => !v)}
              aria-label="Filtros e efeitos de vídeo"
              aria-expanded={showEffectsBar}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 border backdrop-blur-md transition-all ${
                showEffectsBar || portraitBlur || studioLight || colorFilter !== 'none'
                  ? 'aurora-btn border-cyan-400/40 text-white'
                  : 'bg-white/10 border-white/15 text-slate-200 hover:bg-white/20'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Efeitos</span>
            </button>
          )}
          <span className="text-xs font-mono text-slate-300 bg-white/10 px-3 py-1.5 rounded-full tabular-nums">
            {duration < 2 ? 'Chamando...' : formatDuration(duration)}
          </span>
        </div>
      </div>

      {/* Main Responsive Stage (1:1, Group Speaker Focus, or Live Screen Share) */}
      <div className="flex-1 min-h-0 my-4 flex flex-col lg:flex-row gap-4 items-center justify-center">
        {/* Main Speaker / Shared Screen View */}
        <div className="relative w-full h-full max-w-4xl max-h-[64vh] rounded-3xl overflow-hidden bg-[#0F172A]/85 border border-blue-400/20 shadow-[0_24px_64px_-12px_rgba(2,6,23,0.8)] flex flex-col items-center justify-center p-6">
          {isSharingScreen ? (
            <div className="relative w-full h-full flex items-center justify-center">
              {isSimulatedScreen ? (
                <canvas
                  ref={screenCanvasRef}
                  width={680}
                  height={380}
                  className="w-full h-full object-contain rounded-2xl"
                />
              ) : (
                <video
                  ref={screenVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-contain rounded-2xl"
                />
              )}
              <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-blue-600/85 backdrop-blur-md text-[11px] font-semibold flex items-center gap-1.5">
                <Monitor className="w-3.5 h-3.5" /> Compartilhando tela
              </span>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center">
              <div className="relative mb-5 flex items-center justify-center">
                <span
                  className="absolute inset-0 -m-3 rounded-full bg-cyan-400/20 animate-ping"
                  style={{ animationDuration: '2.4s' }}
                  aria-hidden="true"
                />
                <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-full p-1 bg-gradient-to-tr from-blue-600 via-cyan-400 to-blue-400 shadow-[0_20px_50px_-10px_rgba(6,182,212,0.5)]">
                  <img
                    src={focusedParticipant.avatar}
                    alt={focusedParticipant.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full rounded-full object-cover border-4 border-[#0A0F1D]"
                  />
                </div>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                {focusedParticipant.name}
              </h2>
              <p className="text-xs sm:text-sm font-mono text-slate-400 mt-1">
                {callType === 'video' ? 'Vídeo HD E2EE' : 'Áudio Cristalino E2EE'} ·{' '}
                {contact.isGroup ? `${contact.name} · Foco ativo` : contact.handle}
              </p>
            </div>
          )}

          {/* Local Camera Self-View PiP with Real Video Filters & Bokeh */}
          {callType === 'video' && (
            <div
              data-testid="call-local-pip"
              className={`absolute bottom-3 right-3 w-32 sm:w-44 aspect-[4/3] rounded-2xl overflow-hidden border border-blue-400/35 shadow-2xl bg-[#0A0F1D] transition-all ${
                studioLight ? 'ring-2 ring-amber-300/60 shadow-[0_0_25px_rgba(253,224,71,0.28)]' : ''
              }`}
            >
              {portraitBlur && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 z-10 pointer-events-none"
                  style={{
                    backdropFilter: 'blur(7px)',
                    WebkitBackdropFilter: 'blur(7px)',
                    maskImage:
                      'radial-gradient(circle at 50% 45%, transparent 34%, black 74%)',
                    WebkitMaskImage:
                      'radial-gradient(circle at 50% 45%, transparent 34%, black 74%)',
                  }}
                />
              )}

              {hasCameraStream ? (
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{ filter: combinedFilterStyle }}
                  className="w-full h-full object-cover scale-x-[-1]"
                />
              ) : (
                <img
                  src={userAvatar}
                  alt={userName}
                  referrerPolicy="no-referrer"
                  style={{ filter: combinedFilterStyle }}
                  className="w-full h-full object-cover"
                />
              )}

              <div className="absolute bottom-1.5 left-2 right-2 z-20 flex items-center justify-between text-[10px] font-medium text-white/95 drop-shadow">
                <span className="truncate">{userName}</span>
                {(portraitBlur || studioLight || colorFilter !== 'none') && (
                  <span className="px-1.5 py-0.5 rounded-full bg-blue-600/80 text-[9px] font-mono">
                    FX
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Group Participants Strip (Click to switch Speaker Focus) */}
        {groupParticipants.length > 1 && (
          <div
            aria-label="Participantes da chamada em grupo"
            className="flex lg:flex-col gap-2.5 overflow-x-auto lg:overflow-y-auto no-scrollbar shrink-0 max-w-full lg:w-48"
          >
            {groupParticipants.map((member) => {
              const isFocused = member.id === focusedParticipant.id;
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => setFocusedSpeakerId(member.id)}
                  className={`flex items-center gap-2.5 p-2.5 rounded-2xl border backdrop-blur-md transition-all text-left shrink-0 ${
                    isFocused
                      ? 'bg-blue-600/25 border-cyan-400/50 shadow-lg'
                      : 'bg-[#0F172A]/75 border-blue-400/15 hover:bg-[#1E293B]/80'
                  }`}
                >
                  <img
                    src={member.avatar}
                    alt={member.name}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-full object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{member.name}</p>
                    <p className="text-[10px] text-cyan-300 font-mono">
                      {isFocused ? 'Em foco' : 'Tocar p/ focar'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Non-Intrusive Live Video Filters & Effects Tray */}
      {callType === 'video' && showEffectsBar && (
        <div
          role="region"
          aria-label="Painel de filtros de vídeo"
          className="mx-auto mb-3 w-full max-w-2xl p-3 rounded-2xl bg-[#0F172A]/90 backdrop-blur-xl border border-blue-400/25 shadow-2xl animate-pop-in space-y-2.5"
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPortraitBlur((v) => !v)}
              aria-pressed={portraitBlur}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                portraitBlur
                  ? 'aurora-btn text-white'
                  : 'bg-white/10 hover:bg-white/15 text-slate-200'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Desfoque de Retrato (Bokeh)
            </button>

            <button
              type="button"
              onClick={() => setStudioLight((v) => !v)}
              aria-pressed={studioLight}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                studioLight
                  ? 'aurora-btn text-white'
                  : 'bg-white/10 hover:bg-white/15 text-slate-200'
              }`}
            >
              <SunMedium className="w-3.5 h-3.5" />
              Luz de Estúdio
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {VIDEO_COLOR_FILTERS.map((preset) => {
              const active = colorFilter === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setColorFilter(preset.id)}
                  className={`shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                    active
                      ? 'border-cyan-400 bg-blue-600/30 text-white'
                      : 'border-white/10 bg-white/5 hover:bg-white/10 text-slate-300'
                  }`}
                >
                  <span className={`w-3.5 h-3.5 rounded-full bg-gradient-to-tr ${preset.swatch}`} />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom Call Controls */}
      <div className="flex items-center justify-center gap-3 sm:gap-5 mb-2 shrink-0">
        <button
          type="button"
          onClick={() => setIsMuted(!isMuted)}
          aria-label={isMuted ? 'Ativar microfone' : 'Silenciar microfone'}
          className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center transition-all active:scale-95 ${
            isMuted ? 'bg-white text-slate-900' : 'bg-white/10 hover:bg-white/20 text-white'
          }`}
        >
          {isMuted ? (
            <MicOff className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.75} />
          ) : (
            <Mic className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.75} />
          )}
        </button>

        <button
          type="button"
          onClick={toggleScreenShare}
          aria-label={isSharingScreen ? 'Parar compartilhamento de tela' : 'Compartilhar tela'}
          className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center transition-all active:scale-95 ${
            isSharingScreen
              ? 'aurora-btn text-white'
              : 'bg-white/10 hover:bg-white/20 text-white'
          }`}
        >
          {isSharingScreen ? (
            <MonitorOff className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.75} />
          ) : (
            <Monitor className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.75} />
          )}
        </button>

        <button
          type="button"
          onClick={onEndCall}
          aria-label="Encerrar chamada"
          className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-red-600 hover:bg-red-700 flex items-center justify-center text-white shadow-xl shadow-red-600/35 transition-transform active:scale-95"
        >
          <PhoneOff className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          onClick={onToggleType}
          aria-label="Alternar vídeo"
          className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center transition-all active:scale-95 ${
            callType === 'video' ? 'aurora-btn text-white' : 'bg-white/10 hover:bg-white/20 text-white'
          }`}
        >
          {callType === 'video' ? (
            <Video className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.75} />
          ) : (
            <Phone className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.75} />
          )}
        </button>

        <button
          type="button"
          onClick={() => setIsSpeaker(!isSpeaker)}
          aria-label="Alternar viva-voz"
          className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center transition-all active:scale-95 ${
            isSpeaker ? 'bg-blue-500/25 text-cyan-300 border border-cyan-400/30' : 'bg-white/10 hover:bg-white/20 text-white'
          }`}
        >
          <Volume2 className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
};

/* 6. Interactive Fullscreen Image Lightbox (Zoom, Pan, Swipe Down, Gallery Nav, Save/Share) */
interface ImageLightboxProps {
  imageUrl: string | null;
  gallery?: string[];
  initialIndex?: number;
  onClose: () => void;
  onShareImage?: (url: string) => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  imageUrl,
  gallery,
  initialIndex = 0,
  onClose,
  onShareImage,
}) => {
  const images = gallery && gallery.length > 0 ? gallery : imageUrl ? [imageUrl] : [];
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [swipeY, setSwipeY] = useState(0);

  useEffect(() => {
    setCurrentIndex(initialIndex);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSwipeY(0);
  }, [imageUrl, initialIndex]);

  useEffect(() => {
    if (!imageUrl) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && images.length > 1) {
        setCurrentIndex((i) => Math.min(images.length - 1, i + 1));
        setZoom(1);
        setPan({ x: 0, y: 0 });
      }
      if (e.key === 'ArrowLeft' && images.length > 1) {
        setCurrentIndex((i) => Math.max(0, i - 1));
        setZoom(1);
        setPan({ x: 0, y: 0 });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [imageUrl, images.length, onClose]);

  if (!imageUrl || images.length === 0) return null;

  const activeUrl = images[currentIndex] || imageUrl;

  const adjustZoom = (next: number) => {
    const clamped = Math.min(3, Math.max(1, Number(next.toFixed(2))));
    setZoom(clamped);
    if (clamped === 1) setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragStart) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    if (zoom > 1) {
      setPan((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
      setDragStart({ x: e.clientX, y: e.clientY });
    } else if (dy > 0) {
      setSwipeY(dy);
    }
  };

  const handlePointerUp = () => {
    if (zoom === 1 && swipeY > 110) {
      onClose();
    } else {
      setSwipeY(0);
    }
    setDragStart(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050814]/92 backdrop-blur-2xl flex flex-col justify-between p-4 animate-pop-in select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Visualizar imagem"
      onClick={onClose}
    >
      {/* Top Action Bar */}
      <div
        className="flex items-center justify-between gap-2 z-20"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 text-xs text-slate-300 font-mono bg-white/10 px-3 py-1.5 rounded-full">
          <span>{images.length > 1 ? `${currentIndex + 1} / ${images.length}` : 'E2EE Media'}</span>
          <span>·</span>
          <span>{Math.round(zoom * 100)}%</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => adjustZoom(zoom - 0.5)}
            aria-label="Reduzir zoom"
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(zoom + 0.5)}
            aria-label="Ampliar zoom"
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <a
            href={activeUrl}
            download={`cipherguardian-imagem-${currentIndex + 1}.jpg`}
            aria-label="Salvar imagem"
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            <Download className="w-4 h-4" />
          </a>
          {onShareImage && (
            <button
              type="button"
              onClick={() => {
                onShareImage(activeUrl);
                onClose();
              }}
              aria-label="Compartilhar imagem no Direct"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
            >
              <Forward className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar imagem"
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Interactive Zoomable & Swipeable Canvas */}
      <div
        className="flex-1 flex items-center justify-center relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onWheel={(e) => {
          e.preventDefault();
          adjustZoom(zoom + (e.deltaY < 0 ? 0.25 : -0.25));
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {images.length > 1 && currentIndex > 0 && (
          <button
            type="button"
            onClick={() => {
              setCurrentIndex((i) => Math.max(0, i - 1));
              adjustZoom(1);
            }}
            aria-label="Imagem anterior"
            className="absolute left-2 sm:left-4 z-20 w-11 h-11 rounded-full bg-black/55 hover:bg-black/75 text-white flex items-center justify-center backdrop-blur-md"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <img
          src={activeUrl}
          alt="Visualização ampliada"
          referrerPolicy="no-referrer"
          draggable={false}
          onDoubleClick={() => adjustZoom(zoom > 1 ? 1 : 2)}
          style={{
            transform: `translate(${pan.x}px, ${pan.y + swipeY}px) scale(${zoom})`,
          }}
          className="max-h-[78vh] max-w-full rounded-3xl object-contain shadow-[0_24px_64px_-12px_rgba(0,0,0,0.75)] transition-transform duration-100 cursor-grab active:cursor-grabbing"
        />

        {images.length > 1 && currentIndex < images.length - 1 && (
          <button
            type="button"
            onClick={() => {
              setCurrentIndex((i) => Math.min(images.length - 1, i + 1));
              adjustZoom(1);
            }}
            aria-label="Próxima imagem"
            className="absolute right-2 sm:right-4 z-20 w-11 h-11 rounded-full bg-black/55 hover:bg-black/75 text-white flex items-center justify-center backdrop-blur-md"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Bottom Zoom Slider & Hint */}
      <div
        className="flex items-center justify-center gap-3 z-20 pb-1"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          type="range"
          min={1}
          max={3}
          step={0.1}
          value={zoom}
          onChange={(e) => adjustZoom(Number(e.target.value))}
          aria-label="Controle de zoom da imagem"
          className="w-44 accent-cyan-400"
        />
        <span className="text-[11px] text-slate-400 hidden sm:inline">
          Duplo clique ou arraste para baixo para fechar
        </span>
      </div>
    </div>
  );
};
