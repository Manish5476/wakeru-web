'use client';

import React, { useState } from 'react';
import {
  useCreateVendorPayoutBatch,
  useUpdateVendorPayouts,
  useVendorGstStatements,
  useVendorLedger,
  useVendorPayouts,
  useVendorWallet,
} from '@/hooks/useLocal';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { Typography } from '@/design-system/components/Typography';

type ScheduleType = 'daily' | 'weekly' | 'monthly';

interface PayoutAccountShape {
  upiId?: string;
  bankAccountNumber?: string;
  ifscCode?: string;
  bankName?: string;
  accountHolderName?: string;
  payoutSchedule?: ScheduleType;
}

interface PayoutAccountUpdatePayload {
  accountHolderName: string;
  upiId?: string;
  bankName?: string;
  accountNumber?: string;
  ifscCode?: string;
  payoutSchedule?: ScheduleType;
}

function PayoutSettingsForm({
  existing,
  onSave,
  saving,
}: {
  existing?: PayoutAccountShape;
  onSave: (payload: PayoutAccountUpdatePayload) => void;
  saving: boolean;
}) {
  const [accountHolderName, setAccountHolderName] = useState(existing?.accountHolderName || '');
  const [upiId, setUpiId] = useState(existing?.upiId || '');
  const [bankName, setBankName] = useState(existing?.bankName || '');
  const [accountNumber, setAccountNumber] = useState(existing?.bankAccountNumber || '');
  const [ifscCode, setIfscCode] = useState(existing?.ifscCode || '');
  const [schedule, setSchedule] = useState<ScheduleType>(existing?.payoutSchedule || 'weekly');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!upiId.trim() && (!accountNumber.trim() || !ifscCode.trim())) {
      showToast.warning('Incomplete Payout Info', 'Enter either a UPI ID or full bank details.');
      return;
    }

    onSave({
      accountHolderName: accountHolderName.trim() || 'Partner Account',
      upiId: upiId.trim() || undefined,
      bankName: bankName.trim() || undefined,
      accountNumber: accountNumber.trim() || undefined,
      ifscCode: ifscCode.trim().toUpperCase() || undefined,
      payoutSchedule: schedule,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Typography variant="caption" weight="semibold" color="textSecondary">
          Settlement Frequency
        </Typography>
        <div className="flex flex-wrap gap-2">
          {(['daily', 'weekly', 'monthly'] as const).map((s) => (
            <Button
              key={s}
              type="button"
              size="sm"
              variant={schedule === s ? 'primary' : 'outline'}
              onClick={() => setSchedule(s)}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </Button>
          ))}
        </div>
      </div>

      <Input
        label="UPI VPA (Optional)"
        placeholder="business@okaxis"
        value={upiId}
        onChangeText={setUpiId}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Account Holder"
          value={accountHolderName}
          onChangeText={setAccountHolderName}
        />
        <Input
          label="Bank Name"
          value={bankName}
          onChangeText={setBankName}
        />
        <Input
          label="Account Number"
          value={accountNumber}
          onChangeText={setAccountNumber}
        />
        <Input
          label="IFSC Code"
          value={ifscCode}
          onChangeText={setIfscCode}
        />
      </div>

      <div className="flex justify-end">
        <Button type="submit" variant="primary" isLoading={saving}>
          Save Payout Account
        </Button>
      </div>
    </form>
  );
}

