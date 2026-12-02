'use client';

import React, { use, useCallback, useEffect, useState } from 'react';
import { vendorApi, formatMinorBigIntToMajor } from '@/api/vendor';
import type {
  BusinessService,
  ServiceAvailabilityOverride,
  ServiceTimeSlot,
} from '@/types/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/design-system/components/Card';
import { Button } from '@/design-system/components/Button';
import { Badge } from '@/design-system/components/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/design-system/components/Table';
import { BusinessNavTabs } from '@/features/vendor/BusinessNavTabs';

export default function BusinessAvailabilityPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [services, setServices] = useState<BusinessService[]>([]);
  const [overrides, setOverrides] = useState<ServiceAvailabilityOverride[]>([]);
  const [slots, setSlots] = useState<ServiceTimeSlot[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState<string>('');

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isBlocked, setIsBlocked] = useState(true);
  const [priceOverrideMajor, setPriceOverrideMajor] = useState('');
  const [unitsOverride, setUnitsOverride] = useState('');
  const [note, setNote] = useState('');

  const [slotDate, setSlotDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [totalSeats, setTotalSeats] = useState('8');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const refreshSchedule = useCallback(async (preferredServiceId?: string) => {
    try {
      const [svcRes, ovRes] = await Promise.all([
        vendorApi.getServices(id),
        vendorApi.getAvailabilityOverrides(id),
      ]);
      const svcList = svcRes.data || [];
      setServices(svcList);
      setOverrides(ovRes.data || []);

      const targetSvcId = preferredServiceId || svcList[0]?.id || '';
      if (targetSvcId) {
        setSelectedServiceId(targetSvcId);
        const slotRes = await vendorApi.getTimeSlots(targetSvcId).catch(() => ({ data: [] }));
        setSlots(slotRes.data || []);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load availability.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    Promise.all([
      vendorApi.getServices(id),
      vendorApi.getAvailabilityOverrides(id),
    ])
      .then(async ([svcRes, ovRes]) => {
        if (!active) return;
        const svcList = svcRes.data || [];
        setServices(svcList);
        setOverrides(ovRes.data || []);

        const targetSvcId = svcList[0]?.id || '';
        if (targetSvcId) {
          setSelectedServiceId(targetSvcId);
          const slotRes = await vendorApi.getTimeSlots(targetSvcId).catch(() => ({ data: [] }));
          if (active) setSlots(slotRes.data || []);
        }
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load availability.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!selectedServiceId) return;
    vendorApi
      .getTimeSlots(selectedServiceId)
      .then(res => setSlots(res.data || []))
      .catch(() => setSlots([]));
  }, [selectedServiceId]);

  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      await vendorApi.upsertAvailabilityOverride(id, {
        serviceId: selectedServiceId || null,
        startDate,
        endDate: endDate || startDate,
        inclusiveEnd: true,
        isBlocked,
        priceOverrideMinor:
          !isBlocked && priceOverrideMajor
            ? Math.round(Number(priceOverrideMajor) * 100)
            : null,
        unitsAvailableOverride:
          !isBlocked && unitsOverride ? Number(unitsOverride) : null,
        note: note.trim() || null,
      });
      setFeedback('Availability rule saved.');
      setNote('');
      await refreshSchedule(selectedServiceId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save override.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteOverride = async (overrideId: string) => {
    try {
      await vendorApi.deleteAvailabilityOverride(overrideId);
      setOverrides(prev => prev.filter(o => o.id !== overrideId));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not remove override.');
    }
  };

  const handleAddTimeSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedServiceId) return;
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      await vendorApi.upsertTimeSlots(selectedServiceId, [
        {
          slotDate,
          startTime,
          endTime: endTime || undefined,
          totalSeats: Number(totalSeats) || 1,
          isBlocked: false,
        },
      ]);
      setFeedback('Time slot published.');
      const slotRes = await vendorApi.getTimeSlots(selectedServiceId);
      setSlots(slotRes.data || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to upsert time slot.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[var(--color-wakeru-text-primary)]">
          Availability &amp; Time Slots
        </h1>
        <p className="text-xs text-[var(--color-wakeru-text-secondary)] mt-1">
          Configure bulk date-range blocks, rate overrides, and recurring scheduled slots.
        </p>
      </div>

      <BusinessNavTabs businessId={id} activeTab="availability" />

      {error ? (
        <p role="status" className="text-xs font-semibold text-rose-600">{error}</p>
      ) : null}
      {feedback ? (
        <p role="status" className="text-xs font-semibold text-emerald-600">{feedback}</p>
      ) : null}

      {loading ? (
        <Card className="p-8 text-sm">Loading schedules...</Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Date-Range Block &amp; Rate Override</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleSaveOverride} className="space-y-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="ov-svc" className="text-xs font-semibold">
                    Service (optional — blank applies to whole business)
                  </label>
                  <select
                    id="ov-svc"
                    value={selectedServiceId}
                    onChange={e => setSelectedServiceId(e.target.value)}
                    className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
                  >
                    <option value="">All Services</option>
                    {services.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.serviceName || s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="ov-start" className="text-xs font-semibold">Start Date *</label>
                    <input
                      id="ov-start"
                      type="date"
                      required
                      value={startDate}
                      onChange={e => setStartDate(e.target.value)}
                      className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="ov-end" className="text-xs font-semibold">End Date</label>
                    <input
                      id="ov-end"
                      type="date"
                      value={endDate}
                      onChange={e => setEndDate(e.target.value)}
                      className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={isBlocked}
                    onChange={e => setIsBlocked(e.target.checked)}
                  />
                  Block Dates (Close Availability)
                </label>

                {!isBlocked ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label htmlFor="ov-price" className="text-xs font-semibold">Override Rate (INR)</label>
                      <input
                        id="ov-price"
                        type="number"
                        value={priceOverrideMajor}
                        onChange={e => setPriceOverrideMajor(e.target.value)}
                        className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="ov-units" className="text-xs font-semibold">Units Available</label>
                      <input
                        id="ov-units"
                        type="number"
                        value={unitsOverride}
                        onChange={e => setUnitsOverride(e.target.value)}
                        className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                ) : null}

                <input
                  type="text"
                  placeholder="Optional internal note"
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  className="w-full rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
                />

                <Button type="submit" variant="primary" isLoading={submitting}>
                  Save Availability Rule
                </Button>
              </form>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Dates</TableHead>
                    <TableHead>Rule</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {overrides.map(ov => (
                    <TableRow key={ov.id}>
                      <TableCell className="text-xs">
                        {ov.startDate.slice(0, 10)} → {ov.endDate.slice(0, 10)}
                      </TableCell>
                      <TableCell className="text-xs">
                        {ov.isBlocked ? (
                          <Badge variant="danger">Blocked</Badge>
                        ) : (
                          <span>
                            {ov.priceOverrideMinor !== null && ov.priceOverrideMinor !== undefined
                              ? `₹${formatMinorBigIntToMajor(ov.priceOverrideMinor)} `
                              : ''}
                            {ov.unitsAvailableOverride !== null && ov.unitsAvailableOverride !== undefined
                              ? `(${ov.unitsAvailableOverride} units)`
                              : ''}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="ghost" onClick={() => handleDeleteOverride(ov.id)}>
                          Remove
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Scheduled Time Slots (Guides / Dining / Activities)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleAddTimeSlot} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="slot-date" className="text-xs font-semibold">Slot Date *</label>
                    <input
                      id="slot-date"
                      type="date"
                      required
                      value={slotDate}
                      onChange={e => setSlotDate(e.target.value)}
                      className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="slot-seats" className="text-xs font-semibold">Total Seats *</label>
                    <input
                      id="slot-seats"
                      type="number"
                      min={1}
                      required
                      value={totalSeats}
                      onChange={e => setTotalSeats(e.target.value)}
                      className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="slot-start" className="text-xs font-semibold">Start Time *</label>
                    <input
                      id="slot-start"
                      type="text"
                      required
                      value={startTime}
                      onChange={e => setStartTime(e.target.value)}
                      placeholder="09:00"
                      className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="slot-end" className="text-xs font-semibold">End Time</label>
                    <input
                      id="slot-end"
                      type="text"
                      value={endTime}
                      onChange={e => setEndTime(e.target.value)}
                      placeholder="11:00"
                      className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <Button type="submit" variant="primary" disabled={!selectedServiceId} isLoading={submitting}>
                  Publish Time Slot
                </Button>
              </form>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date &amp; Time</TableHead>
                    <TableHead>Seats</TableHead>
                    <TableHead>Held / Booked</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {slots.map(sl => (
                    <TableRow key={sl.id}>
                      <TableCell className="text-xs">
                        {sl.slotDate.slice(0, 10)} · {sl.startTime}{sl.endTime ? `-${sl.endTime}` : ''}
                      </TableCell>
                      <TableCell className="text-xs font-bold">
                        {sl.availableSeats} / {sl.totalSeats} open
                      </TableCell>
                      <TableCell className="text-xs">
                        {sl.heldSeats} held · {sl.bookedSeats} booked
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
