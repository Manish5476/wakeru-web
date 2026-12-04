export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;

export type PasswordStrengthLevel =
  | 'empty'
  | 'weak'
  | 'fair'
  | 'good'
  | 'strong';

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  level: PasswordStrengthLevel;
  label: string;
  checks: {
    minLength: boolean;
    hasUpperAndLower: boolean;
    hasNumber: boolean;
    hasSpecial: boolean;
  };
}

export interface PasswordValidationResult {
  valid: boolean;
  errors: {
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
  };
}

export function evaluatePasswordStrength(
  password: string,
): PasswordStrengthResult {
  if (!password) {
    return {
      score: 0,
      level: 'empty',
      label: 'Enter at least 8 characters',
      checks: {
        minLength: false,
        hasUpperAndLower: false,
        hasNumber: false,
        hasSpecial: false,
      },
    };
  }

  const isWhitespaceOnly = /^\s+$/.test(password);
  const minLength = password.length >= MIN_PASSWORD_LENGTH && !isWhitespaceOnly;
  const hasUpperAndLower = /[A-Z]/.test(password) && /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9\s]/.test(password);

  if (isWhitespaceOnly || !minLength) {
    return {
      score: 1,
      level: 'weak',
      label: 'Too short (min 8 characters)',
      checks: {
        minLength: false,
        hasUpperAndLower,
        hasNumber,
        hasSpecial,
      },
    };
  }

  let rawScore = 1;
  if (hasUpperAndLower) rawScore += 1;
  if (hasNumber) rawScore += 1;
  if (hasSpecial || password.length >= 12) rawScore += 1;

  const score = Math.min(Math.max(rawScore, 1), 4) as 1 | 2 | 3 | 4;
  const levelMap: Record<1 | 2 | 3 | 4, PasswordStrengthLevel> = {
    1: 'weak',
    2: 'fair',
    3: 'good',
    4: 'strong',
  };
  const labelMap: Record<1 | 2 | 3 | 4, string> = {
    1: 'Weak',
    2: 'Fair',
    3: 'Good',
    4: 'Strong',
  };

  return {
    score,
    level: levelMap[score],
    label: labelMap[score],
    checks: {
      minLength,
      hasUpperAndLower,
      hasNumber,
      hasSpecial,
    },
  };
}

export function validatePasswordForm(params: {
  mode: 'set' | 'change';
  currentPassword?: string;
  newPassword: string;
  confirmPassword: string;
}): PasswordValidationResult {
  const { mode, currentPassword = '', newPassword, confirmPassword } = params;
  const errors: PasswordValidationResult['errors'] = {};

  if (mode === 'change' && currentPassword.length === 0) {
    errors.currentPassword = 'Enter your current password.';
  }

  if (newPassword.length === 0) {
    errors.newPassword = 'Enter a new password.';
  } else if (/^\s+$/.test(newPassword)) {
    errors.newPassword = 'Password cannot contain only spaces.';
  } else if (newPassword.length < MIN_PASSWORD_LENGTH) {
    errors.newPassword = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  } else if (newPassword.length > MAX_PASSWORD_LENGTH) {
    errors.newPassword = `Password must be ${MAX_PASSWORD_LENGTH} characters or fewer.`;
  } else if (
    mode === 'change' &&
    currentPassword &&
    newPassword === currentPassword
  ) {
    errors.newPassword =
      'New password must be different from your current password.';
  }

  if (confirmPassword.length === 0) {
    errors.confirmPassword = 'Confirm your new password.';
  } else if (newPassword !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
