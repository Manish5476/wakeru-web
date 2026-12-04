'use client';

import React, { type CSSProperties } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useToastStore, type ToastType } from '@/stores/toast.store';
import { AppIcon, type AppIconName } from './AppIcon';

const TOAST_STYLE_MAP: Record<
  ToastType,
  { icon: AppIconName; iconColor: string; bgColor: string; borderColor: string; defaultTitle: string }
> = {
  success: {
    icon: 'circle-check',
    iconColor: 'var(--token-semantic-colors-feedback-success-text)',
    bgColor: 'var(--token-semantic-colors-surface-raised)',
    borderColor: 'var(--token-semantic-colors-feedback-success-border)',
    defaultTitle: 'Success',
  },
  error: {
    icon: 'circle-alert',
    iconColor: 'var(--token-semantic-colors-feedback-error-text)',
    bgColor: 'var(--token-semantic-colors-surface-raised)',
    borderColor: 'var(--token-semantic-colors-feedback-error-border)',
    defaultTitle: 'Error',
  },
  warning: {
    icon: 'triangle-alert',
    iconColor: 'var(--token-semantic-colors-feedback-warning-text)',
    bgColor: 'var(--token-semantic-colors-surface-raised)',
    borderColor: 'var(--token-semantic-colors-feedback-warning-border)',
    defaultTitle: 'Notice',
  },
  info: {
    icon: 'info',
    iconColor: 'var(--token-semantic-colors-feedback-info-text)',
    bgColor: 'var(--token-semantic-colors-surface-raised)',
    borderColor: 'var(--token-semantic-colors-feedback-info-border)',
    defaultTitle: 'Information',
  },
};

export function ToastHost() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);
  const reducedMotion = useReducedMotion();

  const containerStyle: CSSProperties = {
    zIndex: 'var(--token-semantic-z-index-toast)',
    top: 'var(--token-primitive-spacing-4)',
    right: 'var(--token-primitive-spacing-4)',
    left: 'var(--token-primitive-spacing-4)',
    maxWidth: 'var(--token-semantic-sizes-content)',
    gap: 'var(--token-primitive-spacing-2)',
  };

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed mx-auto flex flex-col items-center sm:items-end safe-pt"
      style={containerStyle}
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const cfg = TOAST_STYLE_MAP[toast.type] || TOAST_STYLE_MAP.info;
          return (
            <motion.div
              key={toast.id}
              role={toast.type === 'error' ? 'alert' : 'status'}
              initial={reducedMotion ? false : { opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className="pointer-events-auto w-full sm:w-auto sm:min-w-80 sm:max-w-md flex items-center justify-between"
              style={{
                backgroundColor: cfg.bgColor,
                borderWidth: 'var(--token-semantic-borders-default)',
                borderStyle: 'solid',
                borderColor: cfg.borderColor,
                borderRadius: 'var(--token-semantic-radii-card)',
                boxShadow: 'var(--token-component-shadows-toast)',
                padding: 'var(--token-primitive-spacing-3)',
                gap: 'var(--token-primitive-spacing-3)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  dismiss(toast.id);
                  toast.onPress?.();
                }}
                className="flex items-start text-left flex-1 min-w-0 cursor-pointer"
                style={{ gap: 'var(--token-primitive-spacing-2-5)' }}
              >
                <span className="shrink-0 mt-0.5" style={{ color: cfg.iconColor }}>
                  <AppIcon name={cfg.icon} size={18} />
                </span>
                <span className="flex flex-col min-w-0">
                  <span
                    className="text-sm font-semibold truncate"
                    style={{ color: 'var(--token-semantic-colors-text-primary)' }}
                  >
                    {toast.title || cfg.defaultTitle}
                  </span>
                  {toast.message ? (
                    <span
                      className="text-xs line-clamp-2"
                      style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
                    >
                      {toast.message}
                    </span>
                  ) : null}
                </span>
              </button>

              <div className="flex items-center shrink-0" style={{ gap: 'var(--token-primitive-spacing-1-5)' }}>
                {toast.action ? (
                  <button
                    type="button"
                    onClick={() => {
                      dismiss(toast.id);
                      toast.action?.onPress();
                    }}
                    className="text-xs font-bold px-2 py-1 rounded-md cursor-pointer"
                    style={{
                      color: cfg.iconColor,
                      backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                    }}
                  >
                    {toast.action.label}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  aria-label="Dismiss notification"
                  className="inline-flex items-center justify-center rounded-full cursor-pointer"
                  style={{
                    minWidth: 'var(--token-semantic-sizes-control-xs)',
                    minHeight: 'var(--token-semantic-sizes-control-xs)',
                    color: 'var(--token-semantic-colors-text-tertiary)',
                  }}
                >
                  <AppIcon name="x" size={14} />
                </button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export default ToastHost;
