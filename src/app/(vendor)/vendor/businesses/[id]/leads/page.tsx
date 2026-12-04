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

function getInteractionLabel(interactionType: Lead['interactionType']) {
  const labels: Record<Lead['interactionType'], string> = {
    call: 'Call',
    whatsapp: 'WhatsApp',
    directions: 'Directions',
    enquiry: 'Enquiry',
  };
  return labels[interactionType];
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
  const [search, setSearch] = useState('');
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

  const filteredLeads = leads.filter((lead) => {
    const matchesStatus = statusFilter === 'ALL' || lead.status === statusFilter;
    const term = search.trim().toLowerCase();
    const matchesSearch =
      !term ||
      [getLeadName(lead), lead.travelerEmail, lead.travelerPhone, getInquiry(lead), lead.travelerHash]
        .some((value) => value?.toLowerCase().includes(term));
    return matchesStatus && matchesSearch;
  });
  const selectedLead = filteredLeads.find((lead) => lead.id === selectedLeadId);
  const activeCount = (counts.CONTACTED || 0) + (counts.INTERESTED || 0);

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
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-tertiary">
            <button type="button" onClick={() => router.push('/vendor')} className="cursor-pointer hover:underline">
              Workspace
            </button>
            <AppIcon name="chevron-right" size={12} />
            <span className="text-accent">Customer inquiries</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-primary sm:text-3xl">Inquiries</h1>
          <p className="mt-1.5 max-w-xl text-sm text-secondary">
            Every customer request, contact detail, and follow-up in one place.
          </p>
        </div>
        <Badge variant="secondary">{counts.NEW || 0} new to review</Badge>
      </div>

      <BusinessNavTabs businessId={id} activeTab="leads" />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: 'New inquiries', value: counts.NEW || 0, note: 'Need a first response' },
          { label: 'In follow-up', value: activeCount, note: 'Contacted or interested' },
          { label: 'Converted', value: counts.CONVERTED || 0, note: 'Successfully resolved' },
          { label: 'Total requests', value: leads.length, note: 'All customer inquiries' },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border px-4 py-3"
            style={{
              borderColor: 'var(--token-semantic-colors-border-subtle)',
              backgroundColor: 'var(--token-semantic-colors-surface-raised)',
            }}
          >
            <p className="text-xs font-medium text-secondary">{metric.label}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight text-primary">{metric.value}</p>
            <p className="mt-1 text-[11px] text-tertiary">{metric.note}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 border-b pb-3 sm:flex-row sm:items-center sm:justify-between"
        style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
        <div className="flex flex-wrap items-center gap-1">
        {LEAD_STATUSES.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => {
              setStatusFilter(status);
              setSelectedLeadId(null);
            }}
            aria-pressed={statusFilter === status}
            className="rounded-lg border px-3 py-2 text-xs font-semibold capitalize transition-colors"
            style={{
              backgroundColor:
                statusFilter === status
                  ? 'var(--token-semantic-colors-surface-sunken)'
                  : 'var(--token-semantic-colors-surface-raised)',
              borderColor:
                statusFilter === status
                  ? 'var(--token-semantic-colors-border-default)'
                  : 'transparent',
              color:
                statusFilter === status
                  ? 'var(--token-semantic-colors-text-primary)'
                  : 'var(--token-semantic-colors-text-secondary)',
            }}
          >
            {status === 'ALL' ? 'All' : status.toLowerCase().replace(/_/g, ' ')}{' '}
            <span className="ml-1 font-mono text-[10px] tabular-nums text-tertiary">{counts[status] || 0}</span>
          </button>
        ))}
        </div>
        <label
          className="flex min-h-10 items-center gap-2 rounded-lg border px-3 sm:w-72"
          style={{
            borderColor: 'var(--token-semantic-colors-border-default)',
            backgroundColor: 'var(--token-semantic-colors-surface-raised)',
          }}
        >
          <AppIcon name="search" size={15} color="var(--token-semantic-colors-text-tertiary)" />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setSelectedLeadId(null);
            }}
            placeholder="Search customers or messages"
            aria-label="Search customer inquiries"
            className="min-w-0 flex-1 bg-transparent text-xs text-primary outline-none placeholder:text-tertiary"
          />
        </label>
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
            <h2 className="text-sm font-bold text-primary">
              {search ? 'No matching inquiries' : 'No inquiries in this status'}
            </h2>
            <p className="mt-1 text-xs text-secondary">
              {search
                ? 'Try another customer name, contact detail, or phrase from the message.'
                : 'New customer requests will appear here with their contact details and message.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div>
          <Table className="min-w-[760px]">
            <TableHeader>
              <TableRow>
                <TableHead className="!h-10 !px-4 !py-2 text-[10px] uppercase tracking-wider">Customer</TableHead>
                <TableHead className="!h-10 !px-4 !py-2 text-[10px] uppercase tracking-wider">Inquiry</TableHead>
                <TableHead className="!h-10 !px-4 !py-2 text-[10px] uppercase tracking-wider">Channel</TableHead>
                <TableHead className="!h-10 !px-4 !py-2 text-[10px] uppercase tracking-wider">Received</TableHead>
                <TableHead className="!h-10 !px-4 !py-2 text-[10px] uppercase tracking-wider">Status</TableHead>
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
                  <TableCell className="!px-4 !py-3">
                    <p className="text-xs font-semibold text-primary">{getLeadName(lead)}</p>
                    <p className="mt-0.5 text-[10px] text-tertiary">
                      {lead.travelerEmail || lead.travelerPhone || `Guest · ${lead.travelerHash?.slice(-6) || '—'}`}
                    </p>
                  </TableCell>
                  <TableCell className="max-w-[380px] !px-4 !py-3">
                    <p className="truncate text-xs text-primary">{getInquiry(lead)}</p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap !px-4 !py-3 text-xs capitalize text-secondary">
                    {getInteractionLabel(lead.interactionType)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap !px-4 !py-3 text-xs text-secondary">
                    {formatDate(lead.createdAt)}
                  </TableCell>
                  <TableCell className="!px-4 !py-3">
                    <Badge variant={getStatusVariant(lead.status)} size="sm">
                      {lead.status.toLowerCase()}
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
          eyebrow={`Customer inquiry · ${getInteractionLabel(selectedLead.interactionType)}`}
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
                {!selectedLead.travelerEmail && !selectedLead.travelerPhone && !selectedLead.travelerHash ? (
                  <p className="text-secondary">No customer contact details were included with this inquiry.</p>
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
                <dd className="mt-1 text-xs font-semibold text-primary">
                  {getInteractionLabel(selectedLead.interactionType)}
                </dd>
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
