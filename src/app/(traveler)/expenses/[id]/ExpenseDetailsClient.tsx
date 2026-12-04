'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import {
  useAddComment,
  useArchiveExpense,
  useDeleteComment,
  useDeleteExpensePermanent,
  useExpense,
  useMarkSplitPaid,
  useUnarchiveExpense,
} from '@/hooks/useExpenses';
import { formatCurrency, formatDate, getInitials } from '@/lib/formatters';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import type { IExpense, ISplit } from '@/types/expense.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { Modal } from '@/design-system/components/Modal';
import { Typography } from '@/design-system/components/Typography';

interface ExpenseCommentItem {
  _id?: string;
  id?: string;
  userId?: string;
  authorName?: string;
  user?: { displayName?: string };
  text?: string;
  content?: string;
  createdAt?: string;
}

type ExtendedExpense = Omit<IExpense, 'comments'> & {
  comments?: ExpenseCommentItem[];
  receiptUrl?: string;
  stopTitle?: string;
  tags?: string[];
};

export function ExpenseDetailsClient({ expenseId }: { expenseId: string }) {
  const router = useRouter();
  const { user } = useAuth();

  const [commentText, setCommentText] = useState('');
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  const {
    data: rawExpense,
    isLoading,
    isError,
    refetch,
  } = useExpense(expenseId === 'new' ? '' : expenseId);

  const expense = rawExpense as ExtendedExpense | undefined;

  const { mutate: archiveExpense, isPending: isArchiving } = useArchiveExpense();
  const { mutate: unarchiveExpense, isPending: isUnarchiving } = useUnarchiveExpense();
  const { mutate: deletePermanent, isPending: isDeleting } = useDeleteExpensePermanent();
  const { mutate: markPaid, isPending: isMarkingPaid } = useMarkSplitPaid();
  const { mutate: addComment, isPending: isAddingComment } = useAddComment();
  const { mutate: deleteComment } = useDeleteComment();

  const resolvedTripId = useMemo(() => {
    const rawTripId = expense?.tripId as string | { _id?: string; title?: string } | undefined;
    if (!rawTripId) return '';
    return typeof rawTripId === 'string' ? rawTripId : rawTripId._id || '';
  }, [expense]);

  const resolvedTripTitle = useMemo(() => {
    const rawTripId = expense?.tripId as string | { _id?: string; title?: string } | undefined;
    if (!rawTripId || typeof rawTripId === 'string') return '';
    return rawTripId.title || '';
  }, [expense]);

  if (expenseId === 'new') {
    router.replace('/quick-actions');
    return null;
  }

  const hasCached = Boolean(expense);

  if (isLoading && !hasCached) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton height={48} />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <Skeleton height={220} />
            <Skeleton height={260} />
          </div>
          <div className="space-y-4 lg:col-span-5">
            <Skeleton height={220} />
            <Skeleton height={240} />
          </div>
        </div>
      </div>
    );
  }

  if (isError && !expense) {
    return (
      <RetryErrorState
        title="Unable to Load Expense"
        message="We couldn't fetch this expense from the trip ledger."
        onRetry={() => void refetch()}
      />
    );
  }

  if (!expense) {
    return (
      <Card variant="outlined" padding="lg">
        <EmptyState
          icon="alert-circle"
          title="Expense Not Found"
          description="The expense you're looking for doesn't exist or has been deleted."
          actionLabel="Back to Expenses"
          onAction={() => router.push('/expenses')}
        />
      </Card>
    );
  }

  const localCurrency = expense.localCurrency || expense.currency || 'INR';
  const baseCurrency = expense.baseCurrency || localCurrency;
  const amountLocal = expense.amountLocal ?? expense.amount ?? 0;
  const amountBase = expense.amountBase ?? amountLocal;
  const isForeign = localCurrency !== baseCurrency;
  const isArchived = Boolean(expense.isArchived);
  const isSettled = Boolean(expense.isSettled);
  const splits = expense.splits || [];
  const totalSplits = splits.length;
  const paidSplits = splits.filter((s) => s.isPaid).length;
  const settlementProgress = totalSplits > 0 ? Math.round((paidSplits / totalSplits) * 100) : 0;
  const isPayer = expense.paidBy === user?._id;
  const comments = expense.comments || [];

  const handleArchive = () => {
    showConfirmDialog({
      title: 'Archive Expense',
      message: 'This expense will be moved to the archive and removed from active balances.',
      confirmLabel: 'Archive',
      destructive: true,
      onConfirm: () => {
        archiveExpense(expense._id, {
          onSuccess: () => {
            showToast.success('Archived', 'Expense moved to archive.');
            router.back();
          },
          onError: (err: unknown) => {
            showToast.error(
              'Archive Failed',
              err instanceof Error ? err.message : 'Failed to archive expense.',
            );
          },
        });
      },
    });
  };

  const handleUnarchive = () => {
    showConfirmDialog({
      title: 'Unarchive Expense',
      message: 'This expense will be restored and its balances re-applied.',
      confirmLabel: 'Unarchive',
      onConfirm: () => {
        unarchiveExpense(expense._id, {
          onSuccess: () => {
            showToast.success('Unarchived', 'Expense restored to active ledger.');
            void refetch();
          },
          onError: (err: unknown) => {
            showToast.error(
              'Restore Failed',
              err instanceof Error ? err.message : 'Failed to unarchive expense.',
            );
          },
        });
      },
    });
  };

  const handleDelete = () => {
    showConfirmDialog({
      title: 'Delete Permanently',
      message: 'This action cannot be undone. Are you sure?',
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => {
        deletePermanent(expense._id, {
          onSuccess: () => {
            showToast.success('Deleted', 'Expense permanently deleted.');
            router.push(resolvedTripId ? `/trips/${resolvedTripId}/expenses` : '/expenses');
          },
          onError: (err: unknown) => {
            showToast.error(
              'Delete Failed',
              err instanceof Error ? err.message : 'Failed to delete expense.',
            );
          },
        });
      },
    });
  };

  const handleMarkPaid = (targetUserId: string) => {
    markPaid(
      { expenseId: expense._id, userId: targetUserId },
      {
        onSuccess: (res) => {
          if (res?.isFullySettled) {
            showToast.success('Settled', 'All Settled! This expense is now fully settled.');
          } else {
            showToast.success('Updated', 'Split marked as paid.');
          }
          void refetch();
        },
        onError: (err: unknown) => {
          showToast.error(
            'Failed',
            err instanceof Error ? err.message : 'Unable to mark split paid.',
          );
        },
      },
    );
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addComment(
      { expenseId: expense._id, content: commentText.trim() },
      {
        onSuccess: () => {
          setCommentText('');
          void refetch();
        },
        onError: (err: unknown) => {
          showToast.error(
            'Comment Failed',
            err instanceof Error ? err.message : 'Unable to post comment.',
          );
        },
      },
    );
  };

  const handleDeleteComment = (commentId: string) => {
    deleteComment(
      { expenseId: expense._id, commentId },
      {
        onSuccess: () => {
          void refetch();
        },
        onError: (err: unknown) => {
          showToast.error(
            'Delete Failed',
            err instanceof Error ? err.message : 'Unable to delete comment.',
          );
        },
      },
    );
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header Bar */}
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
          <Typography variant="h1" weight="bold" color="textPrimary">
            Expense Details
          </Typography>
        </div>

        <div className="flex items-center gap-2">
          {isArchived ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={handleUnarchive}
                isLoading={isUnarchiving}
                leftIcon={<AppIcon name="refresh-cw" size={16} />}
              >
                Unarchive
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleDelete}
                isLoading={isDeleting}
                leftIcon={<AppIcon name="trash-2" size={16} />}
              >
                Delete
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={handleArchive}
                isLoading={isArchiving}
                leftIcon={<AppIcon name="archive" size={16} />}
              >
                Archive
              </Button>
              {resolvedTripId && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    router.push(
                      `/trips/${resolvedTripId}/expenses/edit?expenseId=${encodeURIComponent(expense._id)}`,
                    )
                  }
                  leftIcon={<AppIcon name="edit-2" size={16} />}
                >
                  Edit
                </Button>
              )}
              <Button
                variant="danger"
                size="sm"
                onClick={handleDelete}
                isLoading={isDeleting}
                leftIcon={<AppIcon name="trash-2" size={16} />}
              >
                Delete
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Bento 2-column Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column */}
        <div className="space-y-6 lg:col-span-7">
          {/* Executive Amount Hero Card */}
          <GlassCard variant="prominent" padding="lg">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="default" size="sm">
                    {(expense.category || 'other').toUpperCase()}
                  </Badge>
                  {isArchived ? (
                    <Badge variant="warning" size="sm">
                      Archived
                    </Badge>
                  ) : isSettled ? (
                    <Badge variant="success" size="sm">
                      Settled
                    </Badge>
                  ) : (
                    <Badge variant="warning" size="sm">
                      Pending
                    </Badge>
                  )}
                </div>

                {resolvedTripId && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push(`/trips/${resolvedTripId}`)}
                  >
                    {resolvedTripTitle || 'View Trip'}
                  </Button>
                )}
              </div>

              <Typography variant="h2" weight="bold" color="textPrimary">
                {expense.title}
              </Typography>

              <div
                className="rounded-xl border p-4 tabular-nums"
                style={{
                  borderColor: 'var(--token-semantic-colors-border-light)',
                  backgroundColor: 'var(--token-semantic-colors-surface)',
                }}
              >
                <Typography variant="caption" color="textSecondary">
                  TOTAL AMOUNT
                </Typography>
                <Typography variant="h1" weight="bold" color="textPrimary" className="mt-1">
                  {formatCurrency(amountLocal, localCurrency)}
                </Typography>
                {isForeign && (
                  <Typography variant="caption" color="textSecondary" className="mt-1">
                    Converted base: {formatCurrency(amountBase, baseCurrency)}
                  </Typography>
                )}
              </div>

              {totalSplits > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <Typography variant="caption" color="textSecondary">
                      Settlement Progress
                    </Typography>
                    <Typography
                      variant="caption"
                      weight="semibold"
                      color="textPrimary"
                      className="tabular-nums"
                    >
                      {paidSplits} / {totalSplits} settled ({settlementProgress}%)
                    </Typography>
                  </div>
                  <div
                    className="h-2 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: 'var(--token-semantic-colors-surface-muted)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${settlementProgress}%`,
                        backgroundColor: 'var(--token-semantic-colors-positive)',
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </GlassCard>

          {/* Split Distribution Matrix */}
          <Card variant="outlined" padding="md" className="space-y-4">
            <div className="flex items-center justify-between">
              <Typography variant="h3" weight="bold" color="textPrimary">
                Split Details
              </Typography>
              <Badge variant="info" size="sm">
                {splits.length} MEMBERS
              </Badge>
            </div>

            {splits.length === 0 ? (
              <Typography variant="body" color="textSecondary">
                Recorded as a personal expense with no shared splits.
              </Typography>
            ) : (
              <div className="space-y-2.5">
                {splits.map((split: ISplit) => {
                  const isCurrentUser = split.userId === user?._id;
                  const canMarkPaid = !split.isPaid && isPayer && !isCurrentUser;

                  return (
                    <div
                      key={split.userId}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"
                      style={{
                        borderColor: 'var(--token-semantic-colors-border-light)',
                        backgroundColor: 'var(--token-semantic-colors-surface)',
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold"
                          style={{
                            backgroundColor: 'var(--token-semantic-colors-accent-soft)',
                            color: 'var(--token-semantic-colors-accent)',
                          }}
                        >
                          {getInitials(split.displayName || 'Member')}
                        </span>
                        <div>
                          <Typography variant="body" weight="semibold" color="textPrimary">
                            {split.displayName || 'Member'}
                            {isCurrentUser ? ' (You)' : ''}
                          </Typography>
                          <Typography
                            variant="caption"
                            color="textSecondary"
                            className="tabular-nums"
                          >
                            {formatCurrency(split.amountLocal ?? 0, localCurrency)}
                            {split.percentage !== undefined ? ` · ${split.percentage}%` : ''}
                            {split.shares !== undefined ? ` · ${split.shares} shares` : ''}
                          </Typography>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {split.isPaid ? (
                          <Badge variant="success" size="sm">
                            Paid
                          </Badge>
                        ) : (
                          <>
                            {canMarkPaid && (
                              <Button
                                variant="primary"
                                size="sm"
                                isLoading={isMarkingPaid}
                                onClick={() => handleMarkPaid(split.userId)}
                              >
                                Mark Paid
                              </Button>
                            )}
                            {isCurrentUser && !isPayer && (
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() =>
                                  router.push(
                                    resolvedTripId
                                      ? `/settlements/${resolvedTripId}?expenseId=${encodeURIComponent(expense._id)}`
                                      : '/settlements',
                                  )
                                }
                              >
                                Pay Now
                              </Button>
                            )}
                            {!canMarkPaid && !(isCurrentUser && !isPayer) && (
                              <Badge variant="warning" size="sm">
                                Pending
                              </Badge>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-6 lg:col-span-5">
          {/* Transaction Meta Card */}
          <Card variant="outlined" padding="md" className="space-y-3">
            <Typography variant="h3" weight="bold" color="textPrimary">
              Transaction Information
            </Typography>

            <div className="divide-y" style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}>
              <div className="flex items-center justify-between py-2.5">
                <Typography variant="caption" color="textSecondary">
                  Paid by
                </Typography>
                <Typography variant="body" weight="semibold" color="textPrimary">
                  {expense.paidByName || expense.paidBy}
                </Typography>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <Typography variant="caption" color="textSecondary">
                  Date
                </Typography>
                <Typography variant="body" weight="medium" color="textPrimary">
                  {formatDate(expense.date)}
                </Typography>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <Typography variant="caption" color="textSecondary">
                  Split Method
                </Typography>
                <Typography variant="body" weight="medium" color="textPrimary">
                  {(expense.splitMethod || 'equal').toUpperCase()}
                </Typography>
              </div>

              {expense.stopTitle && (
                <div className="flex items-center justify-between py-2.5">
                  <Typography variant="caption" color="textSecondary">
                    Stop
                  </Typography>
                  <Typography variant="body" weight="medium" color="textPrimary">
                    {expense.stopTitle}
                  </Typography>
                </div>
              )}
            </div>

            {expense.notes && (
              <div
                className="rounded-xl border p-3"
                style={{
                  borderColor: 'var(--token-semantic-colors-border-light)',
                  backgroundColor: 'var(--token-semantic-colors-surface-muted)',
                }}
              >
                <Typography variant="caption" weight="semibold" color="textSecondary">
                  Notes
                </Typography>
                <Typography variant="body" color="textPrimary" className="mt-1">
                  {expense.notes}
                </Typography>
              </div>
            )}

            {expense.tags && expense.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {expense.tags.map((tag) => (
                  <Badge key={tag} variant="info" size="sm">
                    #{tag}
                  </Badge>
                ))}
              </div>
            )}

            {expense.receiptUrl && (
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => setShowReceiptModal(true)}
                leftIcon={<AppIcon name="image" size={16} />}
              >
                View Attached Receipt
              </Button>
            )}
          </Card>

          {/* Comments Discussion Feed */}
          <Card variant="outlined" padding="md" className="space-y-4">
            <Typography variant="h3" weight="bold" color="textPrimary">
              Comments ({comments.length})
            </Typography>

            <div className="space-y-2.5">
              {comments.length === 0 ? (
                <Typography variant="caption" color="textSecondary">
                  No comments yet. Leave a note for trip members below.
                </Typography>
              ) : (
                comments.map((comment, index) => {
                  const cid = comment._id || comment.id || String(index);
                  const author =
                    comment.authorName || comment.user?.displayName || 'Trip Member';
                  const body = comment.text || comment.content || '';
                  const isOwn = comment.userId === user?._id;
                  return (
                    <div
                      key={cid}
                      className="rounded-xl border p-3"
                      style={{
                        borderColor: 'var(--token-semantic-colors-border-light)',
                        backgroundColor: 'var(--token-semantic-colors-surface)',
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Typography variant="caption" weight="semibold" color="textPrimary">
                            {author}
                          </Typography>
                          <Typography variant="body" color="textSecondary" className="mt-0.5">
                            {body}
                          </Typography>
                        </div>
                        {isOwn && (comment._id || comment.id) && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(comment._id || comment.id || '')}
                            aria-label="Delete comment"
                            className="p-1"
                            style={{ color: 'var(--token-semantic-colors-negative)' }}
                          >
                            <AppIcon name="trash-2" size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={handleAddComment} className="flex items-center gap-2">
              <div className="flex-1">
                <Input
                  placeholder="Write a comment..."
                  value={commentText}
                  onChangeText={setCommentText}
                />
              </div>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isAddingComment}
                leftIcon={<AppIcon name="send" size={14} />}
              >
                Send
              </Button>
            </form>
          </Card>
        </div>
      </div>

      {/* Receipt Preview Modal */}
      {expense.receiptUrl && (
        <Modal
          isOpen={showReceiptModal}
          onClose={() => setShowReceiptModal(false)}
          title="Attached Receipt"
          size="lg"
        >
          <div className="flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={expense.receiptUrl}
              alt={`Receipt for ${expense.title}`}
              className="max-h-96 rounded-xl object-contain"
            />
          </div>
        </Modal>
      )}
    </div>
  );
}
