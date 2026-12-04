'use client';

import React from 'react';
import { RouteErrorView } from '@/components/common/RouteBoundaries';

export default function TravelerError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteErrorView
      error={error}
      reset={reset}
      title="Unable to load traveler workspace"
    />
  );
}
