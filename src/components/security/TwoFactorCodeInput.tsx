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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.replace(/\D/g, '').slice(0, CODE_LENGTH);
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

  return (
    <div className="w-full space-y-2">
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>

      <div
        className="relative cursor-text"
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
          autoComplete="off"
          maxLength={CODE_LENGTH}
          value={digits}
          disabled={disabled}
          onChange={handleChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="absolute inset-0 w-full h-full opacity-0 cursor-text"
        />

        <div className="grid grid-cols-6 gap-2 pointer-events-none" aria-hidden="true">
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
                className="flex items-center justify-center font-bold text-lg transition-colors"
                style={{
                  minHeight: 'var(--token-semantic-sizes-control-lg)',
                  borderRadius: 'var(--token-semantic-radii-control)',
                  borderWidth: isActive ? 'var(--token-semantic-borders-strong)' : 'var(--token-semantic-borders-default)',
                  borderStyle: 'solid',
                  borderColor: error
                    ? 'var(--token-semantic-colors-feedback-danger)'
                    : isActive
                      ? 'var(--token-semantic-colors-interaction-primary-default)'
                      : char
                        ? 'var(--token-semantic-colors-border-strong)'
                        : 'var(--token-semantic-colors-border-default)',
                  backgroundColor: 'var(--token-semantic-colors-surface-raised)',
                  color: 'var(--token-semantic-colors-text-primary)',
                  fontFamily: 'var(--token-domain-typography-currency-family)',
                }}
              >
                {char}
              </div>
            );
          })}
        </div>
      </div>

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-xs flex items-center gap-1 font-medium"
          style={{ color: 'var(--token-semantic-colors-feedback-error-text)' }}
        >
          <AppIcon name="circle-alert" size={14} />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

export default TwoFactorCodeInput;
