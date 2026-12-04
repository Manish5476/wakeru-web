'use client';

import React, { useEffect, useState } from 'react';

export interface SyncStatusIndicatorProps {
  className?: string;
}

export function SyncStatusIndicator({ className = '' }: SyncStatusIndicatorProps) {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full text-xs font-semibold border transition-colors ${className}`}
      style={{
        paddingInline: 'var(--token-primitive-spacing-2-5)',
        paddingBlock: 'var(--token-primitive-spacing-1)',
        backgroundColor: isOnline
          ? 'var(--token-semantic-colors-feedback-success-background)'
          : 'var(--token-semantic-colors-feedback-error-background)',
        color: isOnline
          ? 'var(--token-semantic-colors-feedback-success-text)'
          : 'var(--token-semantic-colors-feedback-error-text)',
        borderColor: isOnline
          ? 'var(--token-semantic-colors-feedback-success-border)'
          : 'var(--token-semantic-colors-feedback-error-border)',
      }}
      title={
        isOnline
          ? 'Live cloud synchronization active'
          : 'Network offline — waiting for connection'
      }
    >
      <span
        className="inline-flex rounded-full"
        style={{
          width: 'var(--token-primitive-spacing-2)',
          height: 'var(--token-primitive-spacing-2)',
          backgroundColor: isOnline
            ? 'var(--token-semantic-colors-feedback-success)'
            : 'var(--token-semantic-colors-feedback-danger)',
        }}
      />
      <span>{isOnline ? 'Live Sync' : 'Offline'}</span>
    </div>
  );
}

export default SyncStatusIndicator;
