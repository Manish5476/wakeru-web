'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { GlassCard } from '@/design-system/components/GlassCard';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type HealthState = 'idle' | 'checking' | 'connected' | 'unreachable';

export function DevLogsClient() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [filter, setFilter] = useState<'ALL' | 'INFO' | 'WARN' | 'ERROR'>('ALL');
  const [health, setHealth] = useState<{
    state: HealthState;
    latencyMs?: number;
    detail?: string;
  }>({ state: 'idle' });

  const checkHealth = async () => {
    const start = performance.now();
    setHealth({ state: 'checking' });
    try {
      const res = await fetch('/api/health');
      const latencyMs = Math.round(performance.now() - start);
      const body = (await res.json().catch(() => ({}))) as { status?: string; service?: string };
      if (res.ok) {
        setHealth({
          state: 'connected',
          latencyMs,
          detail: body.service || body.status || `HTTP ${res.status}`,
        });
      } else {
        setHealth({ state: 'unreachable', latencyMs, detail: `HTTP ${res.status}` });
      }
    } catch (err: unknown) {
      setHealth({
        state: 'unreachable',
        detail: err instanceof Error ? err.message : 'Request failed',
      });
    }
  };

  const events = [
    {
      id: 'evt_auth',
      level: 'INFO' as const,
      source: 'web-session',
      message: isAuthenticated
        ? `Authenticated session active for ${user?.email || user?._id || 'user'}`
        : 'Guest / unauthenticated session',
    },
    {
      id: 'evt_health',
      level: health.state === 'unreachable' ? ('ERROR' as const) : ('INFO' as const),
      source: 'bff-health',
      message:
        health.state === 'idle'
          ? 'Health probe not yet executed'
          : `${health.state.toUpperCase()} (${health.detail || ''}) ${health.latencyMs ? `· ${health.latencyMs}ms` : ''}`,
    },
  ].filter((ev) => filter === 'ALL' || ev.level === filter);

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-8">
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
              Developer Diagnostics
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Available in non-production environments only.
            </Typography>
          </div>
        </div>

        <Button variant="primary" size="sm" onClick={() => void checkHealth()}>
          Probe /api/health
        </Button>
      </div>

      <GlassCard variant="prominent" padding="md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Typography variant="caption" color="textSecondary">
              SESSION ROLES
            </Typography>
            <Typography variant="body" weight="bold" color="textPrimary">
              {(user?.roles || [user?.role || 'traveler']).join(', ')}
            </Typography>
          </div>
          <Badge
            variant={
              health.state === 'connected'
                ? 'success'
                : health.state === 'unreachable'
                  ? 'danger'
                  : 'info'
            }
            size="sm"
          >
            BFF: {health.state.toUpperCase()}
          </Badge>
        </div>
      </GlassCard>

      <SegmentedTabs<'ALL' | 'INFO' | 'WARN' | 'ERROR'>
        tabs={[
          { key: 'ALL', label: 'All' },
          { key: 'INFO', label: 'Info' },
          { key: 'WARN', label: 'Warn' },
          { key: 'ERROR', label: 'Error' },
        ]}
        activeKey={filter}
        onChange={setFilter}
      />

      <Card variant="outlined" padding="md" className="space-y-3">
        {events.map((ev) => (
          <div
            key={ev.id}
            className="flex items-start justify-between gap-3 border-b pb-2.5 last:border-b-0"
            style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
          >
            <div>
              <Badge variant={ev.level === 'ERROR' ? 'danger' : 'info'} size="sm">
                {ev.level} · {ev.source}
              </Badge>
              <Typography variant="body" color="textPrimary" className="mt-1">
                {ev.message}
              </Typography>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}
