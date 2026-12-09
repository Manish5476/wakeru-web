'use client';

import React from 'react';
import { AppIcon } from './AppIcon';

export type LedgerViewMode = 'timeline' | 'table';

export interface ViewModeToggleProps {
  value: LedgerViewMode;
  onChange: (mode: LedgerViewMode) => void;
  ariaLabel?: string;
}

/**
 * Compact segmented control switching between Timeline and Table views on
 * dense financial ledger screens without shifting container styling.
 */
export function ViewModeToggle({
  value,
  onChange,
  ariaLabel = 'Switch layout view',
}: ViewModeToggleProps) {
  const options: Array<{ key: LedgerViewMode; label: string; icon: 'clock' | 'grid' }> = [
    { key: 'timeline', label: 'Timeline', icon: 'clock' },
    { key: 'table', label: 'Table', icon: 'grid' },
  ];

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex shrink-0 items-center gap-0.5 rounded-xl border p-1"
      style={{
        backgroundColor: 'var(--token-semantic-colors-surface-raised)',
        borderColor: 'var(--token-semantic-colors-border-default)',
        minHeight: 'var(--token-semantic-sizes-control-md)',
      }}
    >
      {options.map((opt) => {
        const active = value === opt.key;
        return (
          <button
            key={opt.key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.key)}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer"
            style={{
              backgroundColor: active
                ? 'var(--token-semantic-colors-interaction-primary-default)'
                : 'transparent',
              color: active
                ? 'var(--token-semantic-colors-text-inverse)'
                : 'var(--token-semantic-colors-text-secondary)',
            }}
          >
            <AppIcon name={opt.icon} size={13} />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
