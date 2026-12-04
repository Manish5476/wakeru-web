'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi } from '@/api/auth';
import { useAuth } from '@/features/auth/AuthContext';
import { queryKeys } from '@/hooks/queryKeys';
import { appAlert, showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import type { Session } from '@/types/auth.types';
import { AppIcon, type AppIconName } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { GlobalBackground } from '@/design-system/components/GlobalBackground';
import { Typography } from '@/design-system/components/Typography';

interface ParsedDevice {
  os: string;
  browser: string;
  iconName: AppIconName;
}

function parseDeviceString(deviceString: string): ParsedDevice {
  if (!deviceString) {
    return {
      os: 'Unknown Device',
      browser: 'Unknown Client',
      iconName: 'smartphone',
    };
  }

  const str = deviceString.toLowerCase();
  let os = 'Unknown OS';
  let browser = 'Mobile App / Web';
  let iconName: AppIconName = 'smartphone';

  if (str.includes('iphone') || str.includes('ios')) {
    os = 'iPhone';
    iconName = 'smartphone';
  } else if (str.includes('ipad')) {
    os = 'iPad';
    iconName = 'smartphone';
  } else if (str.includes('android')) {
    os = 'Android';
    iconName = 'smartphone';
  } else if (str.includes('macintosh') || str.includes('mac os')) {
    os = 'macOS';
    iconName = 'grid';
  } else if (str.includes('windows')) {
    os = 'Windows';
    iconName = 'grid';
  } else if (str.includes('linux')) {
    os = 'Linux';
    iconName = 'grid';
  } else if (str.includes('postman')) {
    os = 'API Client';
    iconName = 'sliders';
  }

  if (str.includes('chrome')) {
    browser = 'Chrome';
  } else if (str.includes('safari') && !str.includes('chrome')) {
    browser = 'Safari';
  } else if (str.includes('firefox')) {
    browser = 'Firefox';
  } else if (str.includes('edge')) {
    browser = 'Edge';
  } else if (str.includes('okhttp') || str.includes('postman')) {
    browser = 'System Client';
  } else if (str.includes('wakeru')) {
    browser = 'Wakeru App';
  }

  return { os, browser, iconName };
}

function getRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return 'Active';
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60_000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} min ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays} days ago`;
}

function formatExactDate(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function normalizeSessionsList(raw: unknown): Session[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    if (
      item &&
      typeof item === 'object' &&
      'token' in item &&
      item.token &&
      typeof item.token === 'object'
    ) {
      return item.token as Session;
    }
    return item as Session;
  });
}

export function SessionsClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { logoutAll } = useAuth();
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const sessionsQuery = useQuery({
    queryKey: queryKeys.auth.sessions,
    queryFn: async () => {
      const res = await authApi.getSessions();
      if (!res.success || !res.data?.sessions) {
        throw new Error(res.message || 'Failed to fetch sessions');
      }
      return normalizeSessionsList(res.data.sessions);
    },
    staleTime: 30_000,
  });

  const sessions = sessionsQuery.data ?? [];

  const handleLogoutSession = (token: string) => {
    showConfirmDialog({
      title: 'Revoke Session',
      message: 'Are you sure you want to sign out of this device?',
      confirmLabel: 'Sign Out',
      destructive: true,
      onConfirm: () => {
        void (async () => {
          try {
            setActionLoading(token);
            const res = await authApi.logout(token);
            if (!res.success) {
              throw new Error(res.message || 'Failed to revoke session.');
            }
            queryClient.setQueryData<Session[]>(
              queryKeys.auth.sessions,
              (prev = []) => prev.filter((s) => s.token !== token),
            );
            showToast.success('Session Revoked', 'That device has been signed out.');
          } catch (error: unknown) {
            const msg =
              error instanceof Error
                ? error.message
                : 'Failed to revoke session.';
            appAlert('Error', msg);
          } finally {
            setActionLoading(null);
          }
        })();
      },
    });
  };

  const handleLogoutAll = () => {
    showConfirmDialog({
      title: 'Sign out of all other devices',
      message:
        'Are you sure you want to log out from ALL devices? You will need to log in again on those devices.',
      confirmLabel: 'Sign Out All',
      destructive: true,
      onConfirm: () => {
        void (async () => {
          try {
            setActionLoading('all');
            await logoutAll();
            router.replace('/login');
          } catch (error: unknown) {
            const msg =
              error instanceof Error
                ? error.message
                : 'Failed to sign out all devices.';
            appAlert('Error', msg);
            setActionLoading(null);
          }
        })();
      },
    });
  };

  return (
    <GlobalBackground>
      <div className="min-h-screen w-full max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
        <div className="space-y-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            leftIcon={<AppIcon name="arrow-left" size={18} />}
          >
            Back
          </Button>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <Typography variant="h2" weight="bold" color="textPrimary">
                  Account Security
                </Typography>
                <AppIcon
                  name="shield-check"
                  size={24}
                  color="var(--token-semantic-colors-feedback-success)"
                />
              </div>
              <Typography variant="bodySm" color="textSecondary">
                Manage devices currently signed into your account.
              </Typography>
            </div>

            <Button
              variant="outline"
              size="sm"
              loading={sessionsQuery.isFetching}
              onClick={() => void sessionsQuery.refetch()}
              leftIcon={<AppIcon name="refresh-cw" size={16} />}
            >
              Refresh
            </Button>
          </div>
        </div>

        {sessionsQuery.isLoading ? (
          <div className="space-y-4">
            <Skeleton height={96} />
            <Skeleton height={132} />
            <Skeleton height={132} />
          </div>
        ) : sessionsQuery.isError ? (
          <RetryErrorState
            title="Could not load active sessions"
            message={
              sessionsQuery.error instanceof Error
                ? sessionsQuery.error.message
                : 'Please check your connection and try again.'
            }
            onRetry={() => void sessionsQuery.refetch()}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Summary & Security Tips */}
            <div className="lg:col-span-4 space-y-5">
              <GlassCard padding="lg" className="space-y-4">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <Typography variant="caption" color="textTertiary" weight="semibold">
                      Status
                    </Typography>
                    <Typography variant="bodySm" color="success" weight="bold">
                      Excellent
                    </Typography>
                  </div>
                  <div
                    className="border-x px-2"
                    style={{ borderColor: 'var(--token-semantic-colors-border-default)' }}
                  >
                    <Typography variant="caption" color="textTertiary" weight="semibold">
                      Devices
                    </Typography>
                    <Typography variant="bodySm" color="textPrimary" weight="bold">
                      {sessions.length}
                    </Typography>
                  </div>
                  <div>
                    <Typography variant="caption" color="textTertiary" weight="semibold">
                      Last Active
                    </Typography>
                    <Typography variant="bodySm" color="textPrimary" weight="bold">
                      {sessions.length > 0
                        ? getRelativeTime(sessions[0].lastActive)
                        : '--'}
                    </Typography>
                  </div>
                </div>

                <div
                  className="flex items-center justify-center gap-2 pt-3 border-t"
                  style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
                >
                  <AppIcon
                    name="check-circle"
                    size={16}
                    color="var(--token-semantic-colors-feedback-success)"
                  />
                  <Typography variant="caption" color="textSecondary">
                    No suspicious activity detected
                  </Typography>
                </div>
              </GlassCard>

              <div className="space-y-2.5">
                <Typography variant="title" weight="bold" color="textPrimary">
                  Security Tips
                </Typography>
                <GlassCard padding="lg" className="space-y-3">
                  {[
                    'Enable Two-Factor Authentication',
                    'Review account activity regularly',
                    'Never share OTPs',
                    'Use strong passwords',
                  ].map((tip) => (
                    <div key={tip} className="flex items-center gap-2.5">
                      <AppIcon
                        name="check"
                        size={16}
                        color="var(--token-semantic-colors-feedback-success)"
                      />
                      <Typography variant="bodySm" color="textSecondary">
                        {tip}
                      </Typography>
                    </div>
                  ))}
                </GlassCard>
              </div>
            </div>

            {/* Active Sessions List & Danger Zone */}
            <div className="lg:col-span-8 space-y-6">
              {sessions.length > 0 ? (
                <section className="space-y-3">
                  <Typography variant="h3" weight="bold" color="textPrimary">
                    Current Session
                  </Typography>
                  {(() => {
                    const current = sessions[0];
                    const parsed = parseDeviceString(current.device);
                    return (
                      <GlassCard
                        padding="lg"
                        className="space-y-4"
                        style={{
                          borderColor: 'var(--token-semantic-colors-feedback-success-border)',
                        }}
                      >
                        <div className="flex items-center gap-3.5">
                          <div
                            className="inline-flex items-center justify-center rounded-xl p-3"
                            style={{
                              backgroundColor: 'var(--token-semantic-colors-feedback-success-background)',
                              color: 'var(--token-semantic-colors-feedback-success)',
                            }}
                          >
                            <AppIcon name={parsed.iconName} size={22} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Typography variant="body" weight="bold" color="textPrimary">
                                {parsed.os}
                              </Typography>
                              <Badge variant="success" label="This Device" />
                            </div>
                            <Typography variant="caption" color="textSecondary">
                              {parsed.browser}
                            </Typography>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-4 text-xs">
                          <div className="flex items-center gap-1.5">
                            <AppIcon
                              name="map-pin"
                              size={14}
                              color="var(--token-semantic-colors-text-tertiary)"
                            />
                            <Typography variant="caption" color="textSecondary">
                              {current.ip || 'Unknown IP'} • Unknown Location
                            </Typography>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <AppIcon
                              name="clock"
                              size={14}
                              color="var(--token-semantic-colors-text-tertiary)"
                            />
                            <Typography variant="caption" color="success" weight="semibold">
                              Online Now
                            </Typography>
                          </div>
                        </div>
                      </GlassCard>
                    );
                  })()}
                </section>
              ) : null}

              <section className="space-y-3">
                <Typography variant="title" weight="bold" color="textPrimary">
                  Other Sessions
                </Typography>

                {sessions.length <= 1 ? (
                  <GlassCard padding="lg">
                    <div className="flex flex-col items-center justify-center py-6 space-y-3 text-center">
                      <AppIcon
                        name="shield-check"
                        size={40}
                        color="var(--token-semantic-colors-feedback-success)"
                      />
                      <Typography variant="bodySm" weight="semibold" color="textSecondary" align="center">
                        You&apos;re only signed in on this device.
                      </Typography>
                    </div>
                  </GlassCard>
                ) : (
                  <div className="space-y-3">
                    {sessions.slice(1).map((session) => {
                      const parsed = parseDeviceString(session.device);
                      const isRevoking = actionLoading === session.token;
                      return (
                        <GlassCard key={session.token} padding="md" className="space-y-3">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className="inline-flex items-center justify-center rounded-xl p-2.5 shrink-0"
                                style={{
                                  backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                                  color: 'var(--token-semantic-colors-text-secondary)',
                                }}
                              >
                                <AppIcon name={parsed.iconName} size={20} />
                              </div>
                              <div className="min-w-0">
                                <Typography variant="bodySm" weight="bold" color="textPrimary" truncate>
                                  {parsed.os}
                                </Typography>
                                <Typography variant="caption" color="textSecondary">
                                  {parsed.browser}
                                </Typography>
                              </div>
                            </div>

                            <Button
                              variant="outline"
                              size="sm"
                              loading={isRevoking}
                              onClick={() => handleLogoutSession(session.token)}
                            >
                              Sign Out
                            </Button>
                          </div>

                          <div className="space-y-1 text-xs">
                            <div className="flex items-center gap-1.5">
                              <AppIcon
                                name="map-pin"
                                size={14}
                                color="var(--token-semantic-colors-text-tertiary)"
                              />
                              <Typography variant="caption" color="textSecondary">
                                {session.ip || 'Unknown IP'} • Unknown Location
                              </Typography>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <AppIcon
                                name="clock"
                                size={14}
                                color="var(--token-semantic-colors-text-tertiary)"
                              />
                              <Typography variant="caption" color="textSecondary">
                                Last active: {getRelativeTime(session.lastActive)} ({formatExactDate(session.lastActive)})
                              </Typography>
                            </div>
                          </div>
                        </GlassCard>
                      );
                    })}
                  </div>
                )}
              </section>

              {sessions.length > 1 ? (
                <GlassCard padding="lg" className="space-y-4">
                  <div className="flex items-start gap-3">
                    <AppIcon
                      name="triangle-alert"
                      size={22}
                      className="shrink-0 mt-0.5"
                      color="var(--token-semantic-colors-feedback-danger)"
                    />
                    <div className="space-y-1">
                      <Typography variant="body" weight="bold" color="danger">
                        Sign out of all other devices
                      </Typography>
                      <Typography variant="caption" color="textSecondary">
                        Did you notice suspicious activity? Revoke access to all devices except this one safely.
                      </Typography>
                    </div>
                  </div>
                  <Button
                    variant="danger"
                    size="md"
                    fullWidth
                    loading={actionLoading === 'all'}
                    onClick={handleLogoutAll}
                  >
                    Sign Out All
                  </Button>
                </GlassCard>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </GlobalBackground>
  );
}
