'use client';

import React, { useEffect, useRef } from 'react';
import { Button } from './Button';

export interface LedgerPaginationFooterProps {
  hasNextPage: boolean;
  isFetchingNextPage?: boolean;
  onLoadMore?: () => void;
  summaryLabel?: string;
}

/**
 * Shared footer for paginated financial timelines & tables that renders
 * loaded count progress, auto-triggers the next page when scrolled into view,
 * and keeps an explicit "Load More" fallback button.
 */
export function LedgerPaginationFooter({
  hasNextPage,
  isFetchingNextPage = false,
  onLoadMore,
  summaryLabel,
}: LedgerPaginationFooterProps) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!hasNextPage || !onLoadMore || isFetchingNextPage) return;
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMore();
        }
      },
      { rootMargin: '120px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, onLoadMore]);

  if (!hasNextPage && !summaryLabel) return null;

  return (
    <div
      ref={sentinelRef}
      className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-xs"
      style={{
        borderColor: 'var(--token-semantic-colors-border-light)',
        color: 'var(--token-semantic-colors-text-secondary)',
      }}
    >
      <span className="tabular-nums font-medium">{summaryLabel || ''}</span>
      {hasNextPage && onLoadMore ? (
        <Button
          variant="outline"
          size="sm"
          loading={isFetchingNextPage}
          onClick={onLoadMore}
        >
          Load More
        </Button>
      ) : null}
    </div>
  );
}
