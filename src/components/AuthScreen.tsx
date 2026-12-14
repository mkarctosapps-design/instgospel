import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  Crop,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Moon,
  Shield,
  ShieldCheck,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import type { AuthMode, UserAccount } from '../types/chat';
import {
  evaluatePasswordStrength,
  normalizeHandle,
  validateEmail,
  validateHandle,
  validateSignupForm,
  type SignupValidationErrors,
} from '../utils/account';

interface AuthScreenProps {
  isDarkMode: boolean;
  onToggleTheme: () => void;
  onAuthenticated: (token: string, user: UserAccount, toastMessage?: string) => void;
  onToast: (message: string, tone?: 'success' | 'info' | 'warning') => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  isDarkMode,
  onToggleTheme,
  onAuthenticated,
  onToast,
}) => {
  const [mode, setMode] = useState<AuthMode>('signup');

  // Sign Up state
  const [fullName, setFullName] = useState('');
  const [handleInput, setHandleInput] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [errors, setErrors] = useState<SignupValidationErrors>({});

  // Avatar upload + circular crop state
  const [avatarPreview, setAvatarPreview] = useState<string>('');
  const [rawCropImage, setRawCropImage] = useState<string | null>(null);
  const [cropZoom, setCropZoom] = useState(1.15);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Real-time handle availability state
  const [handleStatus, setHandleStatus] = useState<{
    state: 'idle' | 'checking' | 'available' | 'taken' | 'invalid';
    message?: string;
  }>({ state: 'idle' });

  // Login state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Shared UI states
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [serverError, setServerError] = useState('');
  const [legalDoc, setLegalDoc] = useState<'terms' | 'privacy' | null>(null);

  const passwordStrength = evaluatePasswordStrength(password);

  // Debounced real-time @handle availability check
  useEffect(() => {
    if (mode !== 'signup') return;
    const trimmed = handleInput.trim();
    if (!trimmed || trimmed === '@') {
      setHandleStatus({ state: 'idle' });
      return;
    }

    const localCheck = validateHandle(trimmed);
    if (!localCheck.valid) {
      setHandleStatus({ state: 'invalid', message: localCheck.error });
      return;
    }

    setHandleStatus({ state: 'checking', message: 'Verificando disponibilidade...' });
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/auth/check-handle?handle=${encodeURIComponent(localCheck.normalized)}`,
          { signal: controller.signal }
        );
        const data = await res.json();
        if (data.available) {
          setHandleStatus({
            state: 'available',
            message: `${data.normalized} disponível`,
          });
        } else {
          setHandleStatus({
            state: 'taken',
            message: data.reason || 'Este @usuário não está disponível.',
          });
        }
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          setHandleStatus({ state: 'idle' });
        }
      }
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [handleInput, mode]);

  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onToast('Selecione uma imagem PNG, JPG ou WebP.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setRawCropImage(result);
      setCropZoom(1.15);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const applyAvatarCrop = () => {
    if (!rawCropImage) return;
    const img = new Image();
    img.onload = () => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const minSide = Math.min(img.width, img.height);
      const cropSide = minSide / cropZoom;
      const sx = (img.width - cropSide) / 2;
      const sy = (img.height - cropSide) / 2;

      ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, size, size);
      setAvatarPreview(canvas.toDataURL('image/jpeg', 0.88));
      setRawCropImage(null);
      onToast('Foto de perfil ajustada.', 'info');
    };
    img.src = rawCropImage;
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');

    const validation = validateSignupForm({
      fullName,
      handle: handleInput,
      email,
      password,
      acceptedTerms,
    });

    if (handleStatus.state === 'taken') {
      validation.handle = handleStatus.message || 'Este @usuário já está em uso.';
    }

    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          handle: normalizeHandle(handleInput),
          email: validateEmail(email).normalized,
          password,
          acceptedTerms,
          avatar: avatarPreview || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fields) {
          setErrors(data.fields);
        }
        setServerError(data.error || 'Não foi possível concluir o cadastro.');
        return;
      }

      onAuthenticated(data.token, data.user, `Bem-vindo(a), ${data.user.handle}!`);
    } catch {
      setServerError('Erro de conexão com o servidor. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setServerError('');

    if (!loginIdentifier.trim() || !loginPassword) {
      setLoginError('Preencha seu e-mail ou @usuário e sua senha.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: loginIdentifier.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || 'Não foi possível entrar.');
        return;
      }

      onAuthenticated(data.token, data.user, `Conectado como ${data.user.handle}`);
    } catch {
      setLoginError('Erro de conexão ao autenticar.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoEnter = async () => {
    setDemoLoading(true);
    setServerError('');
    try {
      const res = await fetch('/api/auth/demo', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || 'Falha ao iniciar modo demonstração.', 'warning');
        return;
      }
      onAuthenticated(data.token, data.user, 'Sessão E2EE iniciada no modo demonstração.');
    } catch {
      onToast('Erro de conexão ao iniciar demonstração.', 'warning');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div
      className={`${
        isDarkMode ? 'dark aurora-ambient-bg text-slate-50' : 'bg-[#F8FAFC] text-slate-900'
      } min-h-[100dvh] w-full flex flex-col relative overflow-x-hidden transition-colors duration-200`}
    >
      {/* Subtle Blue Aurora Ambient Mesh */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 -left-32 w-[540px] h-[540px] rounded-full bg-blue-600/15 dark:bg-blue-600/22 blur-3xl" />
        <div className="absolute -bottom-40 -right-24 w-[480px] h-[480px] rounded-full bg-cyan-500/10 dark:bg-cyan-500/16 blur-3xl" />
      </div>

      {/* Minimal Top Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl aurora-btn flex items-center justify-center text-white">
            <Shield className="w-4 h-4" strokeWidth={2} />
          </div>
          <span className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white whitespace-nowrap">
            CipherGuardian
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDarkMode ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
          className="w-10 h-10 rounded-full flex items-center justify-center bg-white/80 dark:bg-[#18181B]/80 backdrop-blur-md border border-black/5 dark:border-white/10 text-zinc-700 dark:text-zinc-200 hover:scale-105 transition-transform"
        >
          {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      {/* Main Split Content */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-3 sm:py-5 flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-16">
        {/* Desktop Editorial Left Column */}
        <section className="hidden lg:flex flex-1 flex-col max-w-lg space-y-7">
          <div className="space-y-4">
            <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
              Mensageria privada · Criptografia AES-256-GCM
            </p>
            <h1 className="text-4xl xl:text-[2.75rem] font-bold tracking-tight leading-[1.12] text-zinc-900 dark:text-zinc-50 text-balance">
              Conversas cifradas com fluidez de app nativo.
            </h1>
            <p className="text-[15px] text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-md">
              Mensagens diretas em tempo real, notas de voz com verificação de integridade e controle total sobre seus dados e identidade.
            </p>
          </div>

          {/* Clean Architectural Preview Card */}
          <div className="p-5 rounded-3xl bg-white/80 dark:bg-[#0F172A]/80 backdrop-blur-xl border border-black/5 dark:border-blue-400/15 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.12)] dark:shadow-[0_24px_64px_-16px_rgba(2,6,23,0.7)] space-y-4">
            <div className="flex items-center justify-between border-b border-black/5 dark:border-blue-400/15 pb-3.5">
              <div className="flex items-center gap-3">
                <img
                  src="/src/assets/images/avatar_sofia_1797272054030.jpg"
                  alt="Sofia"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-white flex items-center gap-1.5">
                    Sofia Crypt
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-slate-400">
                    Canal verificado · Chaves locais ativas
                  </p>
                </div>
              </div>
              <Lock className="w-4 h-4 text-cyan-400" />
            </div>

            <div className="space-y-2.5 text-[13px]">
              <div className="max-w-[82%] px-4 py-2.5 rounded-2xl rounded-bl-sm bg-zinc-100 dark:bg-[#1E293B] text-zinc-800 dark:text-slate-100">
                Auditoria do novo canal concluída. Áudio e anexos seguem cifrados no dispositivo.
              </div>
              <div className="ml-auto max-w-[78%] px-4 py-2.5 rounded-2xl rounded-br-sm aurora-btn text-white">
                Perfeito! Conta criada e chaves verificadas por aqui.
              </div>
            </div>
          </div>
        </section>

        {/* Auth Card (Sign Up / Login) */}
        <section className="w-full max-w-[440px] shrink-0">
          <div className="rounded-3xl bg-white/85 dark:bg-[#0F172A]/85 backdrop-blur-xl border border-black/5 dark:border-blue-400/15 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.16)] dark:shadow-[0_24px_64px_-16px_rgba(2,6,23,0.75)] p-5 sm:p-6">
            {/* Editorial Card Heading */}
            <div className="text-center mb-4">
              <h2 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-white">
                {mode === 'signup' ? 'Criar sua conta' : 'Bem-vindo de volta'}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-slate-400 mt-1">
                {mode === 'signup'
                  ? 'Identidade cifrada em segundos, sem rastreadores.'
                  : 'Conecte-se ao seu cofre de mensagens diretas.'}
              </p>
            </div>

            {/* Segmented Mode Switch */}
            <div
              role="tablist"
              aria-label="Alternar entre cadastro e login"
              className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-zinc-100 dark:bg-[#0A0F1D] border border-black/5 dark:border-blue-400/15 mb-4"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => {
                  setMode('signup');
                  setLoginError('');
                  setServerError('');
                }}
                className={`py-2 rounded-xl text-xs font-semibold transition-all ${
                  mode === 'signup'
                    ? 'bg-white dark:bg-[#1E293B] text-zinc-900 dark:text-white shadow-sm'
                    : 'text-zinc-500 dark:text-slate-400 hover:text-zinc-800 dark:hover:text-slate-200'
                }`}
              >
                Criar conta
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setErrors({});
                  setServerError('');
                }}
                className={`py-2 rounded-xl text-xs font-semibold transition-all ${
                  mode === 'login'
                    ? 'bg-white dark:bg-[#1E293B] text-zinc-900 dark:text-white shadow-sm'
                    : 'text-zinc-500 dark:text-slate-400 hover:text-zinc-800 dark:hover:text-slate-200'
                }`}
              >
                Conectar-se
              </button>
            </div>

            {mode === 'signup' ? (
              <form onSubmit={handleSignupSubmit} noValidate className="space-y-3">
                {/* Optional Profile Photo Upload + Circular Preview & Crop/Remove */}
                <div className="flex items-center gap-3.5 p-2.5 rounded-2xl bg-zinc-50/90 dark:bg-[#0A0F1D]/75 border border-black/5 dark:border-blue-400/15">
                  <div className="relative w-14 h-14 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden shrink-0 flex items-center justify-center ring-2 ring-black/5 dark:ring-white/10">
                    {avatarPreview ? (
                      <img
                        src={avatarPreview}
                        alt="Prévia do avatar"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Camera className="w-5 h-5 text-zinc-400" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">
                      Foto de perfil (opcional)
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                      Prévia circular com ajuste rápido
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-full bg-white dark:bg-[#18181B] border border-black/10 dark:border-white/10 text-[11px] font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                      >
                        {avatarPreview ? 'Alterar' : 'Enviar foto'}
                      </button>
                      {avatarPreview && (
                        <>
                          <button
                            type="button"
                            onClick={() => setRawCropImage(avatarPreview)}
                            aria-label="Recortar foto"
                            className="px-2.5 py-1.5 rounded-full bg-white dark:bg-[#18181B] border border-black/10 dark:border-white/10 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 inline-flex items-center gap-1 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                          >
                            <Crop className="w-3 h-3" /> Cortar
                          </button>
                          <button
                            type="button"
                            onClick={() => setAvatarPreview('')}
                            aria-label="Remover foto"
                            className="px-2.5 py-1.5 rounded-full text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" /> Remover
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleAvatarFile}
                    className="hidden"
                    aria-label="Selecionar foto de perfil"
                  />
                </div>

                {/* Full Name */}
                <div>
                  <label htmlFor="signup-fullname" className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1 pl-3">
                    Nome completo
                  </label>
                  <input
                    id="signup-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
                    }}
                    placeholder="Ex: Marina Costa"
                    autoComplete="name"
                    className={`w-full px-4 py-2.5 rounded-full bg-zinc-50 dark:bg-[#09090B] border text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none transition-colors ${
                      errors.fullName
                        ? 'border-rose-500 focus:border-rose-500'
                        : 'border-black/10 dark:border-white/10 focus:border-blue-500'
                    }`}
                  />
                  {errors.fullName && (
                    <p className="mt-1.5 pl-3 text-[11px] text-rose-600 dark:text-rose-400 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {errors.fullName}
                    </p>
                  )}
                </div>

                {/* @handle with Real-Time Availability */}
                <div>
                  <label htmlFor="signup-handle" className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1 pl-3">
                    Nome de usuário
                  </label>
                  <div className="relative">
                    <input
                      id="signup-handle"
                      type="text"
                      value={handleInput}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const nextVal = raw && !raw.startsWith('@') ? `@${raw}` : raw;
                        setHandleInput(nextVal.toLowerCase().replace(/\s+/g, ''));
                        if (errors.handle) setErrors((prev) => ({ ...prev, handle: undefined }));
                      }}
                      placeholder="@seu.usuario"
                      autoComplete="username"
                      className={`w-full pl-4 pr-10 py-2.5 rounded-full bg-zinc-50 dark:bg-[#09090B] border text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none transition-colors ${
                        errors.handle || handleStatus.state === 'taken'
                          ? 'border-rose-500 focus:border-rose-500'
                          : handleStatus.state === 'available'
                          ? 'border-emerald-500/70 focus:border-emerald-500'
                          : 'border-black/10 dark:border-white/10 focus:border-blue-500'
                      }`}
                    />
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center">
                      {handleStatus.state === 'checking' && (
                        <Loader2 className="w-4 h-4 text-zinc-400 animate-spin" />
                      )}
                      {handleStatus.state === 'available' && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      )}
                      {(handleStatus.state === 'taken' || handleStatus.state === 'invalid') && (
                        <AlertCircle className="w-4 h-4 text-rose-500" />
                      )}
                    </div>
                  </div>
                  {(errors.handle || (handleStatus.state !== 'idle' && handleStatus.message)) && (
                    <p
                      className={`mt-1.5 pl-3 text-[11px] flex items-center gap-1 ${
                        errors.handle || handleStatus.state === 'taken' || handleStatus.state === 'invalid'
                          ? 'text-rose-600 dark:text-rose-400'
                          : handleStatus.state === 'available'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      {errors.handle || handleStatus.message}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div>
                  <label htmlFor="signup-email" className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1 pl-3">
                    E-mail
                  </label>
                  <input
                    id="signup-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    placeholder="voce@exemplo.com"
                    autoComplete="email"
                    className={`w-full px-4 py-2.5 rounded-full bg-zinc-50 dark:bg-[#09090B] border text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none transition-colors ${
                      errors.email
                        ? 'border-rose-500 focus:border-rose-500'
                        : 'border-black/10 dark:border-white/10 focus:border-blue-500'
                    }`}
                  />
                  {errors.email && (
                    <p className="mt-1.5 pl-3 text-[11px] text-rose-600 dark:text-rose-400 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {errors.email}
                    </p>
                  )}
                </div>

                {/* Password + Visibility Toggle + Strength Indicator */}
                <div>
                  <label htmlFor="signup-password" className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1 pl-3">
                    Senha
                  </label>
                  <div className="relative">
                    <input
                      id="signup-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                      }}
                      placeholder="Mínimo 8 caracteres"
                      autoComplete="new-password"
                      className={`w-full pl-4 pr-12 py-2.5 rounded-full bg-zinc-50 dark:bg-[#09090B] border text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none transition-colors ${
                        errors.password
                          ? 'border-rose-500 focus:border-rose-500'
                          : 'border-black/10 dark:border-white/10 focus:border-blue-500'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Discrete 4-segment Password Strength Meter */}
                  {password.length > 0 && (
                    <div className="mt-2 px-3 space-y-1">
                      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                        {[1, 2, 3, 4].map((segment) => (
                          <span
                            key={segment}
                            className={`h-1 rounded-full transition-colors ${
                              passwordStrength.score >= segment
                                ? passwordStrength.score <= 1
                                  ? 'bg-rose-500'
                                  : passwordStrength.score === 2
                                  ? 'bg-amber-500'
                                  : passwordStrength.score === 3
                                  ? 'bg-blue-500'
                                  : 'bg-emerald-500'
                                : 'bg-zinc-200 dark:bg-zinc-800'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center justify-between">
                        <span>{passwordStrength.label}</span>
                        <span className="text-[10px]">8+ chars · maiúscula · número · símbolo</span>
                      </p>
                    </div>
                  )}

                  {errors.password && (
                    <p className="mt-1.5 pl-3 text-[11px] text-rose-600 dark:text-rose-400 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {errors.password}
                    </p>
                  )}
                </div>

                {/* Compact Terms & Privacy Acceptance */}
                <div className="pt-1">
                  <label className="flex items-start gap-2.5 cursor-pointer select-none px-1">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => {
                        setAcceptedTerms(e.target.checked);
                        if (errors.acceptedTerms) {
                          setErrors((prev) => ({ ...prev, acceptedTerms: undefined }));
                        }
                      }}
                      className="mt-0.5 w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-[11.5px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      Concordo com os{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setLegalDoc('terms');
                        }}
                        className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        Termos de Uso
                      </button>{' '}
                      e{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setLegalDoc('privacy');
                        }}
                        className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        Política de Privacidade
                      </button>
                      .
                    </span>
                  </label>
                  {errors.acceptedTerms && (
                    <p className="mt-1.5 pl-1 text-[11px] text-rose-600 dark:text-rose-400 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {errors.acceptedTerms}
                    </p>
                  )}
                </div>

                {serverError && (
                  <div
                    role="alert"
                    className="px-3.5 py-2.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-300 flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{serverError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-full aurora-btn disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Criar conta segura
                </button>
              </form>
            ) : (
              <form onSubmit={handleLoginSubmit} noValidate className="space-y-3.5">
                <div>
                  <label htmlFor="login-identifier" className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5 pl-3">
                    E-mail ou @usuário
                  </label>
                  <input
                    id="login-identifier"
                    type="text"
                    value={loginIdentifier}
                    onChange={(e) => {
                      setLoginIdentifier(e.target.value);
                      setLoginError('');
                    }}
                    placeholder="voce@exemplo.com ou @usuario"
                    autoComplete="username"
                    className="w-full px-4 py-2.5 rounded-full bg-zinc-50 dark:bg-[#0A0F1D] border border-black/10 dark:border-blue-400/15 focus:border-blue-500 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5 pl-3">
                    Senha
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={(e) => {
                        setLoginPassword(e.target.value);
                        setLoginError('');
                      }}
                      placeholder="Sua senha"
                      autoComplete="current-password"
                      className="w-full pl-4 pr-12 py-2.5 rounded-full bg-zinc-50 dark:bg-[#0A0F1D] border border-black/10 dark:border-blue-400/15 focus:border-blue-500 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((v) => !v)}
                      aria-label={showLoginPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                    >
                      {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {loginError && (
                  <div
                    role="alert"
                    className="px-3.5 py-2.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-300 flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{loginError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-full aurora-btn disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Conectar-se
                </button>
              </form>
            )}

            {/* Quick Mode Switch + Demo Access */}
            <div className="mt-4 pt-3.5 border-t border-black/5 dark:border-white/10 space-y-2.5 text-center">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {mode === 'signup' ? 'Já tem uma conta?' : 'Ainda não tem conta?'}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === 'signup' ? 'login' : 'signup');
                    setServerError('');
                    setLoginError('');
                  }}
                  className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  {mode === 'signup' ? 'Conecte-se' : 'Criar conta'}
                </button>
              </p>

              <button
                type="button"
                onClick={handleDemoEnter}
                disabled={demoLoading}
                className="w-full py-2.5 rounded-full bg-zinc-100/90 dark:bg-white/[0.06] hover:bg-zinc-200/80 dark:hover:bg-white/10 text-xs font-medium text-zinc-700 dark:text-zinc-300 flex items-center justify-center gap-2 transition-colors"
              >
                {demoLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Explorar conta demo (@voce.guardian)
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Circular Photo Crop Modal */}
      {rawCropImage && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="crop-title"
        >
          <div className="bg-white dark:bg-[#18181B] border border-black/5 dark:border-white/10 rounded-3xl w-full max-w-sm p-6 shadow-2xl animate-pop-in space-y-5">
            <div className="flex items-center justify-between">
              <h3 id="crop-title" className="text-sm font-bold text-zinc-900 dark:text-white">
                Ajustar foto de perfil
              </h3>
              <button
                type="button"
                onClick={() => setRawCropImage(null)}
                aria-label="Cancelar ajuste"
                className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex justify-center">
              <div className="w-44 h-44 rounded-full overflow-hidden ring-2 ring-blue-500/40 bg-zinc-900 flex items-center justify-center">
                <img
                  src={rawCropImage}
                  alt="Recorte circular"
                  style={{ transform: `scale(${cropZoom})` }}
                  className="w-full h-full object-cover transition-transform duration-100"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                <span>Zoom do enquadramento</span>
                <span className="font-mono tabular-nums">{cropZoom.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={1}
                max={2.4}
                step={0.05}
                value={cropZoom}
                onChange={(e) => setCropZoom(Number(e.target.value))}
                aria-label="Ajustar zoom da foto"
                className="w-full accent-blue-600"
              />
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setRawCropImage(null)}
                className="flex-1 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-200"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={applyAvatarCrop}
                className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" /> Aplicar corte
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Terms & Privacy Modal */}
      {legalDoc && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-doc-title"
          onClick={() => setLegalDoc(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white/95 dark:bg-[#18181B]/95 backdrop-blur-xl border border-black/5 dark:border-white/10 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl animate-sheet-up space-y-4"
          >
            <div className="w-10 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 id="legal-doc-title" className="text-sm font-bold text-zinc-900 dark:text-white">
                {legalDoc === 'terms' ? 'Termos de Uso' : 'Política de Privacidade (LGPD)'}
              </h3>
              <button
                type="button"
                onClick={() => setLegalDoc(null)}
                aria-label="Fechar documento"
                className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed space-y-2.5 max-h-72 overflow-y-auto no-scrollbar">
              {legalDoc === 'terms' ? (
                <>
                  <p>
                    O CipherGuardian oferece mensagens diretas com cifragem local AES-256-GCM e gerenciamento transparente da sua identidade.
                  </p>
                  <p>
                    Você é responsável pelo uso ético do seu @usuário e pelas mídias compartilhadas nos seus canais.
                  </p>
                  <p>
                    A qualquer momento você pode atualizar seus dados ou excluir permanentemente sua conta em Configurações e Privacidade.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    Respeitamos integralmente a LGPD. Suas senhas são protegidas com hash criptográfico no servidor e jamais são armazenadas em texto puro.
                  </p>
                  <p>
                    Não utilizamos rastreadores de publicidade nem vendemos metadados de conversas ou áudios.
                  </p>
                  <p>
                    Ao solicitar a exclusão da conta na Zona de Perigo, removemos seu registro, encerramos sessões ativas e limpamos o cache local do dispositivo imediatamente.
                  </p>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setLegalDoc(null)}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
