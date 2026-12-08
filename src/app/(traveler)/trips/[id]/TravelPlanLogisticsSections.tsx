'use client';

import React, { useState } from 'react';
import {
  useAddAccommodation,
  useAddFlight,
  useAddTransport,
  useDeleteAccommodation,
  useDeleteFlight,
  useDeleteTransport,
  useUpcomingFlights,
  useUpdateAccommodation,
  useUpdateFlight,
  useUpdateTransport,
} from '@/hooks/useTravelPlan';
import { formatCurrency, formatShortDate } from '@/lib/formatters';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import type {
  IAccommodationDetail,
  IFlightDetail,
  ITransportDetail,
  ITravelPlan,
} from '@/types/travelPlan.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { Modal } from '@/design-system/components/Modal';
import { Typography } from '@/design-system/components/Typography';

interface TravelPlanLogisticsSectionsProps {
  tripId: string;
  baseCurrency: string;
  plan: ITravelPlan;
  canEdit: boolean;
}

const TRANSPORT_TYPES: Array<{
  value: 'train' | 'bus' | 'taxi' | 'ferry' | 'cab' | 'car rental' | 'other';
  label: string;
}> = [
  { value: 'train', label: 'Train' },
  { value: 'bus', label: 'Bus' },
  { value: 'taxi', label: 'Taxi' },
  { value: 'cab', label: 'Cab' },
  { value: 'ferry', label: 'Ferry' },
  { value: 'car rental', label: 'Car rental' },
  { value: 'other', label: 'Other' },
];

