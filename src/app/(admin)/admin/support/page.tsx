'use client';

import React, { useState } from 'react';
import {
  useAdminReplySupportTicket,
  useAdminSupportTicketDetail,
  useAdminSupportTickets,
  useAdminUpdateSupportTicketStatus,
} from '@/hooks/useLocal';
import { formatDate } from '@/lib/formatters';
import { showToast } from '@/stores/toast.store';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import {
  ChipFilterStrip,
  FilterBar,
  PageHeader,
} from '@/design-system/components/CompactShellPrimitives';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { Input } from '@/design-system/components/Input';
import { Modal } from '@/design-system/components/Modal';
import { Typography } from '@/design-system/components/Typography';

type AdminTicketFilter = 'open' | 'in_progress' | 'awaiting_user' | 'resolved' | 'closed' | 'ALL';

export default function AdminSupportPage() {
  const [statusFilter, setStatusFilter] = useState<AdminTicketFilter>('open');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [resolutionNote, setResolutionNote] = useState('');

  const ticketsQuery = useAdminSupportTickets({
    status: statusFilter,
    search: search.trim() || undefined,
  });
  const tickets = ticketsQuery.data ?? [];

  const detailQuery = useAdminSupportTicketDetail(selectedId || undefined);
  const activeTicket = detailQuery.data;

  const replyMutation = useAdminReplySupportTicket();
  const statusMutation = useAdminUpdateSupportTicketStatus();

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || replyBody.trim().length < 2) return;
    try {
      await replyMutation.mutateAsync({
        ticketId: selectedId,
        body: replyBody.trim(),
        isInternal,
      });
      setReplyBody('');
      showToast.success('Message Posted', isInternal ? 'Saved internal note.' : 'Reply emailed to reporter.');
    } catch (err) {
      showToast.fromError(err, 'Reply Failed');
    }
  };

  const handleStatusUpdate = async (nextStatus: string) => {
    if (!selectedId) return;
    try {
      await statusMutation.mutateAsync({
        ticketId: selectedId,
        data: {
          status: nextStatus,
          ...(resolutionNote.trim() ? { resolutionNote: resolutionNote.trim() } : {}),
        },
      });
      showToast.success('Status Updated', `Ticket marked ${nextStatus.replace(/_/g, ' ')}.`);
    } catch (err) {
      showToast.fromError(err, 'Update Failed');
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Operations"
        title="Support Tickets & Disputes"
        subtitle="Review partner KYC escalations, payout issues, and traveler listing reports."
        actions={
          <Button variant="outline" size="sm" onClick={() => void ticketsQuery.refetch()}>
            Refresh
          </Button>
        }
      />

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search ticket number, subject, or email..."
      >
        <ChipFilterStrip<AdminTicketFilter>
          ariaLabel="Support ticket status"
          options={[
            { key: 'open', label: 'Open' },
            { key: 'in_progress', label: 'In Progress' },
            { key: 'awaiting_user', label: 'Awaiting Partner' },
            { key: 'resolved', label: 'Resolved' },
            { key: 'closed', label: 'Closed' },
            { key: 'ALL', label: 'All' },
          ]}
          activeKey={statusFilter}
          onChange={setStatusFilter}
        />
      </FilterBar>

      {ticketsQuery.isLoading ? (
        <Skeleton height={180} />
      ) : tickets.length === 0 ? (
        <Card variant="outlined" padding="md">
          <EmptyState
            compact
            contained={false}
            icon="help-circle"
            title="Queue Clear"
            description="No support tickets match the selected filters."
          />
        </Card>
      ) : (
        <div className="space-y-2">
          {tickets.map((t) => (
            <Card key={t.id} variant="outlined" padding="sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-tertiary">{t.ticketNumber}</span>
                    <Badge
                      variant={
                        t.status === 'resolved'
                          ? 'success'
                          : t.status === 'closed'
                            ? 'neutral'
                            : 'warning'
                      }
                      size="sm"
                    >
                      {String(t.status).replace(/_/g, ' ')}
                    </Badge>
                    <Badge variant="neutral" size="sm">
                      {t.reporterType} · {t.category}
                    </Badge>
                    <Badge variant={t.priority === 'urgent' || t.priority === 'high' ? 'danger' : 'neutral'} size="sm">
                      {t.priority}
                    </Badge>
                  </div>
                  <Typography variant="body" weight="semibold" color="textPrimary">
                    {t.subject}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {t.reporterEmail || t.reporterVendorId || t.reporterUserId || 'Reporter'} · Updated{' '}
                    {formatDate(t.updatedAt || t.createdAt)}
                  </Typography>
                </div>
                <Button size="sm" variant="primary" onClick={() => {
                  setSelectedId(t.id);
                  setResolutionNote(t.resolutionNote || '');
                }}>
                  Inspect
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        title={activeTicket ? `${activeTicket.ticketNumber} · ${activeTicket.subject}` : 'Ticket Details'}
        size="lg"
      >
        {detailQuery.isLoading || !activeTicket ? (
          <Skeleton height={180} />
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3 border-default">
              <div className="space-y-0.5 text-xs text-secondary">
                <p>
                  Reporter: <strong className="text-primary">{activeTicket.reporterEmail || activeTicket.reporterType}</strong>
                </p>
                {activeTicket.businessId ? <p>Business ID: {activeTicket.businessId}</p> : null}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['in_progress', 'resolved', 'closed'] as const).map((st) => (
                  <Button
                    key={st}
                    size="sm"
                    variant={activeTicket.status === st ? 'primary' : 'outline'}
                    isLoading={statusMutation.isPending}
                    onClick={() => void handleStatusUpdate(st)}
                  >
                    {st === 'in_progress' ? 'Mark In Progress' : st === 'resolved' ? 'Resolve' : 'Close'}
                  </Button>
                ))}
              </div>
            </div>

            <Input
              label="Resolution Note (optional, shown on Resolved/Closed)"
              value={resolutionNote}
              onChangeText={setResolutionNote}
              placeholder="Summary of resolution or payout/KYC adjustment..."
            />

            <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
              {(activeTicket.messages ?? []).map((msg) => (
                <div
                  key={msg.id}
                  className="rounded-lg border p-3 text-xs space-y-1"
                  style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
                >
                  <div className="flex items-center justify-between text-[11px] text-secondary">
                    <span className="font-semibold text-primary">
                      {msg.senderName || msg.senderType}
                      {msg.isInternal ? ' (Internal Note)' : ''}
                    </span>
                    <span>{formatDate(msg.createdAt)}</span>
                  </div>
                  <p className="whitespace-pre-wrap text-primary">{msg.body}</p>
                </div>
              ))}
            </div>

            <form onSubmit={(e) => void handleReply(e)} className="space-y-2 border-t pt-3 border-default">
              <textarea
                rows={3}
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                placeholder="Write a response or internal ops note..."
                className="w-full rounded-md border border-default bg-surface px-3 py-2 text-sm text-primary"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs text-secondary">
                  <input
                    type="checkbox"
                    checked={isInternal}
                    onChange={(e) => setIsInternal(e.target.checked)}
                  />
                  Internal ops note (hidden from partner)
                </label>
                <Button type="submit" variant="primary" size="sm" isLoading={replyMutation.isPending}>
                  Post Message
                </Button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
}
