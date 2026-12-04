'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { subscriptionApi } from '@/api/subscription';
import { showToast } from '@/stores/toast.store';
import type { ILimitConfig, IPlan, IPlanInput } from '@/types/subscription.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { Skeleton } from '@/design-system/components/Feedback';
import { Input } from '@/design-system/components/Input';
import { Typography } from '@/design-system/components/Typography';
import { ADMIN_PLANS_QUERY_KEY } from '../page';

const LIMIT_CATALOG = [
  { key: 'trips', label: 'Active Trips Limit', unit: 'trips' },
  { key: 'peoplePerTrip', label: 'Members Per Trip', unit: 'travelers' },
  { key: 'stopsPerTrip', label: 'Itinerary Stops Per Trip', unit: 'stops' },
  { key: 'expensesPerTrip', label: 'Expenses Per Trip', unit: 'expenses' },
  { key: 'monthlyReceiptOCR', label: 'Monthly Receipt Scans', unit: 'scans' },
  { key: 'monthlyExports', label: 'Monthly Data Exports', unit: 'exports' },
];

const FEATURE_CATALOG = [
  { key: 'trip_creation', label: 'Allow Trip Creation' },
  { key: 'advanced_analytics', label: 'Trip & Spend Analytics' },
  { key: 'receipt_ocr', label: 'Receipt OCR Scanning' },
  { key: 'expense_export', label: 'CSV / Data Export' },
];