export default function VendorPayoutsPage() {
  const { data: payoutsData, isLoading, refetch } = useVendorPayouts();
  const { data: walletData } = useVendorWallet();
  const { data: ledgerData } = useVendorLedger(1, 15);
  const { data: gstData } = useVendorGstStatements();

  const updatePayouts = useUpdateVendorPayouts();
  const createPayoutBatch = useCreateVendorPayoutBatch();

  const existing = (payoutsData as { payoutAccount?: PayoutAccountShape } | undefined)?.payoutAccount;
  const walletAvailable = Number(walletData?.walletBalanceMinor ?? 0) / 100;
  const escrowPending = Number(walletData?.pendingEscrowMinor ?? 0) / 100;
  const ledgerItems = ledgerData?.items || [];
  const gstList = Array.isArray(gstData) ? gstData : [];

  if (isLoading && !payoutsData) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton height={48} />
        <Skeleton height={160} />
        <Skeleton height={240} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Typography variant="h1" weight="bold" color="textPrimary">
            Payouts, Escrow & GST
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Manage bank payout destinations, trigger batch settlements, and inspect GST statements.
          </Typography>
        </div>

        <Button
          variant="primary"
          size="sm"
          disabled={walletAvailable <= 0}
          isLoading={createPayoutBatch.isPending}
          onClick={() =>
            createPayoutBatch.mutate(undefined, {
              onSuccess: () => {
                showToast.success('Payout Triggered', 'Batch payout request submitted.');
                void refetch();
              },
            })
          }
          leftIcon={<AppIcon name="send" size={16} />}
        >
          Withdraw Available Balance
        </Button>
      </div>

      {/* Wallet KPIs */}
      <GlassCard variant="prominent" padding="lg">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 tabular-nums">
          <div>
            <Typography variant="caption" color="textSecondary">
              AVAILABLE FOR PAYOUT
            </Typography>
            <Typography variant="h1" weight="bold" color="textPrimary" className="mt-1">
              {formatCurrency(walletAvailable, 'INR')}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              HELD IN ESCROW
            </Typography>
            <Typography variant="h1" weight="bold" color="textPrimary" className="mt-1">
              {formatCurrency(escrowPending, 'INR')}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              GST STATEMENTS
            </Typography>
            <Typography variant="h1" weight="bold" color="textPrimary" className="mt-1">
              {gstList.length} Periods
            </Typography>
          </div>
        </div>
      </GlassCard>

      {/* Payout Account Settings */}
      <Card variant="outlined" padding="lg" className="space-y-4">
        <Typography variant="h3" weight="bold" color="textPrimary">
          Bank & UPI Destination
        </Typography>
        <PayoutSettingsForm
          key={existing?.upiId || existing?.bankAccountNumber || 'empty'}
          existing={existing}
          saving={updatePayouts.isPending}
          onSave={(payload) =>
            updatePayouts.mutate(payload, {
              onSuccess: () => {
                showToast.success('Saved', 'Payout account updated.');
                void refetch();
              },
              onError: (err: unknown) => {
                showToast.error(
                  'Save Failed',
                  err instanceof Error ? err.message : 'Unable to save payout details.',
                );
              },
            })
          }
        />
      </Card>

      {/* Ledger History */}
      <Card variant="outlined" padding="md" className="space-y-3">
        <Typography variant="h3" weight="bold" color="textPrimary">
          Recent Wallet Ledger
        </Typography>
        {ledgerItems.length === 0 ? (
          <Typography variant="caption" color="textSecondary">
            Escrow credits and payout transfers appear here.
          </Typography>
        ) : (
          <div className="space-y-2">
            {ledgerItems.map((entry, idx) => (
              <div
                key={entry.id || idx}
                className="flex items-center justify-between rounded-xl border p-3 text-sm"
                style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
              >
                <div>
                  <Typography variant="body" weight="semibold" color="textPrimary">
                    {entry.entryType || 'Ledger Entry'}
                  </Typography>
                  {entry.createdAt && (
                    <Typography variant="caption" color="textSecondary">
                      {formatDate(entry.createdAt)}
                    </Typography>
                  )}
                </div>
                <div className="text-right tabular-nums">
                  <Typography variant="body" weight="bold" color="textPrimary">
                    {formatCurrency(Number(entry.amountMinor || 0) / 100, 'INR')}
                  </Typography>
                  <Badge variant="info" size="sm">
                    {entry.entryType || 'ENTRY'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
