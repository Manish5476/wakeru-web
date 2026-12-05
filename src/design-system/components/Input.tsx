'use client';

import React, { forwardRef, useId, type InputHTMLAttributes } from 'react';
import { AppIcon } from './AppIcon';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helpText?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  success?: boolean;
  required?: boolean;
  onChangeText?: (value: string) => void;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className = '',
      label,
      error,
      helpText,
      hint,
      leftIcon,
      rightIcon,
      success = false,
      required = false,
      disabled = false,
      id,
      onChange,
      onChangeText,
      style,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const messageId = `${inputId}-desc`;
    const helperMessage = error || helpText || hint;

    const handleChange: InputHTMLAttributes<HTMLInputElement>['onChange'] = (e) => {
      onChange?.(e);
      onChangeText?.(e.target.value);
    };

    const borderColor = error
      ? 'var(--token-semantic-colors-feedback-danger)'
      : success
        ? 'var(--token-semantic-colors-feedback-success)'
        : 'var(--token-component-colors-input-border)';

    return (
      <div className="flex flex-col w-full" style={{ gap: 'var(--token-primitive-spacing-1-5)' }}>
        {label ? (
          <label
            htmlFor={inputId}
            className="text-sm font-semibold"
            style={{
              color: error
                ? 'var(--token-semantic-colors-feedback-error-text)'
                : 'var(--token-semantic-colors-text-secondary)',
            }}
          >
            {label}
            {required ? (
              <span
                aria-hidden="true"
                style={{ color: 'var(--token-semantic-colors-feedback-danger)' }}
              >
                {' *'}
              </span>
            ) : null}
          </label>
        ) : null}

        <div
          className="flex items-center w-full transition-colors focus-within:outline-2 focus-within:outline-offset-1"
          style={{
            minHeight: 'var(--token-semantic-sizes-touch-target-min)',
            paddingInline: 'var(--token-primitive-spacing-3)',
            gap: 'var(--token-primitive-spacing-2)',
            borderRadius: 'var(--token-semantic-radii-control)',
            borderWidth: 'var(--token-semantic-borders-default)',
            borderStyle: 'solid',
            borderColor,
            backgroundColor: 'var(--token-component-colors-input-background)',
            outlineColor: 'var(--token-component-colors-input-focus)',
            opacity: disabled
              ? 'var(--token-semantic-opacity-disabled)'
              : 'var(--token-primitive-opacity-opaque)',
          }}
        >
          {leftIcon ? (
            <span
              className="shrink-0 flex items-center"
              style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
            >
              {leftIcon}
            </span>
          ) : null}

          <input
            id={inputId}
            ref={ref}
            disabled={disabled}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={helperMessage ? messageId : undefined}
            onChange={handleChange}
            className={`w-full bg-transparent text-sm focus:outline-none disabled:cursor-not-allowed ${className}`}
            style={{
              color: 'var(--token-component-colors-input-text)',
              minHeight: 'var(--token-semantic-sizes-touch-target-min)',
              ...style,
            }}
            {...props}
          />

          {rightIcon ? (
            <span
              className="shrink-0 flex items-center"
              style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
            >
              {rightIcon}
            </span>
          ) : null}
        </div>

        {error ? (
          <p
            id={messageId}
            role="alert"
            className="text-xs flex items-center gap-1 font-medium"
            style={{ color: 'var(--token-semantic-colors-feedback-error-text)' }}
          >
            <AppIcon name="circle-alert" size={14} />
            <span>{error}</span>
          </p>
        ) : helperMessage ? (
          <p
            id={messageId}
            className="text-xs"
            style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
          >
            {helperMessage}
          </p>
        ) : null}
      </div>
    );
  },
);
Input.displayName = 'Input';

export interface FormFieldProps {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
}

export function FormField({
  label,
  error,
  hint,
  required,
  htmlFor,
  children,
  className = '',
}: FormFieldProps) {
  return (
    <div className={`flex flex-col w-full ${className}`} style={{ gap: 'var(--token-primitive-spacing-1-5)' }}>
      {label ? (
        <label
          htmlFor={htmlFor}
          className="text-sm font-semibold"
          style={{
            color: error
              ? 'var(--token-semantic-colors-feedback-error-text)'
              : 'var(--token-semantic-colors-text-secondary)',
          }}
        >
          {label}
          {required ? (
            <span
              aria-hidden="true"
              style={{ color: 'var(--token-semantic-colors-feedback-danger)' }}
            >
              {' *'}
            </span>
          ) : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p
          role="alert"
          className="text-xs flex items-center gap-1 font-medium"
          style={{ color: 'var(--token-semantic-colors-feedback-error-text)' }}
        >
          <AppIcon name="circle-alert" size={14} />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="text-xs" style={{ color: 'var(--token-semantic-colors-text-secondary)' }}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onClear?: () => void;
  className?: string;
  ariaLabel?: string;
}

export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search...',
  onClear,
  className = '',
  ariaLabel = 'Search',
}: SearchBarProps) {
  return (
    <Input
      type="search"
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className={className}
      leftIcon={<AppIcon name="search" size={18} />}
      rightIcon={
        value ? (
          <button
            type="button"
            onClick={() => {
              onChangeText('');
              onClear?.();
            }}
            aria-label="Clear search"
            className="inline-flex items-center justify-center rounded-full cursor-pointer"
            style={{
              minWidth: 'var(--token-semantic-sizes-control-xs)',
              minHeight: 'var(--token-semantic-sizes-control-xs)',
              color: 'var(--token-semantic-colors-text-secondary)',
            }}
          >
            <AppIcon name="x" size={15} />
          </button>
        ) : undefined
      }
    />
  );
}

export default Input;
