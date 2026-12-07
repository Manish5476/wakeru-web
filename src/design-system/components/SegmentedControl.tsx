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
  size?: 'sm' | 'md' | 'lg';
  ariaLabel?: string;
  className?: string;
}

interface TabRailProps<K extends string> extends SegmentedTabsProps<K> {
  stretch: boolean;
}

function TabRail<K extends string>({
  tabs,
  activeKey,
  onChange,
  moreLabel = 'More',
  onMorePress,
  size = 'md',
  ariaLabel = 'Tabs',
  className = '',
  stretch,
}: TabRailProps<K>) {
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const activeEl = tabRefs.current[String(activeKey)];
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, [activeKey]);

  const handleKeyDown = (event: React.KeyboardEvent, index: number) => {
    if (tabs.length < 2) return;

    let nextIndex: number | undefined;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % tabs.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = tabs.length - 1;
    }
    if (nextIndex === undefined) return;

    event.preventDefault();
    const nextTab = tabs[nextIndex];
    if (nextTab) {
      onChange(nextTab.key);
      tabRefs.current[String(nextTab.key)]?.focus();
    }
  };

  const minHeight =
    size === 'lg'
      ? 'var(--token-semantic-sizes-control-lg)'
      : size === 'sm'
        ? 'var(--token-semantic-sizes-control-md)'
        : 'var(--token-semantic-sizes-touch-target-min)';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl border p-1.5 scrollbar-none ${stretch ? 'w-full' : 'w-fit'} ${className}`}
      style={{
        borderColor: 'var(--token-semantic-colors-border-subtle)',
        backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
        boxShadow: 'var(--token-semantic-shadows-card)',
      }}
    >
      {tabs.map((tab, index) => {
        const isActive = tab.key === activeKey;
        return (
          <button
            key={String(tab.key)}
            ref={(element) => {
              tabRefs.current[String(tab.key)] = element;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(tab.key)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-3 font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 ${stretch ? 'flex-1' : ''} ${isActive ? 'shadow-sm' : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'}`}
            style={{
              minHeight,
              borderColor: isActive
                ? 'var(--token-semantic-colors-interaction-primary-default)'
                : 'transparent',
              backgroundColor: isActive
                ? 'var(--token-semantic-colors-interaction-primary-default)'
                : 'transparent',
              color: isActive
                ? 'var(--token-semantic-colors-interaction-on-primary)'
                : 'var(--token-semantic-colors-text-secondary)',
              fontSize:
                size === 'lg'
                  ? 'var(--token-primitive-font-size-sm)'
                  : 'var(--token-primitive-font-size-xs)',
              outlineColor: 'var(--token-semantic-colors-focus-ring)',
              boxShadow: isActive ? 'var(--token-semantic-shadows-raised)' : undefined,
            }}
          >
            {tab.icon ? <AppIcon name={tab.icon} size={15} /> : null}
            <span>{tab.label}</span>
            {tab.count !== undefined ? (
              <span
                className="rounded-full px-1.5 py-0.5 text-[10px] leading-none"
                style={{
                  backgroundColor: isActive
                    ? 'rgba(255, 255, 255, 0.18)'
                    : 'var(--token-semantic-colors-surface-overlay)',
                  color: isActive
                    ? 'var(--token-semantic-colors-interaction-on-primary)'
                    : 'var(--token-semantic-colors-text-tertiary)',
                  fontVariantNumeric: 'var(--token-domain-typography-currency-variant)',
                }}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        );
      })}

      {onMorePress ? (
        <button
          type="button"
          onClick={onMorePress}
          className="shrink-0 rounded-xl px-3 font-semibold transition-colors hover:bg-black/[0.04] focus-visible:outline-2 focus-visible:outline-offset-2 dark:hover:bg-white/[0.06]"
          style={{
            minHeight,
            color: 'var(--token-semantic-colors-text-link)',
            fontSize: 'var(--token-primitive-font-size-xs)',
            outlineColor: 'var(--token-semantic-colors-focus-ring)',
          }}
        >
          {moreLabel}
        </button>
      ) : null}
    </div>
  );
}

export function ScrollableTabs<K extends string = string>(
  props: SegmentedTabsProps<K>,
) {
  return <TabRail {...props} stretch={false} />;
}

export function SegmentedTabs<K extends string = string>(
  props: SegmentedTabsProps<K>,
) {
  if (props.tabs.length > 4 || props.onMorePress) {
    return <ScrollableTabs {...props} />;
  }
  return <TabRail {...props} stretch />;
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
  const tabs = options.map((option) => ({ key: option, label: option }));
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
