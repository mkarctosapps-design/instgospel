export interface HandleValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

export interface EmailValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  checks: {
    minLength: boolean;
    hasUpperLower: boolean;
    hasNumber: boolean;
    hasSymbol: boolean;
  };
}

export interface SignupInput {
  fullName: string;
  handle: string;
  email: string;
  password: string;
  acceptedTerms: boolean;
}

export interface SignupValidationErrors {
  fullName?: string;
  handle?: string;
  email?: string;
  password?: string;
  acceptedTerms?: string;
}

export const HANDLE_REGEX = /^@[a-z0-9._]{3,24}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeHandle(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, '');
  if (!cleaned) return '';
  return cleaned.startsWith('@') ? cleaned : `@${cleaned}`;
}

export function validateHandle(raw: string): HandleValidationResult {
  const normalized = normalizeHandle(raw);
  if (!normalized || normalized === '@') {
    return {
      valid: false,
      normalized,
      error: 'Escolha um nome de usuário.',
    };
  }
  const body = normalized.slice(1);
  if (body.length < 3) {
    return {
      valid: false,
      normalized,
      error: 'Use pelo menos 3 caracteres após o @.',
    };
  }
  if (body.length > 24) {
    return {
      valid: false,
      normalized,
      error: 'Máximo de 24 caracteres.',
    };
  }
  if (!HANDLE_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Use apenas letras minúsculas, números, ponto ou sublinhado.',
    };
  }
  if (normalized.includes('..') || normalized.endsWith('.')) {
    return {
      valid: false,
      normalized,
      error: 'Formato de usuário inválido.',
    };
  }
  return { valid: true, normalized };
}

export function validateEmail(raw: string): EmailValidationResult {
  const normalized = raw.trim().toLowerCase();
  if (!normalized) {
    return {
      valid: false,
      normalized,
      error: 'Informe seu e-mail.',
    };
  }
  if (normalized.length > 120 || !EMAIL_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Digite um endereço de e-mail válido.',
    };
  }
  return { valid: true, normalized };
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    minLength: password.length >= 8,
    hasUpperLower: /[a-z]/.test(password) && /[A-Z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password),
  };

  if (!password) {
    return { score: 0, label: 'Digite uma senha', checks };
  }

  let scoreCount = 0;
  if (checks.minLength) scoreCount += 1;
  if (checks.hasUpperLower) scoreCount += 1;
  if (checks.hasNumber) scoreCount += 1;
  if (checks.hasSymbol || password.length >= 12) scoreCount += 1;

  const score = Math.min(4, Math.max(1, scoreCount)) as 1 | 2 | 3 | 4;
  const labels: Record<1 | 2 | 3 | 4, string> = {
    1: 'Senha fraca',
    2: 'Senha razoável',
    3: 'Senha forte',
    4: 'Senha excelente',
  };

  return { score, label: labels[score], checks };
}

export function validateSignupForm(input: SignupInput): SignupValidationErrors {
  const errors: SignupValidationErrors = {};
  const trimmedName = input.fullName.trim();
  if (trimmedName.length < 2) {
    errors.fullName = 'Informe seu nome completo (mínimo 2 caracteres).';
  } else if (trimmedName.length > 80) {
    errors.fullName = 'Nome muito longo (máximo 80 caracteres).';
  }

  const handleCheck = validateHandle(input.handle);
  if (!handleCheck.valid) {
    errors.handle = handleCheck.error;
  }

  const emailCheck = validateEmail(input.email);
  if (!emailCheck.valid) {
    errors.email = emailCheck.error;
  }

  if (input.password.length < 8) {
    errors.password = 'A senha deve ter pelo menos 8 caracteres.';
  } else if (input.password.length > 128) {
    errors.password = 'A senha deve ter no máximo 128 caracteres.';
  }

  if (!input.acceptedTerms) {
    errors.acceptedTerms = 'Aceite os termos e a política de privacidade para continuar.';
  }

  return errors;
}

export function isDeleteConfirmationInputReady(confirmationText: string): boolean {
  const trimmed = confirmationText.trim();
  if (!trimmed) return false;
  if (trimmed.toUpperCase() === 'EXCLUIR') return true;
  return trimmed.length >= 8;
}

export function isSafeImageSource(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/')) return true;
  if (trimmed.startsWith('https://')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return trimmed.length <= 2_000_000;
  }
  return false;
}
