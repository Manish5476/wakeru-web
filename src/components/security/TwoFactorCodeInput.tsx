'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { AppIcon } from '@/design-system/components/AppIcon';

export interface TwoFactorCodeInputProps {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (code: string) => void;
  error?: string | null;
  disabled?: boolean;
  autoFocus?: boolean;
  label?: string;
}

const CODE_LENGTH = 6;

export function TwoFactorCodeInput({
  value,
  onChange,
  onComplete,
  error,
  disabled = false,
  autoFocus = true,
  label = '6-digit authenticator code',
}: TwoFactorCodeInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const lastCompletedRef = useRef<string | null>(null);
  const inputId = useId();
  const errorId = useId();

  const digits = value.replace(/\D/g, '').slice(0, CODE_LENGTH);

  useEffect(() => {
    if (digits.length < CODE_LENGTH) {
      lastCompletedRef.current = null;
    }
  }, [digits]);

  useEffect(() => {
    if (!autoFocus || disabled) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
    return () => window.clearTimeout(timer);
  }, [autoFocus, disabled]);

  const applyCode = (raw: string) => {
    const cleaned = raw.replace(/\D/g, '').slice(0, CODE_LENGTH);
    onChange(cleaned);
    if (
      cleaned.length === CODE_LENGTH &&
      onComplete &&
      lastCompletedRef.current !== cleaned
    ) {
      lastCompletedRef.current = cleaned;
      onComplete(cleaned);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    applyCode(e.target.value);
  };

  // Handles pasting formatted codes like "123 456" or "123-456" without truncation
  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (!pasted) return;
    e.preventDefault();
    applyCode(pasted);
  };

  return (
    <div className="w-full space-y-2">
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>

      <div
        className={`relative ${disabled ? 'cursor-not-allowed opacity-65' : 'cursor-text'}`}
        onClick={() => {
          if (!disabled) inputRef.current?.focus();
        }}
      >
        <input
          id={inputId}
          ref={inputRef}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="one-time-code"
          value={digits}
          disabled={disabled}
          onChange={handleChange}
          onPaste={handlePaste}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="absolute inset-0 h-full w-full opacity-0 cursor-text disabled:cursor-not-allowed"
        />

        <div className="pointer-events-none grid grid-cols-6 gap-2" aria-hidden="true">
          {Array.from({ length: CODE_LENGTH }).map((_, index) => {
            const char = digits[index] || '';
            const isActive =
              focused &&
              !disabled &&
              (index === digits.length ||
                (digits.length === CODE_LENGTH && index === CODE_LENGTH - 1));

            return (
              <div
                key={index}
                className="flex items-center justify-center text-lg font-bold tabular-nums transition-all"
                style={{
                  minHeight: 'var(--token-semantic-sizes-control-lg)',
                  borderRadius: 'var(--token-semantic-radii-control)',
                  borderWidth: isActive
                    ? 'var(--token-semantic-borders-strong)'
                    : 'var(--token-semantic-borders-default)',
                  borderStyle: 'solid',
                  borderColor: error
                    ? 'var(--token-semantic-colors-feedback-danger)'
                    : isActive
                      ? 'var(--token-semantic-colors-interaction-primary-default)'
                      : char
                        ? 'var(--token-semantic-colors-border-strong)'
                        : 'var(--token-component-colors-input-border)',
                  backgroundColor: disabled
                    ? 'var(--token-semantic-colors-surface-sunken)'
                    : 'var(--token-component-colors-input-background)',
                  color: 'var(--token-component-colors-input-text)',
                  boxShadow: isActive
                    ? error
                      ? '0 0 0 2px var(--token-semantic-colors-feedback-error-background)'
                      : '0 0 0 2px var(--token-semantic-colors-interaction-primary-soft)'
                    : undefined,
                  fontFamily: 'var(--token-semantic-typography-numeric-family)',
                  fontVariantNumeric: 'var(--token-semantic-typography-currency-variant)',
                }}
              >
                {char ? (
                  char
                ) : isActive ? (
                  <span
                    className="h-5 w-0.5 animate-pulse rounded-full"
                    style={{
                      backgroundColor:
                        'var(--token-semantic-colors-interaction-primary-default)',
                    }}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-center gap-1.5 text-xs font-medium"
          style={{ color: 'var(--token-semantic-colors-feedback-error-text)' }}
        >
          <AppIcon name="circle-alert" size={14} className="shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

export default TwoFactorCodeInput;

// 'use client';

// import React, { useEffect, useId, useRef, useState } from 'react';
// import { AppIcon } from '@/design-system/components/AppIcon';

// export interface TwoFactorCodeInputProps {
//   value: string;
//   onChange: (value: string) => void;
//   onComplete?: (code: string) => void;
//   error?: string | null;
//   disabled?: boolean;
//   autoFocus?: boolean;
//   label?: string;
// }

// const CODE_LENGTH = 6;

// export function TwoFactorCodeInput({
//   value,
//   onChange,
//   onComplete,
//   error,
//   disabled = false,
//   autoFocus = true,
//   label = '6-digit authenticator code',
// }: TwoFactorCodeInputProps) {
//   const inputRef = useRef<HTMLInputElement>(null);
//   const [focused, setFocused] = useState(false);
//   const lastCompletedRef = useRef<string | null>(null);
//   const inputId = useId();
//   const errorId = useId();

//   const digits = value.replace(/\D/g, '').slice(0, CODE_LENGTH);

//   useEffect(() => {
//     if (digits.length < CODE_LENGTH) {
//       lastCompletedRef.current = null;
//     }
//   }, [digits]);

//   useEffect(() => {
//     if (!autoFocus || disabled) return;
//     const timer = window.setTimeout(() => {
//       inputRef.current?.focus();
//     }, 100);
//     return () => window.clearTimeout(timer);
//   }, [autoFocus, disabled]);

//   const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
//     const cleaned = e.target.value.replace(/\D/g, '').slice(0, CODE_LENGTH);
//     onChange(cleaned);
//     if (
//       cleaned.length === CODE_LENGTH &&
//       onComplete &&
//       lastCompletedRef.current !== cleaned
//     ) {
//       lastCompletedRef.current = cleaned;
//       onComplete(cleaned);
//     }
//   };

//   return (
//     <div className="w-full space-y-2">
//       <label htmlFor={inputId} className="sr-only">
//         {label}
//       </label>

//       <div
//         className="relative cursor-text"
//         onClick={() => {
//           if (!disabled) inputRef.current?.focus();
//         }}
//       >
//         <input
//           id={inputId}
//           ref={inputRef}
//           type="text"
//           inputMode="numeric"
//           pattern="[0-9]*"
//           autoComplete="off"
//           maxLength={CODE_LENGTH}
//           value={digits}
//           disabled={disabled}
//           onChange={handleChange}
//           onFocus={() => setFocused(true)}
//           onBlur={() => setFocused(false)}
//           aria-invalid={error ? true : undefined}
//           aria-describedby={error ? errorId : undefined}
//           className="absolute inset-0 w-full h-full opacity-0 cursor-text"
//         />

//         <div className="grid grid-cols-6 gap-2 pointer-events-none" aria-hidden="true">
//           {Array.from({ length: CODE_LENGTH }).map((_, index) => {
//             const char = digits[index] || '';
//             const isActive =
//               focused &&
//               !disabled &&
//               (index === digits.length ||
//                 (digits.length === CODE_LENGTH && index === CODE_LENGTH - 1));

//             return (
//               <div
//                 key={index}
//                 className="flex items-center justify-center font-bold text-lg transition-colors"
//                 style={{
//                   minHeight: 'var(--token-semantic-sizes-control-lg)',
//                   borderRadius: 'var(--token-semantic-radii-control)',
//                   borderWidth: isActive ? 'var(--token-semantic-borders-strong)' : 'var(--token-semantic-borders-default)',
//                   borderStyle: 'solid',
//                   borderColor: error
//                     ? 'var(--token-semantic-colors-feedback-danger)'
//                     : isActive
//                       ? 'var(--token-semantic-colors-interaction-primary-default)'
//                       : char
//                         ? 'var(--token-semantic-colors-border-strong)'
//                         : 'var(--token-semantic-colors-border-default)',
//                   backgroundColor: 'var(--token-semantic-colors-surface-raised)',
//                   color: 'var(--token-semantic-colors-text-primary)',
//                   fontFamily: 'var(--token-domain-typography-currency-family)',
//                 }}
//               >
//                 {char}
//               </div>
//             );
//           })}
//         </div>
//       </div>

//       {error ? (
//         <p
//           id={errorId}
//           role="alert"
//           className="text-xs flex items-center gap-1 font-medium"
//           style={{ color: 'var(--token-semantic-colors-feedback-error-text)' }}
//         >
//           <AppIcon name="circle-alert" size={14} />
//           <span>{error}</span>
//         </p>
//       ) : null}
//     </div>
//   );
// }

// export default TwoFactorCodeInput;
