'use client';

import React, { useEffect, useState } from 'react';
import { adminApi } from '@/api/admin';
import { Card, CardHeader, CardTitle, CardContent } from '@/design-system/components/Card';
import { Badge } from '@/design-system/components/Badge';

interface DemandDestination {
  city: string;
  searches: number;
  growth: string;
}

interface DemandInsights {
  topSearchedDestinations?: DemandDestination[];
  peakBookingWindows?: string;
  averageGroupSize?: number;
}

export default function DemandInsightsPage() {
  const [insights, setInsights] = useState<DemandInsights | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const fetchInsights = async () => {
      try {
        const res = await adminApi.getDemandInsights();
        if (!active) return;
        const data =
          res && typeof res === 'object' && 'data' in res
            ? (res as { data: DemandInsights }).data
            : (res as DemandInsights | null);
        setInsights(data);
      } catch (e) {
        console.error(e);
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchInsights();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-muted text-secondary text-xs font-bold uppercase tracking-wider mb-2">
          Platform Intelligence
        </div>
        <h1 className="text-3xl font-extrabold text-primary">
          Regional Travel Demand Velocity
        </h1>
        <p className="text-sm text-secondary mt-1">
          Real-time aggregated destination searches, group expedition party sizes, and booking windows.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="animate-pulse h-40 bg-surface-muted rounded-card" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="p-5 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-secondary">
                Peak Booking Window
              </p>
              <p className="text-xl font-extrabold text-primary">
                {insights?.peakBookingWindows || '—'}
              </p>
              <p className="text-xs text-muted">
                Ideal window for host promotional campaigns
              </p>
            </Card>

            <Card className="p-5 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-secondary">
                Average Group Size
              </p>
              <p className="text-xl font-extrabold text-accent">
                {typeof insights?.averageGroupSize === 'number'
                  ? `${insights.averageGroupSize} Travelers`
                  : '—'}
              </p>
              <p className="text-xs text-muted">
                Squad trips driving multi-room and villa demand
              </p>
            </Card>

            <Card className="p-5 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-secondary">
                Top Search Hub
              </p>
              <p className="text-xl font-extrabold text-success">
                {insights?.topSearchedDestinations?.[0]
                  ? `${insights.topSearchedDestinations[0].city} (${insights.topSearchedDestinations[0].growth})`
                  : '—'}
              </p>
              <p className="text-xs text-muted">
                Live regional destination leader
              </p>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <span>Top Searched Destinations &amp; Search Momentum</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {insights?.topSearchedDestinations ? (
                <div className="space-y-4">
                  {insights.topSearchedDestinations.map(dest => {
                    const maxSearches = 15000;
                    const pct = Math.min(100, Math.round((dest.searches / maxSearches) * 100));

                    return (
                      <div key={dest.city} className="space-y-1.5 p-3 rounded-control bg-surface-muted">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-sm text-primary">
                            {dest.city}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-secondary font-mono">
                              {dest.searches.toLocaleString()} searches
                            </span>
                            <Badge variant="success" className="font-mono text-xs">
                              {dest.growth}
                            </Badge>
                          </div>
                        </div>

                        <div className="w-full h-2.5 bg-surface rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-muted">No destination telemetry available.</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
