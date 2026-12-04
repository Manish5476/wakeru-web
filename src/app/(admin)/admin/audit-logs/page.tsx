'use client';

import React, { useEffect, useState } from 'react';
import { adminApi } from '@/api/admin';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/design-system/components/Table';
import { Badge } from '@/design-system/components/Badge';
import { Card } from '@/design-system/components/Card';

interface AuditLogEntry {
  id?: string;
  action?: string;
  createdAt?: string;
  timestamp?: string;
  entityId?: string;
  target?: string;
  resource?: string;
  vendorId?: string;
  actor?: string;
  entityType?: string;
  ip?: string;
  details?: unknown;
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('ALL');

  useEffect(() => {
    let active = true;
    async function loadLogs() {
      try {
        const res = await adminApi.getAuditLogs();
        if (!active) return;
        const list =
          res && typeof res === 'object' && 'data' in res && Array.isArray((res as { data: unknown }).data)
            ? (res as { data: AuditLogEntry[] }).data
            : Array.isArray(res)
              ? (res as AuditLogEntry[])
              : [];
        setLogs(list);
      } catch (err) {
        console.error('Failed to load audit logs', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadLogs();
    return () => {
      active = false;
    };
  }, []);

  const filteredLogs = logs.filter(l => {
    if (filter === 'ALL') return true;
    return l.action === filter;
  });

  return (
    <div className="space-y-6 p-6 sm:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-muted text-secondary text-xs font-bold uppercase tracking-wider mb-2">
            Compliance &amp; Security
          </div>
          <h1 className="text-3xl font-extrabold text-primary">
            System Audit Logs
          </h1>
          <p className="text-sm text-secondary mt-1">
            Immutable trace of admin actions, verification reviews, and booking transactions.
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {['ALL', 'BOOKING_ACCEPT', 'BUSINESS_VERIFY', 'MEDIA_APPROVE'].map(act => (
            <button
              key={act}
              type="button"
              onClick={() => setFilter(act)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                filter === act
                  ? 'bg-primary text-inverse shadow-xs'
                  : 'bg-surface-muted text-secondary hover:text-primary'
              }`}
            >
              {act === 'ALL' ? 'All Events' : act}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Card className="animate-pulse h-64 bg-surface-muted" />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Target Resource</TableHead>
                <TableHead>Actor / Role</TableHead>
                <TableHead>IP Address</TableHead>
                <TableHead>Operational Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLogs.map((log, i) => (
                <TableRow key={log.id || i}>
                  <TableCell className="whitespace-nowrap text-xs text-secondary">
                    {(log.createdAt || log.timestamp) ? new Date(log.createdAt || log.timestamp || '').toLocaleString() : '-'}
                  </TableCell>

                  <TableCell>
                    <Badge variant="default" className="font-mono text-xs">
                      {log.action || 'EVENT'}
                    </Badge>
                  </TableCell>

                  <TableCell className="font-mono text-xs font-bold text-primary">
                    {log.entityId || log.target || log.resource || '-'}
                  </TableCell>

                  <TableCell className="text-xs font-medium text-primary">
                    {log.vendorId || log.actor || 'System'}
                  </TableCell>

                  <TableCell className="font-mono text-xs text-muted">
                    {log.entityType || log.ip || '-'}
                  </TableCell>

                  <TableCell className="text-xs text-secondary max-w-sm">
                    {typeof log.details === 'string'
                      ? log.details
                      : log.details
                      ? JSON.stringify(log.details)
                      : '-'}
                  </TableCell>
                </TableRow>
              ))}

              {filteredLogs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-xs text-secondary">
                    No audit records matching this filter.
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
