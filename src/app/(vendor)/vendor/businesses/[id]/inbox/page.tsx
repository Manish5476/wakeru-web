'use client';

import React, { use, useEffect, useState } from 'react';
import { vendorApi } from '@/api/vendor';
import { Card, CardContent, CardHeader, CardTitle } from '@/design-system/components/Card';
import { Button } from '@/design-system/components/Button';
import { Badge } from '@/design-system/components/Badge';
import { BusinessNavTabs } from '@/features/vendor/BusinessNavTabs';

interface InboxConversation {
  id: string;
  travelerName?: string | null;
  unreadByVendor: number;
  lastMessagePreview?: string | null;
}

interface InboxMessage {
  id: string;
  senderType: string;
  body: string;
  createdAt: string;
}

export default function BusinessInboxPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [conversations, setConversations] = useState<InboxConversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    vendorApi
      .getInboxConversations(id)
      .then((res) => {
        const list = res?.data?.conversations || res?.data || [];
        const arr = Array.isArray(list) ? list : [];
        setConversations(arr);
        if (arr[0]?.id) setActiveId(arr[0].id);
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!activeId) return;
    vendorApi
      .getInboxMessages(activeId)
      .then((res) => {
        const list = res?.data?.messages || res?.data || [];
        setMessages(Array.isArray(list) ? list : []);
      });
    vendorApi.markInboxRead(activeId).catch(() => null);
  }, [activeId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId || !draft.trim()) return;
    setSending(true);
    try {
      const res = await vendorApi.sendInboxMessage(activeId, draft.trim());
      const created = res?.data?.message || res?.data;
      if (created) {
        setMessages(prev => [...prev, created]);
      }
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[var(--color-wakeru-text-primary)]">
          Guest Inbox &amp; Dispatch Chat
        </h1>
        <p className="text-xs text-[var(--color-wakeru-text-secondary)] mt-1">
          Two-way traveler conversations scoped to your business.
        </p>
      </div>

      <BusinessNavTabs businessId={id} activeTab="inbox" />

      {loading ? (
        <Card className="p-8 text-sm">Loading conversations...</Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Conversations ({conversations.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {conversations.length === 0 ? (
                <p className="text-xs text-[var(--color-wakeru-text-secondary)]">
                  No traveler inquiries yet.
                </p>
              ) : (
                conversations.map(conv => (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setActiveId(conv.id)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors ${
                      activeId === conv.id
                        ? 'border-[var(--color-wakeru-primary)] bg-[var(--color-wakeru-surface-muted)]'
                        : 'border-[var(--color-wakeru-border)]'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-sm">{conv.travelerName || 'Traveler'}</span>
                      {conv.unreadByVendor > 0 ? (
                        <Badge variant="default">{conv.unreadByVendor} new</Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-[var(--color-wakeru-text-secondary)] truncate mt-1">
                      {conv.lastMessagePreview || 'Conversation started'}
                    </p>
                  </button>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="md:col-span-2 flex flex-col min-h-[420px]">
            <CardHeader>
              <CardTitle>Thread Messages</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {messages.length === 0 ? (
                  <p className="text-xs text-[var(--color-wakeru-text-secondary)]">
                    Select a conversation to view messages.
                  </p>
                ) : (
                  messages.map(msg => (
                    <div
                      key={msg.id}
                      className={`p-3 rounded-lg text-sm max-w-[85%] ${
                        msg.senderType === 'vendor'
                          ? 'ml-auto bg-[var(--color-wakeru-primary)] text-white'
                          : 'bg-[var(--color-wakeru-surface-muted)] text-[var(--color-wakeru-text-primary)]'
                      }`}
                    >
                      <p>{msg.body}</p>
                      <p className="text-[10px] opacity-75 mt-1">
                        {new Date(msg.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleSend} className="flex gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={e => setDraft(e.target.value)}
                  placeholder="Write a reply to the traveler..."
                  disabled={!activeId}
                  className="flex-1 rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
                />
                <Button type="submit" variant="primary" disabled={!activeId || sending} isLoading={sending}>
                  Send
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
