export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  return emailRegex.test(trimmed);
}

export interface PasswordValidationResult {
  valid: boolean;
  message: string | null;
}

export function validateStrongPassword(password: string): PasswordValidationResult {
  if (password.length < 8) {
    return {
      valid: false,
      message: 'La contraseña debe tener al menos 8 caracteres.',
    };
  }
  if (!/[A-Z]/.test(password)) {
    return {
      valid: false,
      message: 'La contraseña debe incluir al menos una letra mayúscula.',
    };
  }
  if (!/[a-z]/.test(password)) {
    return {
      valid: false,
      message: 'La contraseña debe incluir al menos una letra minúscula.',
    };
  }
  if (!/[0-9]/.test(password)) {
    return {
      valid: false,
      message: 'La contraseña debe incluir al menos un número.',
    };
  }
  return { valid: true, message: null };
}

export function parsePositiveDecimal(raw: string): number | null {
  const normalized = raw.replace(',', '.').trim();
  if (!normalized) return null;
  const num = Number(normalized);
  if (!Number.isFinite(num) || num <= 0) {
    return null;
  }
  return Math.round(num * 100) / 100;
}

export function translateAppError(error: unknown, fallback = 'Ocurrió un error inesperado.'): string {
  if (!error) return fallback;

  const message =
    typeof error === 'string'
      ? error
      : error instanceof Error
        ? error.message
        : typeof error === 'object' && 'message' in error
          ? String((error as { message: unknown }).message)
          : fallback;

  const lower = message.toLowerCase();

  if (
    lower.includes('network request failed') ||
    lower.includes('failed to fetch') ||
    lower.includes('network') ||
    lower.includes('timeout')
  ) {
    return 'No hay conexión con el servidor. Verifica tu internet e intenta nuevamente.';
  }
  if (lower.includes('invalid login credentials')) {
    return 'Correo electrónico o contraseña incorrectos.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Debes confirmar tu correo electrónico antes de iniciar sesión.';
  }
  if (lower.includes('user already registered')) {
    return 'Este correo electrónico ya está registrado.';
  }
  if (lower.includes('password should be at least')) {
    return 'La contraseña es demasiado corta. Usa al menos 8 caracteres.';
  }
  if (lower.includes('duplicate key') || lower.includes('attendance_worker_date_unique')) {
    return 'Ya existe un registro de asistencia para este trabajador en esa fecha.';
  }
  if (lower.includes('violates foreign key') || lower.includes('restrict')) {
    return 'No se puede eliminar porque existen registros históricos asociados. Usa la opción de desactivar.';
  }
  if (lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'No tienes permisos para realizar esta acción sobre este registro.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Demasiados intentos en poco tiempo. Espera unos minutos e intenta de nuevo.';
  }

  return message || fallback;
}
