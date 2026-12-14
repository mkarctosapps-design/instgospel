import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  Camera,
  Check,
  CheckCircle2,
  Database,
  Download,
  Loader2,
  LogOut,
  RefreshCw,
  Shield,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type { NotificationPreferences, UserAccount } from '../types/chat';
import {
  isDeleteConfirmationInputReady,
  normalizeHandle,
  validateHandle,
} from '../utils/account';

type SettingsSection = 'profile' | 'notifications' | 'security' | 'privacy';

interface AccountSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserAccount;
  authToken: string;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  privacyBlur: boolean;
  onTogglePrivacyBlur: () => void;
  autoTranscribe: boolean;
  onToggleAutoTranscribe: () => void;
  disappearingTime: number;
  onChangeDisappearingTime: (sec: number) => void;
  onRotateKeys: () => void;
  onUpdateUser: (updated: UserAccount) => void;
  onLogout: () => void;
  onAccountDeleted: () => void;
  onExportLocalData: () => void;
  onToast: (message: string, tone?: 'success' | 'info' | 'warning') => void;
}

export const AccountSettingsModal: React.FC<AccountSettingsModalProps> = ({
  isOpen,
  onClose,
  user,
  authToken,
  isDarkMode,
  onToggleTheme,
  privacyBlur,
  onTogglePrivacyBlur,
  autoTranscribe,
  onToggleAutoTranscribe,
  disappearingTime,
  onChangeDisappearingTime,
  onRotateKeys,
  onUpdateUser,
  onLogout,
  onAccountDeleted,
  onExportLocalData,
  onToast,
}) => {
  const [activeSection, setActiveSection] = useState<SettingsSection>('profile');

  // Profile form state
  const [fullName, setFullName] = useState(user.fullName);
  const [handle, setHandle] = useState(user.handle);
  const [bio, setBio] = useState(user.bio);
  const [avatar, setAvatar] = useState(user.avatar);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [handleAvailability, setHandleAvailability] = useState<'same' | 'checking' | 'available' | 'taken'>('same');
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Notification toggles
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(user.notifications);

  // 2-Step Account Deletion modal state
  const [deleteStep, setDeleteStep] = useState<0 | 1 | 2>(0);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFullName(user.fullName);
      setHandle(user.handle);
      setBio(user.bio);
      setAvatar(user.avatar);
      setNotifPrefs(user.notifications);
      setProfileError('');
      setDeleteStep(0);
      setDeleteConfirmInput('');
      setDeleteError('');
    }
  }, [isOpen, user]);

  // Check handle uniqueness when changed in profile
  useEffect(() => {
    if (!isOpen) return;
    const normalized = normalizeHandle(handle);
    if (normalized === user.handle) {
      setHandleAvailability('same');
      return;
    }
    const check = validateHandle(normalized);
    if (!check.valid) {
      setHandleAvailability('taken');
      return;
    }

    setHandleAvailability('checking');
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/auth/check-handle?handle=${encodeURIComponent(normalized)}`,
          {
            headers: { Authorization: `Bearer ${authToken}` },
            signal: controller.signal,
          }
        );
        const data = await res.json();
        setHandleAvailability(data.available ? 'available' : 'taken');
      } catch {
        setHandleAvailability('same');
      }
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [handle, user.handle, authToken, isOpen]);

  if (!isOpen) return null;

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setAvatar(reader.result as string);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');

    if (fullName.trim().length < 2) {
      setProfileError('Informe um nome com pelo menos 2 caracteres.');
      return;
    }
    const handleCheck = validateHandle(handle);
    if (!handleCheck.valid) {
      setProfileError(handleCheck.error || 'Nome de usuário inválido.');
      return;
    }
    if (handleAvailability === 'taken') {
      setProfileError('Este @usuário já está em uso.');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          handle: handleCheck.normalized,
          bio: bio.trim(),
          avatar,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileError(data.error || 'Falha ao salvar perfil.');
        return;
      }
      onUpdateUser(data.user);
      onToast('Perfil atualizado com sucesso.', 'success');
    } catch {
      setProfileError('Erro de conexão ao salvar alterações.');
    } finally {
      setSavingProfile(false);
    }
  };

  const toggleNotification = async (key: keyof NotificationPreferences) => {
    const nextPrefs = { ...notifPrefs, [key]: !notifPrefs[key] };
    setNotifPrefs(nextPrefs);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ notifications: nextPrefs }),
      });
      if (res.ok) {
        const data = await res.json();
        onUpdateUser(data.user);
      }
    } catch {
      // keep optimistic UI state
    }
  };

  const handleConfirmDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError('');
    if (!isDeleteConfirmationInputReady(deleteConfirmInput)) {
      setDeleteError('Digite sua senha atual ou a palavra EXCLUIR para continuar.');
      return;
    }

    setDeletingAccount(true);
    try {
      const res = await fetch('/api/auth/account', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ confirmation: deleteConfirmInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDeleteError(data.error || 'Confirmação inválida.');
        return;
      }
      setDeleteStep(0);
      onClose();
      onAccountDeleted();
    } catch {
      setDeleteError('Erro de rede ao tentar excluir a conta.');
    } finally {
      setDeletingAccount(false);
    }
  };

  const sections: { id: SettingsSection; label: string; icon: React.ReactNode }[] = [
    { id: 'profile', label: 'Perfil', icon: <User className="w-4 h-4" strokeWidth={1.75} /> },
    { id: 'notifications', label: 'Notificações', icon: <Bell className="w-4 h-4" strokeWidth={1.75} /> },
    { id: 'security', label: 'Segurança', icon: <Shield className="w-4 h-4" strokeWidth={1.75} /> },
    { id: 'privacy', label: 'Dados e Privacidade', icon: <Database className="w-4 h-4" strokeWidth={1.75} /> },
  ];

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-black/5 dark:border-blue-400/15 w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl shadow-[0_24px_64px_-12px_rgba(2,6,23,0.65)] animate-sheet-up max-h-[90dvh] flex flex-col overflow-hidden"
        >
          <div className="w-10 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto mt-3 sm:hidden shrink-0" />

          {/* Modal Header */}
          <div className="px-6 py-4 border-b border-black/5 dark:border-white/10 flex items-center justify-between shrink-0">
            <div>
              <h3 id="settings-modal-title" className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                Configurações e Privacidade
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {user.handle} · {user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar configurações"
              className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors"
            >
              <X className="w-5 h-5" strokeWidth={1.75} />
            </button>
          </div>

          {/* Body: Responsive Section Navigation + Content */}
          <div className="flex-1 flex flex-col sm:flex-row min-h-0 overflow-hidden">
            {/* Section Tabs */}
            <nav
              aria-label="Seções de configuração"
              className="sm:w-52 border-b sm:border-b-0 sm:border-r border-black/5 dark:border-white/10 p-3 flex sm:flex-col gap-1.5 overflow-x-auto no-scrollbar shrink-0"
            >
              {sections.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    activeSection === sec.id
                      ? 'bg-blue-600/12 text-blue-600 dark:text-blue-400'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.05]'
                  }`}
                >
                  {sec.icon}
                  <span>{sec.label}</span>
                </button>
              ))}
            </nav>

            {/* Section Content */}
            <div className="flex-1 overflow-y-auto no-scrollbar p-5 sm:p-6 space-y-5">
              {activeSection === 'profile' && (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="relative w-16 h-16 rounded-full overflow-hidden ring-2 ring-black/5 dark:ring-white/10 shrink-0">
                      <img
                        src={avatar}
                        alt={fullName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => avatarInputRef.current?.click()}
                        className="px-3.5 py-2 rounded-full bg-zinc-100 dark:bg-white/[0.08] hover:bg-zinc-200 dark:hover:bg-white/15 text-xs font-semibold text-zinc-800 dark:text-zinc-100 inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Camera className="w-3.5 h-3.5" /> Trocar foto
                      </button>
                      <button
                        type="button"
                        onClick={() => setAvatar('/src/assets/images/avatar_user_1797272051578.jpg')}
                        className="px-3 py-2 rounded-full text-xs font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                      >
                        Restaurar padrão
                      </button>
                    </div>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                  </div>

                  <div>
                    <label htmlFor="settings-fullname" className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                      Nome completo
                    </label>
                    <input
                      id="settings-fullname"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#09090B] border border-black/10 dark:border-white/10 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label htmlFor="settings-handle" className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                      Nome de usuário
                    </label>
                    <div className="relative">
                      <input
                        id="settings-handle"
                        type="text"
                        value={handle}
                        onChange={(e) =>
                          setHandle(e.target.value.toLowerCase().replace(/\s+/g, ''))
                        }
                        className="w-full pl-4 pr-10 py-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#09090B] border border-black/10 dark:border-white/10 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-blue-500"
                      />
                      <span className="absolute right-3.5 top-1/2 -translate-y-1/2">
                        {handleAvailability === 'checking' && (
                          <Loader2 className="w-4 h-4 text-zinc-400 animate-spin" />
                        )}
                        {handleAvailability === 'available' && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        )}
                        {handleAvailability === 'taken' && (
                          <AlertCircle className="w-4 h-4 text-rose-500" />
                        )}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="settings-bio" className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                      Biografia
                    </label>
                    <textarea
                      id="settings-bio"
                      rows={3}
                      maxLength={220}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#09090B] border border-black/10 dark:border-white/10 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-blue-500 resize-none"
                    />
                  </div>

                  {profileError && (
                    <p className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      {profileError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="w-full py-3 rounded-2xl aurora-btn disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                  >
                    {savingProfile ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4" />
                    )}
                    Salvar alterações do perfil
                  </button>
                </form>
              )}

              {activeSection === 'notifications' && (
                <div className="space-y-3">
                  {(
                    [
                      {
                        key: 'directMessages',
                        title: 'Mensagens Diretas',
                        desc: 'Alertas discretos para novas mensagens cifradas',
                      },
                      {
                        key: 'voiceNotes',
                        title: 'Notas de Voz',
                        desc: 'Notificar quando um áudio E2EE for recebido',
                      },
                      {
                        key: 'socialActivity',
                        title: 'Atividade Social',
                        desc: 'Curtidas, comentários e menções no feed',
                      },
                      {
                        key: 'lockScreenPreview',
                        title: 'Prévia na Tela Bloqueada',
                        desc: 'Oculte o conteúdo mantendo apenas o remetente quando desligado',
                      },
                    ] as const
                  ).map((item) => {
                    const checked = notifPrefs[item.key];
                    return (
                      <div
                        key={item.key}
                        className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#09090B]/70 border border-black/5 dark:border-white/10"
                      >
                        <div>
                          <p className="font-semibold text-xs text-zinc-900 dark:text-zinc-100">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                            {item.desc}
                          </p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={checked}
                          aria-label={item.title}
                          onClick={() => toggleNotification(item.key)}
                          className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                            checked ? 'bg-blue-600' : 'bg-zinc-300 dark:bg-zinc-700'
                          }`}
                        >
                          <span
                            className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                              checked ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {activeSection === 'security' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#09090B]/70 border border-black/5 dark:border-white/10">
                    <div>
                      <p className="font-semibold text-xs text-zinc-900 dark:text-zinc-100">
                        Modo Escuro OLED
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Contraste refinado para conforto visual
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isDarkMode}
                      aria-label="Alternar tema escuro"
                      onClick={onToggleTheme}
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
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

                  <div className="flex items-center justify-between p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#09090B]/70 border border-black/5 dark:border-white/10">
                    <div>
                      <p className="font-semibold text-xs text-zinc-900 dark:text-zinc-100">
                        Escudo Anti-Captura
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Oculta mensagens quando a aba perde foco
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={privacyBlur}
                      aria-label="Alternar escudo anti-captura"
                      onClick={onTogglePrivacyBlur}
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                        privacyBlur ? 'bg-blue-600' : 'bg-zinc-300 dark:bg-zinc-700'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                          privacyBlur ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#09090B]/70 border border-black/5 dark:border-white/10">
                    <div>
                      <p className="font-semibold text-xs text-zinc-900 dark:text-zinc-100">
                        Transcrição Segura de Voz
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Converte áudios recebidos em texto legível
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={autoTranscribe}
                      aria-label="Alternar transcrição de voz"
                      onClick={onToggleAutoTranscribe}
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                        autoTranscribe ? 'bg-blue-600' : 'bg-zinc-300 dark:bg-zinc-700'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                          autoTranscribe ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#09090B]/70 border border-black/5 dark:border-white/10">
                    <label
                      htmlFor="default-timer"
                      className="font-semibold text-xs text-zinc-900 dark:text-zinc-100 block mb-2"
                    >
                      Autodestruição Padrão
                    </label>
                    <select
                      id="default-timer"
                      value={disappearingTime}
                      onChange={(e) => onChangeDisappearingTime(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#18181B] border border-black/10 dark:border-white/10 text-xs text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-blue-500"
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
                    className="w-full py-3 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" strokeWidth={1.75} /> Rotacionar Chaves AES-256
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onLogout();
                    }}
                    className="w-full py-3 rounded-2xl bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/10 text-zinc-700 dark:text-zinc-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={1.75} /> Encerrar sessão atual
                  </button>
                </div>
              )}

              {activeSection === 'privacy' && (
                <div className="space-y-5">
                  <div className="p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#09090B]/70 border border-black/5 dark:border-white/10 space-y-3">
                    <div>
                      <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                        Transparência e Portabilidade (LGPD)
                      </h4>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                        Baixe uma cópia estruturada dos metadados da sua conta e preferências de sessão sem expor chaves privadas.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onExportLocalData}
                      className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#18181B] border border-black/10 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold text-zinc-800 dark:text-zinc-100 inline-flex items-center gap-2 transition-colors"
                    >
                      <Download className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      Exportar meus dados (.json)
                    </button>
                  </div>

                  {/* Danger Zone */}
                  <div className="pt-4 border-t border-black/5 dark:border-white/10">
                    <div className="p-4 rounded-2xl bg-rose-500/[0.06] border border-rose-500/20 space-y-3">
                      <div className="flex items-start gap-3">
                        <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="text-xs font-bold text-rose-700 dark:text-rose-300">
                            Zona de Perigo
                          </h4>
                          <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                            Ao apagar sua conta, todas as conversas, notas de voz, mídias, chaves de sessão e dados salvos são removidos de forma irreversível.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteStep(1);
                          setDeleteConfirmInput('');
                          setDeleteError('');
                        }}
                        className="w-full py-2.5 px-4 rounded-xl bg-rose-600/12 hover:bg-rose-600/20 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                        Excluir conta permanentemente
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2-Step Account Deletion Confirmation Modal */}
      {deleteStep > 0 && (
        <div
          className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
          onClick={() => !deletingAccount && setDeleteStep(0)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#0F172A] border border-black/5 dark:border-blue-400/20 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl animate-sheet-up space-y-5"
          >
            <div className="w-10 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-500/12 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <div>
                  <h4 id="delete-account-title" className="text-sm font-bold text-zinc-900 dark:text-white">
                    {deleteStep === 1
                      ? 'Excluir conta permanentemente?'
                      : 'Confirmação final de segurança'}
                  </h4>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Etapa {deleteStep} de 2
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setDeleteStep(0)}
                aria-label="Cancelar exclusão de conta"
                className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {deleteStep === 1 ? (
              <div className="space-y-4">
                <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  Esta ação é definitiva e não pode ser desfeita. Todas as suas conversas, mídias enviadas, notas de voz, chaves AES-256 e dados da conta{' '}
                  <strong className="font-semibold text-zinc-900 dark:text-white">{user.handle}</strong>{' '}
                  serão apagados permanentemente.
                </p>

                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setDeleteStep(0)}
                    className="flex-1 py-3 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-100 transition-colors"
                  >
                    Manter conta
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteStep(2)}
                    className="flex-1 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors"
                  >
                    Continuar
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmDeleteAccount} className="space-y-4">
                <div>
                  <label
                    htmlFor="confirm-delete-input"
                    className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2"
                  >
                    Digite sua senha atual ou escreva <strong className="font-mono text-rose-600 dark:text-rose-400">EXCLUIR</strong> para habilitar a remoção:
                  </label>
                  <input
                    id="confirm-delete-input"
                    type="text"
                    autoFocus
                    value={deleteConfirmInput}
                    onChange={(e) => {
                      setDeleteConfirmInput(e.target.value);
                      if (deleteError) setDeleteError('');
                    }}
                    placeholder="Senha atual ou EXCLUIR"
                    className="w-full px-4 py-3 rounded-xl bg-[#F8FAFC] dark:bg-[#09090B] border border-black/10 dark:border-white/10 focus:border-rose-500 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none"
                  />
                  {deleteError && (
                    <p className="mt-1.5 text-[11px] text-rose-600 dark:text-rose-400 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {deleteError}
                    </p>
                  )}
                </div>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    disabled={deletingAccount}
                    onClick={() => setDeleteStep(1)}
                    className="px-4 py-3 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-100 transition-colors"
                  >
                    Voltar
                  </button>
                  <button
                    type="submit"
                    disabled={
                      deletingAccount || !isDeleteConfirmationInputReady(deleteConfirmInput)
                    }
                    className="flex-1 bg-rose-600 hover:bg-rose-700 disabled:opacity-45 text-white rounded-xl py-3 font-medium text-xs flex items-center justify-center gap-2 transition-colors"
                  >
                    {deletingAccount && <Loader2 className="w-4 h-4 animate-spin" />}
                    Excluir conta definitivamente
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
};
