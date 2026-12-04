import { IExpense } from '@/types/expense.types';
import { ITripMember } from '@/types/trip.types';
import { ISettlementTransaction, MemberBalance } from '@/types/settlement.types';
import { simplifyDebtsNative } from './money';

/**
 * Calculates net balances for every member in the trip.
 * netBalance > 0 => member is owed money (creditor)
 * netBalance < 0 => member owes money (debtor)
 */
export function calculateMemberBalances(
  members: ITripMember[],
  expenses: IExpense[],
): MemberBalance[] {
  const balanceMap = new Map<
    string,
    { paid: number; share: number; name: string; avatarUrl?: string }
  >();

  // Initialize with all members
  for (const m of members) {
    balanceMap.set(m.userId, {
      paid: 0,
      share: 0,
      name: m.name || m.displayName || 'Member',
      avatarUrl: m.avatarUrl,
    });
  }

  // Aggregate expenses
  for (const expense of expenses) {
    // Multi-payer vs single payer
    if (expense.payers && expense.payers.length > 0) {
      for (const p of expense.payers) {
        const cur = balanceMap.get(p.userId) || {
          paid: 0,
          share: 0,
          name: p.userName || 'Member',
        };
        cur.paid += p.amount;
        balanceMap.set(p.userId, cur);
      }
    } else if (expense.paidBy) {
      const cur = balanceMap.get(expense.paidBy) || {
        paid: 0,
        share: 0,
        name: expense.paidByName || 'Member',
      };
      cur.paid += expense.amount;
      balanceMap.set(expense.paidBy, cur);
    }

    // Splits
    if (expense.splits && expense.splits.length > 0) {
      for (const s of expense.splits) {
        const cur = balanceMap.get(s.userId) || {
          paid: 0,
          share: 0,
          name: s.userName || 'Member',
        };
        cur.share += s.amount;
        balanceMap.set(s.userId, cur);
      }
    }
  }

  const result: MemberBalance[] = [];
  balanceMap.forEach((val, userId) => {
    const net = Math.round((val.paid - val.share) * 100) / 100;
    result.push({
      userId,
      userName: val.name,
      avatarUrl: val.avatarUrl,
      totalPaid: Math.round(val.paid * 100) / 100,
      totalShare: Math.round(val.share * 100) / 100,
      netBalance: net,
    });
  });

  return result.sort((a, b) => b.netBalance - a.netBalance);
}

/**
 * Greedy minimum cash flow debt simplification algorithm.
 * Transforms N complex pairwise debts into at most N - 1 direct payments.
 */
export function simplifyDebts(
  balances: MemberBalance[],
  currency: string = 'INR',
): ISettlementTransaction[] {
  return simplifyDebtsNative(
    balances.map((balance) => ({
      userId: balance.userId,
      displayName: balance.userName,
      netBalance: balance.netBalance,
    })),
  ).map((transaction, index) => ({
    id: `tx_${transaction.fromUserId}_${transaction.toUserId}_${index + 1}`,
    fromUserId: transaction.fromUserId,
    fromUserName: transaction.fromDisplayName,
    toUserId: transaction.toUserId,
    toUserName: transaction.toDisplayName,
    amount: transaction.amount,
    currency,
    status: 'PENDING',
  }));
}
