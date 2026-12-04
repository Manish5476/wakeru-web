import { useCallback, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { locationApi } from '@/api/location';

function extractInnerArray(res: { data?: unknown }): Array<Record<string, unknown>> {
  const d = res.data;
  if (Array.isArray(d)) return d as Array<Record<string, unknown>>;
  if (d && typeof d === 'object' && 'data' in d && Array.isArray((d as { data?: unknown }).data)) {
    return (d as { data: Array<Record<string, unknown>> }).data;
  }
  return [];
}

function extractInnerObject(res: { data?: unknown }): Record<string, unknown> | null {
  const d = res.data;
  if (d && typeof d === 'object' && 'data' in d && typeof (d as { data?: unknown }).data === 'object') {
    return (d as { data: Record<string, unknown> | null }).data;
  }
  return (d as Record<string, unknown>) || null;
}

export function useSupportedCountries() {
  return useQuery({
    queryKey: ['location', 'supported-countries'],
    queryFn: async () => {
      const response = await locationApi.getSupportedCountries();
      return extractInnerArray(response);
    },
    staleTime: 1000 * 60 * 60,
  });
}

export function useLocationService() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [countries, setCountries] = useState<Array<Record<string, unknown>>>([]);
  const [countriesLoaded, setCountriesLoaded] = useState(false);

  const getLocationInfo = useCallback(async (lat: number, lng: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await locationApi.getLocationInfo(lat, lng);
      return extractInnerObject(response);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to get location info',
      );
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const searchLocations = useCallback(async (query: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await locationApi.searchLocations(query);
      return extractInnerArray(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const checkNearbyStops = useCallback(
    async (tripId: string, lat: number, lng: number) => {
      setLoading(true);
      setError(null);
      try {
        const response = await locationApi.checkNearbyStops(tripId, lat, lng);
        return extractInnerArray(response);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to check nearby stops',
        );
        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const suggestStop = useCallback(
    async (tripId: string, lat: number, lng: number) => {
      setLoading(true);
      setError(null);
      try {
        const response = await locationApi.suggestStop(tripId, lat, lng);
        return extractInnerObject(response);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to suggest stop');
        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const getSupportedCountries = useCallback(
    async (forceRefresh = false) => {
      if (countriesLoaded && !forceRefresh) return countries;

      setLoading(true);
      setError(null);
      try {
        const response = await locationApi.getSupportedCountries();
        const data = extractInnerArray(response);
        setCountries(data);
        setCountriesLoaded(true);
        return data;
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to load countries',
        );
        return [];
      } finally {
        setLoading(false);
      }
    },
    [countriesLoaded, countries],
  );

  const getCurrencyInfo = useCallback(async (countryCode: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await locationApi.getCurrencyInfo(countryCode);
      return extractInnerObject(response);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to get currency info',
      );
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    countries,
    getLocationInfo,
    searchLocations,
    checkNearbyStops,
    suggestStop,
    getSupportedCountries,
    getCurrencyInfo,
  };
}