export function TravelPlanLogisticsSections({
  tripId,
  baseCurrency,
  plan,
  canEdit,
}: TravelPlanLogisticsSectionsProps) {
  const { data: upcomingFlights = [] } = useUpcomingFlights(tripId);
  const addFlightMutation = useAddFlight(tripId);
  const updateFlightMutation = useUpdateFlight(tripId);
  const deleteFlightMutation = useDeleteFlight(tripId);

  const addAccommodationMutation = useAddAccommodation(tripId);
  const updateAccommodationMutation = useUpdateAccommodation(tripId);
  const deleteAccommodationMutation = useDeleteAccommodation(tripId);

  const addTransportMutation = useAddTransport(tripId);
  const updateTransportMutation = useUpdateTransport(tripId);
  const deleteTransportMutation = useDeleteTransport(tripId);

  // Flight modal state
  const [flightModalOpen, setFlightModalOpen] = useState(false);
  const [editingFlightId, setEditingFlightId] = useState<string | null>(null);
  const [flightDraft, setFlightDraft] = useState({
    type: 'departure' as IFlightDetail['type'],
    airline: '',
    flightNo: '',
    from: '',
    to: '',
    date: '',
    time: '',
    duration: '',
    terminal: '',
    gate: '',
    bookingRef: '',
    cost: '0',
    currency: baseCurrency,
    status: 'pending' as NonNullable<IFlightDetail['status']>,
  });

  // Accommodation modal state
  const [stayModalOpen, setStayModalOpen] = useState(false);
  const [editingStayId, setEditingStayId] = useState<string | null>(null);
  const [stayDraft, setStayDraft] = useState({
    hotelName: '',
    address: '',
    checkIn: '',
    checkOut: '',
    confirmationNo: '',
    contact: '',
    cost: '0',
    currency: baseCurrency,
    notes: '',
  });

  // Transport modal state
  const [transportModalOpen, setTransportModalOpen] = useState(false);
  const [editingTransportId, setEditingTransportId] = useState<string | null>(null);
  const [transportDraft, setTransportDraft] = useState({
    type: 'train' as (typeof TRANSPORT_TYPES)[number]['value'],
    operator: '',
    pnr: '',
    from: '',
    to: '',
    date: '',
    time: '',
    duration: '',
    bookingRef: '',
    cost: '0',
    currency: baseCurrency,
    notes: '',
  });

  const openFlightModal = (flight?: IFlightDetail) => {
    setEditingFlightId(flight?._id ?? null);
    setFlightDraft({
      type: flight?.type ?? 'departure',
      airline: flight?.airline ?? '',
      flightNo: flight?.flightNo ?? '',
      from: flight?.from ?? '',
      to: flight?.to ?? '',
      date: flight?.date ? flight.date.slice(0, 10) : '',
      time: flight?.time ?? '',
      duration: flight?.duration ?? '',
      terminal: flight?.terminal ?? '',
      gate: flight?.gate ?? '',
      bookingRef: flight?.bookingRef ?? flight?.confirmationNo ?? '',
      cost: String(flight?.cost ?? 0),
      currency: flight?.currency ?? baseCurrency,
      status: flight?.status ?? 'pending',
    });
    setFlightModalOpen(true);
  };

  const openStayModal = (stay?: IAccommodationDetail) => {
    setEditingStayId(stay?._id ?? null);
    setStayDraft({
      hotelName: stay?.hotelName ?? '',
      address: stay?.address ?? '',
      checkIn: stay?.checkIn ? stay.checkIn.slice(0, 10) : '',
      checkOut: stay?.checkOut ? stay.checkOut.slice(0, 10) : '',
      confirmationNo: stay?.confirmationNo ?? '',
      contact: stay?.contact ?? '',
      cost: String(stay?.cost ?? 0),
      currency: stay?.currency ?? baseCurrency,
      notes: stay?.notes ?? '',
    });
    setStayModalOpen(true);
  };

  const openTransportModal = (item?: ITransportDetail) => {
    setEditingTransportId(item?._id ?? null);
    const normalizedType =
      item?.type === 'car-rental'
        ? 'car rental'
        : TRANSPORT_TYPES.some((t) => t.value === item?.type)
          ? (item?.type as (typeof TRANSPORT_TYPES)[number]['value'])
          : 'other';
    setTransportDraft({
      type: normalizedType,
      operator: item?.operator ?? '',
      pnr: item?.pnr ?? '',
      from: item?.from ?? '',
      to: item?.to ?? '',
      date: item?.date ? item.date.slice(0, 10) : '',
      time: item?.time ?? '',
      duration: item?.duration ?? '',
      bookingRef: item?.bookingRef ?? '',
      cost: String(item?.cost ?? 0),
      currency: item?.currency ?? baseCurrency,
      notes: item?.notes ?? '',
    });
    setTransportModalOpen(true);
  };

  const handleSaveFlight = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      type: flightDraft.type,
      airline: flightDraft.airline.trim(),
      flightNo: flightDraft.flightNo.trim(),
      from: flightDraft.from.trim(),
      to: flightDraft.to.trim(),
      ...(flightDraft.date ? { date: flightDraft.date } : {}),
      time: flightDraft.time.trim(),
      ...(flightDraft.duration.trim() ? { duration: flightDraft.duration.trim() } : {}),
      ...(flightDraft.terminal.trim() ? { terminal: flightDraft.terminal.trim() } : {}),
      ...(flightDraft.gate.trim() ? { gate: flightDraft.gate.trim() } : {}),
      ...(flightDraft.bookingRef.trim()
        ? { bookingRef: flightDraft.bookingRef.trim() }
        : {}),
      cost: Math.max(0, Number(flightDraft.cost) || 0),
      currency: (flightDraft.currency || baseCurrency).trim().toUpperCase().slice(0, 3),
      status: flightDraft.status,
    };

    try {
      if (editingFlightId) {
        await updateFlightMutation.mutateAsync({
          flightId: editingFlightId,
          data: payload,
        });
        showToast.success('Flight updated', 'Flight details saved.');
      } else {
        await addFlightMutation.mutateAsync(payload);
        showToast.success('Flight added', 'Flight added to your trip plan.');
      }
      setFlightModalOpen(false);
    } catch (err) {
      showToast.fromError(err, 'Could not save flight');
    }
  };

  const handleDeleteFlight = (flightId: string, label: string) => {
    showConfirmDialog({
      title: 'Delete flight',
      message: `Remove ${label} from saved flights?`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => {
        void deleteFlightMutation
          .mutateAsync(flightId)
          .then(() => showToast.success('Flight removed'))
          .catch((err) => showToast.fromError(err, 'Could not delete flight'));
      },
    });
  };

  const handleSaveStay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      stayDraft.checkIn &&
      stayDraft.checkOut &&
      stayDraft.checkOut < stayDraft.checkIn
    ) {
      showToast.error(
        'Invalid dates',
        'Check-out date must be after or equal to check-in date.',
      );
      return;
    }

    const payload = {
      hotelName: stayDraft.hotelName.trim(),
      address: stayDraft.address.trim(),
      ...(stayDraft.checkIn ? { checkIn: stayDraft.checkIn } : {}),
      ...(stayDraft.checkOut ? { checkOut: stayDraft.checkOut } : {}),
      confirmationNo: stayDraft.confirmationNo.trim(),
      contact: stayDraft.contact.trim(),
      cost: Math.max(0, Number(stayDraft.cost) || 0),
      currency: (stayDraft.currency || baseCurrency).trim().toUpperCase().slice(0, 3),
      notes: stayDraft.notes.trim(),
    };

    try {
      if (editingStayId) {
        await updateAccommodationMutation.mutateAsync({
          accommodationId: editingStayId,
          data: payload,
        });
        showToast.success('Stay updated', 'Accommodation details saved.');
      } else {
        await addAccommodationMutation.mutateAsync(payload);
        showToast.success('Stay added', 'Accommodation added to plan.');
      }
      setStayModalOpen(false);
    } catch (err) {
      showToast.fromError(err, 'Could not save stay');
    }
  };

  const handleDeleteStay = (accommodationId: string, label: string) => {
    showConfirmDialog({
      title: 'Delete stay',
      message: `Remove ${label} from accommodations?`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => {
        void deleteAccommodationMutation
          .mutateAsync(accommodationId)
          .then(() => showToast.success('Stay removed'))
          .catch((err) => showToast.fromError(err, 'Could not delete stay'));
      },
    });
  };

  const handleSaveTransport = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      type: transportDraft.type,
      operator: transportDraft.operator.trim(),
      pnr: transportDraft.pnr.trim(),
      from: transportDraft.from.trim(),
      to: transportDraft.to.trim(),
      ...(transportDraft.date ? { date: transportDraft.date } : {}),
      time: transportDraft.time.trim(),
      ...(transportDraft.duration.trim()
        ? { duration: transportDraft.duration.trim() }
        : {}),
      ...(transportDraft.bookingRef.trim()
        ? { bookingRef: transportDraft.bookingRef.trim() }
        : {}),
      cost: Math.max(0, Number(transportDraft.cost) || 0),
      currency: (transportDraft.currency || baseCurrency).trim().toUpperCase().slice(0, 3),
      notes: transportDraft.notes.trim(),
    };

    try {
      if (editingTransportId) {
        await updateTransportMutation.mutateAsync({
          transportId: editingTransportId,
          data: payload,
        });
        showToast.success('Transport updated', 'Transit leg saved.');
      } else {
        await addTransportMutation.mutateAsync(payload);
        showToast.success('Transport added', 'Transit leg added to plan.');
      }
      setTransportModalOpen(false);
    } catch (err) {
      showToast.fromError(err, 'Could not save transport');
    }
  };

  const handleDeleteTransport = (transportId: string, label: string) => {
    showConfirmDialog({
      title: 'Delete transport leg',
      message: `Remove ${label} from local transport?`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => {
        void deleteTransportMutation
          .mutateAsync(transportId)
          .then(() => showToast.success('Transport removed'))
          .catch((err) => showToast.fromError(err, 'Could not delete transport'));
      },
    });
  };

  const flights = plan.flightDetails ?? [];
  const stays = plan.accommodationDetails ?? [];
  const transports = plan.transportDetails ?? [];

  return (
    <div className="space-y-4">
      {/* Upcoming flights banner */}
      {upcomingFlights.length > 0 ? (
        <GlassCard padding="sm" className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <AppIcon
              name="plane"
              size={15}
              color="var(--token-semantic-colors-interaction-primary-default)"
            />
            <span
              className="font-semibold"
              style={{ color: 'var(--token-semantic-colors-text-primary)' }}
            >
              Next flight: {upcomingFlights[0].from || 'Origin'} →{' '}
              {upcomingFlights[0].to || 'Destination'}
            </span>
            <span style={{ color: 'var(--token-semantic-colors-text-secondary)' }}>
              {upcomingFlights[0].date ? formatShortDate(upcomingFlights[0].date) : ''}{' '}
              {upcomingFlights[0].time ? `at ${upcomingFlights[0].time}` : ''}
            </span>
          </div>
          <Badge
            variant="info"
            label={`${upcomingFlights.length} upcoming`}
          />
        </GlassCard>
      ) : null}

      {/* Flights section */}
      <GlassCard padding="md" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <Typography variant="subtitle" weight="bold" color="textPrimary">
              Flights ({flights.length})
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Departures, connections &amp; return bookings
            </Typography>
          </div>
          {canEdit ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => openFlightModal()}
              leftIcon={<AppIcon name="plus" size={14} />}
            >
              Add flight
            </Button>
          ) : null}
        </div>

        {flights.length === 0 ? (
          <p
            className="rounded-xl border border-dashed px-4 py-6 text-center text-sm"
            style={{
              borderColor: 'var(--token-semantic-colors-border-subtle)',
              color: 'var(--token-semantic-colors-text-tertiary)',
            }}
          >
            No flights added yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {flights.map((flight, index) => (
              <article
                key={flight._id || `${flight.flightNo}-${index}`}
                className="space-y-2 rounded-2xl border p-4"
                style={{
                  borderColor: 'var(--token-semantic-colors-border-subtle)',
                  backgroundColor: 'var(--token-semantic-colors-surface-background)',
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p
                      className="text-sm font-bold"
                      style={{ color: 'var(--token-semantic-colors-text-primary)' }}
                    >
                      {flight.from || 'Origin'} → {flight.to || 'Destination'}
                    </p>
                    <p
                      className="text-xs"
                      style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
                    >
                      {[flight.airline, flight.flightNo, flight.type]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <Badge
                    variant={
                      flight.status === 'confirmed'
                        ? 'success'
                        : flight.status === 'cancelled'
                          ? 'danger'
                          : 'warning'
                    }
                    label={flight.status || 'pending'}
                  />
                </div>
                <div
                  className="flex flex-wrap items-center justify-between gap-2 text-xs"
                  style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
                >
                  <span>
                    {flight.date ? formatShortDate(flight.date) : 'Date TBD'}
                    {flight.time ? ` · ${flight.time}` : ''}
                    {flight.terminal ? ` · T${flight.terminal}` : ''}
                  </span>
                  <span className="font-semibold">
                    {formatCurrency(flight.cost ?? 0, flight.currency || baseCurrency)}
                  </span>
                </div>
                {canEdit && flight._id ? (
                  <div className="flex gap-2 border-t pt-2" style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openFlightModal(flight)}
                      leftIcon={<AppIcon name="pencil" size={13} />}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={deleteFlightMutation.isPending}
                      onClick={() =>
                        handleDeleteFlight(
                          flight._id!,
                          `${flight.from || ''} to ${flight.to || ''}`.trim() || 'flight',
                        )
                      }
                      leftIcon={<AppIcon name="trash-2" size={13} />}
                    >
                      Delete
                    </Button>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </GlassCard>

      {/* Stays & Transport grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Accommodations */}
        <GlassCard padding="md" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Typography variant="subtitle" weight="bold" color="textPrimary">
                Stays ({stays.length})
              </Typography>
              <Typography variant="caption" color="textSecondary">
                Hotels, rentals &amp; check-in details
              </Typography>
            </div>
            {canEdit ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => openStayModal()}
                leftIcon={<AppIcon name="plus" size={14} />}
              >
                Add stay
              </Button>
            ) : null}
          </div>

          {stays.length === 0 ? (
            <p
              className="rounded-xl border border-dashed px-4 py-6 text-center text-sm"
              style={{
                borderColor: 'var(--token-semantic-colors-border-subtle)',
                color: 'var(--token-semantic-colors-text-tertiary)',
              }}
            >
              No accommodations saved yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {stays.map((stay, index) => (
                <article
                  key={stay._id || `${stay.hotelName}-${index}`}
                  className="space-y-2 rounded-2xl border p-3.5"
                  style={{
                    borderColor: 'var(--token-semantic-colors-border-subtle)',
                    backgroundColor: 'var(--token-semantic-colors-surface-background)',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p
                        className="truncate text-sm font-bold"
                        style={{ color: 'var(--token-semantic-colors-text-primary)' }}
                      >
                        {stay.hotelName || 'Accommodation'}
                      </p>
                      <p
                        className="truncate text-xs"
                        style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
                      >
                        {stay.checkIn ? formatShortDate(stay.checkIn) : 'Check-in TBD'} –{' '}
                        {stay.checkOut ? formatShortDate(stay.checkOut) : 'Check-out TBD'}
                      </p>
                    </div>
                    {typeof stay.cost === 'number' && stay.cost > 0 ? (
                      <span className="shrink-0 text-xs font-bold">
                        {formatCurrency(stay.cost, stay.currency || baseCurrency)}
                      </span>
                    ) : null}
                  </div>
                  {stay.address ? (
                    <p
                      className="truncate text-xs"
                      style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
                    >
                      {stay.address}
                    </p>
                  ) : null}
                  {canEdit && stay._id ? (
                    <div className="flex gap-2 border-t pt-2" style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openStayModal(stay)}
                        leftIcon={<AppIcon name="pencil" size={13} />}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={deleteAccommodationMutation.isPending}
                        onClick={() =>
                          handleDeleteStay(stay._id!, stay.hotelName || 'stay')
                        }
                        leftIcon={<AppIcon name="trash-2" size={13} />}
                      >
                        Delete
                      </Button>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </GlassCard>

        {/* Transport */}
        <GlassCard padding="md" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Typography variant="subtitle" weight="bold" color="textPrimary">
                Local Transport ({transports.length})
              </Typography>
              <Typography variant="caption" color="textSecondary">
                Trains, buses, car rentals &amp; transfers
              </Typography>
            </div>
            {canEdit ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => openTransportModal()}
                leftIcon={<AppIcon name="plus" size={14} />}
              >
                Add transit
              </Button>
            ) : null}
          </div>

          {transports.length === 0 ? (
            <p
              className="rounded-xl border border-dashed px-4 py-6 text-center text-sm"
              style={{
                borderColor: 'var(--token-semantic-colors-border-subtle)',
                color: 'var(--token-semantic-colors-text-tertiary)',
              }}
            >
              No local transport added yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {transports.map((item, index) => (
                <article
                  key={item._id || `${item.type}-${index}`}
                  className="space-y-2 rounded-2xl border p-3.5"
                  style={{
                    borderColor: 'var(--token-semantic-colors-border-subtle)',
                    backgroundColor: 'var(--token-semantic-colors-surface-background)',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p
                        className="truncate text-sm font-bold"
                        style={{ color: 'var(--token-semantic-colors-text-primary)' }}
                      >
                        {item.from || 'Origin'} → {item.to || 'Destination'}
                      </p>
                      <p
                        className="truncate text-xs"
                        style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
                      >
                        {[item.type, item.operator, item.pnr ? `PNR ${item.pnr}` : '']
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    {typeof item.cost === 'number' && item.cost > 0 ? (
                      <span className="shrink-0 text-xs font-bold">
                        {formatCurrency(item.cost, item.currency || baseCurrency)}
                      </span>
                    ) : null}
                  </div>
                  {canEdit && item._id ? (
                    <div className="flex gap-2 border-t pt-2" style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openTransportModal(item)}
                        leftIcon={<AppIcon name="pencil" size={13} />}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={deleteTransportMutation.isPending}
                        onClick={() =>
                          handleDeleteTransport(
                            item._id!,
                            `${item.from || ''} to ${item.to || ''}`.trim() || 'transport',
                          )
                        }
                        leftIcon={<AppIcon name="trash-2" size={13} />}
                      >
                        Delete
                      </Button>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Flight Modal */}
      <Modal
        isOpen={flightModalOpen}
        onClose={() => setFlightModalOpen(false)}
        title={editingFlightId ? 'Edit flight' : 'Add flight'}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setFlightModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="plan-flight-form"
              variant="primary"
              size="sm"
              loading={addFlightMutation.isPending || updateFlightMutation.isPending}
            >
              Save flight
            </Button>
          </>
        }
      >
        <form id="plan-flight-form" onSubmit={(e) => void handleSaveFlight(e)} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label
              className="flex flex-col gap-1.5 text-sm font-semibold"
              style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
            >
              Leg type
              <select
                value={flightDraft.type}
                onChange={(e) =>
                  setFlightDraft((prev) => ({
                    ...prev,
                    type: e.target.value as IFlightDetail['type'],
                  }))
                }
                className="min-h-11 rounded-xl border bg-transparent px-3 text-sm"
                style={{
                  borderColor: 'var(--token-semantic-colors-border-default)',
                  color: 'var(--token-semantic-colors-text-primary)',
                }}
              >
                <option value="departure">Departure</option>
                <option value="connecting">Connecting</option>
                <option value="return">Return</option>
              </select>
            </label>
            <label
              className="flex flex-col gap-1.5 text-sm font-semibold"
              style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
            >
              Status
              <select
                value={flightDraft.status}
                onChange={(e) =>
                  setFlightDraft((prev) => ({
                    ...prev,
                    status: e.target.value as NonNullable<IFlightDetail['status']>,
                  }))
                }
                className="min-h-11 rounded-xl border bg-transparent px-3 text-sm"
                style={{
                  borderColor: 'var(--token-semantic-colors-border-default)',
                  color: 'var(--token-semantic-colors-text-primary)',
                }}
              >
                <option value="confirmed">Confirmed</option>
                <option value="pending">Pending</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Airline"
              placeholder="e.g. Indigo"
              value={flightDraft.airline}
              onChangeText={(value) => setFlightDraft((p) => ({ ...p, airline: value }))}
            />
            <Input
              label="Flight number"
              placeholder="e.g. 6E 204"
              value={flightDraft.flightNo}
              onChangeText={(value) => setFlightDraft((p) => ({ ...p, flightNo: value }))}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="From"
              placeholder="Airport or city"
              value={flightDraft.from}
              onChangeText={(value) => setFlightDraft((p) => ({ ...p, from: value }))}
              required
            />
            <Input
              label="To"
              placeholder="Airport or city"
              value={flightDraft.to}
              onChangeText={(value) => setFlightDraft((p) => ({ ...p, to: value }))}
              required
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Date"
              type="date"
              value={flightDraft.date}
              onChangeText={(value) => setFlightDraft((p) => ({ ...p, date: value }))}
            />
            <Input
              label="Time"
              type="time"
              value={flightDraft.time}
              onChangeText={(value) => setFlightDraft((p) => ({ ...p, time: value }))}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Booking ref"
              value={flightDraft.bookingRef}
              onChangeText={(value) => setFlightDraft((p) => ({ ...p, bookingRef: value }))}
            />
            <Input
              label="Cost"
              type="number"
              min={0}
              step="0.01"
              value={flightDraft.cost}
              onChangeText={(value) => setFlightDraft((p) => ({ ...p, cost: value }))}
            />
            <Input
              label="Currency"
              maxLength={3}
              value={flightDraft.currency}
              onChangeText={(value) =>
                setFlightDraft((p) => ({ ...p, currency: value.toUpperCase() }))
              }
            />
          </div>
        </form>
      </Modal>

      {/* Accommodation Modal */}
      <Modal
        isOpen={stayModalOpen}
        onClose={() => setStayModalOpen(false)}
        title={editingStayId ? 'Edit stay' : 'Add stay'}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setStayModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="plan-stay-form"
              variant="primary"
              size="sm"
              loading={
                addAccommodationMutation.isPending ||
                updateAccommodationMutation.isPending
              }
            >
              Save stay
            </Button>
          </>
        }
      >
        <form id="plan-stay-form" onSubmit={(e) => void handleSaveStay(e)} className="space-y-3">
          <Input
            label="Property name"
            placeholder="e.g. Zostel Manali"
            value={stayDraft.hotelName}
            onChangeText={(value) => setStayDraft((p) => ({ ...p, hotelName: value }))}
            required
          />
          <Input
            label="Address"
            placeholder="Street or neighborhood"
            value={stayDraft.address}
            onChangeText={(value) => setStayDraft((p) => ({ ...p, address: value }))}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Check-in"
              type="date"
              value={stayDraft.checkIn}
              onChangeText={(value) => setStayDraft((p) => ({ ...p, checkIn: value }))}
            />
            <Input
              label="Check-out"
              type="date"
              value={stayDraft.checkOut}
              onChangeText={(value) => setStayDraft((p) => ({ ...p, checkOut: value }))}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Confirmation #"
              value={stayDraft.confirmationNo}
              onChangeText={(value) =>
                setStayDraft((p) => ({ ...p, confirmationNo: value }))
              }
            />
            <Input
              label="Cost"
              type="number"
              min={0}
              step="0.01"
              value={stayDraft.cost}
              onChangeText={(value) => setStayDraft((p) => ({ ...p, cost: value }))}
            />
            <Input
              label="Currency"
              maxLength={3}
              value={stayDraft.currency}
              onChangeText={(value) =>
                setStayDraft((p) => ({ ...p, currency: value.toUpperCase() }))
              }
            />
          </div>
          <Input
            label="Contact / Notes"
            value={stayDraft.notes}
            onChangeText={(value) => setStayDraft((p) => ({ ...p, notes: value }))}
          />
        </form>
      </Modal>

      {/* Transport Modal */}
      <Modal
        isOpen={transportModalOpen}
        onClose={() => setTransportModalOpen(false)}
        title={editingTransportId ? 'Edit transport' : 'Add transport'}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setTransportModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="plan-transport-form"
              variant="primary"
              size="sm"
              loading={
                addTransportMutation.isPending || updateTransportMutation.isPending
              }
            >
              Save transport
            </Button>
          </>
        }
      >
        <form
          id="plan-transport-form"
          onSubmit={(e) => void handleSaveTransport(e)}
          className="space-y-3"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label
              className="flex flex-col gap-1.5 text-sm font-semibold"
              style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
            >
              Mode
              <select
                value={transportDraft.type}
                onChange={(e) =>
                  setTransportDraft((p) => ({
                    ...p,
                    type: e.target.value as (typeof TRANSPORT_TYPES)[number]['value'],
                  }))
                }
                className="min-h-11 rounded-xl border bg-transparent px-3 text-sm"
                style={{
                  borderColor: 'var(--token-semantic-colors-border-default)',
                  color: 'var(--token-semantic-colors-text-primary)',
                }}
              >
                {TRANSPORT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <Input
              label="Operator"
              placeholder="e.g. IRCTC / RedBus"
              value={transportDraft.operator}
              onChangeText={(value) => setTransportDraft((p) => ({ ...p, operator: value }))}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="From"
              value={transportDraft.from}
              onChangeText={(value) => setTransportDraft((p) => ({ ...p, from: value }))}
              required
            />
            <Input
              label="To"
              value={transportDraft.to}
              onChangeText={(value) => setTransportDraft((p) => ({ ...p, to: value }))}
              required
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Date"
              type="date"
              value={transportDraft.date}
              onChangeText={(value) => setTransportDraft((p) => ({ ...p, date: value }))}
            />
            <Input
              label="Time"
              type="time"
              value={transportDraft.time}
              onChangeText={(value) => setTransportDraft((p) => ({ ...p, time: value }))}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="PNR / Ref"
              value={transportDraft.pnr}
              onChangeText={(value) => setTransportDraft((p) => ({ ...p, pnr: value }))}
            />
            <Input
              label="Cost"
              type="number"
              min={0}
              step="0.01"
              value={transportDraft.cost}
              onChangeText={(value) => setTransportDraft((p) => ({ ...p, cost: value }))}
            />
            <Input
              label="Currency"
              maxLength={3}
              value={transportDraft.currency}
              onChangeText={(value) =>
                setTransportDraft((p) => ({ ...p, currency: value.toUpperCase() }))
              }
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
