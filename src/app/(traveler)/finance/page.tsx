import type { Metadata } from 'next';
import React from 'react';
import { FinanceClient } from './FinanceClient';

export function generateMetadata(): Metadata {
  return {
    title: 'Personal Finance & Daily Budget | TripSplit',
    description:
      'Manage monthly budgets, personal transactions, recurring bills, savings goals, lending IOUs, and trip spending trends.',
  };
}

export default function FinancePage() {
  return <FinanceClient />;
}
