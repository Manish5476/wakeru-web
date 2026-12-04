'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useVendorInboxConversations } from '@/hooks/useLocal';
import { formatDate } from '@/lib/formatters';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Card } from '@/design-system/components/Card';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { Typography } from '@/design-system/components/Typography';

export default function VendorInboxPage() {
  const router = useRouter();
  const { data: conversations = [], isLoading } = useVendorInboxConversations(
    undefined,
    true,
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Typography variant="h1" weight="bold" color="textPrimary">
          Vendor Message Inbox
        </Typography>
        <Typography variant="caption" color="textSecondary">
          Respond directly to traveler inquiries across all your listings.
        </Typography>
      </div>

      {isLoading && conversations.length === 0 ? (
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
      )}
    </div>
  );
}
