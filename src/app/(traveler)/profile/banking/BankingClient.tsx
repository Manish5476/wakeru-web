'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { useUpdateBankingDetails } from '@/hooks/useUsers';
import { showToast } from '@/stores/toast.store';
import type { IBankingDetails } from '@/types/user.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { Typography } from '@/design-system/components/Typography';

export function BankingClient() {
  const router = useRouter();
  const { user } = useAuth();
  const { mutate: updateBanking, isPending } = useUpdateBankingDetails();

  const [upiId, setUpiId] = useState<string>(user?.bankingDetails?.upiId || '');
  const [accountNumber, setAccountNumber] = useState<string>(
    user?.bankingDetails?.bankAccount?.accountNumber || '',
  );
  const [ifscCode, setIfscCode] = useState<string>(
    user?.bankingDetails?.bankAccount?.ifscCode || '',
  );
  const [bankName, setBankName] = useState<string>(
    user?.bankingDetails?.bankAccount?.bankName || '',
  );
  const [accountHolderName, setAccountHolderName] = useState<string>(
    user?.bankingDetails?.bankAccount?.accountHolderName || '',
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: IBankingDetails = {};

    if (upiId.trim()) {
      payload.upiId = upiId.trim();
    }

    const hasAnyBankField =
      Boolean(accountNumber.trim()) ||
      Boolean(ifscCode.trim()) ||
      Boolean(bankName.trim()) ||
      Boolean(accountHolderName.trim());

    if (hasAnyBankField) {
      if (
        !accountNumber.trim() ||
        !ifscCode.trim() ||
        !bankName.trim() ||
        !accountHolderName.trim()
      ) {
        showToast.warning(
          'Incomplete Bank Details',
          'Please fill all bank account fields if you wish to save bank details.',
        );
        return;
      }

      payload.bankAccount = {
        accountNumber: accountNumber.trim(),
        ifscCode: ifscCode.trim().toUpperCase(),
        bankName: bankName.trim(),
        accountHolderName: accountHolderName.trim(),
      };
    }

    if (!payload.upiId && !payload.bankAccount) {
      showToast.warning(
        'Empty Details',
        'Please enter either a UPI ID or Bank Account details.',
      );
      return;
    }

    updateBanking(payload, {
      onSuccess: () => {
        showToast.success('Saved', 'Banking details updated successfully.');
        router.back();
      },
      onError: (err: unknown) => {
        showToast.error(
          'Save Failed',
          err instanceof Error ? err.message : 'Unable to save banking details.',
        );
      },
    });
  };

  return (
    <form onSubmit={handleSave} className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          leftIcon={<AppIcon name="arrow-left" size={18} />}
        >
          Back
        </Button>
        <div>
          <Typography variant="h1" weight="bold" color="textPrimary">
            Banking & Payouts
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Configure your UPI ID and bank transfer details for faster trip settlements.
          </Typography>
        </div>
      </div>

      <GlassCard variant="prominent" padding="lg">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <AppIcon name="smartphone" size={18} color="var(--token-semantic-colors-accent)" />
            <Typography variant="h3" weight="bold" color="textPrimary">
              Instant UPI ID
            </Typography>
          </div>
          <Input
            label="UPI ID (VPA)"
            placeholder="name@okhdfcbank"
            value={upiId}
            onChangeText={setUpiId}
          />
        </div>
      </GlassCard>

      <Card variant="outlined" padding="lg" className="space-y-4">
        <div className="flex items-center gap-2">
          <AppIcon name="credit-card" size={18} color="var(--token-semantic-colors-accent)" />
          <Typography variant="h3" weight="bold" color="textPrimary">
            Bank Account Details (Optional)
          </Typography>
        </div>

        <Input
          label="Account Holder Name"
          placeholder="Full legal name"
          value={accountHolderName}
          onChangeText={setAccountHolderName}
        />
        <Input
          label="Bank Name"
          placeholder="e.g. HDFC Bank"
          value={bankName}
          onChangeText={setBankName}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Account Number"
            placeholder="XXXXXXXXXXXX"
            value={accountNumber}
            onChangeText={setAccountNumber}
          />
          <Input
            label="IFSC Code"
            placeholder="HDFC0001234"
            value={ifscCode}
            onChangeText={setIfscCode}
          />
        </div>
      </Card>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          isLoading={isPending}
          leftIcon={<AppIcon name="check" size={16} />}
        >
          Save Banking Details
        </Button>
      </div>
    </form>
  );
}
