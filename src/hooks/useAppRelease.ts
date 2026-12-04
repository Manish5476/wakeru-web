import { useQuery } from '@tanstack/react-query';
import { appReleaseApi, type IAppReleaseData } from '@/api/appRelease';

export const LATEST_RELEASE_QUERY_KEY = ['appRelease', 'latest'];

const FALLBACK_RELEASE: IAppReleaseData = {
  platform: 'web',
  version: '2.1.0',
  buildNumber: 21,
  downloadUrl: 'https://github.com/wakeru-app/releases/latest',
  displayLabel: 'TripSplit Web (v2.1.0)',
  releaseNotes:
    'Multi-currency live FX engine, instant settlement, and trip planning.',
  isActive: true,
  releasedAt: new Date(0).toISOString(),
};

export function useAppRelease(platform = 'web') {
  const query = useQuery({
    queryKey: [...LATEST_RELEASE_QUERY_KEY, platform],
    queryFn: async () => {
      try {
        const res = await appReleaseApi.getLatestRelease(platform);
        return res?.data || FALLBACK_RELEASE;
      } catch {
        return FALLBACK_RELEASE;
      }
    },
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  const release = query.data || FALLBACK_RELEASE;

  return {
    release,
    downloadUrl: release.downloadUrl,
    version: release.version,
    displayLabel: release.displayLabel || `TripSplit (${release.version})`,
    releaseNotes: release.releaseNotes,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
