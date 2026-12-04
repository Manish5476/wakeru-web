'use client';

import React, { use, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { vendorApi } from '@/api/vendor';
import type { BusinessLead, LeadStatus } from '@/types/api';
import { BusinessDetailDrawer } from '@/features/vendor/BusinessDetailDrawer';
import { BusinessNavTabs } from '@/features/vendor/BusinessNavTabs';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card, CardContent } from '@/design-system/components/Card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/design-system/components/Table';
import { formatDate } from '@/lib/formatters';
import { showToast } from '@/stores/toast.store';

type Lead = BusinessLead & {
  travelerName?: string;
  inquiry?: string;
  message?: string;
};

const LEAD_STATUSES: Array<'ALL' | LeadStatus> = [
  'ALL',
  'NEW',
  'CONTACTED',
  'INTERESTED',
  'CONVERTED',
  'CLOSED',
];

function getLeadName(lead: Lead) {
  return lead.travelerName || lead.travelerEmail || lead.travelerPhone || 'Traveler';
}

function getInquiry(lead: Lead) {
  return lead.inquiry || lead.message || lead.notes || 'No message was included with this inquiry.';
}

function getStatusVariant(status: LeadStatus) {
  if (status === 'CONVERTED') return 'success' as const;
  if (status === 'CLOSED') return 'neutral' as const;
  if (status === 'CONTACTED' || status === 'INTERESTED') return 'info' as const;
  return 'warning' as const;
}

