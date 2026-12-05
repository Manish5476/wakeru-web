'use client';

import React, { useState } from 'react';
import { vendorApi } from '@/api/vendor';
import { useAuth } from '@/features/auth/AuthContext';
import {
  useCreateVendorPayoutBatch,
  useUpdateVendorPayouts,
  useVendorGstStatements,
  useVendorLedger,
  useVendorPayouts,
  useVendorWallet,
} from '@/hooks/useLocal';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { getRegionMeta, useRegionStore } from '@/stores/region.store';
import { showToast } from '@/stores/toast.store';
import type { VendorGstStatement } from '@/types/local.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { Modal } from '@/design-system/components/Modal';
import { Typography } from '@/design-system/components/Typography';

type ScheduleType = 'daily' | 'weekly' | 'monthly';

interface PayoutAccountShape {
  upiId?: string;
  accountNumberLast4?: string;
  bankAccountNumber?: string;
  ifscCode?: string;
  bankName?: string;
  accountHolderName?: string;
  payoutSchedule?: ScheduleType;
  razorpayLinkedAccountId?: string;
  stripeConnectedAccountId?: string;
  iban?: string;
  swiftCode?: string;
  bankCountry?: string;
  payoutCurrency?: string;
}

type PayoutAccountUpdatePayload = Parameters<typeof vendorApi.updatePayoutSettings>[0];

function minorToMajorSafe(val?: string | number | bigint | null): number {
  if (val === undefined || val === null || val === '') return 0;
  try {
    if (typeof val === 'bigint') return Number(val) / 100;
    const clean = String(val).trim().split('.')[0] || '0';
    return Number(BigInt(clean)) / 100;
  } catch {
    const n = Number(val);
    return Number.isFinite(n) ? n / 100 : 0;
  }
}

