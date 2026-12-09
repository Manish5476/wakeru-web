  import { formatCurrency, formatDateRange } from '@/lib/formatters';
import type { ITrip } from '@/types/trip.types';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getSafeNum(value: unknown): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

export function buildTripTextReport(trip: ITrip): string {
  const currency = trip.baseCurrency || trip.currency || 'INR';
  const totalSpent = getSafeNum(trip.totalSpentBase ?? trip.spentBase);
  const budget = trip.totalBudget ?? trip.budget;

  const lines: string[] = [
    `*${trip.title} - Trip Report*`,
    formatDateRange(trip.startDate, trip.endDate),
    '',
    `TOTAL SPENT: ${formatCurrency(totalSpent, currency)}`,
  ];

  if (budget && budget > 0) {
    lines.push(`BUDGET: ${formatCurrency(budget, currency)}`);
  }

  lines.push('', '--- STOPS BREAKDOWN ---');
  if (trip.stops?.length) {
    for (const stop of trip.stops) {
      const localAmt = getSafeNum(stop.totalSpentLocal);
      const baseAmt = getSafeNum(stop.totalSpentBase);
      const stopCur = stop.currency || currency;
      const expCount = getSafeNum(stop.expenseCount);
      lines.push(
        `• ${stop.emoji ? `${stop.emoji} ` : ''}${stop.name} — ${localAmt.toLocaleString()} ${stopCur} (${formatCurrency(baseAmt, currency)}) • ${expCount} expenses`,
      );
    }
  } else {
    lines.push('No stops added.');
  }

  lines.push('', '--- MEMBER BALANCES ---');
  for (const member of trip.members ?? []) {
    const paid = getSafeNum(member.totalPaidBase);
    const owes = getSafeNum(member.totalOwesBase);
    const net = paid - owes;
    const name = member.displayName || member.name || 'Traveler';
    const status =
      net > 0
        ? `Gets back ${formatCurrency(net, currency)}`
        : net < 0
          ? `Owes ${formatCurrency(Math.abs(net), currency)}`
          : 'Settled';
    lines.push(
      `• ${name}: ${status} (Paid: ${formatCurrency(paid, currency)} | Share: ${formatCurrency(owes, currency)})`,
    );
  }

  lines.push('', 'Generated with TripSplit');
  return lines.join('\n');
}

