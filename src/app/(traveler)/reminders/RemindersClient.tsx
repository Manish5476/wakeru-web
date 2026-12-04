'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useCancelReminder,
  useCreateReminder,
  useIncomingReminders,
  usePauseReminder,
  useReminders,
  useResumeReminder,
} from '@/hooks/useReminders';
import { formatDate } from '@/lib/formatters';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import type { ReminderItem } from '@/api/reminders';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { Modal } from '@/design-system/components/Modal';
import { ScrollableTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type FilterKey = 'all' | 'active' | 'payment' | 'completed' | 'paused';

const FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'payment', label: 'Payment Pings' },
  { key: 'completed', label: 'Completed' },
  { key: 'paused', label: 'Paused' },
];

export function RemindersClient() {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [newType, setNewType] = useState<'custom' | 'settlement' | 'budget'>('custom');

  const { data: myReminders, isLoading: loadingMine } = useReminders();
  const { data: incomingReminders, isLoading: loadingIncoming } = useIncomingReminders();

  const createMutation = useCreateReminder();
  const pauseMutation = usePauseReminder();
  const resumeMutation = useResumeReminder();
  const cancelMutation = useCancelReminder();

  const allReminders = useMemo<ReminderItem[]>(() => {
    const merged = [...(myReminders || []), ...(incomingReminders || [])];
    return Array.from(new Map(merged.map((item) => [item._id, item])).values());
  }, [myReminders, incomingReminders]);

  const activeCount = allReminders.filter((r) => r.status === 'active').length;
  const completedCount = allReminders.filter((r) => r.status === 'completed').length;
  const paymentCount = allReminders.filter(
    (r) => r.type === 'payment' || r.type === 'settlement',
  ).length;
  const completionRate =
    allReminders.length > 0 ? Math.round((completedCount / allReminders.length) * 100) : 0;

  const filteredReminders = useMemo(() => {
    return allReminders.filter((r) => {
      if (filter === 'active' && r.status !== 'active') return false;
      if (filter === 'completed' && r.status !== 'completed') return false;
      if (filter === 'paused' && r.status !== 'paused') return false;
      if (filter === 'payment' && r.type !== 'payment' && r.type !== 'settlement') return false;

      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        (r.title || '').toLowerCase().includes(q) ||
        (r.message || '').toLowerCase().includes(q)
      );
    });
  }, [allReminders, filter, searchQuery]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newMessage.trim()) {
      showToast.warning('Missing Info', 'Enter a reminder title and message.');
      return;
    }

    createMutation.mutate(
      {
        title: newTitle.trim(),
        message: newMessage.trim(),
        type: newType,
      },
      {
        onSuccess: () => {
          setCreateOpen(false);
          setNewTitle('');
          setNewMessage('');
          showToast.success('Created', 'Reminder scheduled.');
        },
        onError: (err: unknown) => {
          showToast.error(
            'Create Failed',
            err instanceof Error ? err.message : 'Unable to create reminder.',
          );
        },
      },
    );
  };

  const handleCancel = (reminderId: string) => {
    showConfirmDialog({
      title: 'Cancel Reminder?',
      message: 'Are you sure you want to delete this reminder?',
      confirmLabel: 'Remove',
      destructive: true,
      onConfirm: () => {
        cancelMutation.mutate({ reminderId });
      },
    });
  };

  const isLoading = (loadingMine || loadingIncoming) && allReminders.length === 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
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
              Reminders & Payment Pings
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Manage settlement nudges, budget alerts, and custom travel reminders.
            </Typography>
          </div>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setCreateOpen(true)}
          leftIcon={<AppIcon name="plus" size={16} />}
        >
          New Reminder
        </Button>
      </div>

      {/* KPIs */}
      <GlassCard variant="prominent" padding="md">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 tabular-nums">
          <div>
            <Typography variant="caption" color="textSecondary">
              ACTIVE
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {activeCount}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              PAYMENT PINGS
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {paymentCount}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              COMPLETED
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {completedCount}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              COMPLETION RATE
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {completionRate}%
            </Typography>
          </div>
        </div>
      </GlassCard>

      {/* Search & Filters */}
      <div className="space-y-3">
        <Input
          placeholder="Search reminders..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        <ScrollableTabs<FilterKey>
          tabs={FILTERS}
          activeKey={filter}
          onChange={setFilter}
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton height={100} />
          <Skeleton height={100} />
        </div>
      ) : filteredReminders.length === 0 ? (
        <Card variant="outlined" padding="lg">
          <EmptyState
            icon="bell"
            title="No Reminders Found"
            description="Create a reminder for settlements, trip checkpoints, or budgets."
            actionLabel="Create Reminder"
            onAction={() => setCreateOpen(true)}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredReminders.map((rem) => {
            const isPaused = rem.status === 'paused';
            return (
              <Card key={rem._id} variant="outlined" padding="md" className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="default" size="sm">
                        {(rem.type || 'custom').toUpperCase()}
                      </Badge>
                      <Badge
                        variant={
                          rem.status === 'completed'
                            ? 'success'
                            : isPaused
                              ? 'warning'
                              : 'info'
                        }
                        size="sm"
                      >
                        {(rem.status || 'active').toUpperCase()}
                      </Badge>
                    </div>
                    <Typography variant="body" weight="bold" color="textPrimary" className="mt-1.5">
                      {rem.title}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {rem.message}
                    </Typography>
                    {rem.nextSendAt && (
                      <Typography variant="caption" color="textSecondary" className="mt-1">
                        Next trigger: {formatDate(rem.nextSendAt)}
                      </Typography>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {rem.status !== 'completed' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          isPaused
                            ? resumeMutation.mutate(rem._id)
                            : pauseMutation.mutate(rem._id)
                        }
                      >
                        {isPaused ? 'Resume' : 'Pause'}
                      </Button>
                    )}
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleCancel(rem._id)}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Reminder Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Reminder"
        description="Schedule a personal reminder or payment alert."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="flex gap-2">
            {(['custom', 'settlement', 'budget'] as const).map((t) => (
              <Button
                key={t}
                type="button"
                size="sm"
                variant={newType === t ? 'primary' : 'outline'}
                onClick={() => setNewType(t)}
              >
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </Button>
            ))}
          </div>
          <Input
            label="Title"
            placeholder="e.g. Collect Goa hotel split"
            value={newTitle}
            onChangeText={setNewTitle}
          />
          <Input
            label="Message"
            placeholder="Friendly nudge details..."
            value={newMessage}
            onChangeText={setNewMessage}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={createMutation.isPending}>
              Create Reminder
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
