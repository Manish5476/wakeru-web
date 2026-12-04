import { redirect } from 'next/navigation';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Balances | TripSplit',
  description: 'Review your payable and receivable balances.',
};

export default function BalancesRedirectPage() {
  redirect('/settlements?tab=payable');
}
