'use client';

import React, { useState } from 'react';
import {
  useBill,
  useDeleteBill,
  useDeleteGoal,
  useGoal,
  useUpdateBill,
  useUpdateGoal,
} from '@/hooks/useFinance';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import { Skeleton } from '@/design-system/components/Feedback';
import { Input } from '@/design-system/components/Input';
import { Modal } from '@/design-system/components/Modal';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

function BillEditForm({
  billId,
  initialTitle,
  initialAmount,
  initialDueDate,
  initialFrequency,
  initialNotes,
  onClose,
}: {
  billId: string;
  initialTitle: string;
  initialAmount: string;
  initialDueDate: string;
  initialFrequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  initialNotes: string;
  onClose: () => void;
}) {
  const updateBill = useUpdateBill();
  const deleteBill = useDeleteBill();

  const [title, setTitle] = useState(initialTitle);
  const [amount, setAmount] = useState(initialAmount);
  const [dueDate, setDueDate] = useState(initialDueDate);
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>(
    initialFrequency,
  );
  const [notes, setNotes] = useState(initialNotes);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!title.trim() || !Number.isFinite(numeric) || numeric <= 0) {
      showToast.warning('Invalid Bill', 'Enter a valid bill title and positive amount.');
      return;
    }
    try {
      await updateBill.mutateAsync({
        id: billId,
        data: {
          title: title.trim(),
          amount: numeric,
          dueDate,
          frequency,
          notes: notes.trim() || undefined,
        },
      });
      showToast.success('Bill Updated', 'Recurring bill details saved.');
      onClose();
    } catch (err) {
      showToast.fromError(err, 'Bill Update Failed');
    }
  };

  const handleDelete = () => {
    showConfirmDialog({
      title: 'Delete Recurring Bill?',
      message: `Remove "${title}" from your recurring bills?`,
      confirmLabel: 'Delete Bill',
      destructive: true,
      onConfirm: () => {
        deleteBill.mutate(billId, {
          onSuccess: () => {
            showToast.success('Deleted', 'Recurring bill removed.');
            onClose();
          },
          onError: (err) => showToast.fromError(err, 'Delete Failed'),
        });
      },
    });
  };

  return (
    <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
      <Input label="Bill Name" value={title} onChangeText={setTitle} required />
      <Input
        label="Amount"
        type="number"
        min="1"
        step="0.01"
        value={amount}
        onChangeText={setAmount}
        required
      />
      <Input
        label="Due Date"
        type="date"
        value={dueDate}
        onChangeText={setDueDate}
        required
      />
      <div className="space-y-1.5">
        <Typography variant="caption" weight="semibold" color="textSecondary">
          Frequency
        </Typography>
        <SegmentedTabs<'daily' | 'weekly' | 'monthly' | 'yearly'>
          tabs={[
            { key: 'daily', label: 'Daily' },
            { key: 'weekly', label: 'Weekly' },
            { key: 'monthly', label: 'Monthly' },
            { key: 'yearly', label: 'Yearly' },
          ]}
          activeKey={frequency}
          onChange={setFrequency}
          size="sm"
          compact
        />
      </div>
      <Input label="Notes" value={notes} onChangeText={setNotes} placeholder="Optional notes" />

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <Button
          type="button"
          variant="danger"
          size="sm"
          loading={deleteBill.isPending}
          onClick={handleDelete}
          leftIcon={<AppIcon name="trash-2" size={14} />}
        >
          Delete Bill
        </Button>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={updateBill.isPending}>
            Save Changes
          </Button>
        </div>
      </div>
    </form>
  );
}

export function BillEditModal({
  billId,
  onClose,
}: {
  billId: string | null;
  onClose: () => void;
}) {
  const { data: bill, isLoading } = useBill(billId || '');

  return (
    <Modal
      isOpen={Boolean(billId)}
      onClose={onClose}
      title="Bill Details & Edit"
      size="sm"
    >
      {isLoading || !bill ? (
        <div className="space-y-3 py-2">
          <Skeleton height={42} />
          <Skeleton height={42} />
          <Skeleton height={42} />
        </div>
      ) : (
        <BillEditForm
          key={bill._id}
          billId={bill._id}
          initialTitle={bill.title || ''}
          initialAmount={String(bill.amount ?? '')}
          initialDueDate={bill.dueDate ? String(bill.dueDate).slice(0, 10) : ''}
          initialFrequency={bill.frequency || 'monthly'}
          initialNotes={bill.notes || ''}
          onClose={onClose}
        />
      )}
    </Modal>
  );
}

