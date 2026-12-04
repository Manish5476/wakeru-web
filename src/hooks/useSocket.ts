import { useCallback, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthContext';
import { queryKeys } from './queryKeys';

/**
 * Web real-time synchronization adapter.
 * Raw JWTs remain HttpOnly in Next.js BFF cookies and are never exposed to client JS
 * for direct Socket.IO handshake, so this hook maintains live freshness through
 * visibility-aware React Query invalidation and periodic background polling.
 */
export function useSocket() {
  const { isAuthenticated, isInitialized } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isInitialized || !isAuthenticated || typeof window === 'undefined') return;

    const refreshLiveFeeds = () => {
      if (document.visibilityState === 'visible') {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.notifications.unreadCount,
        });
      }
    };

    document.addEventListener('visibilitychange', refreshLiveFeeds);
    const interval = window.setInterval(refreshLiveFeeds, 60_000);

    return () => {
      document.removeEventListener('visibilitychange', refreshLiveFeeds);
      window.clearInterval(interval);
    };
  }, [isAuthenticated, isInitialized, queryClient]);

  const joinTrip = useCallback((_tripId: string) => {
    void _tripId;
  }, []);

  const leaveTrip = useCallback((_tripId: string) => {
    void _tripId;
  }, []);

  const isConnected = isAuthenticated;

  return {
    socket: null,
    isConnected,
    joinTrip,
    leaveTrip,
  };
}
