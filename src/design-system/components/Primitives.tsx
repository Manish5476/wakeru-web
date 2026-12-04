'use client';

import React, { useMemo, useState, type CSSProperties } from 'react';
import { AppIcon } from './AppIcon';

export interface AvatarProps {
  url?: string | null;
  fallback?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  online?: boolean;
  ringColor?: string;
  className?: string;
  style?: CSSProperties;
}

const AVATAR_SIZE_TOKENS: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'var(--token-domain-sizes-participant-avatar-xs)',
  sm: 'var(--token-domain-sizes-participant-avatar-sm)',
  md: 'var(--token-domain-sizes-participant-avatar-md)',
  lg: 'var(--token-domain-sizes-participant-avatar-lg)',
  xl: 'var(--token-domain-sizes-participant-avatar-xl)',
};

const PARTICIPANT_TOKENS = [
  'var(--token-domain-colors-participant-1)',
  'var(--token-domain-colors-participant-2)',
  'var(--token-domain-colors-participant-3)',
  'var(--token-domain-colors-participant-4)',
  'var(--token-domain-colors-participant-5)',
  'var(--token-domain-colors-participant-6)',
] as const;

export function Avatar({
  url,
  fallback = '?',
  size = 'md',
  online,
  ringColor,
  className = '',
  style,
}: AvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const fallbackBg = useMemo(() => {
    const code = fallback ? fallback.charCodeAt(0) : 0;
    return PARTICIPANT_TOKENS[code % PARTICIPANT_TOKENS.length];
  }, [fallback]);

  const initial = fallback.trim().charAt(0).toUpperCase() || '?';
  const dim = AVATAR_SIZE_TOKENS[size];

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full overflow-hidden font-bold select-none ${className}`}
      style={{
        width: dim,
        height: dim,
        backgroundColor: fallbackBg,
        color: 'var(--token-semantic-colors-text-inverse)',
        borderWidth: 'var(--token-domain-borders-participant-ring-width)',
        borderStyle: 'solid',
        borderColor: ringColor || 'var(--token-domain-colors-participant-avatar-ring)',
        ...style,
      }}
    >
      {url && !imgFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={fallback}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="text-xs">{initial}</span>
      )}
      {online ? (
        <span
          aria-label="Online"
          className="absolute bottom-0 right-0 rounded-full border"
          style={{
            width: 'var(--token-primitive-spacing-2-5)',
            height: 'var(--token-primitive-spacing-2-5)',
            backgroundColor: 'var(--token-semantic-colors-feedback-success)',
            borderColor: 'var(--token-semantic-colors-surface-raised)',
          }}
        />
      ) : null}
    </div>
  );
}

export function AvatarGroup({
  urls,
  names = [],
  max = 3,
  size = 'sm',
  className = '',
}: {
  urls: Array<string | null | undefined>;
  names?: string[];
  max?: number;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}) {
  const visible = urls.slice(0, max);
  const extraCount = urls.length - max;
  const dim = AVATAR_SIZE_TOKENS[size];

  return (
    <div className={`inline-flex items-center ${className}`}>
      {visible.map((url, idx) => (
        <div
          key={`${names[idx] || 'member'}-${idx}`}
          style={{
            marginLeft:
              idx === 0 ? 'var(--token-primitive-spacing-0)' : 'var(--token-domain-spacing-participant-stack-overlap)',
          }}
        >
          <Avatar url={url} fallback={names[idx] || 'T'} size={size} />
        </div>
      ))}
      {extraCount > 0 ? (
        <div
          className="inline-flex items-center justify-center rounded-full text-xs font-bold border"
          style={{
            width: dim,
            height: dim,
            marginLeft: 'var(--token-domain-spacing-participant-stack-overlap)',
            backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
            color: 'var(--token-semantic-colors-text-primary)',
            borderColor: 'var(--token-domain-colors-participant-avatar-ring)',
          }}
        >
          +{extraCount}
        </div>
      ) : null}
    </div>
  );
}

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  leftIcon?: React.ReactNode;
  tone?: 'neutral' | 'positive' | 'negative' | 'warning' | 'accent';
  className?: string;
}

export function Chip({
  label,
  selected = false,
  onPress,
  leftIcon,
  tone = 'neutral',
  className = '',
}: ChipProps) {
  const toneColor =
    tone === 'positive'
      ? 'var(--token-semantic-colors-feedback-success-text)'
      : tone === 'negative'
        ? 'var(--token-semantic-colors-feedback-error-text)'
        : tone === 'warning'
          ? 'var(--token-semantic-colors-feedback-warning-text)'
          : tone === 'accent'
            ? 'var(--token-semantic-colors-interaction-primary-default)'
            : 'var(--token-semantic-colors-text-secondary)';

  const style: CSSProperties = {
    minHeight: 'var(--token-semantic-sizes-control-md)',
    paddingInline: 'var(--token-primitive-spacing-3)',
    paddingBlock: 'var(--token-primitive-spacing-1-5)',
    borderRadius: 'var(--token-semantic-radii-pill)',
    borderWidth: 'var(--token-semantic-borders-default)',
    borderStyle: 'solid',
    borderColor: selected
      ? 'var(--token-semantic-colors-interaction-primary-default)'
      : 'var(--token-semantic-colors-border-default)',
    backgroundColor: selected
      ? 'var(--token-semantic-colors-interaction-primary-default)'
      : 'var(--token-semantic-colors-surface-sunken)',
    color: selected ? 'var(--token-semantic-colors-interaction-on-primary)' : toneColor,
  };

  if (!onPress) {
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${className}`} style={style}>
        {leftIcon}
        <span>{label}</span>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={onPress}
      aria-pressed={selected}
      className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors ${className}`}
      style={style}
    >
      {leftIcon}
      <span>{label}</span>
    </button>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  disabled = false,
  id,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  disabled?: boolean;
  id?: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="relative inline-flex items-center rounded-full cursor-pointer transition-colors"
      style={{
        width: 'var(--token-component-sizes-switch-width)',
        height: 'var(--token-component-sizes-switch-height)',
        padding: 'var(--token-primitive-spacing-0-5)',
        backgroundColor: checked
          ? 'var(--token-component-colors-switch-track-checked)'
          : 'var(--token-component-colors-switch-track)',
        opacity: disabled
          ? 'var(--token-semantic-opacity-disabled)'
          : 'var(--token-primitive-opacity-opaque)',
      }}
    >
      <span
        className="inline-block rounded-full transition-transform"
        style={{
          width: 'var(--token-semantic-sizes-control-xs)',
          height: 'var(--token-semantic-sizes-control-xs)',
          backgroundColor: 'var(--token-component-colors-switch-thumb)',
          transform: checked ? 'translateX(var(--token-primitive-spacing-3))' : 'translateX(0)',
        }}
      />
    </button>
  );
}

export function ListItem({
  title,
  subtitle,
  leftIcon,
  rightContent,
  onClick,
  className = '',
}: {
  title: string;
  subtitle?: string;
  leftIcon?: string | React.ReactNode;
  rightContent?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full flex items-center justify-between text-left ${onClick ? 'cursor-pointer hover:opacity-90' : ''} ${className}`}
      style={{
        minHeight: 'var(--token-semantic-sizes-touch-target-min)',
        padding: 'var(--token-primitive-spacing-3)',
        gap: 'var(--token-primitive-spacing-3)',
      }}
    >
      <div className="flex items-center min-w-0 flex-1" style={{ gap: 'var(--token-primitive-spacing-3)' }}>
        {typeof leftIcon === 'string' ? (
          <AppIcon name={leftIcon} size={18} color="var(--token-semantic-colors-text-secondary)" />
        ) : (
          leftIcon
        )}
        <div className="min-w-0 flex-1">
          <p
            className="text-sm font-semibold truncate"
            style={{ color: 'var(--token-semantic-colors-text-primary)' }}
          >
            {title}
          </p>
          {subtitle ? (
            <p
              className="text-xs truncate"
              style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
            >
              {subtitle}
            </p>
          ) : null}
        </div>
      </div>
      {rightContent}
    </Tag>
  );
}
