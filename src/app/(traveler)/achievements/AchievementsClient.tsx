'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { achievementsApi } from '@/api/achievements';
import { formatDate } from '@/lib/formatters';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { ScrollableTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

interface AchievementItem {
  id?: string;
  _id?: string;
  key?: string;
  name?: string;
  title?: string;
  description?: string;
  category?: string;
  unlocked?: boolean;
  isUnlocked?: boolean;
  unlockedAt?: string;
  progress?: number;
  target?: number;
  points?: number;
}

export function AchievementsClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['achievements'],
    queryFn: () => achievementsApi.getAchievements(),
  });

  const notificationsQuery = useQuery({
    queryKey: ['achievements', 'notifications'],
    queryFn: async () => {
      const res = await achievementsApi.getNotifications();
      const raw = res?.data as unknown;
      if (Array.isArray(raw)) return raw as Array<Record<string, unknown>>;
      if (raw && typeof raw === 'object' && 'notifications' in raw) {
        const inner = (raw as { notifications?: unknown }).notifications;
        return Array.isArray(inner) ? (inner as Array<Record<string, unknown>>) : [];
      }
      return [];
    },
  });

  const markNotificationsReadMutation = useMutation({
    mutationFn: (ids?: string[]) => achievementsApi.markNotificationsRead(ids),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['achievements', 'notifications'] });
      showToast.success('Updated', 'Achievement alerts marked as read.');
    },
    onError: (err: unknown) => {
      showToast.fromError(err, 'Could not mark notifications read');
    },
  });

  const achievementAlerts = useMemo(
    () => (notificationsQuery.data ?? []).filter((n) => !n.read && !n.isRead),
    [notificationsQuery.data],
  );

  const payload = (data as {
    data?: { achievements?: AchievementItem[]; stats?: { totalPoints?: number; level?: number } };
    achievements?: AchievementItem[];
    stats?: { totalPoints?: number; level?: number };
  } | undefined);

  const achievements = useMemo<AchievementItem[]>(
    () => payload?.data?.achievements ?? payload?.achievements ?? [],
    [payload],
  );

  const stats = payload?.data?.stats ?? payload?.stats;

  const categories = useMemo(() => {
    const set = new Set<string>(['all']);
    achievements.forEach((a) => {
      if (a.category) set.add(a.category.toLowerCase());
    });
    return Array.from(set).map((key) => ({
      key,
      label: key === 'all' ? 'All' : key.charAt(0).toUpperCase() + key.slice(1),
    }));
  }, [achievements]);

  const unlockedCount = useMemo(
    () => achievements.filter((a) => a.unlocked || a.isUnlocked).length,
    [achievements],
  );

  const completionPct =
    achievements.length > 0 ? Math.round((unlockedCount / achievements.length) * 100) : 0;

  const filtered = useMemo(() => {
    return achievements.filter((a) => {
      const matchesCat =
        selectedCategory === 'all' ||
        (a.category || 'general').toLowerCase() === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const title = (a.name || a.title || '').toLowerCase();
      const desc = (a.description || '').toLowerCase();
      const matchesSearch = !q || title.includes(q) || desc.includes(q);
      return matchesCat && matchesSearch;
    });
  }, [achievements, selectedCategory, searchQuery]);

  const hasCached = Boolean(data);

  if (isLoading && !hasCached) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton height={48} />
        <Skeleton height={160} />
        <Skeleton height={240} />
      </div>
    );
  }

  if (isError && !data) {
    return (
      <RetryErrorState
        title="Unable to Load Achievements"
        message="Could not retrieve your milestone badges right now."
        onRetry={() => void refetch()}
      />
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
              Achievements & Milestones
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Unlock badges as you plan trips, split expenses, and settle balances.
            </Typography>
          </div>
        </div>
      </div>

      {achievementAlerts.length > 0 ? (
        <Card variant="outlined" padding="md" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AppIcon
                name="award"
                size={18}
                color="var(--token-semantic-colors-accent)"
              />
              <Typography variant="bodySm" weight="bold" color="textPrimary">
                New Unlock Alerts ({achievementAlerts.length})
              </Typography>
            </div>
            <Button
              size="sm"
              variant="outline"
              loading={markNotificationsReadMutation.isPending}
              onClick={() => {
                const ids = achievementAlerts
                  .map((a) => String(a._id || a.id || '').trim())
                  .filter(Boolean);
                markNotificationsReadMutation.mutate(ids.length > 0 ? ids : undefined);
              }}
            >
              Mark Alerts Read
            </Button>
          </div>
          <div className="space-y-1.5">
            {achievementAlerts.slice(0, 3).map((alert, idx) => (
              <div
                key={String(alert._id || alert.id || idx)}
                className="flex items-center justify-between gap-2 text-xs text-secondary"
              >
                <span>
                  {String(alert.title || alert.achievementName || alert.message || 'Achievement unlocked')}
                </span>
                {alert.createdAt ? (
                  <span>{formatDate(String(alert.createdAt))}</span>
                ) : null}
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {/* Hero Progress */}
      <GlassCard variant="prominent" padding="lg">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 tabular-nums">
          <div>
            <Typography variant="caption" color="textSecondary">
              BADGES UNLOCKED
            </Typography>
            <Typography variant="h1" weight="bold" color="textPrimary" className="mt-1">
              {unlockedCount} / {achievements.length}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              COMPLETION
            </Typography>
            <Typography variant="h1" weight="bold" color="textPrimary" className="mt-1">
              {completionPct}%
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              POINTS / LEVEL
            </Typography>
            <Typography variant="h1" weight="bold" color="textPrimary" className="mt-1">
              {stats?.totalPoints ?? unlockedCount * 100} pts
            </Typography>
          </div>
        </div>
      </GlassCard>

      {/* Filters */}
      <div className="space-y-3">
        <Input
          placeholder="Search achievements..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {categories.length > 1 && (
          <ScrollableTabs<string>
            tabs={categories}
            activeKey={selectedCategory}
            onChange={setSelectedCategory}
          />
        )}
      </div>

      {filtered.length === 0 ? (
        <Card variant="outlined" padding="lg">
          <EmptyState
            icon="award"
            title="No Matching Achievements"
            description="Complete trips and group expenses to unlock milestone badges."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((ach, idx) => {
            const isUnlocked = Boolean(ach.unlocked || ach.isUnlocked);
            const title = ach.name || ach.title || 'Milestone';
            const key = ach._id || ach.id || ach.key || String(idx);
            const pct =
              typeof ach.progress === 'number' && typeof ach.target === 'number' && ach.target > 0
                ? Math.min(100, Math.round((ach.progress / ach.target) * 100))
                : isUnlocked
                  ? 100
                  : 0;

            return (
              <Card key={key} variant="outlined" padding="md" className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: isUnlocked
                        ? 'var(--token-semantic-colors-accent-soft)'
                        : 'var(--token-semantic-colors-surface-muted)',
                      color: isUnlocked
                        ? 'var(--token-semantic-colors-accent)'
                        : 'var(--token-semantic-colors-text-tertiary)',
                    }}
                  >
                    <AppIcon name="award" size={20} />
                  </span>
                  <Badge variant={isUnlocked ? 'success' : 'default'} size="sm">
                    {isUnlocked ? 'Unlocked' : 'Locked'}
                  </Badge>
                </div>

                <div>
                  <Typography variant="body" weight="bold" color="textPrimary">
                    {title}
                  </Typography>
                  {ach.description && (
                    <Typography variant="caption" color="textSecondary" className="mt-1">
                      {ach.description}
                    </Typography>
                  )}
                </div>

                <div
                  className="h-1.5 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: 'var(--token-semantic-colors-surface-muted)' }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: isUnlocked
                        ? 'var(--token-semantic-colors-positive)'
                        : 'var(--token-semantic-colors-accent)',
                    }}
                  />
                </div>

                {isUnlocked && ach.unlockedAt && (
                  <Typography variant="caption" color="textSecondary">
                    Unlocked {formatDate(ach.unlockedAt)}
                  </Typography>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
