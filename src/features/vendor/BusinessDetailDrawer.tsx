'use client';

import React, { useEffect, useId, useRef } from 'react';
import { AppIcon } from '@/design-system/components/AppIcon';

interface BusinessDetailDrawerProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  headerActions?: React.ReactNode;
}

export function BusinessDetailDrawer({
  eyebrow,
  title,
  subtitle,
  onClose,
  children,
  footer,
  headerActions,
}: BusinessDetailDrawerProps) {
  const titleId = useId();
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <div
      className="fixed inset-0"
      style={{ zIndex: 'var(--token-semantic-z-index-modal)' }}
    >
      <button
        type="button"
        aria-label="Close details"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/35 backdrop-blur-md"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="absolute inset-0 flex w-full flex-col overflow-hidden border shadow-2xl sm:inset-y-4 sm:left-4 sm:right-4 sm:w-auto sm:rounded-2xl lg:left-auto lg:right-4 lg:w-[min(1080px,76vw)]"
        style={{
          backgroundColor: 'var(--token-semantic-colors-surface-raised)',
          borderColor: 'var(--token-semantic-colors-border-default)',
          boxShadow: '0 24px 80px rgb(0 0 0 / 28%)',
        }}
      >
        <header
          className="flex items-start justify-between gap-4 border-b px-5 py-5 sm:px-7"
          style={{
            borderColor: 'var(--token-semantic-colors-border-subtle)',
            backgroundColor: 'var(--token-semantic-colors-surface-background)',
          }}
        >
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
              {eyebrow}
            </p>
            <h2 id={titleId} className="mt-2 truncate text-xl font-bold text-primary">
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-1 truncate text-sm text-secondary">{subtitle}</p>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close details"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border cursor-pointer"
              style={{
                borderColor: 'var(--token-semantic-colors-border-default)',
                color: 'var(--token-semantic-colors-text-secondary)',
              }}
            >
              <AppIcon name="x" size={16} />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7">{children}</div>

        {footer ? (
          <footer
            className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t px-5 py-4 sm:px-7"
            style={{
              borderColor: 'var(--token-semantic-colors-border-subtle)',
              backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
            }}
          >
            {footer}
          </footer>
        ) : null}
      </aside>
    </div>
  );
}