function PlanEditorInner({
  isNew,
  existingPlan,
}: {
  isNew: boolean;
  existingPlan?: IPlan | null;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [keyStr, setKeyStr] = useState(existingPlan?.key || '');
  const [name, setName] = useState(existingPlan?.name || '');
  const [description, setDescription] = useState(existingPlan?.description || '');
  const [status, setStatus] = useState<'active' | 'draft' | 'archived'>(
    existingPlan?.status || 'active',
  );
  const [amount, setAmount] = useState(String(existingPlan?.pricing?.amount ?? 0));
  const [currency, setCurrency] = useState(existingPlan?.pricing?.currency || 'INR');
  const [billingInterval, setBillingInterval] = useState<'free' | 'month' | 'year' | 'lifetime'>(
    existingPlan?.pricing?.billingInterval || 'month',
  );
  const [features, setFeatures] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    FEATURE_CATALOG.forEach((f) => {
      map[f.key] = existingPlan?.features?.[f.key] ?? true;
    });
    return map;
  });
  const [limits, setLimits] = useState<Record<string, ILimitConfig>>(() => {
    const map: Record<string, ILimitConfig> = {};
    LIMIT_CATALOG.forEach((l) => {
      map[l.key] = existingPlan?.limits?.[l.key] || {
        value: 10,
        unlimited: false,
        unit: l.unit,
      };
    });
    return map;
  });

  const saveMutation = useMutation({
    mutationFn: async (payload: IPlanInput) => {
      if (isNew) {
        return subscriptionApi.adminCreatePlan(payload);
      }
      return subscriptionApi.adminUpdatePlan(
        existingPlan?.id || existingPlan?._id || '',
        payload,
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_PLANS_QUERY_KEY });
      showToast.success('Saved', 'Subscription plan configuration saved.');
      router.push('/admin/plans');
    },
    onError: (err: unknown) => {
      showToast.error(
        'Save Failed',
        err instanceof Error ? err.message : 'Unable to save subscription plan.',
      );
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyStr.trim() || !name.trim()) {
      showToast.warning('Missing Info', 'Plan key and display name are required.');
      return;
    }

    saveMutation.mutate({
      key: keyStr.trim().toLowerCase(),
      name: name.trim(),
      description: description.trim(),
      status,
      pricing: {
        amount: Number.parseFloat(amount || '0') || 0,
        currency,
        billingInterval,
      },
      features,
      limits,
      isPublic: true,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          leftIcon={<AppIcon name="arrow-left" size={18} />}
        >
          Plans
        </Button>
        <Typography variant="h1" weight="bold" color="textPrimary">
          {isNew ? 'Create Subscription Plan' : `Edit Plan · ${existingPlan?.name}`}
        </Typography>
      </div>

      <Card variant="outlined" padding="lg" className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Plan Key *"
            placeholder="pro_monthly"
            value={keyStr}
            disabled={!isNew}
            onChangeText={setKeyStr}
          />
          <Input
            label="Plan Name *"
            placeholder="TripSplit Pro"
            value={name}
            onChangeText={setName}
          />
        </div>

        <Input
          label="Description"
          value={description}
          onChangeText={setDescription}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="Price"
            type="number"
            min="0"
            value={amount}
            onChangeText={setAmount}
          />
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-text-secondary">
              Billing Interval
            </label>
            <select
              value={billingInterval}
              onChange={(e) =>
                setBillingInterval(e.target.value as 'free' | 'month' | 'year' | 'lifetime')
              }
              className="w-full rounded-xl border px-3 py-2.5 text-sm"
              style={{
                borderColor: 'var(--token-semantic-colors-border)',
                backgroundColor: 'var(--token-semantic-colors-surface)',
                color: 'var(--token-semantic-colors-text-primary)',
              }}
            >
              <option value="free">Free</option>
              <option value="month">Monthly</option>
              <option value="year">Yearly</option>
              <option value="lifetime">Lifetime</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-text-secondary">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'active' | 'draft' | 'archived')}
              className="w-full rounded-xl border px-3 py-2.5 text-sm"
              style={{
                borderColor: 'var(--token-semantic-colors-border)',
                backgroundColor: 'var(--token-semantic-colors-surface)',
                color: 'var(--token-semantic-colors-text-primary)',
              }}
            >
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>

        <Input label="Currency Code" value={currency} onChangeText={setCurrency} />
      </Card>

      {/* Capabilities */}
      <Card variant="outlined" padding="lg" className="space-y-4">
        <Typography variant="h3" weight="bold" color="textPrimary">
          Enforced Feature Flags
        </Typography>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {FEATURE_CATALOG.map((feat) => {
            const enabled = Boolean(features[feat.key]);
            return (
              <div
                key={feat.key}
                className="flex items-center justify-between rounded-xl border p-3"
                style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
              >
                <Typography variant="body" color="textPrimary">
                  {feat.label}
                </Typography>
                <Button
                  type="button"
                  size="sm"
                  variant={enabled ? 'primary' : 'outline'}
                  onClick={() =>
                    setFeatures((prev) => ({ ...prev, [feat.key]: !enabled }))
                  }
                >
                  {enabled ? 'Enabled' : 'Disabled'}
                </Button>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Quota Limits */}
      <Card variant="outlined" padding="lg" className="space-y-4">
        <Typography variant="h3" weight="bold" color="textPrimary">
          Quota Limits
        </Typography>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {LIMIT_CATALOG.map((lim) => {
            const cfg = limits[lim.key] || { value: 0, unlimited: false, unit: lim.unit };
            return (
              <div
                key={lim.key}
                className="space-y-2 rounded-xl border p-3"
                style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
              >
                <div className="flex items-center justify-between">
                  <Typography variant="body" weight="semibold" color="textPrimary">
                    {lim.label}
                  </Typography>
                  <Button
                    type="button"
                    size="sm"
                    variant={cfg.unlimited ? 'primary' : 'outline'}
                    onClick={() =>
                      setLimits((prev) => ({
                        ...prev,
                        [lim.key]: { ...cfg, unlimited: !cfg.unlimited },
                      }))
                    }
                  >
                    {cfg.unlimited ? 'Unlimited' : 'Capped'}
                  </Button>
                </div>

                {!cfg.unlimited && (
                  <Input
                    type="number"
                    min="0"
                    value={String(cfg.value ?? 0)}
                    onChangeText={(val) =>
                      setLimits((prev) => ({
                        ...prev,
                        [lim.key]: {
                          ...cfg,
                          value: Number.parseInt(val || '0', 10) || 0,
                        },
                      }))
                    }
                  />
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" isLoading={saveMutation.isPending}>
          {isNew ? 'Create Plan' : 'Save Plan Changes'}
        </Button>
      </div>
    </form>
  );
}

export default function AdminPlanDetailPage() {
  const params = useParams();
  const planId = typeof params.id === 'string' ? params.id : '';
  const isNew = planId === 'new';

  const { data: plan, isLoading } = useQuery({
    queryKey: ['admin', 'plan', planId],
    queryFn: async () => {
      const res = await subscriptionApi.adminGetPlan(planId);
      return res.data ?? null;
    },
    enabled: Boolean(planId) && !isNew,
  });

  if (!isNew && isLoading && !plan) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Skeleton height={48} />
        <Skeleton height={280} />
      </div>
    );
  }

  return (
    <PlanEditorInner
      key={isNew ? 'new' : plan?.id || plan?._id || planId}
      isNew={isNew}
      existingPlan={plan}
    />
  );
}