function PayoutSettingsForm({
  existing,
  regionCode,
  defaultCurrency,
  defaultCountry,
  onSave,
  saving,
}: {
  existing?: PayoutAccountShape;
  regionCode: string;
  defaultCurrency: string;
  defaultCountry: string;
  onSave: (payload: PayoutAccountUpdatePayload) => void;
  saving: boolean;
}) {
  const isIndia = regionCode === 'IN';
  const [accountHolderName, setAccountHolderName] = useState(
    existing?.accountHolderName || '',
  );
  const [upiId, setUpiId] = useState(existing?.upiId || '');
  const [bankName, setBankName] = useState(existing?.bankName || '');
  const [accountNumber, setAccountNumber] = useState(
    existing?.bankAccountNumber || '',
  );
  const [ifscCode, setIfscCode] = useState(existing?.ifscCode || '');
  const [razorpayLinkedAccountId, setRazorpayLinkedAccountId] = useState(
    existing?.razorpayLinkedAccountId || '',
  );
  const [iban, setIban] = useState(existing?.iban || '');
  const [swiftCode, setSwiftCode] = useState(existing?.swiftCode || '');
  const [bankCountry, setBankCountry] = useState(
    existing?.bankCountry || defaultCountry,
  );
  const [payoutCurrency, setPayoutCurrency] = useState(
    existing?.payoutCurrency || defaultCurrency,
  );
  const [stripeConnectedAccountId, setStripeConnectedAccountId] = useState(
    existing?.stripeConnectedAccountId || '',
  );
  const [schedule, setSchedule] = useState<ScheduleType>(
    existing?.payoutSchedule || 'weekly',
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isIndia) {
      if (
        !upiId.trim() &&
        !razorpayLinkedAccountId.trim() &&
        (!accountNumber.trim() || !ifscCode.trim())
      ) {
        showToast.warning(
          'Incomplete Payout Info',
          'Enter a UPI ID, Razorpay Linked Account, or Bank Account + IFSC.',
        );
        return;
      }
    } else if (!iban.trim() && !stripeConnectedAccountId.trim() && !accountNumber.trim()) {
      showToast.warning(
        'Incomplete Payout Info',
        'Enter an IBAN/Account Number, SWIFT code, or Stripe Connected Account ID.',
      );
      return;
    }

    onSave({
      accountHolderName: accountHolderName.trim() || 'Partner Account',
      payoutSchedule: schedule,
      payoutCurrency: payoutCurrency.trim().toUpperCase() || defaultCurrency,
      bankCountry: bankCountry.trim().toUpperCase() || defaultCountry,
      ...(isIndia
        ? {
            upiId: upiId.trim() || undefined,
            bankName: bankName.trim() || undefined,
            accountNumber: accountNumber.trim() || undefined,
            ifscCode: ifscCode.trim().toUpperCase() || undefined,
            razorpayLinkedAccountId: razorpayLinkedAccountId.trim() || undefined,
          }
        : {
            bankName: bankName.trim() || undefined,
            accountNumber: accountNumber.trim() || undefined,
            iban: iban.trim().toUpperCase() || undefined,
            swiftCode: swiftCode.trim().toUpperCase() || undefined,
            stripeConnectedAccountId: stripeConnectedAccountId.trim() || undefined,
          }),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Typography variant="caption" weight="semibold" color="textSecondary">
          Settlement Frequency ({regionCode} · {payoutCurrency})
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

      {isIndia ? (
        <>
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
              placeholder={
                existing?.accountNumberLast4
                  ? `Saved ending •••• ${existing.accountNumberLast4}`
                  : 'Enter bank account number'
              }
              value={accountNumber}
              onChangeText={setAccountNumber}
            />
            <Input
              label="IFSC Code"
              value={ifscCode}
              onChangeText={setIfscCode}
            />
            <Input
              label="Razorpay Linked Account ID (Optional)"
              placeholder="acc_..."
              value={razorpayLinkedAccountId}
              onChangeText={setRazorpayLinkedAccountId}
            />
          </div>
        </>
      ) : (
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
            label="IBAN / Routing Account"
            placeholder="DE89 3704 ..."
            value={iban}
            onChangeText={setIban}
          />
          <Input
            label="SWIFT / BIC Code"
            placeholder="COBADEFFXXX"
            value={swiftCode}
            onChangeText={setSwiftCode}
          />
          <Input
            label="Bank Country (ISO-2)"
            placeholder={defaultCountry}
            value={bankCountry}
            onChangeText={setBankCountry}
          />
          <Input
            label="Payout Currency"
            placeholder={defaultCurrency}
            value={payoutCurrency}
            onChangeText={setPayoutCurrency}
          />
          <Input
            label="Stripe Connected Account ID (Optional)"
            placeholder="acct_..."
            value={stripeConnectedAccountId}
            onChangeText={setStripeConnectedAccountId}
          />
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" variant="primary" isLoading={saving}>
          Save Payout Account
        </Button>
      </div>
    </form>
  );
}

export default function VendorPayoutsPage() {
  const { user } = useAuth();
  const regionCode = useRegionStore((s) => s.regionCode);
  const regionMeta = getRegionMeta(regionCode);

  const { data: payoutsData, isLoading, refetch } = useVendorPayouts();
  const { data: walletData } = useVendorWallet();
  const { data: ledgerData } = useVendorLedger(1, 15);
  const { data: gstData } = useVendorGstStatements();

  const updatePayouts = useUpdateVendorPayouts();
  const createPayoutBatch = useCreateVendorPayoutBatch();

  const [pendingPayload, setPendingPayload] =
    useState<PayoutAccountUpdatePayload | null>(null);
  const [stepUpOpen, setStepUpOpen] = useState(false);
  const [stepUpPassword, setStepUpPassword] = useState('');
  const [stepUpConfirmEmail, setStepUpConfirmEmail] = useState(
    user?.email || '',
  );
  const [stepUpPhrase, setStepUpPhrase] = useState('');
  const [verifyingStepUp, setVerifyingStepUp] = useState(false);

  const existing = (
    payoutsData as { payoutAccount?: PayoutAccountShape } | undefined
  )?.payoutAccount;
  const displayCurrency =
    walletData?.currency || existing?.payoutCurrency || regionMeta.currency;
  const walletAvailable = minorToMajorSafe(walletData?.walletBalanceMinor);
  const escrowPending = minorToMajorSafe(walletData?.pendingEscrowMinor);
  const completedPayoutsTotal =
    Number(
      (payoutsData as { summary?: { completedEarningsMinor?: number } } | undefined)
        ?.summary?.completedEarningsMinor ?? 0,
    ) / 100;
  const ledgerItems = ledgerData?.items || [];
  const gstReport =
    gstData && !Array.isArray(gstData)
      ? (gstData as VendorGstStatement)
      : undefined;

  const submitPayoutUpdate = async (payload: PayoutAccountUpdatePayload) => {
    try {
      await updatePayouts.mutateAsync(payload);
      showToast.success('Saved', 'Payout account updated.');
      setPendingPayload(null);
      setStepUpOpen(false);
      void refetch();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      const code =
        (err as { code?: string; statusCode?: number })?.code || '';
      const status = (err as { statusCode?: number })?.statusCode;
      if (
        status === 403 ||
        code === 'STEP_UP_REQUIRED' ||
        msg.toLowerCase().includes('step-up')
      ) {
        setPendingPayload(payload);
        setStepUpConfirmEmail(user?.email || '');
        setStepUpOpen(true);
        return;
      }
      showToast.error(
        'Save Failed',
        msg || 'Unable to save payout details.',
      );
    }
  };

  const handleConfirmStepUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingPayload) return;
    setVerifyingStepUp(true);
    try {
      await vendorApi.verifyPayoutStepUp(
        stepUpPassword.trim()
          ? { password: stepUpPassword.trim() }
          : {
              confirmEmail: stepUpConfirmEmail.trim(),
              confirmPhrase: stepUpPhrase.trim().toUpperCase(),
            },
      );
      setStepUpPassword('');
      setStepUpPhrase('');
      await submitPayoutUpdate(pendingPayload);
    } catch (err: unknown) {
      showToast.error(
        'Step-Up Verification Failed',
        err instanceof Error
          ? err.message
          : 'Check your password or email confirmation phrase.',
      );
    } finally {
      setVerifyingStepUp(false);
    }
  };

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
            Payouts, Escrow &amp; Tax
          </Typography>
          <Typography variant="caption" color="textSecondary">
            {regionMeta.flag} {regionMeta.label} ({regionMeta.paymentRail}) · Manage payout destinations, withdrawals, and GST/SAC statements.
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
                showToast.success(
                  'Payout Triggered',
                  'Batch payout request submitted.',
                );
                void refetch();
              },
              onError: (err: unknown) => {
                showToast.error(
                  'Payout Failed',
                  err instanceof Error ? err.message : 'Unable to trigger payout.',
                );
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
              {formatCurrency(walletAvailable, displayCurrency)}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              HELD IN ESCROW
            </Typography>
            <Typography variant="h1" weight="bold" color="textPrimary" className="mt-1">
              {formatCurrency(escrowPending, displayCurrency)}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              COMPLETED PAYOUTS
            </Typography>
            <Typography variant="h1" weight="bold" color="textPrimary" className="mt-1">
              {formatCurrency(completedPayoutsTotal, displayCurrency)}
            </Typography>
          </div>
        </div>
      </GlassCard>

      {/* Payout Account Settings */}
      <Card variant="outlined" padding="lg" className="space-y-4">
        <Typography variant="h3" weight="bold" color="textPrimary">
          {regionCode === 'IN'
            ? 'Bank, UPI & Razorpay Destination'
            : `International Bank & Stripe Connect (${regionCode})`}
        </Typography>
        <PayoutSettingsForm
          key={`${regionCode}-${existing?.upiId || existing?.iban || existing?.bankAccountNumber || 'empty'}`}
          existing={existing}
          regionCode={regionCode}
          defaultCurrency={displayCurrency}
          defaultCountry={regionMeta.defaultCountryCode}
          saving={updatePayouts.isPending || verifyingStepUp}
          onSave={(payload) => void submitPayoutUpdate(payload)}
        />
      </Card>

      {/* GST / Tax & SAC Breakdown */}
      <Card variant="outlined" padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Typography variant="h3" weight="bold" color="textPrimary">
            GST &amp; SAC Tax Statement
          </Typography>
          <Badge variant="info" size="sm">
            SAC {gstReport?.sacSummary?.[0]?.sacHsnCode || '998552'}
          </Badge>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 tabular-nums">
          <div
            className="rounded-xl border p-3"
            style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
          >
            <Typography variant="caption" color="textSecondary">
              Gross Booking Volume
            </Typography>
            <Typography variant="h3" weight="bold" color="textPrimary" className="mt-1">
              {formatCurrency(
                minorToMajorSafe(gstReport?.totals?.grossVolumeMinor),
                gstReport?.currency || displayCurrency,
              )}
            </Typography>
          </div>
          <div
            className="rounded-xl border p-3"
            style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
          >
            <Typography variant="caption" color="textSecondary">
              Total Tax Collected
            </Typography>
            <Typography variant="h3" weight="bold" color="textPrimary" className="mt-1">
              {formatCurrency(
                minorToMajorSafe(gstReport?.totals?.taxTotalMinor),
                gstReport?.currency || displayCurrency,
              )}
            </Typography>
          </div>
          <div
            className="rounded-xl border p-3"
            style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
          >
            <Typography variant="caption" color="textSecondary">
              Tax Categories ({gstReport?.sacSummary?.length ?? 0})
            </Typography>
            <Typography variant="caption" color="textPrimary" className="mt-1 block">
              {(gstReport?.sacSummary || []).length > 0
                ? gstReport!.sacSummary
                    .map((s) => `${s.sacHsnCode}: ${s.count} tx`)
                    .join(' · ')
                : 'No tax filings for active period yet'}
            </Typography>
          </div>
        </div>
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
                    {formatCurrency(
                      minorToMajorSafe(entry.amountMinor),
                      entry.currency || displayCurrency,
                    )}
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

      {/* Step-Up Verification Modal */}
      <Modal
        isOpen={stepUpOpen}
        onClose={() => setStepUpOpen(false)}
        title="Verify Identity Before Updating Payouts"
        size="sm"
      >
        <form onSubmit={(e) => void handleConfirmStepUp(e)} className="space-y-4">
          <Typography variant="caption" color="textSecondary">
            Payout changes require step-up verification. Enter your account password or confirm using your registered partner email.
          </Typography>

          <Input
            label="Partner Password (if set)"
            type="password"
            placeholder="••••••••"
            value={stepUpPassword}
            onChangeText={setStepUpPassword}
          />

          <div className="space-y-3 rounded-xl border p-3" style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}>
            <Typography variant="caption" weight="semibold" color="textSecondary">
              Or confirm SSO identity:
            </Typography>
            <Input
              label="Registered Partner Email"
              type="email"
              value={stepUpConfirmEmail}
              onChangeText={setStepUpConfirmEmail}
            />
            <Input
              label="Type CONFIRM"
              placeholder="CONFIRM"
              value={stepUpPhrase}
              onChangeText={setStepUpPhrase}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStepUpOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={verifyingStepUp}>
              Verify &amp; Save Payouts
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
