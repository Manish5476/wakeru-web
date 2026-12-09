'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { achievementsApi } from '@/api/achievements';
import { formatDate } from '@/lib/formatters';
import { showToast } from '@/stores/toast.store';
import { AppIcon, type AppIconName } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { PageHeroBanner } from '@/design-system/components/PageHeroBanner';
import { ScrollableTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

interface AchievementItem {
  id?: string;
  _id?: string;
  achievementId?: string;
  key?: string;
  name?: string;
  title?: string;
  description?: string;
  category?: string;
  tier?: string;
  unlocked?: boolean;
  isUnlocked?: boolean;
  unlockedAt?: string;
  progress?: number;
  currentValue?: number;
  target?: number;
  targetValue?: number;
  points?: number;
  pointsValue?: number;
}

function getAchievementIcon(ach: AchievementItem): AppIconName {
  const cat = (ach.category || '').toLowerCase();
  const title = (ach.name || ach.title || '').toLowerCase();
  if (cat.includes('streak') || title.includes('streak')) return 'flame';
  if (cat.includes('travel') || cat.includes('trip') || title.includes('explorer') || title.includes('trip')) return 'plane';
  if (cat.includes('social') || cat.includes('friend') || title.includes('team') || title.includes('social')) return 'users';
  if (cat.includes('settle') || title.includes('settl')) return 'check-circle';
  if (cat.includes('budget') || title.includes('budget') || title.includes('ninja')) return 'bar-chart-2';
  if (cat.includes('expense') || title.includes('expense') || title.includes('spender') || title.includes('accountant')) return 'wallet';
  if (cat.includes('special') || title.includes('legend') || title.includes('master')) return 'sparkles';
  return 'award';
}

export function AchievementsClient() {
  const queryClient = useQueryClient();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showAllAlerts, setShowAllAlerts] = useState<boolean>(false);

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

  const badgeById = useMemo(() => {
    const map = new Map<string, AchievementItem>();
    for (const a of achievements) {
      const idKey = a.achievementId || a._id || a.id || a.key;
      if (idKey) map.set(String(idKey), a);
    }
    return map;
  }, [achievements]);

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

  const visibleAlerts = showAllAlerts
    ? achievementAlerts
    : achievementAlerts.slice(0, 3);
  const hiddenAlertsCount = Math.max(0, achievementAlerts.length - 3);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeroBanner
        eyebrow="MILESTONES"
        title="Achievements & Milestones"
        subtitle="Unlock badges as you plan trips, split expenses, and settle balances."
      />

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
            <div className="flex items-center gap-2">
              {hiddenAlertsCount > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowAllAlerts((prev) => !prev)}
                >
                  {showAllAlerts ? 'Show less' : `+${hiddenAlertsCount} more`}
                </Button>
              )}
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
          </div>
          <div className="space-y-1.5">
            {visibleAlerts.map((alert, idx) => {
              const alertData =
                alert.data && typeof alert.data === 'object'
                  ? (alert.data as Record<string, unknown>)
                  : undefined;
              const matchedBadge = alertData?.achievementId
                ? badgeById.get(String(alertData.achievementId))
                : undefined;
              const badgeName =
                matchedBadge?.name ||
                matchedBadge?.title ||
                (typeof alert.achievementName === 'string' && alert.achievementName) ||
                (typeof alert.message === 'string' && alert.message) ||
                (typeof alert.title === 'string' && alert.title) ||
                'Achievement unlocked';
              const pointsRaw =
                alertData?.pointsValue ??
                matchedBadge?.pointsValue ??
                matchedBadge?.points;
              const pointsSuffix =
                typeof pointsRaw === 'number' && pointsRaw > 0
                  ? ` (+${pointsRaw} pts)`
                  : '';
              const alertIcon = matchedBadge ? getAchievementIcon(matchedBadge) : 'award';

              return (
                <div
                  key={String(alert._id || alert.id || idx)}
                  className="flex items-center justify-between gap-3 rounded-lg px-2 py-1 text-xs"
                  style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <AppIcon
                      name={alertIcon}
                      size={14}
                      color="var(--token-semantic-colors-feedback-warning)"
                    />
                    <span className="truncate font-medium" style={{ color: 'var(--token-semantic-colors-text-primary)' }}>
                      {matchedBadge ? `${badgeName} unlocked${pointsSuffix}` : `${badgeName}${pointsSuffix}`}
                    </span>
                  </span>
                  {alert.createdAt ? (
                    <span className="shrink-0 tabular-nums">
                      {formatDate(String(alert.createdAt))}
                    </span>
                  ) : null}
                </div>
              );
            })}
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
            const key = ach.achievementId || ach._id || ach.id || ach.key || String(idx);
            const targetVal = ach.targetValue ?? ach.target;
            const currentVal = ach.currentValue;
            const pct = isUnlocked
              ? 100
              : typeof currentVal === 'number' && typeof targetVal === 'number' && targetVal > 0
                ? Math.min(100, Math.max(0, Math.round((currentVal / targetVal) * 100)))
                : typeof ach.progress === 'number'
                  ? Math.min(100, Math.max(0, Math.round(ach.progress)))
                  : 0;
            const badgePoints = ach.pointsValue ?? ach.points;
            const iconName = getAchievementIcon(ach);

            return (
              <Card
                key={key}
                variant="outlined"
                padding="md"
                className={`space-y-3 transition-opacity ${isUnlocked ? '' : 'opacity-75'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-xl border"
                    style={{
                      backgroundColor: isUnlocked
                        ? 'color-mix(in oklab, var(--token-semantic-colors-feedback-warning) 16%, var(--token-semantic-colors-surface-raised))'
                        : 'var(--token-semantic-colors-surface-muted)',
                      borderColor: isUnlocked
                        ? 'color-mix(in oklab, var(--token-semantic-colors-feedback-warning) 35%, transparent)'
                        : 'transparent',
                      color: isUnlocked
                        ? 'var(--token-semantic-colors-feedback-warning)'
                        : 'var(--token-semantic-colors-text-tertiary)',
                    }}
                  >
                    <AppIcon name={iconName} size={20} />
                  </span>
                  <div className="flex items-center gap-1.5">
                    {typeof badgePoints === 'number' && badgePoints > 0 && (
                      <Badge variant="default" size="sm">
                        +{badgePoints} pts
                      </Badge>
                    )}
                    <Badge variant={isUnlocked ? 'success' : 'default'} size="sm">
                      {isUnlocked ? 'Unlocked' : 'Locked'}
                    </Badge>
                  </div>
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

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] tabular-nums" style={{ color: 'var(--token-semantic-colors-text-secondary)' }}>
                    <span>{isUnlocked ? 'Completed' : 'Progress'}</span>
                    <span className="font-semibold">
                      {typeof currentVal === 'number' && typeof targetVal === 'number' && targetVal > 0
                        ? `${Math.min(currentVal, targetVal).toLocaleString()} / ${targetVal.toLocaleString()}`
                        : `${pct}%`}
                    </span>
                  </div>
                  <div
                    className="h-1.5 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: 'var(--token-semantic-colors-surface-muted)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: isUnlocked
                          ? 'var(--token-semantic-colors-positive)'
                          : 'var(--token-semantic-colors-interaction-primary-default)',
                      }}
                    />
                  </div>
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
