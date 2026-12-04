import { useCallback, useEffect, useState } from 'react';

export type SyncStatusState = 'synced' | 'syncing' | 'offline' | 'error';

export interface NetworkStateHook {
  isOnline: boolean;
  syncState: SyncStatusState;
  pendingCount: number;
  isPending: boolean;
  triggerSync: (tripId?: string, forceRetry?: boolean) => Promise<void>;
}

export function useNetworkState(): NetworkStateHook {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const triggerSync = useCallback(async () => {
    // Web uses live online BFF state via React Query
  }, []);

  return {
    isOnline,
    syncState: isOnline ? 'synced' : 'offline',
    pendingCount: 0,
    isPending: false,
    triggerSync,
  };
}
