export interface NormalizedError {
  code: string;
  message: string;
  field?: string;
  fieldErrors?: Record<string, string>;
  details?: unknown;
  status: number;
  isNetworkError: boolean;
  isPlanLimit: boolean;
  isAuthError: boolean;
  isValidationError: boolean;
  rawMessage: string;
  originalError: unknown;
}

const FIREBASE_AUTH_CODE_MAP: Record<string, string> = {
  'auth/invalid-credential': 'The email or password you entered is incorrect.',
  'auth/wrong-password': 'The email or password you entered is incorrect.',
  'auth/user-not-found': 'No account found with this email address.',
  'auth/email-already-in-use':
    'An account with this email already exists. Please log in instead.',
  'auth/weak-password':
    'Password is too weak. Please choose a password with at least 8 characters.',
  'auth/requires-recent-login':
    'Please verify your identity again before updating your password.',
  'auth/user-mismatch':
    'The verification account does not match your signed-in account.',
  'auth/provider-already-linked':
    'A password is already linked to this account. Use Change Password instead.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/user-disabled':
    'This account has been disabled. Please contact support.',
  'auth/too-many-requests':
    'Too many unsuccessful attempts. Please wait a few moments and try again.',
  'auth/network-request-failed':
    'Network connection issue. Please check your internet connection and try again.',
  'auth/popup-closed-by-user': 'Sign-in window was closed before completion.',
  'auth/popup-blocked':
    'Sign-in popup was blocked by your browser. Please allow popups for this site.',
  'auth/unauthorized-domain':
    'This web domain is not authorized for Google Sign-In. Please add it to Firebase Console > Authentication > Settings > Authorized domains.',
  'auth/cancelled-popup-request': 'Sign-in process was cancelled.',
  'auth/operation-not-allowed': 'Sign-in method is currently not enabled.',
};

const CODE_TO_FRIENDLY_MESSAGE: Record<string, string> = {
  PLAN_LIMIT_REACHED:
    'You have reached your subscription limit. Upgrade your plan to unlock more.',
  FEATURE_NOT_PERMITTED:
    'This feature is not available on your current plan. Upgrade to unlock it.',
  SELF_BOOKING_NOT_ALLOWED:
    'You cannot book or manage a booking request on your own listing.',
  DATES_UNAVAILABLE:
    'Those dates or slots are no longer available. Please choose different dates.',
  BOOKING_EXPIRED:
    'This booking request expired before the host responded. Please submit a new request.',
  CANCELLATION_NOT_ALLOWED:
    'This booking can no longer be cancelled under current cancellation rules.',
  INVALID_BOOKING_TRANSITION:
    'This booking has already moved to a newer status. Refresh to see the latest update.',
  REVIEW_SELF_SUBMISSION_FORBIDDEN:
    'You cannot submit a review for your own listing.',
  VENDOR_ROLE_REQUIRED:
    'Activate Vendor Mode first before switching into Vendor view.',
  DUPLICATE_MEMBER: 'This user is already a member of this trip.',
  INVITATION_ALREADY_ACCEPTED: 'This invitation has already been accepted.',
  INVITATION_ALREADY_PENDING: 'An invitation is already pending for this user.',
  NOT_FOUND: 'The requested resource was not found.',
  UNAUTHORIZED: 'Your session has expired. Please sign in again.',
  INVALID_TOKEN: 'Authentication expired. Please sign in again.',
  TOKEN_EXPIRED: 'Your session has expired. Please sign in again.',
  FORBIDDEN: 'You do not have permission to perform this action.',
  NETWORK_ERROR: 'Unable to connect. Please check your internet connection.',
  TIMEOUT: 'Request timed out. Please try again.',
  UPLOAD_ERROR:
    'Unable to upload file. Please ensure it is a valid format and size.',
  VALIDATION_ERROR: 'Please review and correct the required fields.',
  PASSWORD_RATE_LIMITED:
    'Too many password attempts. Please wait 15 minutes before trying again.',
  TOO_MANY_REQUESTS: 'Too many requests. Please wait a bit and try again.',
  REAUTH_REQUIRED:
    'Please re-verify your identity before updating security settings.',
  REAUTH_CANCELLED:
    'Identity verification was cancelled. Please verify to continue.',
  INVALID_2FA_CODE:
    'Invalid 6-digit code. Check your authenticator app and ensure automatic time is enabled.',
  INVALID_BACKUP_CODE:
    'Invalid or already-used recovery code. Each backup code can only be used once.',
  CODE_REPLAYED:
    'This authenticator code was already used. Wait for the next 6-digit code.',
  CLOCK_DRIFT_DETECTED:
    'Your device clock looks out of sync with the server. Enable automatic date & time in device settings and try the next code.',
  TWO_FA_LOCKED:
    'Too many failed verification attempts. Wait 15 minutes and try again.',
  TWO_FA_RATE_LIMITED:
    'Too many verification attempts. Wait 15 minutes before trying again.',
  PENDING_2FA_EXPIRED:
    'Your verification session expired. Please sign in again.',
  TWO_FA_ALREADY_ENABLED:
    'Two-factor authentication is already enabled on this account.',
  TWO_FA_NOT_ENABLED:
    'Two-factor authentication is not enabled on this account.',
  TOTP_SETUP_EXPIRED:
    'Setup QR code expired. Generate a new setup key and try again.',
  TOTP_CONFIG_ERROR:
    'Two-factor service is temporarily unavailable on the server.',
  PASSWORD_ALREADY_SET:
    'A password is already set on this account. Use Change Password instead.',
  PASSWORD_NOT_SET:
    'No password is set on this account yet. Use Set Password first.',
  WEAK_PASSWORD:
    'Password is too weak. Choose at least 8 characters with letters and numbers.',
  SAME_PASSWORD: 'New password must be different from your current password.',
  USER_MISMATCH:
    'The re-authentication account does not match your signed-in account.',
  SESSION_REVOKED: 'Your session was revoked. Please sign in again.',
  FIREBASE_UNAVAILABLE:
    'Authentication service is temporarily unavailable. Please try again.',
  PASSWORD_UPDATE_FAILED:
    'Could not update your password right now. Please try again.',
};

