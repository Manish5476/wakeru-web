'use client';

import React from 'react';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Typography } from '@/design-system/components/Typography';

export interface BarChartDatum {
  label: string;
  value: number;
  color?: string;
}

export interface SimpleBarChartProps {
  data: BarChartDatum[];
  maxValue?: number;
  height?: number;
  showValues?: boolean;
  caption?: string;
}

function formatCompactValue(value: number): string {
  if (value >= 10_000_000) return `${(value / 10_000_000).toFixed(1)}Cr`;
  if (value >= 100_000) return `${(value / 100_000).toFixed(1)}L`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(Math.round(value));
}

export function SimpleBarChart({
  data,
  maxValue,
  height = 160,
  showValues = true,
  caption = 'Spending bar chart',
}: SimpleBarChartProps) {
  const max = maxValue || Math.max(...data.map((d) => d.value), 1);

  return (
    <figure aria-label={caption} className="w-full">
      <div
        className="w-full flex items-end justify-around gap-2"
        style={{ height: `${height}px` }}
      >
        {data.map((item, index) => {
          const ratio = max > 0 ? Math.max(0, Math.min(1, item.value / max)) : 0;
          // Perceptual hybrid scale (linear + sqrt + floor) keeps low months readable beside large spikes
          const pct =
            item.value > 0
              ? Math.max(16, Math.min(78, Math.round(ratio * 32 + Math.sqrt(ratio) * 46)))
              : 4;
          const color =
            item.value > 0
              ? item.color || 'var(--token-semantic-colors-interaction-primary-default)'
              : 'var(--token-semantic-colors-border-default)';

          return (
            <div
              key={`${item.label}-${index}`}
              className="flex-1 flex flex-col items-center justify-end h-full min-w-0"
              style={{ gap: 'var(--token-primitive-spacing-1)' }}
            >
              {showValues ? (
                <span
                  className="text-xs font-semibold truncate"
                  style={{
                    color:
                      item.value > 0
                        ? 'var(--token-semantic-colors-text-secondary)'
                        : 'var(--token-semantic-colors-text-tertiary)',
                    fontVariantNumeric: 'var(--token-domain-typography-currency-variant)',
                  }}
                >
                  {item.value > 0 ? formatCompactValue(item.value) : '0'}
                </span>
              ) : null}
              <div
                className="w-full max-w-8 transition-all"
                style={{
                  height: item.value > 0 ? `${pct}%` : '4px',
                  minHeight: item.value > 0 ? '14px' : '4px',
                  backgroundColor: color,
                  borderTopLeftRadius: 'var(--token-semantic-radii-control)',
                  borderTopRightRadius: 'var(--token-semantic-radii-control)',
                  borderBottomLeftRadius: item.value > 0 ? undefined : 'var(--token-semantic-radii-control)',
                  borderBottomRightRadius: item.value > 0 ? undefined : 'var(--token-semantic-radii-control)',
                  transitionDuration: 'var(--token-semantic-motion-duration-normal)',
                }}
              />
              <span
                className="text-xs font-medium truncate max-w-full"
                style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
              >
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
      <figcaption className="sr-only">{caption}</figcaption>
    </figure>
  );
}

export interface DonutChartDatum {
  label: string;
  value: number;
  color: string;
  percentage: number;
}

export interface SimpleDonutProps {
  data: DonutChartDatum[];
  size?: number;
  totalLabel?: string;
  totalValue?: string;
  showLegend?: boolean;
  caption?: string;
}

export function SimpleDonut({
  data,
  size = 160,
  totalLabel = 'Total',
  totalValue = '0',
  showLegend = true,
  caption = 'Category distribution donut chart',
}: SimpleDonutProps) {
  const segments = data.slice(0, 6).filter((s) => s.value > 0);
  const total = segments.reduce((sum, s) => sum + s.value, 0);

  if (segments.length === 0 || total <= 0) {
    return (
      <div className="flex flex-col items-center justify-center py-4">
        <div
          className="rounded-full border flex flex-col items-center justify-center p-4 text-center"
          style={{
            width: `${size}px`,
            height: `${size}px`,
            backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
            borderColor: 'var(--token-semantic-colors-border-default)',
          }}
        >
          <AppIcon
            name="pie-chart"
            size={28}
            color="var(--token-semantic-colors-text-tertiary)"
          />
          <Typography variant="caption" color="textSecondary" align="center" className="mt-1">
            No data available
          </Typography>
        </div>
      </div>
    );
  }

  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const segmentsWithOffsets = segments.reduce<
    Array<{ seg: DonutChartDatum; segLen: number; offset: number }>
  >((acc, seg) => {
    const prevSum = acc.reduce((s, item) => s + item.seg.value, 0);
    const fraction = seg.value / total;
    acc.push({
      seg,
      segLen: fraction * circumference,
      offset: -(prevSum / total) * circumference,
    });
    return acc;
  }, []);

  return (
    <figure aria-label={caption} className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative shrink-0" style={{ width: `${size}px`, height: `${size}px` }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          {segmentsWithOffsets.map(({ seg, segLen, offset }, idx) => (
            <circle
              key={`${seg.label}-${idx}`}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${segLen} ${circumference}`}
              strokeDashoffset={offset}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          <span
            className="text-sm font-extrabold"
            style={{
              color: 'var(--token-semantic-colors-text-primary)',
              fontVariantNumeric: 'var(--token-domain-typography-currency-variant)',
            }}
          >
            {totalValue}
          </span>
          <span
            className="text-xs font-medium"
            style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
          >
            {totalLabel}
          </span>
        </div>
      </div>

      {showLegend ? (
        <ul className="flex-1 w-full space-y-2">
          {segments.map((seg, idx) => (
            <li key={`${seg.label}-legend-${idx}`} className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  aria-hidden="true"
                  className="inline-block rounded-full shrink-0"
                  style={{
                    width: 'var(--token-primitive-spacing-2-5)',
                    height: 'var(--token-primitive-spacing-2-5)',
                    backgroundColor: seg.color,
                  }}
                />
                <span
                  className="font-medium truncate"
                  style={{ color: 'var(--token-semantic-colors-text-primary)' }}
                >
                  {seg.label}
                </span>
              </div>
              <span
                className="font-bold shrink-0"
                style={{
                  color: 'var(--token-semantic-colors-text-secondary)',
                  fontVariantNumeric: 'var(--token-domain-typography-currency-variant)',
                }}
              >
                {Math.round(seg.percentage)}%
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <figcaption className="sr-only">{caption}</figcaption>
    </figure>
  );
}
