'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { vendorApi, formatMinorBigIntToMajor } from '@/api/vendor';
import { useAuth } from '@/features/auth/AuthContext';
import type {
  VendorGstStatement,
  VendorPayoutAccount,
  VendorWalletLedgerEntry,
  VendorWalletSummary,
} from '@/types/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/design-system/components/Card';
import { Button } from '@/design-system/components/Button';
import { Badge } from '@/design-system/components/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/design-system/components/Table';

function formatMoney(major: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(major);
}

export default function VendorPayoutsPage() {
  const { user, vendor } = useAuth();
  const stepUpDialogRef = useRef<HTMLDialogElement | null>(null);
  const dialogHeadingId = useId();

  const [wallet, setWallet] = useState<VendorWalletSummary | null>(null);
  const [ledger, setLedger] = useState<VendorWalletLedgerEntry[]>([]);
  const [gst, setGst] = useState<VendorGstStatement | null>(null);
  const [payoutAccount, setPayoutAccount] = useState<VendorPayoutAccount | null>(null);

  const [accountHolderName, setAccountHolderName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [payoutSchedule, setPayoutSchedule] = useState<'daily' | 'weekly' | 'monthly'>('weekly');

  const [stepUpEmail, setStepUpEmail] = useState('');
  const [stepUpPhrase, setStepUpPhrase] = useState('');
  const [stepUpPassword, setStepUpPassword] = useState('');
  const [stepUpError, setStepUpError] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [withdrawing, setWithdrawing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadFinanceData = useCallback(async () => {
    try {
      const [settingsRes, walletRes, ledgerRes, gstRes] = await Promise.all([
        vendorApi.getPayoutSettings().catch(() => null),
        vendorApi.getWallet().catch(() => null),
        vendorApi.getLedger(1, 25).catch(() => ({ items: [] })),
        vendorApi.getGstStatements().catch(() => null),
      ]);

      const acc = settingsRes?.data?.payoutAccount || null;
      setPayoutAccount(acc);
      if (acc) {
        setAccountHolderName(acc.accountHolderName || '');
        setUpiId(acc.upiId || '');
        setBankName(acc.bankName || '');
        setIfscCode(acc.ifscCode || '');
        if (acc.payoutSchedule === 'daily' || acc.payoutSchedule === 'weekly' || acc.payoutSchedule === 'monthly') {
          setPayoutSchedule(acc.payoutSchedule);
        }
      }
      setWallet(walletRes);
      setLedger(Array.isArray(ledgerRes?.items) ? ledgerRes.items : []);
      setGst(gstRes);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load vendor wallet and payouts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      vendorApi.getPayoutSettings().catch(() => null),
      vendorApi.getWallet().catch(() => null),
      vendorApi.getLedger(1, 25).catch(() => ({ items: [] })),
      vendorApi.getGstStatements().catch(() => null),
    ])
      .then(([settingsRes, walletRes, ledgerRes, gstRes]) => {
        if (!active) return;
        const acc = settingsRes?.data?.payoutAccount || null;
        setPayoutAccount(acc);
        if (acc) {
          setAccountHolderName(acc.accountHolderName || '');
          setUpiId(acc.upiId || '');
          setBankName(acc.bankName || '');
          setIfscCode(acc.ifscCode || '');
          if (acc.payoutSchedule === 'daily' || acc.payoutSchedule === 'weekly' || acc.payoutSchedule === 'monthly') {
            setPayoutSchedule(acc.payoutSchedule);
          }
        }
        setWallet(walletRes);
        setLedger(Array.isArray(ledgerRes?.items) ? ledgerRes.items : []);
        setGst(gstRes);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load vendor wallet and payouts.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currency = wallet?.currency || gst?.currency || 'INR';
  const availableMajor = formatMinorBigIntToMajor(wallet?.walletBalanceMinor);
  const escrowMajor = formatMinorBigIntToMajor(wallet?.pendingEscrowMinor);

  const handleWithdrawBatch = async () => {
    setWithdrawing(true);
    setFeedback(null);
    setError(null);
    try {
      await vendorApi.createPayoutBatch();
      setFeedback('Payout batch initiated to your linked bank/UPI account.');
      await loadFinanceData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Payout batch creation failed.');
    } finally {
      setWithdrawing(false);
    }
  };

  const openStepUpModal = (e: React.FormEvent) => {
    e.preventDefault();
    setStepUpError(null);
    setStepUpEmail(vendor?.email || user?.email || '');
    setStepUpPhrase('');
    setStepUpPassword('');
    stepUpDialogRef.current?.showModal();
  };

  const handleConfirmStepUpAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStepUpError(null);
    setFeedback(null);
    setError(null);
    try {
      await vendorApi.verifyPayoutStepUp({
        ...(stepUpPassword ? { password: stepUpPassword } : {}),
        confirmEmail: stepUpEmail.trim(),
        confirmPhrase: stepUpPhrase.trim(),
      });

      await vendorApi.updatePayoutSettings({
        accountHolderName: accountHolderName.trim(),
        upiId: upiId.trim() || undefined,
        bankName: bankName.trim() || undefined,
        accountNumber: accountNumber.trim() || undefined,
        ifscCode: ifscCode.trim() ? ifscCode.trim().toUpperCase() : undefined,
        payoutSchedule,
      });

      stepUpDialogRef.current?.close();
      setAccountNumber('');
      setFeedback('Payout account updated after server-side step-up verification.');
      await loadFinanceData();
    } catch (err: unknown) {
      setStepUpError(err instanceof Error ? err.message : 'Step-up verification or update failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 sm:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--color-wakeru-text-primary)]">
            Wallet, Escrow Ledger &amp; GST Statements
          </h1>
          <p className="text-sm text-[var(--color-wakeru-text-secondary)] mt-1">
            BigInt minor-unit ledger, nodal escrow releases, payout batches, and SAC tax summaries.
          </p>
        </div>
        {payoutAccount ? (
          <Badge variant={payoutAccount.isVerified ? 'success' : 'default'}>
            {payoutAccount.isVerified ? 'Bank/UPI Verified' : 'Pending KYC Link'}
          </Badge>
        ) : null}
      </div>

      {error ? (
        <div role="status" className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs font-semibold text-rose-600">
          {error}
        </div>
      ) : null}
      {feedback ? (
        <div role="status" className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-700">
          {feedback}
        </div>
      ) : null}

      {loading ? (
        <Card className="p-8 text-sm text-[var(--color-wakeru-text-secondary)]">
          Loading wallet and ledger...
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="pt-5 space-y-2">
                <p className="text-xs font-bold uppercase text-[var(--color-wakeru-text-secondary)]">
                  Available Balance
                </p>
                <p className="text-3xl font-extrabold text-[var(--color-wakeru-primary)]">
                  {formatMoney(availableMajor, currency)}
                </p>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={availableMajor <= 0 || withdrawing}
                  isLoading={withdrawing}
                  onClick={handleWithdrawBatch}
                >
                  Trigger Payout Batch
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-5 space-y-2">
                <p className="text-xs font-bold uppercase text-[var(--color-wakeru-text-secondary)]">
                  Pending Escrow (T+24h)
                </p>
                <p className="text-3xl font-extrabold text-[var(--color-wakeru-text-primary)]">
                  {formatMoney(escrowMajor, currency)}
                </p>
                <p className="text-xs text-[var(--color-wakeru-text-secondary)]">
                  Releases automatically after check-in milestone.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-5 space-y-2">
                <p className="text-xs font-bold uppercase text-[var(--color-wakeru-text-secondary)]">
                  Captured GST Volume
                </p>
                <p className="text-3xl font-extrabold text-[var(--color-wakeru-text-primary)]">
                  {formatMoney(formatMinorBigIntToMajor(gst?.totals?.grossVolumeMinor), currency)}
                </p>
                <p className="text-xs text-[var(--color-wakeru-text-secondary)]">
                  Tax: {formatMoney(formatMinorBigIntToMajor(gst?.totals?.taxTotalMinor), currency)} ·{' '}
                  Fee: {formatMoney(formatMinorBigIntToMajor(gst?.totals?.platformFeeTotalMinor), currency)}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Settlement Account (Step-Up Protected)</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={openStepUpModal} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="acc-holder" className="text-xs font-semibold">
                      Account Holder Name <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="acc-holder"
                      required
                      value={accountHolderName}
                      onChange={e => setAccountHolderName(e.target.value)}
                      className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="acc-upi" className="text-xs font-semibold">
                      UPI ID
                    </label>
                    <input
                      id="acc-upi"
                      value={upiId}
                      onChange={e => setUpiId(e.target.value)}
                      placeholder="name@bank"
                      className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="acc-schedule" className="text-xs font-semibold">
                      Payout Schedule
                    </label>
                    <select
                      id="acc-schedule"
                      value={payoutSchedule}
                      onChange={e => setPayoutSchedule(e.target.value as 'daily' | 'weekly' | 'monthly')}
                      className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="acc-bank" className="text-xs font-semibold">
                      Bank Name
                    </label>
                    <input
                      id="acc-bank"
                      value={bankName}
                      onChange={e => setBankName(e.target.value)}
                      className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="acc-number" className="text-xs font-semibold">
                      Account Number
                    </label>
                    <input
                      id="acc-number"
                      type="text"
                      inputMode="numeric"
                      value={accountNumber}
                      placeholder={
                        payoutAccount?.accountNumberLast4
                          ? `****${payoutAccount.accountNumberLast4}`
                          : 'Enter account number'
                      }
                      onChange={e => setAccountNumber(e.target.value)}
                      className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="acc-ifsc" className="text-xs font-semibold">
                      IFSC Code
                    </label>
                    <input
                      id="acc-ifsc"
                      maxLength={11}
                      value={ifscCode}
                      onChange={e => setIfscCode(e.target.value.toUpperCase())}
                      placeholder="HDFC0001234"
                      className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" variant="primary">
                    Verify &amp; Save Payout Account
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Double-Entry Wallet Ledger</CardTitle>
            </CardHeader>
            <CardContent>
              <div tabIndex={0} role="region" aria-label="Vendor wallet ledger" className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Entry Type</TableHead>
                      <TableHead>Bucket</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Balance After</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ledger.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-6 text-[var(--color-wakeru-text-secondary)]">
                          No ledger entries recorded yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      ledger.map(entry => (
                        <TableRow key={entry.id}>
                          <TableCell className="text-xs whitespace-nowrap">
                            {new Date(entry.createdAt).toLocaleString()}
                          </TableCell>
                          <TableCell className="font-mono text-xs">{entry.entryType}</TableCell>
                          <TableCell className="text-xs">{entry.bucket}</TableCell>
                          <TableCell className="font-bold text-xs">
                            {formatMoney(formatMinorBigIntToMajor(entry.amountMinor), entry.currency || currency)}
                          </TableCell>
                          <TableCell className="text-xs">
                            {formatMoney(formatMinorBigIntToMajor(entry.balanceAfterMinor), entry.currency || currency)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {gst?.sacSummary && gst.sacSummary.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>SAC / HSN Tax Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>SAC/HSN</TableHead>
                      <TableHead>Bookings</TableHead>
                      <TableHead>Gross</TableHead>
                      <TableHead>Platform Fee</TableHead>
                      <TableHead>GST Tax</TableHead>
                      <TableHead>Host Net</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {gst.sacSummary.map(row => (
                      <TableRow key={row.sacHsnCode}>
                        <TableCell className="font-mono font-bold text-xs">{row.sacHsnCode}</TableCell>
                        <TableCell className="text-xs">{row.count}</TableCell>
                        <TableCell className="text-xs">{formatMoney(formatMinorBigIntToMajor(row.grossMinor), currency)}</TableCell>
                        <TableCell className="text-xs">{formatMoney(formatMinorBigIntToMajor(row.platformFeeMinor), currency)}</TableCell>
                        <TableCell className="text-xs">{formatMoney(formatMinorBigIntToMajor(row.taxMinor), currency)}</TableCell>
                        <TableCell className="font-bold text-xs">{formatMoney(formatMinorBigIntToMajor(row.hostNetMinor), currency)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ) : null}
        </>
      )}

      {/* Server-enforced Step-Up Native Dialog */}
      <dialog
        ref={stepUpDialogRef}
        aria-labelledby={dialogHeadingId}
        className="m-auto w-full max-w-md rounded-xl border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface-elevated)] p-6 text-[var(--color-wakeru-text-primary)] shadow-2xl backdrop:bg-black/50"
      >
        <h2 id={dialogHeadingId} className="text-lg font-bold">
          Step-Up Security Verification
        </h2>
        <p className="text-xs text-[var(--color-wakeru-text-secondary)] mt-1">
          Verify your identity before saving changes to settlement bank or UPI details.
        </p>

        <form onSubmit={handleConfirmStepUpAndSave} className="mt-4 space-y-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="stepup-email" className="text-xs font-semibold">
              Registered Email <span aria-hidden="true">*</span>
            </label>
            <input
              id="stepup-email"
              type="email"
              required
              autoFocus
              value={stepUpEmail}
              onChange={e => setStepUpEmail(e.target.value)}
              className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="stepup-phrase" className="text-xs font-semibold">
              Type <span className="font-mono">CONFIRM</span> to authorize <span aria-hidden="true">*</span>
            </label>
            <input
              id="stepup-phrase"
              required
              value={stepUpPhrase}
              onChange={e => setStepUpPhrase(e.target.value)}
              placeholder="CONFIRM"
              className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm font-mono"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="stepup-password" className="text-xs font-semibold">
              Vendor Password (optional for SSO)
            </label>
            <input
              id="stepup-password"
              type="password"
              autoComplete="current-password"
              value={stepUpPassword}
              onChange={e => setStepUpPassword(e.target.value)}
              className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
            />
          </div>

          {stepUpError ? (
            <p role="status" className="text-xs font-semibold text-rose-600">
              {stepUpError}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => stepUpDialogRef.current?.close()}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={saving}>
              Authorize &amp; Save
            </Button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
