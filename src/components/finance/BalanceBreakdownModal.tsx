'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ledgerApi } from '@/api/ledger';
import { formatCurrency } from '@/lib/formatters';
import { AppIcon, type AppIconName } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { Modal } from '@/design-system/components/Modal';
import { Typography } from '@/design-system/components/Typography';

const NUMERIC_STYLE: React.CSSProperties = {
  fontFamily: 'var(--token-semantic-typography-numeric-family)',
  fontVariantNumeric: 'var(--token-semantic-typography-currency-variant)',
};

interface BreakdownRow {
  key: string;
  label: string;
  description: string;
  amount: number;
  sign: '+' | '-';
  icon: AppIconName;
  tone: 'positive' | 'negative';
}

export function BalanceBreakdownModal({
  visible,
  onClose,
  currency = 'INR',
}: {
  visible: boolean;
  onClose: () => void;
  currency?: string;
}) {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['ledger', 'breakdown'],
    queryFn: async () => {
      const res = await ledgerApi.getBreakdown();
      if (!res.success || !res.data) {
        throw new Error(res.message || 'Could not fetch breakdown');
      }
      return res.data;
    },
    enabled: visible,
    staleTime: 30_000,
  });

  const netBalance = data?.netBalance ?? 0;
  const isZero = Math.abs(netBalance) < 0.01;
  const isPositive = !isZero && netBalance > 0;

  const rows: BreakdownRow[] = data
    ? [
        {
          key: 'paid',
          label: 'Total Paid by You',
          description: 'Expenses you covered upfront',
          amount: data.totalPaidByUser,
          sign: '+',
          icon: 'wallet',
          tone: 'positive',
        },
        {
          key: 'share',
          label: 'Your Consumption Share',
          description: 'Your splits across all trip expenses',
          amount: data.userShareOfExpenses,
          sign: '-',
          icon: 'layers',
          tone: 'negative',
        },
        ...(data.settledPaid > 0
          ? [
              {
                key: 'settled-paid',
                label: 'Settlements Paid Out',
                description: 'Confirmed repayments sent by you',
                amount: data.settledPaid,
                sign: '+' as const,
                icon: 'check' as AppIconName,
                tone: 'positive' as const,
              },
            ]
          : []),
        ...(data.settledReceived > 0
          ? [
              {
                key: 'settled-received',
                label: 'Settlements Received',
                description: 'Confirmed repayments collected by you',
                amount: data.settledReceived,
                sign: '-' as const,
                icon: 'check' as AppIconName,
                tone: 'negative' as const,
              },
            ]
          : []),
      ]
    : [];

  return (
    <Modal
      isOpen={visible}
      onClose={onClose}
      title="Balance Calculation"
      description="Deterministic Canonical Ledger Engine"
      size="lg"
      footer={
        <div className="flex items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            isLoading={isFetching && !isLoading}
            onClick={() => void refetch()}
            leftIcon={<AppIcon name="refresh-cw" size={14} />}
          >
            Refresh
          </Button>
          <Button variant="primary" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      }
    >
      {isLoading ? (
        <div className="space-y-4 py-2">
          <Skeleton height={116} />
          <Skeleton height={180} />
        </div>
      ) : isError || !data ? (
        <RetryErrorState
          title="Unable to load calculation data"
          message={
            error instanceof Error
              ? error.message
              : 'Failed to load ledger breakdown'
          }
          onRetry={() => void refetch()}
        />
      ) : (
        <div className="space-y-4">
          {/* Net Position Summary Card */}
          <div
            className="space-y-2 border p-4"
            style={{
              borderRadius: 'var(--token-semantic-radii-card)',
              backgroundColor: isZero
                ? 'var(--token-semantic-colors-surface-sunken)'
                : isPositive
                  ? 'var(--token-semantic-colors-feedback-success-background)'
                  : 'var(--token-semantic-colors-feedback-error-background)',
              borderColor: isZero
                ? 'var(--token-semantic-colors-border-default)'
                : isPositive
                  ? 'var(--token-semantic-colors-feedback-success-border)'
                  : 'var(--token-semantic-colors-feedback-error-border)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Typography variant="overline" weight="bold" color="textSecondary">
                YOUR NET POSITION
              </Typography>
              <Badge
                variant={isZero ? 'neutral' : isPositive ? 'success' : 'danger'}
                size="sm"
              >
                {isZero ? 'Settled Up' : isPositive ? 'Owed to You' : 'You Owe'}
              </Badge>
            </div>

            <p
              className="text-3xl font-extrabold tracking-tight tabular-nums"
              style={{
                ...NUMERIC_STYLE,
                color: isZero
                  ? 'var(--token-semantic-colors-text-primary)'
                  : isPositive
                    ? 'var(--token-semantic-colors-balance-owed-to-me-text)'
                    : 'var(--token-semantic-colors-balance-i-owe-text)',
              }}
            >
              {isZero ? '' : isPositive ? '+' : '-'}
              {formatCurrency(Math.abs(netBalance), currency)}
            </p>

            <Typography variant="bodySm" color="textSecondary">
              {isZero
                ? 'All trip expenses and debts are completely settled up.'
                : isPositive
                  ? `You paid ${formatCurrency(Math.abs(netBalance), currency)} more for group expenses than your share. Friends owe this amount to you.`
                  : `Your shared consumption exceeds what you paid upfront by ${formatCurrency(Math.abs(netBalance), currency)}. You owe this amount to friends.`}
            </Typography>
          </div>

          {/* Itemized Ledger Breakdown */}
          <div className="space-y-2">
            <Typography variant="overline" weight="bold" color="textTertiary">
              HOW THIS WAS CALCULATED
            </Typography>

            <div
              className="overflow-hidden border"
              style={{
                borderRadius: 'var(--token-semantic-radii-card)',
                backgroundColor: 'var(--token-semantic-colors-surface-raised)',
                borderColor: 'var(--token-semantic-colors-border-subtle)',
              }}
            >
              {rows.map((row, idx) => {
                const isPosRow = row.tone === 'positive';
                return (
                  <div
                    key={row.key}
                    className="flex items-center justify-between gap-3 px-3.5 py-3"
                    style={
                      idx > 0
                        ? { borderTop: '1px solid var(--token-semantic-colors-border-subtle)' }
                        : undefined
                    }
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                        style={{
                          backgroundColor: isPosRow
                            ? 'var(--token-semantic-colors-feedback-success-background)'
                            : 'var(--token-semantic-colors-feedback-error-background)',
                          color: isPosRow
                            ? 'var(--token-semantic-colors-feedback-success-text)'
                            : 'var(--token-semantic-colors-feedback-error-text)',
                        }}
                      >
                        <AppIcon name={row.icon} size={14} />
                      </span>
                      <div className="min-w-0">
                        <Typography variant="bodySm" weight="semibold" color="textPrimary" truncate>
                          {row.label}
                        </Typography>
                        <Typography variant="caption" color="textSecondary" truncate>
                          {row.description}
                        </Typography>
                      </div>
                    </div>

                    <span
                      className="shrink-0 text-sm font-bold tabular-nums"
                      style={{
                        ...NUMERIC_STYLE,
                        color: isPosRow
                          ? 'var(--token-semantic-colors-balance-owed-to-me-text)'
                          : 'var(--token-semantic-colors-balance-i-owe-text)',
                      }}
                    >
                      {row.sign}
                      {formatCurrency(Math.abs(row.amount), currency)}
                    </span>
                  </div>
                );
              })}

              {/* Resulting Net Footer Row */}
              <div
                className="flex items-center justify-between gap-3 px-3.5 py-3"
                style={{
                  borderTop: '1px solid var(--token-semantic-colors-border-default)',
                  backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                }}
              >
                <Typography variant="bodySm" weight="bold" color="textPrimary">
                  Resulting Net Balance
                </Typography>
                <span
                  className="shrink-0 text-sm font-extrabold tabular-nums"
                  style={{
                    ...NUMERIC_STYLE,
                    color: isZero
                      ? 'var(--token-semantic-colors-text-primary)'
                      : isPositive
                        ? 'var(--token-semantic-colors-balance-owed-to-me-text)'
                        : 'var(--token-semantic-colors-balance-i-owe-text)',
                  }}
                >
                  {isZero ? '' : isPositive ? '+' : '-'}
                  {formatCurrency(Math.abs(netBalance), currency)}
                </span>
              </div>
            </div>
          </div>

          {/* Formula Reference */}
          {data.formula ? (
            <div
              className="flex items-start gap-2.5 border p-3"
              style={{
                borderRadius: 'var(--token-semantic-radii-control)',
                backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                borderColor: 'var(--token-semantic-colors-border-subtle)',
              }}
            >
              <AppIcon
                name="info"
                size={15}
                color="var(--token-semantic-colors-text-secondary)"
                className="mt-0.5 shrink-0"
              />
              <code
                className="block text-xs leading-relaxed"
                style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
              >
                {data.formula}
              </code>
            </div>
          ) : null}
        </div>
      )}
    </Modal>
  );
}// 'use client';

// import React from 'react';
// import { useQuery } from '@tanstack/react-query';
// import { ledgerApi } from '@/api/ledger';
// import { formatCurrency } from '@/lib/formatters';
// import { AppIcon } from '@/design-system/components/AppIcon';
// import { Button } from '@/design-system/components/Button';
// import { RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
// import { Modal } from '@/design-system/components/Modal';
// import { Typography } from '@/design-system/components/Typography';

// export function BalanceBreakdownModal({
//   visible,
//   onClose,
//   currency = 'INR',
// }: {
//   visible: boolean;
//   onClose: () => void;
//   currency?: string;
// }) {
//   const { data, isLoading, isError, error, refetch } = useQuery({
//     queryKey: ['ledger', 'breakdown'],
//     queryFn: async () => {
//       const res = await ledgerApi.getBreakdown();
//       if (!res.success || !res.data) {
//         throw new Error(res.message || 'Could not fetch breakdown');
//       }
//       return res.data;
//     },
//     enabled: visible,
//     staleTime: 30_000,
//   });

//   const netBalance = data?.netBalance ?? 0;
//   const isPositive = netBalance > 0;
//   const isZero = Math.abs(netBalance) < 0.01;

//   return (
//     <Modal
//       isOpen={visible}
//       onClose={onClose}
//       title="Balance Calculation"
//       description="Deterministic Canonical Ledger Engine"
//       size="lg"
//     >
//       {isLoading ? (
//         <div className="space-y-4 py-4">
//           <Skeleton height={110} />
//           <Skeleton height={160} />
//         </div>
//       ) : isError || !data ? (
//         <RetryErrorState
//           title="Unable to load calculation data"
//           message={
//             error instanceof Error
//               ? error.message
//               : 'Failed to load ledger breakdown'
//           }
//           onRetry={() => void refetch()}
//         />
//       ) : (
//         <div className="space-y-5">
//           <div
//             className="rounded-2xl border p-4 space-y-2"
//             style={{
//               backgroundColor: isZero
//                 ? 'var(--token-semantic-colors-surface-sunken)'
//                 : isPositive
//                   ? 'var(--token-semantic-colors-feedback-success-background)'
//                   : 'var(--token-semantic-colors-feedback-error-background)',
//               borderColor: isZero
//                 ? 'var(--token-semantic-colors-border-default)'
//                 : isPositive
//                   ? 'var(--token-semantic-colors-feedback-success-border)'
//                   : 'var(--token-semantic-colors-feedback-error-border)',
//             }}
//           >
//             <Typography variant="overline" weight="bold" color="textSecondary">
//               YOUR NET POSITION
//             </Typography>
//             <p
//               className="text-3xl font-extrabold"
//               style={{
//                 fontVariantNumeric: 'var(--token-domain-typography-currency-variant)',
//                 color: isZero
//                   ? 'var(--token-semantic-colors-text-primary)'
//                   : isPositive
//                     ? 'var(--token-domain-colors-balance-positive)'
//                     : 'var(--token-domain-colors-balance-negative)',
//               }}
//             >
//               {isZero ? '' : isPositive ? '+' : '-'}
//               {formatCurrency(Math.abs(netBalance), currency)}
//             </p>
//             <Typography variant="bodySm" color="textPrimary">
//               {isZero
//                 ? 'All trip expenses and debts are completely settled up.'
//                 : isPositive
//                   ? `You have paid ${formatCurrency(Math.abs(netBalance), currency)} more for group expenses than your personal share. Your friends owe this amount to you.`
//                   : `You have consumed ${formatCurrency(Math.abs(netBalance), currency)} more in shared expenses than you paid upfront. You owe this amount to your friends.`}
//             </Typography>
//           </div>

//           <div className="space-y-2">
//             <Typography variant="overline" weight="bold" color="textSecondary">
//               HOW THIS WAS CALCULATED
//             </Typography>
//             <div
//               className="rounded-xl border divide-y"
//               style={{
//                 backgroundColor: 'var(--token-semantic-colors-surface-elevated)',
//                 borderColor: 'var(--token-semantic-colors-border-default)',
//               }}
//             >
//               <div className="flex items-center justify-between p-3.5 gap-3">
//                 <div>
//                   <Typography variant="bodySm" weight="semibold" color="textPrimary">
//                     Total Paid by You
//                   </Typography>
//                   <Typography variant="caption" color="textSecondary">
//                     Expenses you covered upfront
//                   </Typography>
//                 </div>
//                 <Typography variant="bodySm" weight="bold" color="success">
//                   +{formatCurrency(data.totalPaidByUser, currency)}
//                 </Typography>
//               </div>

//               <div className="flex items-center justify-between p-3.5 gap-3">
//                 <div>
//                   <Typography variant="bodySm" weight="semibold" color="textPrimary">
//                     Your Consumption Share
//                   </Typography>
//                   <Typography variant="caption" color="textSecondary">
//                     Your splits across all trip expenses
//                   </Typography>
//                 </div>
//                 <Typography variant="bodySm" weight="bold" color="danger">
//                   -{formatCurrency(data.userShareOfExpenses, currency)}
//                 </Typography>
//               </div>

//               {data.settledPaid > 0 ? (
//                 <div className="flex items-center justify-between p-3.5 gap-3">
//                   <div>
//                     <Typography variant="bodySm" weight="semibold" color="textPrimary">
//                       Settlements Paid Out
//                     </Typography>
//                     <Typography variant="caption" color="textSecondary">
//                       Confirmed repayments sent by you
//                     </Typography>
//                   </div>
//                   <Typography variant="bodySm" weight="bold" color="success">
//                     +{formatCurrency(data.settledPaid, currency)}
//                   </Typography>
//                 </div>
//               ) : null}

//               {data.settledReceived > 0 ? (
//                 <div className="flex items-center justify-between p-3.5 gap-3">
//                   <div>
//                     <Typography variant="bodySm" weight="semibold" color="textPrimary">
//                       Settlements Received
//                     </Typography>
//                     <Typography variant="caption" color="textSecondary">
//                       Confirmed repayments collected by you
//                     </Typography>
//                   </div>
//                   <Typography variant="bodySm" weight="bold" color="danger">
//                     -{formatCurrency(data.settledReceived, currency)}
//                   </Typography>
//                 </div>
//               ) : null}
//             </div>
//           </div>

//           {data.formula ? (
//             <div
//               className="flex items-start gap-2 rounded-xl border p-3"
//               style={{
//                 backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
//                 borderColor: 'var(--token-semantic-colors-border-subtle)',
//               }}
//             >
//               <AppIcon
//                 name="info"
//                 size={16}
//                 color="var(--token-semantic-colors-text-secondary)"
//                 className="shrink-0 mt-0.5"
//               />
//               <Typography variant="caption" color="textSecondary">
//                 {data.formula}
//               </Typography>
//             </div>
//           ) : null}

//           <div className="flex justify-end">
//             <Button variant="primary" size="md" onClick={onClose}>
//               Done
//             </Button>
//           </div>
//         </div>
//       )}
//     </Modal>
//   );
// }