export default function LeadsPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();

  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | LeadStatus>('ALL');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [updatingLeadId, setUpdatingLeadId] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    vendorApi
      .getLeads(id)
      .then((res) => {
        if (active) setLeads((res.data || []) as Lead[]);
      })
      .catch((fetchError: unknown) => {
        console.error('Error fetching leads:', fetchError);
        if (active) setError('Could not load traveler inquiries. Try refreshing the page.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const counts = useMemo(() => {
    return leads.reduce<Record<string, number>>((result, lead) => {
      result.ALL = (result.ALL || 0) + 1;
      result[lead.status] = (result[lead.status] || 0) + 1;
      return result;
    }, {});
  }, [leads]);

  const filteredLeads = leads.filter(
    (lead) => statusFilter === 'ALL' || lead.status === statusFilter,
  );
  const selectedLead = filteredLeads.find((lead) => lead.id === selectedLeadId);

  const handleUpdateStatus = async (lead: Lead, nextStatus: LeadStatus) => {
    setUpdatingLeadId(lead.id);
    setError(null);
    try {
      await vendorApi.updateLeadStatus(lead.id, nextStatus);
      setLeads((previous) =>
        previous.map((item) =>
          item.id === lead.id ? { ...item, status: nextStatus } : item,
        ),
      );
      showToast.success('Inquiry updated', `Marked as ${nextStatus.toLowerCase()}.`);
    } catch (updateError) {
      console.error('Error updating inquiry status:', updateError);
      showToast.error(
        'Could not update inquiry',
        updateError instanceof Error ? updateError.message : 'Please try again.',
      );
    } finally {
      setUpdatingLeadId(null);
    }
  };

  const getWhatsAppUrl = (phone?: string) => {
    const cleanPhone = phone?.replace(/[^0-9]/g, '');
    return cleanPhone ? `https://wa.me/${cleanPhone}` : undefined;
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-secondary">
            <button type="button" onClick={() => router.push('/vendor')} className="cursor-pointer hover:underline">
              Businesses
            </button>
            <AppIcon name="chevron-right" size={12} />
            <span>Customer inquiries</span>
          </div>
          <h1 className="text-xl font-bold text-primary">Traveler inquiries</h1>
          <p className="mt-1 text-xs text-secondary">
            Review contact details, read the full request, and update follow-up status.
          </p>
        </div>
        <Badge variant="secondary">{leads.length} total</Badge>
      </div>

      <BusinessNavTabs businessId={id} activeTab="leads" />

      <div className="flex flex-wrap items-center gap-2">
        {LEAD_STATUSES.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => {
              setStatusFilter(status);
              setSelectedLeadId(null);
            }}
            aria-pressed={statusFilter === status}
            className="rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors"
            style={{
              backgroundColor:
                statusFilter === status
                  ? 'var(--token-semantic-colors-interaction-primary-default)'
                  : 'var(--token-semantic-colors-surface-raised)',
              borderColor:
                statusFilter === status
                  ? 'var(--token-semantic-colors-interaction-primary-default)'
                  : 'var(--token-semantic-colors-border-default)',
              color:
                statusFilter === status
                  ? 'var(--token-semantic-colors-interaction-on-primary)'
                  : 'var(--token-semantic-colors-text-secondary)',
            }}
          >
            {status === 'ALL' ? 'All' : status.replace(/_/g, ' ')}{' '}
            <span className="ml-1 tabular-nums">{counts[status] || 0}</span>
          </button>
        ))}
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-lg border px-3 py-2 text-xs"
          style={{
            borderColor: 'var(--token-semantic-colors-feedback-error-border)',
            backgroundColor: 'var(--token-semantic-colors-feedback-error-background)',
            color: 'var(--token-semantic-colors-feedback-error-text)',
          }}
        >
          {error}
        </p>
      ) : null}

      {loading ? (
        <Card className="h-52 animate-pulse bg-surface-muted" />
      ) : filteredLeads.length === 0 ? (
        <Card variant="outlined">
          <CardContent className="py-10 text-center">
            <h2 className="text-sm font-bold text-primary">No inquiries in this status</h2>
            <p className="mt-1 text-xs text-secondary">
              New customer requests will appear here with their contact details and message.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div>
          <Table className="min-w-[700px]">
            <TableHeader>
              <TableRow>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">Customer</TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">Request</TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">Received</TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">Status</TableHead>
                <TableHead className="!h-9 !px-2 !py-2">
                  <span className="sr-only">View details</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLeads.map((lead) => (
                <TableRow
                  key={lead.id}
                  tabIndex={0}
                  aria-selected={selectedLeadId === lead.id}
                  onClick={() => setSelectedLeadId(lead.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setSelectedLeadId(lead.id);
                    }
                  }}
                  className="cursor-pointer outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-inset"
                  style={{
                    backgroundColor:
                      selectedLeadId === lead.id
                        ? 'var(--token-semantic-colors-interaction-primary-soft)'
                        : undefined,
                  }}
                >
                  <TableCell className="!px-3 !py-2.5">
                    <p className="text-xs font-semibold text-primary">{getLeadName(lead)}</p>
                    <p className="mt-0.5 text-[10px] text-tertiary">
                      {lead.travelerEmail || lead.travelerPhone || `Guest · ${lead.travelerHash?.slice(-6) || '—'}`}
                    </p>
                  </TableCell>
                  <TableCell className="max-w-[420px] !px-3 !py-2.5">
                    <p className="truncate text-xs text-primary">{getInquiry(lead)}</p>
                    <p className="mt-0.5 text-[10px] capitalize text-tertiary">
                      {lead.interactionType.replace(/_/g, ' ')}
                    </p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap !px-3 !py-2.5 text-xs text-secondary">
                    {formatDate(lead.createdAt)}
                  </TableCell>
                  <TableCell className="!px-3 !py-2.5">
                    <Badge variant={getStatusVariant(lead.status)} size="sm">
                      {lead.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="!px-2 !py-2.5">
                    <AppIcon name="chevron-right" size={14} color="var(--token-semantic-colors-text-tertiary)" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="px-3 pt-2 text-xs text-tertiary">
            Showing {filteredLeads.length} of {leads.length} inquiries
          </p>
        </div>
      )}

      {selectedLead ? (
        <BusinessDetailDrawer
          eyebrow={`Customer inquiry · ${selectedLead.interactionType}`}
          title={getLeadName(selectedLead)}
          subtitle={`Received ${formatDate(selectedLead.createdAt)}`}
          onClose={() => setSelectedLeadId(null)}
          headerActions={<Badge variant={getStatusVariant(selectedLead.status)}>{selectedLead.status}</Badge>}
          footer={
            <>
              {getWhatsAppUrl(selectedLead.travelerPhone) ? (
                <a
                  href={getWhatsAppUrl(selectedLead.travelerPhone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center rounded-xl border px-3 text-xs font-semibold"
                  style={{
                    borderColor: 'var(--token-semantic-colors-border-default)',
                    color: 'var(--token-semantic-colors-text-primary)',
                  }}
                >
                  WhatsApp
                </a>
              ) : null}
              {selectedLead.travelerEmail ? (
                <a
                  href={`mailto:${selectedLead.travelerEmail}?subject=Your inquiry`}
                  className="inline-flex min-h-10 items-center rounded-xl border px-3 text-xs font-semibold"
                  style={{
                    borderColor: 'var(--token-semantic-colors-border-default)',
                    color: 'var(--token-semantic-colors-text-primary)',
                  }}
                >
                  Email
                </a>
              ) : null}
              {selectedLead.status === 'NEW' ? (
                <Button
                  size="sm"
                  variant="primary"
                  isLoading={updatingLeadId === selectedLead.id}
                  onClick={() => void handleUpdateStatus(selectedLead, 'CONTACTED')}
                >
                  Mark contacted
                </Button>
              ) : null}
              {selectedLead.status === 'CONTACTED' || selectedLead.status === 'INTERESTED' ? (
                <Button
                  size="sm"
                  variant="primary"
                  isLoading={updatingLeadId === selectedLead.id}
                  onClick={() => void handleUpdateStatus(selectedLead, 'CONVERTED')}
                >
                  Mark converted
                </Button>
              ) : null}
            </>
          }
        >
          <div className="space-y-4">
            <section
              className="rounded-xl border p-3"
              style={{
                borderColor: 'var(--token-semantic-colors-border-subtle)',
                backgroundColor: 'var(--token-semantic-colors-surface-background)',
              }}
            >
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-tertiary">Customer details</h3>
              <div className="mt-2 space-y-2 text-xs">
                {selectedLead.travelerEmail ? (
                  <a className="flex items-center gap-2 text-primary hover:underline" href={`mailto:${selectedLead.travelerEmail}`}>
                    <AppIcon name="mail" size={14} />
                    {selectedLead.travelerEmail}
                  </a>
                ) : null}
                {selectedLead.travelerPhone ? (
                  <a className="flex items-center gap-2 text-primary hover:underline" href={`tel:${selectedLead.travelerPhone}`}>
                    <AppIcon name="phone" size={14} />
                    {selectedLead.travelerPhone}
                  </a>
                ) : null}
                {selectedLead.travelerHash ? (
                  <p className="text-tertiary">Traveler ID: {selectedLead.travelerHash.slice(-8)}</p>
                ) : null}
              </div>
            </section>

            <section>
              <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-tertiary">Full inquiry</h3>
              <p
                className="whitespace-pre-wrap rounded-xl border p-3 text-sm leading-relaxed text-primary"
                style={{
                  borderColor: 'var(--token-semantic-colors-border-subtle)',
                  backgroundColor: 'var(--token-semantic-colors-surface-background)',
                }}
              >
                {getInquiry(selectedLead)}
              </p>
            </section>

            <dl className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border p-3" style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
                <dt className="text-[10px] uppercase tracking-wide text-tertiary">Inquiry type</dt>
                <dd className="mt-1 text-xs font-semibold capitalize text-primary">{selectedLead.interactionType}</dd>
              </div>
              <div className="rounded-lg border p-3" style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
                <dt className="text-[10px] uppercase tracking-wide text-tertiary">Received</dt>
                <dd className="mt-1 text-xs font-semibold text-primary">{formatDate(selectedLead.createdAt)}</dd>
              </div>
            </dl>
          </div>
        </BusinessDetailDrawer>
      ) : null}
    </div>
  );
}