function GoalEditForm({
  goalId,
  initialTitle,
  initialDescription,
  initialTargetAmount,
  initialTargetDate,
  initialMonthlyContribution,
  onClose,
}: {
  goalId: string;
  initialTitle: string;
  initialDescription: string;
  initialTargetAmount: string;
  initialTargetDate: string;
  initialMonthlyContribution: string;
  onClose: () => void;
}) {
  const updateGoal = useUpdateGoal();
  const deleteGoal = useDeleteGoal();

  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [targetAmount, setTargetAmount] = useState(initialTargetAmount);
  const [targetDate, setTargetDate] = useState(initialTargetDate);
  const [monthlyContribution, setMonthlyContribution] = useState(initialMonthlyContribution);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericTarget = Number(targetAmount);
    if (!title.trim() || !Number.isFinite(numericTarget) || numericTarget <= 0) {
      showToast.warning('Invalid Goal', 'Enter a goal title and positive target amount.');
      return;
    }
    const monthlyNum = monthlyContribution ? Number(monthlyContribution) : undefined;
    try {
      await updateGoal.mutateAsync({
        id: goalId,
        data: {
          title: title.trim(),
          description: description.trim() || undefined,
          targetAmount: numericTarget,
          targetDate: targetDate || undefined,
          monthlyContribution:
            monthlyNum !== undefined && Number.isFinite(monthlyNum) ? monthlyNum : undefined,
        },
      });
      showToast.success('Goal Updated', 'Savings goal changes saved.');
      onClose();
    } catch (err) {
      showToast.fromError(err, 'Goal Update Failed');
    }
  };

  const handleDelete = () => {
    showConfirmDialog({
      title: 'Delete Savings Goal?',
      message: `Delete "${title}"? Saved progress records will be removed.`,
      confirmLabel: 'Delete Goal',
      destructive: true,
      onConfirm: () => {
        deleteGoal.mutate(goalId, {
          onSuccess: () => {
            showToast.success('Deleted', 'Savings goal deleted.');
            onClose();
          },
          onError: (err) => showToast.fromError(err, 'Delete Failed'),
        });
      },
    });
  };

  return (
    <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
      <Input label="Goal Title" value={title} onChangeText={setTitle} required />
      <Input
        label="Description"
        value={description}
        onChangeText={setDescription}
        placeholder="What are you saving for?"
      />
      <Input
        label="Target Amount"
        type="number"
        min="1"
        step="0.01"
        value={targetAmount}
        onChangeText={setTargetAmount}
        required
      />
      <Input
        label="Target Date"
        type="date"
        value={targetDate}
        onChangeText={setTargetDate}
      />
      <Input
        label="Monthly Contribution (Optional)"
        type="number"
        min="0"
        step="100"
        value={monthlyContribution}
        onChangeText={setMonthlyContribution}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <Button
          type="button"
          variant="danger"
          size="sm"
          loading={deleteGoal.isPending}
          onClick={handleDelete}
          leftIcon={<AppIcon name="trash-2" size={14} />}
        >
          Delete Goal
        </Button>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={updateGoal.isPending}>
            Save Goal
          </Button>
        </div>
      </div>
    </form>
  );
}

export function GoalEditModal({
  goalId,
  onClose,
}: {
  goalId: string | null;
  onClose: () => void;
}) {
  const { data: goal, isLoading } = useGoal(goalId || '');

  return (
    <Modal
      isOpen={Boolean(goalId)}
      onClose={onClose}
      title="Savings Goal Details & Edit"
      size="sm"
    >
      {isLoading || !goal ? (
        <div className="space-y-3 py-2">
          <Skeleton height={42} />
          <Skeleton height={42} />
          <Skeleton height={42} />
        </div>
      ) : (
        <GoalEditForm
          key={goal._id}
          goalId={goal._id}
          initialTitle={goal.title || ''}
          initialDescription={goal.description || ''}
          initialTargetAmount={String(goal.targetAmount ?? '')}
          initialTargetDate={goal.targetDate ? String(goal.targetDate).slice(0, 10) : ''}
          initialMonthlyContribution={
            goal.monthlyContribution ? String(goal.monthlyContribution) : ''
          }
          onClose={onClose}
        />
      )}
    </Modal>
  );
}
