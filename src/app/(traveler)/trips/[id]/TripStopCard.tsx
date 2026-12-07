import Link from 'next/link';
import { formatCurrency, formatDateRange } from '@/lib/formatters';
import type { IStop } from '@/types/trip.types';
import { AppIcon } from '@/design-system/components/AppIcon';

export function TripStopCard({
  stop,
  index,
  tripId,
  baseCurrency,
}: {
  stop: IStop;
  index: number;
  tripId: string;
  baseCurrency: string;
}) {
  const spentLocal = stop.totalSpentLocal ?? 0;
  const budget = stop.budget ?? 0;
  const spentRatio = budget > 0 ? spentLocal / budget : 0;

  return (
    <Link
      href={`/trips/${tripId}/stops/${stop._id || stop.id}`}
      className="group block min-w-0 overflow-hidden rounded-[24px] border p-4 text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 sm:p-5"
      style={{
        borderColor: 'var(--token-semantic-colors-border-subtle)',
        backgroundColor: 'var(--token-semantic-colors-surface-overlay)',
        boxShadow: 'var(--token-semantic-shadows-card)',
        outlineColor: 'var(--token-semantic-colors-focus-ring)',
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-2xl transition-transform duration-200 group-hover:scale-105"
          style={{
            backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
          }}
        >
          {stop.emoji || '📍'}
        </span>
        <span
          className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em]"
          style={{
            borderColor: 'var(--token-semantic-colors-border-subtle)',
            color: 'var(--token-semantic-colors-text-secondary)',
          }}
        >
          Stop {String(index + 1).padStart(2, '0')}
          {stop.countryCode ? ` · ${stop.countryCode}` : ''}
        </span>
        <AppIcon
          name="arrow-up-right"
          size={17}
          color="var(--token-semantic-colors-text-tertiary)"
        />
      </div>

      <div className="mt-4">
        <h3
          className="truncate text-lg font-bold"
          style={{ color: 'var(--token-semantic-colors-text-primary)' }}
        >
          {stop.city || stop.name}
        </h3>
        <p
          className="mt-1 flex items-center gap-1.5 truncate text-xs"
          style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
        >
          <AppIcon name="calendar" size={13} />
          {formatDateRange(stop.startDate, stop.endDate)}
          <span aria-hidden="true">·</span>
          {stop.country || stop.currency || baseCurrency}
        </p>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <p
            className="font-mono text-[9px] uppercase tracking-[0.15em]"
            style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
          >
            Local spend
          </p>
          <p
            className="mt-1 text-base font-extrabold"
            style={{ color: 'var(--token-semantic-colors-text-primary)' }}
          >
            {formatCurrency(spentLocal, stop.currency || baseCurrency)}
          </p>
        </div>
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10px] font-semibold"
          style={{
            backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
            color: 'var(--token-semantic-colors-text-secondary)',
          }}
        >
          <AppIcon name="receipt" size={12} />
          {stop.expenseCount ?? 0} expenses
        </span>
      </div>

      <div
        className="mt-4 border-t pt-3"
        style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
      >
        {budget > 0 ? (
          <>
            <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px]">
              <span style={{ color: 'var(--token-semantic-colors-text-secondary)' }}>
                Stop budget
              </span>
              <span style={{ color: 'var(--token-semantic-colors-text-primary)' }}>
                {formatCurrency(budget, stop.currency || baseCurrency)}
              </span>
            </div>
            <div
              className="h-1.5 overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--token-semantic-colors-surface-sunken)' }}
            >
              <span
                className="block h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(spentRatio * 100, 100)}%`,
                  backgroundColor:
                    spentRatio > 1
                      ? 'var(--token-semantic-colors-feedback-danger)'
                      : 'var(--token-semantic-colors-interaction-primary-default)',
                }}
              />
            </div>
            <p
              className="mt-1.5 text-right text-[10px]"
              style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
            >
              {spentRatio > 1
                ? `${formatCurrency(spentLocal - budget, stop.currency || baseCurrency)} over budget`
                : `${formatCurrency(budget - spentLocal, stop.currency || baseCurrency)} remaining`}
            </p>
          </>
        ) : (
          <div className="flex items-center justify-between gap-2 text-xs">
            <span style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}>
              Base equivalent
            </span>
            <span
              className="font-bold"
              style={{ color: 'var(--token-semantic-colors-interaction-primary-default)' }}
            >
              {formatCurrency(stop.totalSpentBase ?? 0, baseCurrency)}
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}

export default TripStopCard;
