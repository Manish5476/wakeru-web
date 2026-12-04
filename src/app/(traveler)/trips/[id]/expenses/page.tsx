import type { Metadata } from 'next';
import React from 'react';
import { TripExpensesClient } from './TripExpensesClient';

export function generateMetadata(): Metadata {
  return {
    title: 'Trip Expenses | TripSplit',
    description:
      'Browse and filter all expenses logged across this group trip, or add a new split.',
  };
}

export default async function TripExpensesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TripExpensesClient tripId={id} />;
}
