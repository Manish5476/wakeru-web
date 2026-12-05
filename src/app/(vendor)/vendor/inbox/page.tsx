'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useVendorBusinesses,
  useVendorInboxConversations,
  useVendorLeads,
} from '@/hooks/useLocal';
import { formatDate } from '@/lib/formatters';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type InboxViewTab = 'messages' | 'leads';

export default function VendorInboxPage() {
  const router = useRouter();
  const [viewTab, setViewTab] = useState<InboxViewTab>('messages');
  const [selectedBusinessId, setSelectedBusinessId] = useState<string>('ALL');

  const { data: businesses = [] } = useVendorBusinesses(true);
  const { data: conversations = [], isLoading } = useVendorInboxConversations(
    selectedBusinessId === 'ALL' ? undefined : selectedBusinessId,
    true,
  );
  const activeLeadBizId =
    selectedBusinessId !== 'ALL' ? selectedBusinessId : businesses[0]?.id;
  const { data: leads = [], isLoading: leadsLoading } = useVendorLeads(activeLeadBizId);

  const unreadTotal = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unreadByVendor || 0), 0),
    [conversations],
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Typography variant="h1" weight="bold" color="textPrimary">
            Vendor Message Inbox
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Respond directly to traveler inquiries and contact leads across your listings.
          </Typography>
        </div>

        <SegmentedTabs<InboxViewTab>
          tabs={[
            {
              key: 'messages',
              label: `Messages${unreadTotal > 0 ? ` (${unreadTotal})` : ''}`,
            },
            { key: 'leads', label: `Lead Activity (${leads.length})` },
          ]}
          activeKey={viewTab}
          onChange={setViewTab}
          size="sm"
        />
      </div>

      {/* Multi-Business Filter Chips */}
      {businesses.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          <Button
            size="sm"
            variant={selectedBusinessId === 'ALL' ? 'primary' : 'outline'}
            onClick={() => setSelectedBusinessId('ALL')}
          >
            All Listings
          </Button>
          {businesses.map((biz) => (
            <Button
              key={biz.id}
              size="sm"
              variant={selectedBusinessId === biz.id ? 'primary' : 'outline'}
              onClick={() => setSelectedBusinessId(biz.id)}
            >
              {biz.businessName}
            </Button>
          ))}
        </div>
      )}

      {viewTab === 'messages' ? (
        isLoading && conversations.length === 0 ? (
          <Skeleton height={220} />
        ) : conversations.length === 0 ? (
          <Card variant="outlined" padding="lg">
            <EmptyState
              icon="message-circle"
              title="No Messages Yet"
              description="When guests inquire about availability or bookings, threads appear here."
            />
          </Card>
        ) : (
          <div className="space-y-3">
            {conversations.map((conv) => (
              <Card key={conv.id} variant="outlined" padding="md">
                <button
                  type="button"
                  onClick={() => router.push(`/vendor/inbox/${conv.id}`)}
                  className="flex w-full items-center justify-between gap-4 text-left"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Typography variant="body" weight="bold" color="textPrimary">
                        {conv.travelerName || 'Traveler Inquiry'}
                      </Typography>
                      {conv.unreadByVendor > 0 ? (
                        <Badge variant="info" size="sm">
                          {conv.unreadByVendor} new
                        </Badge>
                      ) : null}
                    </div>
                    <Typography variant="caption" color="textSecondary">
                      {conv.business?.businessName || 'Listing'}
                      {conv.lastMessageAt ? ` · ${formatDate(conv.lastMessageAt)}` : ''}
                    </Typography>
                    {conv.lastMessagePreview && (
                      <Typography variant="body" color="textSecondary" className="line-clamp-1">
                        {conv.lastMessagePreview}
                      </Typography>
                    )}
                  </div>
                  <AppIcon name="chevron-right" size={18} />
                </button>
              </Card>
            ))}
          </div>
        )
      ) : leadsLoading && leads.length === 0 ? (
        <Skeleton height={220} />
      ) : leads.length === 0 ? (
        <Card variant="outlined" padding="lg">
          <EmptyState
            icon="phone"
            title="No Lead Interactions Yet"
            description="Calls, WhatsApp taps, and directions clicks on your listing appear here."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {leads.map((lead) => (
            <Card key={lead.id} variant="outlined" padding="md">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="info" size="sm">
                      {lead.interactionType.toUpperCase()}
                    </Badge>
                    <Typography variant="body" weight="semibold" color="textPrimary">
                      {lead.travelerPhone || lead.travelerEmail || 'Traveler Inquiry'}
                    </Typography>
                  </div>
                  <Typography variant="caption" color="textSecondary" className="mt-1">
                    Status: {lead.status}
                    {lead.createdAt ? ` · ${formatDate(lead.createdAt)}` : ''}
                  </Typography>
                  {lead.notes && (
                    <Typography variant="body" color="textSecondary" className="mt-1">
                      {lead.notes}
                    </Typography>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => router.push(`/vendor/businesses/${lead.businessId}/leads`)}
                >
                  Open Leads
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
