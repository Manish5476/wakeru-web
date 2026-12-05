'use client';

import React, { useCallback, useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { vendorApi } from '@/api/vendor';
import { formatCurrency } from '@/lib/formatters';
import { useRegionStore } from '@/stores/region.store';
import { showToast } from '@/stores/toast.store';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/design-system/components/Table';
import { Button } from '@/design-system/components/Button';
import { Badge } from '@/design-system/components/Badge';
import { Input } from '@/design-system/components/Input';
import { Card, CardHeader, CardTitle, CardContent } from '@/design-system/components/Card';
import { BusinessNavTabs } from '@/features/vendor/BusinessNavTabs';

interface CampaignItem {
  id: string;
  name?: string;
  title?: string;
  status: string;
  dailyBudgetMinor?: number;
  budgetMinor?: number;
  currency?: string;
  impressions?: number;
  clicks?: number;
  conversions?: number;
}

export default function VendorCampaignsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();
  const regionCurrency = useRegionStore((s) => s.currency);

  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [dailyBudget, setDailyBudget] = useState('500');
  const [isCreating, setIsCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const reloadCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await vendorApi.getCampaigns(id);
      const list =
        res && typeof res === 'object' && 'data' in res
          ? (res as { data?: CampaignItem[] }).data
          : undefined;
      setCampaigns(Array.isArray(list) ? list : []);
    } catch (err: unknown) {
      showToast.error(
        'Load Failed',
        err instanceof Error ? err.message : 'Could not fetch campaigns.',
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    vendorApi
      .getCampaigns(id)
      .then((res) => {
        if (!active) return;
        const list =
          res && typeof res === 'object' && 'data' in res
            ? (res as { data?: CampaignItem[] }).data
            : undefined;
        setCampaigns(Array.isArray(list) ? list : []);
      })
      .catch((err: unknown) => {
        if (!active) return;
        showToast.error(
          'Load Failed',
          err instanceof Error ? err.message : 'Could not fetch campaigns.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const budgetVal = Number(dailyBudget);
    if (!Number.isFinite(budgetVal) || budgetVal <= 0) {
      showToast.warning('Invalid Budget', 'Enter a positive daily budget amount.');
      return;
    }

    setIsCreating(true);
    try {
      await vendorApi.createCampaign(id, {
        title: name.trim(),
        budgetMinor: Math.round(budgetVal * 100),
        status: 'active',
      });
      setName('');
      setShowForm(false);
      showToast.success('Campaign Launched', 'Promoted placement is now active.');
      await reloadCampaigns();
    } catch (err: unknown) {
      showToast.error(
        'Create Failed',
        err instanceof Error ? err.message : 'Unable to launch campaign.',
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleToggleStatus = async (campaignId: string, currentStatus: string) => {
    const newStatus =
      currentStatus === 'ACTIVE' || currentStatus === 'active'
        ? 'PAUSED'
        : 'ACTIVE';
    try {
      await vendorApi.updateCampaignStatus(campaignId, newStatus);
      showToast.success('Updated', `Campaign ${newStatus.toLowerCase()}.`);
      await reloadCampaigns();
    } catch (err: unknown) {
      showToast.error(
        'Update Failed',
        err instanceof Error ? err.message : 'Could not update campaign status.',
      );
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Button variant="ghost" onClick={() => router.push('/vendor')}>
            &larr; Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-primary sm:text-3xl">
              Advertising &amp; Promoted Placements
            </h1>
            <p className="mt-0.5 text-xs text-secondary">
              Target active traveler search sessions, itinerary recommendations, and destination guides.
            </p>
          </div>
        </div>

        <Button
          variant="primary"
          onClick={() => setShowForm(!showForm)}
          className="gap-1.5 text-xs font-semibold"
        >
          <span>{showForm ? 'Close Form' : '+ New Ad Campaign'}</span>
        </Button>
      </div>

      <BusinessNavTabs businessId={id} activeTab="campaigns" />

      {showForm && (
        <Card className="border-default shadow-md">
          <CardHeader>
            <CardTitle className="text-lg">Launch Targeted Discovery Campaign</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateCampaign} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Input
                  label="Campaign Name"
                  placeholder="e.g. Peak Weekend Reach"
                  value={name}
                  onChangeText={setName}
                  required
                />
                <Input
                  label={`Daily Budget (${regionCurrency || 'INR'})`}
                  type="number"
                  min="1"
                  value={dailyBudget}
                  onChangeText={setDailyBudget}
                  required
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={isCreating}>
                  {isCreating ? 'Launching...' : 'Activate Campaign'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <Card className="h-48 animate-pulse bg-surface-muted" />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campaign Name</TableHead>
                <TableHead>Daily Budget</TableHead>
                <TableHead>Impressions</TableHead>
                <TableHead>Clicks</TableHead>
                <TableHead>Conversions</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaigns.map((camp) => {
                const budgetMinor = Number(
                  camp.dailyBudgetMinor ?? camp.budgetMinor ?? 0,
                );
                const curr = camp.currency || regionCurrency || 'INR';
                return (
                  <TableRow key={camp.id}>
                    <TableCell>
                      <div className="text-sm font-bold text-primary">
                        {camp.name || camp.title || 'Targeted Promo'}
                      </div>
                      <div className="font-mono text-xs text-muted">ID: {camp.id}</div>
                    </TableCell>

                    <TableCell className="text-xs font-bold tabular-nums">
                      {formatCurrency(budgetMinor / 100, curr)} / day
                    </TableCell>

                    <TableCell className="font-mono text-xs tabular-nums">
                      {Number(camp.impressions ?? 0).toLocaleString()}
                    </TableCell>

                    <TableCell className="font-mono text-xs tabular-nums">
                      {Number(camp.clicks ?? 0).toLocaleString()}
                    </TableCell>

                    <TableCell className="font-mono text-xs font-bold text-success tabular-nums">
                      {Number(camp.conversions ?? 0).toLocaleString()}
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant={
                          camp.status === 'ACTIVE' || camp.status === 'active'
                            ? 'success'
                            : 'default'
                        }
                        className="text-xs"
                      >
                        {camp.status}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleStatus(camp.id, camp.status)}
                        className="text-xs"
                      >
                        {camp.status === 'ACTIVE' || camp.status === 'active'
                          ? 'Pause'
                          : 'Resume'}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}

              {campaigns.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-12 text-center text-xs text-secondary">
                    No campaigns launched yet. Start a promoted placement to boost visibility in Discover.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
