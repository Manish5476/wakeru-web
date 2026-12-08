'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { devLogsApi, type BackendDevLogEntry } from '@/api/devLogs';
import { useAuth } from '@/features/auth/AuthContext';
import { queryKeys } from '@/hooks/queryKeys';
import { appLogger, type LogEntry } from '@/lib/appLogger';
import { formatDate } from '@/lib/formatters';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type HealthState = 'idle' | 'checking' | 'connected' | 'unreachable';
type FilterLevel = 'ALL' | 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';

interface NormalizedLogRow {
  id: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';
  source: string;
  message: string;
  timestamp: string;
  meta?: Record<string, unknown>;
}

function normalizeLevel(raw?: string): 'INFO' | 'WARN' | 'ERROR' | 'DEBUG' {
  const upper = String(raw || 'INFO').trim().toUpperCase();
  if (upper === 'WARN' || upper === 'WARNING') return 'WARN';
  if (upper === 'ERROR' || upper === 'FATAL') return 'ERROR';
  if (upper === 'DEBUG' || upper === 'TRACE') return 'DEBUG';
  return 'INFO';
}

export function DevLogsClient() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [filter, setFilter] = useState<FilterLevel>('ALL');
  const [searchText, setSearchText] = useState('');
  const [sourceTab, setSourceTab] = useState<'client' | 'backend'>('client');
  const [localLogs, setLocalLogs] = useState<LogEntry[]>(() => appLogger.getLogs());
  const [health, setHealth] = useState<{
    state: HealthState;
    latencyMs?: number;
    detail?: string;
  }>({ state: 'idle' });

  useEffect(() => {
    return appLogger.subscribe(() => {
      setLocalLogs(appLogger.getLogs());
    });
  }, []);

  const backendLogsQuery = useQuery<BackendDevLogEntry[]>({
    queryKey: queryKeys.devLogs.list({ limit: 100 }),
    queryFn: async () => {
      const res = await devLogsApi.getLogs({ limit: 100 });
      const raw = res?.data;
      if (Array.isArray(raw)) return raw;
      if (raw && typeof raw === 'object') {
        return raw.logs || raw.items || [];
      }
      return [];
    },
    enabled: sourceTab === 'backend',
    retry: false,
  });

  const checkHealth = async () => {
    const start = performance.now();
    setHealth({ state: 'checking' });
    try {
      const [healthRes, readinessRes, wsRes] = await Promise.all([
        fetch('/api/health', { cache: 'no-store' }),
        fetch('/api/readiness', { cache: 'no-store' }),
        fetch('/api/ws-health', { cache: 'no-store' }),
      ]);
      const latencyMs = Math.round(performance.now() - start);
      const [healthBody, readinessBody, wsBody] = await Promise.all([
        healthRes.json().catch(() => ({})),
        readinessRes.json().catch(() => ({})),
        wsRes.json().catch(() => ({})),
      ]);
      const summary = [
        `health=${healthRes.ok ? (healthBody.status || 'ok') : healthRes.status}`,
        `readiness=${readinessRes.ok ? (readinessBody.status || 'ok') : readinessRes.status}`,
        `ws=${wsRes.ok ? (wsBody.status || 'ok') : wsRes.status}`,
      ].join(' · ');

      if (healthRes.ok) {
        appLogger.info('bff-health', `Health probe passed (${latencyMs}ms): ${summary}`, {
          health: healthBody,
          readiness: readinessBody,
          wsHealth: wsBody,
        });
        setHealth({
          state: 'connected',
          latencyMs,
          detail: summary,
        });
      } else {
        appLogger.error('bff-health', `Health probe degraded (${summary})`);
        setHealth({
          state: 'unreachable',
          latencyMs,
          detail: summary,
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Request failed';
      appLogger.error('bff-health', `Health probe exception: ${msg}`);
      setHealth({ state: 'unreachable', detail: msg });
    }
  };

  const rows = useMemo<NormalizedLogRow[]>(() => {
    const base: NormalizedLogRow[] =
      sourceTab === 'client'
        ? localLogs.map((entry) => ({
            id: entry.id,
            level: normalizeLevel(entry.level),
            source: entry.category || 'app',
            message: entry.message,
            timestamp: entry.timestamp,
            meta: entry.meta,
          }))
        : (backendLogsQuery.data || []).map((entry, idx) => ({
            id: String(entry.id || entry._id || `srv-${idx}`),
            level: normalizeLevel(entry.level),
            source: entry.method && entry.path
              ? `${entry.method} ${entry.path}`
              : 'backend',
            message:
              entry.message ||
              (entry.statusCode
                ? `HTTP ${entry.statusCode}${entry.durationMs ? ` (${entry.durationMs}ms)` : ''}`
                : 'Log entry'),
            timestamp: entry.timestamp || entry.createdAt || '',
            meta: entry.meta,
          }));

    const q = searchText.trim().toLowerCase();
    return base.filter((row) => {
      if (filter !== 'ALL' && row.level !== filter) return false;
      if (!q) return true;
      return (
        row.message.toLowerCase().includes(q) ||
        row.source.toLowerCase().includes(q)
      );
    });
  }, [sourceTab, localLogs, backendLogsQuery.data, filter, searchText]);

  const handleUploadClientLogs = async () => {
    const entries = appLogger.getLogs().slice(0, 25).map((entry) => ({
      level: normalizeLevel(entry.level).toLowerCase() as
        | 'info'
        | 'warn'
        | 'error'
        | 'debug',
      category: entry.category || 'WEB',
      message: entry.message,
      timestamp: entry.timestamp,
      metadata: entry.meta,
    }));
    if (entries.length === 0) {
      showToast.info('No Client Logs', 'Client buffer has no diagnostic entries to upload.');
      return;
    }
    try {
      const res = await devLogsApi.sendClientLogs(entries);
      const accepted = res.data?.accepted ?? entries.length;
      showToast.success('Logs Uploaded', `Sent ${accepted} client log entries to backend.`);
      if (sourceTab === 'backend') {
        await backendLogsQuery.refetch();
      }
    } catch (err: unknown) {
      showToast.error(
        'Upload Failed',
        err instanceof Error ? err.message : 'Unable to send client diagnostic logs.',
      );
    }
  };

  const handleClearLogs = async () => {
    if (sourceTab === 'client') {
      appLogger.clearLogs();
      showToast.info('Cleared', 'Client diagnostic log buffer cleared.');
      return;
    }
    try {
      await devLogsApi.clearLogs();
      await backendLogsQuery.refetch();
      showToast.info('Cleared', 'Backend diagnostic logs cleared.');
    } catch (err: unknown) {
      showToast.error(
        'Clear Failed',
        err instanceof Error ? err.message : 'Unable to clear backend logs.',
      );
    }
  };

  const copyRow = async (row: NormalizedLogRow) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    await navigator.clipboard.writeText(JSON.stringify(row, null, 2));
    showToast.success('Copied', 'Log entry JSON copied to clipboard.');
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-8">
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
              Live client appLogger stream and backend /dev/logs inspector.
            </Typography>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => void handleUploadClientLogs()}>
            Upload Client Logs
          </Button>
          <Button variant="outline" size="sm" onClick={() => void handleClearLogs()}>
            Clear {sourceTab === 'client' ? 'Buffer' : 'Server Logs'}
          </Button>
          <Button variant="primary" size="sm" onClick={() => void checkHealth()}>
            Probe /api/health
          </Button>
        </div>
      </div>

      <GlassCard variant="prominent" padding="md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Typography variant="caption" color="textSecondary">
              SESSION IDENTITY
            </Typography>
            <Typography variant="body" weight="bold" color="textPrimary">
              {isAuthenticated
                ? `${user?.email || user?._id || 'Authenticated'} (${(user?.roles || [user?.role || 'traveler']).join(', ')})`
                : 'Guest / Unauthenticated'}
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
              {health.latencyMs !== undefined ? ` · ${health.latencyMs}ms` : ''}
              {health.detail ? ` (${health.detail})` : ''}
            </Badge>
        </div>
      </GlassCard>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs<'client' | 'backend'>
          tabs={[
            { key: 'client', label: `Client Stream (${localLogs.length})` },
            { key: 'backend', label: 'Backend /dev/logs' },
          ]}
          activeKey={sourceTab}
          onChange={setSourceTab}
        />

        <SegmentedTabs<FilterLevel>
          tabs={[
            { key: 'ALL', label: 'All' },
            { key: 'INFO', label: 'Info' },
            { key: 'WARN', label: 'Warn' },
            { key: 'ERROR', label: 'Error' },
            { key: 'DEBUG', label: 'Debug' },
          ]}
          activeKey={filter}
          onChange={setFilter}
        />
      </div>

      <Input
        placeholder="Filter log messages or sources..."
        value={searchText}
        onChangeText={setSearchText}
      />

      <Card variant="outlined" padding="md" className="space-y-3">
        {rows.length === 0 ? (
          <EmptyState
            icon="file-text"
            title="No Diagnostic Logs"
            description={
              sourceTab === 'backend' && backendLogsQuery.isError
                ? 'Backend /dev/logs returned an error or is disabled in this environment.'
                : 'Run actions or probe /api/health to populate diagnostic events.'
            }
          />
        ) : (
          rows.map((ev) => (
            <div
              key={ev.id}
              className="flex flex-wrap items-start justify-between gap-3 border-b pb-2.5 last:border-b-0"
              style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={
                      ev.level === 'ERROR'
                        ? 'danger'
                        : ev.level === 'WARN'
                          ? 'warning'
                          : 'info'
                    }
                    size="sm"
                  >
                    {ev.level} · {ev.source}
                  </Badge>
                  {ev.timestamp && (
                    <Typography variant="caption" color="textSecondary">
                      {formatDate(ev.timestamp)}
                    </Typography>
                  )}
                </div>
                <Typography variant="body" color="textPrimary">
                  {ev.message}
                </Typography>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => void copyRow(ev)}
                leftIcon={<AppIcon name="copy" size={14} />}
              >
                Copy
              </Button>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