export function buildTripHtmlReport(trip: ITrip): string {
  const currency = trip.baseCurrency || trip.currency || 'INR';
  const totalSpent = getSafeNum(trip.totalSpentBase ?? trip.spentBase);
  const budget = trip.totalBudget ?? trip.budget;

  const stopsHtml = trip.stops?.length
    ? trip.stops
        .map((stop) => {
          const localAmt = getSafeNum(stop.totalSpentLocal);
          const baseAmt = getSafeNum(stop.totalSpentBase);
          const stopCur = escapeHtml(stop.currency || currency);
          const expCount = getSafeNum(stop.expenseCount);
          const emoji = escapeHtml(stop.emoji || '📍');
          const name = escapeHtml(stop.name || 'Stop');
          return `
            <div class="list-item">
              <div class="item-left">
                <span class="item-emoji">${emoji}</span>
                <div>
                  <div class="item-title">${name}</div>
                  <div class="item-subtitle">${expCount} expenses</div>
                </div>
              </div>
              <div class="item-right">
                <div class="item-amount">${localAmt.toLocaleString()} ${stopCur}</div>
                <div class="item-subtitle">${escapeHtml(formatCurrency(baseAmt, currency))}</div>
              </div>
            </div>`;
        })
        .join('')
    : '<div class="empty">No stops added yet</div>';

  const membersHtml = (trip.members ?? [])
    .map((member) => {
      const paid = getSafeNum(member.totalPaidBase);
      const owes = getSafeNum(member.totalOwesBase);
      const net = paid - owes;
      const name = member.displayName || member.name || 'Traveler';
      const initial = escapeHtml(name.slice(0, 1).toUpperCase());
      let badgeClass = 'settled';
      let badgeText = 'Settled';
      if (net > 0) {
        badgeClass = 'gets-back';
        badgeText = `Gets back ${formatCurrency(net, currency)}`;
      } else if (net < 0) {
        badgeClass = 'owes';
        badgeText = `Owes ${formatCurrency(Math.abs(net), currency)}`;
      }
      return `
        <div class="list-item">
          <div class="item-left">
            <span class="avatar-fallback">${initial}</span>
            <div>
              <div class="item-title">${escapeHtml(name)}</div>
              <div class="item-subtitle">Paid: ${escapeHtml(formatCurrency(paid, currency))} &bull; Share: ${escapeHtml(formatCurrency(owes, currency))}</div>
            </div>
          </div>
          <div class="item-right">
            <span class="badge ${badgeClass}">${escapeHtml(badgeText)}</span>
          </div>
        </div>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(trip.title)} — TripSplit Report</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; padding: 32px; margin: 0; }
    .container { max-width: 780px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #087f70, #066758); color: #fff; padding: 32px; border-radius: 20px; margin-bottom: 24px; text-align: center; }
    .title { font-size: 28px; font-weight: 800; margin: 0 0 8px; }
    .date { font-size: 14px; opacity: 0.92; }
    .summary-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
    .stat-box { background: #fff; padding: 18px; border-radius: 16px; border: 1px solid #e2e8f0; text-align: center; }
    .stat-label { font-size: 11px; color: #64748b; text-transform: uppercase; font-weight: 700; letter-spacing: 0.08em; margin-bottom: 6px; }
    .stat-value { font-size: 24px; font-weight: 800; color: #0f172a; }
    .card { background: #fff; border-radius: 16px; padding: 22px; margin-bottom: 20px; border: 1px solid #e2e8f0; }
    .section-title { font-size: 17px; font-weight: 700; margin: 0 0 16px; padding-bottom: 10px; border-bottom: 1px solid #f1f5f9; }
    .list-item { display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #f1f5f9; gap: 12px; }
    .list-item:last-child { border-bottom: none; padding-bottom: 0; }
    .item-left { display: flex; align-items: center; gap: 12px; }
    .item-emoji, .avatar-fallback { width: 40px; height: 40px; border-radius: 12px; background: #f1f5f9; display: grid; place-items: center; font-weight: 700; font-size: 16px; }
    .item-title { font-weight: 700; font-size: 14px; }
    .item-subtitle { font-size: 12px; color: #64748b; margin-top: 2px; }
    .item-right { text-align: right; }
    .item-amount { font-weight: 700; font-size: 15px; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 9999px; font-size: 12px; font-weight: 700; }
    .badge.gets-back { background: #dcfce7; color: #166534; }
    .badge.owes { background: #fee2e2; color: #991b1b; }
    .badge.settled { background: #f1f5f9; color: #475569; }
    .empty { color: #64748b; font-size: 13px; padding: 8px 0; }
    .footer { text-align: center; margin-top: 28px; font-size: 12px; color: #64748b; }
    @media print { body { background: #fff; padding: 0; } }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 class="title">${escapeHtml(trip.title)}</h1>
      <div class="date">${escapeHtml(formatDateRange(trip.startDate, trip.endDate))}</div>
    </div>
    <div class="summary-grid">
      <div class="stat-box">
        <div class="stat-label">Total Spent</div>
        <div class="stat-value">${escapeHtml(formatCurrency(totalSpent, currency))}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Trip Budget</div>
        <div class="stat-value">${budget && budget > 0 ? escapeHtml(formatCurrency(budget, currency)) : 'Not set'}</div>
      </div>
    </div>
    <div class="card">
      <h2 class="section-title">Stops Breakdown</h2>
      ${stopsHtml}
    </div>
    <div class="card">
      <h2 class="section-title">Member Balances</h2>
      ${membersHtml}
    </div>
    <div class="footer">Generated with TripSplit</div>
  </div>
</body>
</html>`;
}

export function printTripReportPdf(trip: ITrip): boolean {
  if (typeof window === 'undefined') return false;
  const printWindow = window.open('', '_blank', 'noopener,noreferrer');
  if (!printWindow) return false;
  printWindow.document.write(buildTripHtmlReport(trip));
  printWindow.document.close();
  printWindow.focus();
  window.setTimeout(() => {
    printWindow.print();
  }, 250);
  return true;
}
