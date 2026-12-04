'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { subscriptionApi } from '@/api/subscription';
import { useEntitlements, usePublicPlans } from '@/hooks/useEntitlements';
import { formatCurrency } from '@/lib/formatters';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import type { IPlan } from '@/types/subscription.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Modal } from '@/design-system/components/Modal';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

export function PlansClient() {
  const router = useRouter();
  const { planKey: currentPlanKey, isPaid, refetchEntitlements } = useEntitlements();
  const { data: plans = [], isLoading } = usePublicPlans();

  const [billingCycle, setBillingCycle] = useState<'month' | 'year'>('month');
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');
  const [checkoutPlan, setCheckoutPlan] = useState<IPlan | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCanceling, setIsCanceling] = useState(false);

  const getPlanPrice = (plan: IPlan): number => {
    const tier = plan.pricing?.tiers?.[currency];
    if (tier) {
      return billingCycle === 'year'
        ? (tier.yearlyAmount ?? tier.amount * 12)
        : tier.amount;
    }
    if (plan.pricing?.currency === currency || !plan.pricing?.currency) {
      return billingCycle === 'year'
        ? (plan.pricing?.yearlyAmount ?? (plan.pricing?.amount ?? 0) * 12)
        : (plan.pricing?.amount ?? 0);
    }
    return plan.pricing?.amount ?? 0;
  };

  const handleConfirmCheckout = async () => {
    if (!checkoutPlan) return;
    setIsProcessing(true);
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const res = await subscriptionApi.createCheckout(
        checkoutPlan.key,
        billingCycle,
        currency,
        {
          successUrl: `${origin}/plans?checkout=success`,
          cancelUrl: `${origin}/plans?checkout=canceled`,
        },
      );
      const url = res.data?.checkoutUrl;
      if (url && !url.includes('mock')) {
        window.location.href = url;
        return;
      }
      setCheckoutPlan(null);
      await refetchEntitlements();
      showToast.success('Plan Updated', `Activated ${checkoutPlan.name}.`);
    } catch (err: unknown) {
      showToast.error(
        'Checkout Error',
        err instanceof Error ? err.message : 'Unable to start checkout session.',
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancelSubscription = () => {
    showConfirmDialog({
      title: 'Cancel Subscription?',
      message: 'Your paid entitlements stay active through the end of the current billing period.',
      confirmLabel: 'Cancel Subscription',
      destructive: true,
      onConfirm: async () => {
        setIsCanceling(true);
        try {
          await subscriptionApi.cancelSubscription();
          await refetchEntitlements();
          showToast.info('Cancelled', 'Auto-renewal disabled for your subscription.');
        } finally {
          setIsCanceling(false);
        }
      },
    });
  };

  if (isLoading && plans.length === 0) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton height={48} />
        <Skeleton height={280} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            leftIcon={<AppIcon name="arrow-left" size={18} />}
          >
            Back
          </Button>
          <div>
            <Typography variant="h1" weight="bold" color="textPrimary">
              Membership Plans
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Upgrade storage limits, AI receipt scanning, multi-currency analytics, and team exports.
            </Typography>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={currency === 'INR' ? 'primary' : 'outline'}
            onClick={() => setCurrency('INR')}
          >
            INR ₹
          </Button>
          <Button
            size="sm"
            variant={currency === 'USD' ? 'primary' : 'outline'}
            onClick={() => setCurrency('USD')}
          >
            USD $
          </Button>
          {isPaid && (
            <Button
              size="sm"
              variant="danger"
              isLoading={isCanceling}
              onClick={handleCancelSubscription}
            >
              Cancel Plan
            </Button>
          )}
        </div>
      </div>

      <SegmentedTabs<'month' | 'year'>
        tabs={[
          { key: 'month', label: 'Monthly Billing' },
          { key: 'year', label: 'Annual Billing (Save)' },
        ]}
        activeKey={billingCycle}
        onChange={setBillingCycle}
      />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent = plan.key === currentPlanKey;
          const amount = getPlanPrice(plan);
          const features = Array.isArray(plan.features) ? plan.features : [];

          return (
            <GlassCard
              key={plan.key}
              variant={isCurrent ? 'prominent' : 'subtle'}
              padding="lg"
            >
              <div className="flex h-full flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Typography variant="h2" weight="bold" color="textPrimary">
                      {plan.name}
                    </Typography>
                    {isCurrent && (
                      <Badge variant="success" size="sm">
                        Current Plan
                      </Badge>
                    )}
                  </div>

                  <p className="text-3xl font-extrabold tabular-nums text-text-primary">
                    {amount === 0 ? 'Free' : formatCurrency(amount, currency)}
                    {amount > 0 && (
                      <span className="text-sm font-normal text-text-secondary">
                        /{billingCycle}
                      </span>
                    )}
                  </p>

                  {plan.description && (
                    <Typography variant="caption" color="textSecondary">
                      {plan.description}
                    </Typography>
                  )}

                  <ul className="space-y-2 pt-2 text-sm text-text-primary">
                    {features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <AppIcon
                          name="check"
                          size={16}
                          color="var(--token-semantic-colors-positive)"
                        />
                        <span>{String(feat)}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Button
                  variant={isCurrent ? 'outline' : 'primary'}
                  disabled={isCurrent}
                  onClick={() => setCheckoutPlan(plan)}
                >
                  {isCurrent ? 'Active Plan' : `Choose ${plan.name}`}
                </Button>
              </div>
            </GlassCard>
          );
        })}
      </div>

      <Modal
        isOpen={Boolean(checkoutPlan)}
        onClose={() => setCheckoutPlan(null)}
        title={`Upgrade to ${checkoutPlan?.name || ''}`}
        description="Confirm billing cycle before launching secure checkout."
      >
        {checkoutPlan && (
          <div className="space-y-4">
            <Card variant="outlined" padding="md">
              <div className="flex justify-between text-sm tabular-nums">
                <span className="text-text-secondary">Selected Cycle</span>
                <span className="font-bold text-text-primary">
                  {formatCurrency(getPlanPrice(checkoutPlan), currency)} / {billingCycle}
                </span>
              </div>
            </Card>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCheckoutPlan(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                isLoading={isProcessing}
                onClick={() => void handleConfirmCheckout()}
              >
                Confirm Checkout
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