const INTERNAL_TRACE_PATTERN =
  /invalid\s+`?prisma\.|prismaclient\w*error|schema\.prisma|environment variable not found|ad_database_url|control_database_url|database_url|mongodb_uri|jwt_secret|pii_encryption_key|mongoserverselectionerror|\n\s+at\s+/i;

const SAFE_UNAVAILABLE_MESSAGE =
  'Service temporarily unavailable. Please try again.';

export function stripInternalErrorTraces(raw?: string): string {
  const value = String(raw || '').trim();
  if (!value) return '';
  if (INTERNAL_TRACE_PATTERN.test(value)) {
    return SAFE_UNAVAILABLE_MESSAGE;
  }
  return value
    .split(/\r?\n/)
    .filter((line) => !/^\s*at\s+\S+/.test(line) && !line.includes('schema.prisma'))
    .join('\n')
    .trim();
}

export function sanitizeUserErrorMessage(raw: string, status = 500): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (INTERNAL_TRACE_PATTERN.test(trimmed)) {
    return SAFE_UNAVAILABLE_MESSAGE;
  }
  const lines = stripInternalErrorTraces(trimmed)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return status >= 500 ? SAFE_UNAVAILABLE_MESSAGE : 'An unexpected error occurred.';
  }
  if (status >= 500 && lines.length > 2) {
    return SAFE_UNAVAILABLE_MESSAGE;
  }
  return lines[0];
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function normalizeApiError(err: unknown): NormalizedError {
  if (!err) {
    return {
      code: 'UNKNOWN_ERROR',
      message: 'An unexpected error occurred.',
      status: 500,
      isNetworkError: false,
      isPlanLimit: false,
      isAuthError: false,
      isValidationError: false,
      rawMessage: '',
      originalError: err,
    };
  }

  const errRec = asRecord(err) ?? {};
  const responseRec = asRecord(errRec.response);

  let status = 500;
  if (typeof errRec.statusCode === 'number') {
    status = errRec.statusCode;
  } else if (typeof errRec.status === 'number') {
    status = errRec.status;
  } else if (typeof responseRec?.status === 'number') {
    status = responseRec.status;
  }

  const resData = responseRec?.data;
  let rawMessage = '';
  let code = typeof errRec.code === 'string' ? errRec.code : '';
  let details: unknown = errRec.details;
  let field: string | undefined;

  if (typeof resData === 'string') {
    rawMessage = resData;
  } else {
    const dataRec = asRecord(resData);
    if (dataRec) {
      const nestedErr = asRecord(dataRec.error);
      rawMessage =
        (typeof dataRec.message === 'string' ? dataRec.message : '') ||
        (typeof dataRec.error === 'string'
          ? dataRec.error
          : typeof nestedErr?.message === 'string'
            ? nestedErr.message
            : '');
      code =
        (typeof dataRec.code === 'string' ? dataRec.code : '') ||
        (typeof nestedErr?.code === 'string' ? nestedErr.code : '') ||
        code;
      details = dataRec.details ?? nestedErr?.details ?? details;
    }
  }

  const detailsRec = asRecord(details);
  if (typeof detailsRec?.field === 'string') {
    field = detailsRec.field;
  }

  let fieldErrors: Record<string, string> | undefined;
  let detailsSummary = '';
  if (Array.isArray(details) && details.length > 0) {
    const parsedMsgs: string[] = [];
    const mappedFields: Record<string, string> = {};
    for (const entry of details) {
      if (typeof entry === 'string' && entry.trim()) {
        parsedMsgs.push(entry.trim());
        continue;
      }
      const rec = asRecord(entry);
      if (!rec) continue;
      const msg = typeof rec.message === 'string' ? rec.message.trim() : '';
      const fld = typeof rec.field === 'string' ? rec.field.trim() : '';
      if (fld && msg && !mappedFields[fld]) {
        mappedFields[fld] = msg;
      }
      if (msg) {
        parsedMsgs.push(msg);
      }
    }
    if (Object.keys(mappedFields).length > 0) {
      fieldErrors = mappedFields;
      if (!field) field = Object.keys(mappedFields)[0];
    }
    if (parsedMsgs.length > 0) {
      detailsSummary = parsedMsgs.join(' · ');
    }
  }

  if (!rawMessage && typeof errRec.message === 'string') {
    rawMessage = errRec.message;
  }

  let friendlyMessage = '';
  for (const [fbCode, translation] of Object.entries(FIREBASE_AUTH_CODE_MAP)) {
    if (rawMessage.includes(fbCode) || code === fbCode) {
      friendlyMessage = translation;
      code = fbCode;
      break;
    }
  }

  const isNetworkError =
    code === 'NETWORK_ERROR' ||
    code === 'NETWORK_OFFLINE' ||
    code === 'ECONNABORTED' ||
    code === 'ERR_NETWORK' ||
    rawMessage.toLowerCase().includes('network error') ||
    rawMessage.toLowerCase().includes('failed to fetch') ||
    (!responseRec && status === 0);

  if (isNetworkError) {
    status = status || 0;
    code = code === 'NETWORK_OFFLINE' ? 'NETWORK_OFFLINE' : 'NETWORK_ERROR';
    const detail = rawMessage ? ` (${rawMessage})` : '';
    friendlyMessage = `Unable to connect to the server. Please check your internet connection.${detail}`;
  }

  const isTimeout =
    code === 'ECONNABORTED' ||
    code === 'TIMEOUT' ||
    rawMessage.toLowerCase().includes('timeout');
  if (isTimeout) {
    status = 408;
    code = 'TIMEOUT';
    friendlyMessage = 'The request timed out. Please try again.';
  }

  const isPlanLimit =
    code === 'PLAN_LIMIT_REACHED' ||
    code === 'FEATURE_NOT_PERMITTED' ||
    rawMessage.includes('PLAN_LIMIT_REACHED') ||
    rawMessage.toLowerCase().includes('plan limit');

  if (isPlanLimit && !code) {
    code = 'PLAN_LIMIT_REACHED';
  }

  const isAuthError =
    status === 401 || code === 'UNAUTHORIZED' || code.startsWith('auth/');
  const isValidationError =
    status === 400 || status === 422 || code === 'VALIDATION_ERROR';

  let resolvedMessage = friendlyMessage;
  if (!resolvedMessage) {
    const cleanedRaw = sanitizeUserErrorMessage(rawMessage, status);
    if (detailsSummary && (!cleanedRaw || /^invalid input$/i.test(cleanedRaw))) {
      resolvedMessage = detailsSummary;
    } else if (
      cleanedRaw &&
      !rawMessage.startsWith('Firebase: Error') &&
      !rawMessage.startsWith('Request failed with status code')
    ) {
      resolvedMessage =
        detailsSummary && (status === 400 || status === 422) && !cleanedRaw.includes(detailsSummary)
          ? `${cleanedRaw}: ${detailsSummary}`
          : cleanedRaw;
    } else if (code && CODE_TO_FRIENDLY_MESSAGE[code]) {
      resolvedMessage = CODE_TO_FRIENDLY_MESSAGE[code];
    } else if (status === 404) {
      resolvedMessage = 'The requested resource was not found.';
    } else if (status === 403) {
      resolvedMessage = 'You do not have permission to perform this action.';
    } else if (status >= 500) {
      resolvedMessage = SAFE_UNAVAILABLE_MESSAGE;
    } else {
      resolvedMessage = cleanedRaw || 'An unexpected error occurred.';
    }
  }

  return {
    code: code || 'UNKNOWN_ERROR',
    message: resolvedMessage,
    field,
    ...(fieldErrors ? { fieldErrors } : {}),
    details,
    status,
    isNetworkError,
    isPlanLimit,
    isAuthError,
    isValidationError,
    rawMessage,
    originalError: err,
  };
}
