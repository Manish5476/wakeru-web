'use client';

import React, { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { vendorApi } from '@/api/vendor';
import { useVendorReservationDetail } from '@/hooks/useLocal';
import type { Reservation } from '@/types/api';
import { Card, CardContent } from '@/design-system/components/Card';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/design-system/components/Table';
import { Button } from '@/design-system/components/Button';
import { Badge } from '@/design-system/components/Badge';
import { BusinessDetailDrawer } from '@/features/vendor/BusinessDetailDrawer';
import { BusinessNavTabs } from '@/features/vendor/BusinessNavTabs';

interface FulfillmentPayload {
  mode?: string;
  vehiclePlate?: string;
  vehicleModel?: string;
  vaultPin?: string;
  wifiSsid?: string;
  qrReference?: string;
  meetingPoint?: string;
}

export default function VendorReservationsPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();

  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedPin, setCopiedPin] = useState<string | null>(null);
  const [selectedReservationId, setSelectedReservationId] = useState<string | null>(null);

  const { data: reservationDetail, isLoading: detailLoading } =
    useVendorReservationDetail(selectedReservationId);

  useEffect(() => {
    if (!id) return;
    let active = true;
    const fetchReservations = async () => {
      try {
        const res = await vendorApi.getReservations(id);
        if (!active) return;
        setReservations(res.data || []);
      } catch (error) {
        console.error('Error fetching reservations:', error);
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchReservations();
    return () => {
      active = false;
    };
  }, [id]);

  const handleComplete = async (resId: string) => {
    try {
      await vendorApi.completeReservation(resId);
      setReservations(prev =>
        prev.map(r => (r.id === resId ? { ...r, status: 'COMPLETED' } : r))
      );
    } catch (error) {
      console.error('Error completing reservation:', error);
    }
  };

  const handleCopyPin = (pin: string) => {
    void navigator.clipboard.writeText(pin);
    setCopiedPin(pin);
    setTimeout(() => setCopiedPin(null), 2000);
  };

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" onClick={() => router.push('/vendor')}>
            &larr; Back
          </Button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-primary">
              Confirmed Reservations &amp; Keys
            </h1>
            <p className="text-xs text-secondary mt-0.5">
              Active guest vouchers, digital smart keycards, and check-in status.
            </p>
          </div>
        </div>
      </div>

      <BusinessNavTabs businessId={id} activeTab="reservations" />

      {loading ? (
        <Card className="animate-pulse h-48 bg-surface-muted" />
      ) : reservations.length === 0 ? (
        <Card>
          <CardContent className="text-center py-20 space-y-3">
            <h3 className="text-lg font-bold text-primary">
              No active reservations
            </h3>
            <p className="text-xs text-secondary max-w-sm mx-auto">
              When booking requests are accepted, guest vouchers and smart keycards will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Voucher &amp; Service</TableHead>
                <TableHead>Dates &amp; Amount</TableHead>
                <TableHead>Digital Key Details</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reservations.map(res => (
                <TableRow key={res.id}>
                  <TableCell>
                    <div className="font-mono font-bold text-xs text-primary">
                      {res.id}
                    </div>
                    <div className="text-xs text-secondary mt-0.5">
                      {res.serviceName || 'Direct Reservation'}
                    </div>
                  </TableCell>

                  <TableCell className="text-xs">
                    <div>
                      {res.bookingDate
                        ? new Date(res.bookingDate).toLocaleDateString()
                        : res.vendorConfirmedAt
                        ? new Date(res.vendorConfirmedAt).toLocaleDateString()
                        : '-'}
                    </div>
                    {res.priceMinor && (
                      <div className="font-bold text-primary mt-0.5">
                        {res.currency || '₹'}{(res.priceMinor / 100).toLocaleString('en-IN')}
                      </div>
                    )}
                  </TableCell>

                  <TableCell className="text-xs">
                    {(() => {
                      const fp = (res as Reservation & { fulfillmentPayload?: FulfillmentPayload }).fulfillmentPayload;
                      const dk = res.digitalKey;
                      if (fp?.mode === 'OTP_START_END') {
                        return (
                          <div className="space-y-1">
                            <span className="font-mono font-bold bg-surface-muted px-2 py-0.5 rounded border border-default">
                              Ask traveler for 4-digit OTP at pickup
                            </span>
                            {fp.vehiclePlate || fp.vehicleModel ? (
                              <div className="text-xs text-secondary">
                                {[fp.vehicleModel, fp.vehiclePlate].filter(Boolean).join(' · ')}
                              </div>
                            ) : null}
                          </div>
                        );
                      }
                      if (fp?.mode === 'VAULT_UNLOCK' && fp.vaultPin) {
                        const vaultPin = fp.vaultPin;
                        return (
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold bg-surface-muted px-2 py-0.5 rounded border border-default">
                                Vault PIN: {vaultPin}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopyPin(vaultPin)}
                                className="text-xs text-accent hover:underline"
                              >
                                {copiedPin === vaultPin ? 'Copied!' : 'Copy'}
                              </button>
                            </div>
                            {fp.wifiSsid ? (
                              <div className="text-xs text-muted">
                                Wi-Fi: {fp.wifiSsid}
                              </div>
                            ) : null}
                          </div>
                        );
                      }
                      if (fp?.mode === 'QR_CHECKIN' || res.bookingReference) {
                        const qrRef = fp?.qrReference || res.bookingReference || res.id;
                        return (
                          <div className="space-y-1">
                            <span className="font-mono font-bold bg-surface-muted px-2 py-0.5 rounded border border-default">
                              Pass: {qrRef}
                            </span>
                            {fp?.meetingPoint ? (
                              <div className="text-xs text-secondary">
                                {fp.meetingPoint}
                              </div>
                            ) : null}
                          </div>
                        );
                      }
                      if (dk?.pin) {
                        const pin = dk.pin;
                        return (
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold bg-surface-muted px-2 py-0.5 rounded border border-default">
                                PIN: {pin}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopyPin(pin)}
                                className="text-xs text-accent hover:underline"
                              >
                                {copiedPin === pin ? 'Copied!' : 'Copy'}
                              </button>
                            </div>
                            {dk.doorName ? (
                              <div className="text-xs text-secondary">
                                {dk.doorName}
                              </div>
                            ) : null}
                          </div>
                        );
                      }
                      return <span className="text-muted">Post-confirmation key</span>;
                    })()}
                  </TableCell>

                  <TableCell>
                    <Badge
                      variant={res.status === 'COMPLETED' ? 'default' : 'success'}
                      className="text-xs"
                    >
                      {res.status}
                    </Badge>
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedReservationId(res.id)}
                        className="text-xs"
                      >
                        Details
                      </Button>
                      {res.status !== 'COMPLETED' && (
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => handleComplete(res.id)}
                          className="text-xs"
                        >
                          Check-In Complete
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {selectedReservationId ? (
        <BusinessDetailDrawer
          eyebrow="Reservation voucher"
          title={reservationDetail?.serviceName || `Reservation ${selectedReservationId}`}
          subtitle={`ID ${selectedReservationId}`}
          onClose={() => setSelectedReservationId(null)}
          headerActions={
            reservationDetail?.status ? (
              <Badge variant={reservationDetail.status === 'COMPLETED' ? 'default' : 'success'}>
                {reservationDetail.status}
              </Badge>
            ) : undefined
          }
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setSelectedReservationId(null)}>
                Close
              </Button>
              {reservationDetail && reservationDetail.status !== 'COMPLETED' ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => void handleComplete(reservationDetail.id)}
                >
                  Check-In Complete
                </Button>
              ) : null}
            </>
          }
        >
          {detailLoading ? (
            <p className="text-sm text-secondary">Loading full reservation voucher...</p>
          ) : reservationDetail ? (
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-secondary">Reference</dt>
                <dd className="font-mono font-semibold text-primary">
                  {reservationDetail.bookingReference || reservationDetail.id}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-secondary">Amount</dt>
                <dd className="font-bold text-primary">
                  {reservationDetail.currency || '₹'}
                  {((reservationDetail.priceMinor ?? 0) / 100).toLocaleString('en-IN')}
                </dd>
              </div>
              {reservationDetail.digitalKey?.pin ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-secondary">Access PIN</dt>
                  <dd className="font-mono font-bold text-primary">
                    {reservationDetail.digitalKey.pin}
                  </dd>
                </div>
              ) : null}
            </dl>
          ) : (
            <p className="text-sm text-secondary">No reservation details found.</p>
          )}
        </BusinessDetailDrawer>
      ) : null}
    </div>
  );
}
