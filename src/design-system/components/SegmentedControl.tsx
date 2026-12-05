'use client';

import React, { useEffect, useRef } from 'react';
import { AppIcon } from './AppIcon';

export interface SegmentedTabItem<K extends string = string> {
  key: K;
  label: string;
  count?: number | string;
  icon?: string;
}

export interface SegmentedTabsProps<K extends string = string> {
  tabs: SegmentedTabItem<K>[];
  activeKey: K;
  onChange: (key: K) => void;
  moreLabel?: string;
  onMorePress?: () => void;
  variant?: 'pill' | 'underline' | 'elevated-pill';
  size?: 'sm' | 'md' | 'lg';
  ariaLabel?: string;
  className?: string;
}

export function ScrollableTabs<K extends string = string>({
  tabs,
  activeKey,
  onChange,
  moreLabel = 'More',
  onMorePress,
  variant = 'pill',
  size = 'md',
  ariaLabel = 'Tabs',
  className = '',
}: SegmentedTabsProps<K>) {
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const activeEl = tabRefs.current[String(activeKey)];
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, [activeKey]);

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const nextIdx =
      e.key === 'ArrowRight'
        ? (idx + 1) % tabs.length
        : (idx - 1 + tabs.length) % tabs.length;
    const nextTab = tabs[nextIdx];
    if (nextTab) {
      onChange(nextTab.key);
      tabRefs.current[String(nextTab.key)]?.focus();
    }
  };

  const isUnderline = variant === 'underline';
  const minHeight =
    size === 'lg'
      ? 'var(--token-semantic-sizes-control-lg)'
      : 'var(--token-semantic-sizes-touch-target-min)';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`flex items-center overflow-x-auto scrollbar-none flex-nowrap ${className}`}
      style={{
        gap: 'var(--token-primitive-spacing-2)',
        borderBottom: isUnderline
          ? 'var(--token-semantic-borders-default) solid var(--token-semantic-colors-border-subtle)'
          : undefined,
      }}
    >
      {tabs.map((tab, idx) => {
        const isActive = tab.key === activeKey;
        return (
          <button
            key={String(tab.key)}
            ref={(el) => {
              tabRefs.current[String(tab.key)] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(tab.key)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className="shrink-0 inline-flex items-center justify-center font-semibold cursor-pointer transition-colors whitespace-nowrap"
            style={{
              minHeight,
              paddingInline: 'var(--token-primitive-spacing-3)',
              gap: 'var(--token-primitive-spacing-1-5)',
              fontSize:
                size === 'lg'
                  ? 'var(--token-primitive-font-size-base)'
                  : 'var(--token-primitive-font-size-xs)',
              borderRadius: isUnderline ? 'var(--token-primitive-radius-none)' : 'var(--token-semantic-radii-pill)',
              borderBottom:
                isUnderline && isActive
                  ? 'var(--token-semantic-borders-strong) solid var(--token-semantic-colors-interaction-primary-default)'
                  : undefined,
              border:
                !isUnderline
                  ? isActive
                    ? 'var(--token-semantic-borders-default) solid var(--token-semantic-colors-interaction-primary-default)'
                    : 'var(--token-semantic-borders-default) solid var(--token-semantic-colors-border-default)'
                  : undefined,
              backgroundColor:
                !isUnderline && isActive
                  ? 'var(--token-semantic-colors-interaction-primary-default)'
                  : !isUnderline
                    ? 'var(--token-semantic-colors-surface-sunken)'
                    : 'transparent',
              color:
                !isUnderline && isActive
                  ? 'var(--token-semantic-colors-interaction-on-primary)'
                  : isUnderline && isActive
                    ? 'var(--token-semantic-colors-interaction-primary-default)'
                    : 'var(--token-semantic-colors-text-secondary)',
            }}
          >
            {tab.icon ? <AppIcon name={tab.icon} size={14} /> : null}
            <span>{tab.label}</span>
            {tab.count !== undefined ? (
              <span
                className="text-xs opacity-80"
                style={{ fontVariantNumeric: 'var(--token-domain-typography-currency-variant)' }}
              >
                ({tab.count})
              </span>
            ) : null}
          </button>
        );
      })}

      {onMorePress ? (
        <button
          type="button"
          onClick={onMorePress}
          className="shrink-0 inline-flex items-center justify-center font-semibold cursor-pointer"
          style={{
            minHeight,
            paddingInline: 'var(--token-primitive-spacing-3)',
            color: 'var(--token-semantic-colors-text-link)',
            fontSize: 'var(--token-primitive-font-size-xs)',
          }}
        >
          {moreLabel}
        </button>
      ) : null}
    </div>
  );
}

export function SegmentedTabs<K extends string = string>(props: SegmentedTabsProps<K>) {
  if (props.tabs.length > 4 || props.onMorePress) {
    return <ScrollableTabs {...props} />;
  }

  const { tabs, activeKey, onChange, size = 'md', ariaLabel = 'Segmented tabs', className = '' } = props;

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`flex items-center w-full p-1 ${className}`}
      style={{
        gap: 'var(--token-primitive-spacing-1)',
        backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
        borderRadius: 'var(--token-semantic-radii-pill)',
        border: 'var(--token-semantic-borders-default) solid var(--token-semantic-colors-border-subtle)',
      }}
    >
      {tabs.map((tab) => {
        const isActive = tab.key === activeKey;
        return (
          <button
            key={String(tab.key)}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.key)}
            className="flex-1 inline-flex items-center justify-center font-semibold cursor-pointer transition-colors whitespace-nowrap"
            style={{
              minHeight:
                size === 'lg'
                  ? 'var(--token-semantic-sizes-control-lg)'
                  : size === 'sm'
                    ? 'var(--token-semantic-sizes-control-md)'
                    : 'var(--token-semantic-sizes-touch-target-min)',
              paddingInline: 'var(--token-primitive-spacing-3)',
              gap: 'var(--token-primitive-spacing-1-5)',
              fontSize:
                size === 'lg'
                  ? 'var(--token-primitive-font-size-sm)'
                  : 'var(--token-primitive-font-size-xs)',
              borderRadius: 'var(--token-semantic-radii-pill)',
              border: isActive
                ? 'var(--token-semantic-borders-default) solid var(--token-semantic-colors-border-strong)'
                : 'var(--token-semantic-borders-default) solid transparent',
              backgroundColor: isActive
                ? 'var(--token-semantic-colors-interaction-primary-default)'
                : 'transparent',
              color: isActive
                ? 'var(--token-semantic-colors-interaction-on-primary)'
                : 'var(--token-semantic-colors-text-secondary)',
            }}
          >
            {tab.icon ? <AppIcon name={tab.icon} size={14} /> : null}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function SegmentedControl({
  options,
  selectedValue,
  onChange,
  className = '',
}: {
  options: string[];
  selectedValue: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  const tabs = options.map((opt) => ({ key: opt, label: opt }));
  return (
    <SegmentedTabs
      tabs={tabs}
      activeKey={selectedValue}
      onChange={onChange}
      size="sm"
      className={className}
    />
  );
}

export const TabBar = ScrollableTabs;
export default SegmentedControl;
