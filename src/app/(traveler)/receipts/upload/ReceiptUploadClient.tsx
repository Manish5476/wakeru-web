'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMyTrips } from '@/hooks/useTrips';
import { useUploadReceipt } from '@/hooks/useReceipts';
import { showToast } from '@/stores/toast.store';
import type { ITrip } from '@/types/trip.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Typography } from '@/design-system/components/Typography';

const ACCEPTED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'application/pdf',
]);
const MAX_SIZE_BYTES = 10 * 1024 * 1024;
const PENDING_RECEIPT_STORAGE_KEY = 'wakeru_pending_receipt';

export interface StagedReceiptPayload {
  receiptId?: string;
  tripId?: string;
  previewDataUrl?: string;
  fileName?: string;
  merchant?: string;
  totalAmount?: number;
  taxAmount?: number;
  date?: string;
  category?: string;
  items?: Array<{
    name: string;
    price: number;
    quantity: number;
  }>;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file'));
    reader.readAsDataURL(file);
  });
}

export function ReceiptUploadClient({ initialTripId }: { initialTripId?: string }) {
  const router = useRouter();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const { data: tripsPages } = useMyTrips();
  const trips = useMemo<ITrip[]>(
    () => tripsPages?.pages.flatMap((p) => p?.trips || []) ?? [],
    [tripsPages],
  );

  const [selectedTripId, setSelectedTripId] = useState<string>(initialTripId || '');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [validationError, setValidationError] = useState<string>('');

  const { mutate: uploadReceipt, isPending: isUploading } = useUploadReceipt();

  const handleSelectedFile = (file: File | undefined) => {
    if (!file) return;
    setValidationError('');

    if (!ACCEPTED_TYPES.has(file.type)) {
      setValidationError('Unsupported file format. Choose JPG, PNG, WebP, HEIC, or PDF.');
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setValidationError('File exceeds 10 MB maximum size limit.');
      return;
    }

    setSelectedFile(file);
    if (file.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl('');
    }
  };

  const handleUploadAndProceed = async () => {
    if (!selectedFile) {
      showToast.warning('No Receipt Selected', 'Please capture or select a receipt file first.');
      return;
    }

    let previewDataUrl = '';
    if (selectedFile.type.startsWith('image/')) {
      try {
        previewDataUrl = await readFileAsDataUrl(selectedFile);
      } catch {
        previewDataUrl = '';
      }
    }

    uploadReceipt(
      { fileOrUri: selectedFile, tripId: selectedTripId || undefined },
      {
        onSuccess: (res) => {
          const receiptObj = res?.receipt as
            | {
                _id?: string;
                id?: string;
                parsedData?: {
                  merchant?: string;
                  totalAmount?: number;
                  taxAmount?: number;
                  date?: string;
                  category?: string;
                  lineItems?: Array<{ name?: string; amount?: number; quantity?: number }>;
                };
              }
            | undefined;

          const receiptId = receiptObj?._id || receiptObj?.id || '';
          const parsed = receiptObj?.parsedData;

          const staged: StagedReceiptPayload = {
            receiptId: receiptId || undefined,
            tripId: selectedTripId || undefined,
            previewDataUrl: previewDataUrl || undefined,
            fileName: selectedFile.name,
            merchant: parsed?.merchant,
            totalAmount: parsed?.totalAmount,
            taxAmount: parsed?.taxAmount,
            date: parsed?.date,
            category: parsed?.category,
            items: (parsed?.lineItems || []).map((it) => ({
              name: it.name || 'Line item',
              price: it.amount ?? 0,
              quantity: it.quantity ?? 1,
            })),
          };

          try {
            window.sessionStorage.setItem(
              PENDING_RECEIPT_STORAGE_KEY,
              JSON.stringify(staged),
            );
          } catch {
            // sessionStorage quota exceeded; confirm page will still fetch via receiptId
          }

          const params = new URLSearchParams();
          if (receiptId) params.set('receiptId', receiptId);
          if (selectedTripId) params.set('tripId', selectedTripId);
          router.push(`/receipts/confirm?${params.toString()}`);
        },
        onError: (err: unknown) => {
          const message =
            err instanceof Error ? err.message : 'Receipt upload failed. Please try again.';
          setValidationError(message);
          showToast.error('Upload Failed', message);
        },
      },
    );
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            leftIcon={<AppIcon name="x" size={18} />}
          >
            Close
          </Button>
          <div>
            <Typography variant="h1" weight="bold" color="textPrimary">
              Upload Receipt
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Extract merchant totals, taxes, and line items into an expense draft.
            </Typography>
          </div>
        </div>
      </div>

      {/* Hidden inputs for gallery & mobile camera */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,application/pdf"
        className="hidden"
        onChange={(e) => handleSelectedFile(e.target.files?.[0])}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => handleSelectedFile(e.target.files?.[0])}
      />

      {/* Preview / Dropzone Card */}
      <GlassCard variant="prominent" padding="lg">
        {selectedFile ? (
          <div className="space-y-4 text-center">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Selected receipt preview"
                className="mx-auto max-h-80 rounded-xl object-contain"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 py-8">
                <AppIcon name="file-text" size={44} color="var(--token-semantic-colors-accent)" />
                <Typography variant="body" weight="semibold" color="textPrimary">
                  {selectedFile.name}
                </Typography>
                <Badge variant="info" size="sm">
                  {(selectedFile.size / 1024).toFixed(0)} KB
                </Badge>
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => cameraInputRef.current?.click()}
                leftIcon={<AppIcon name="camera" size={16} />}
              >
                Retake Photo
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                leftIcon={<AppIcon name="image" size={16} />}
              >
                Choose Different File
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center space-y-4 py-8 text-center">
            <span
              className="flex h-16 w-16 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: 'var(--token-semantic-colors-accent-soft)',
                color: 'var(--token-semantic-colors-accent)',
              }}
            >
              <AppIcon name="file-text" size={32} />
            </span>

            <div className="space-y-1">
              <Typography variant="h3" weight="bold" color="textPrimary">
                Capture or Select Receipt
              </Typography>
              <Typography variant="body" color="textSecondary">
                Supports JPG, PNG, WebP, HEIC, or PDF up to 10 MB.
              </Typography>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <Button
                variant="primary"
                onClick={() => cameraInputRef.current?.click()}
                leftIcon={<AppIcon name="camera" size={16} />}
              >
                Take Photo
              </Button>
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                leftIcon={<AppIcon name="image" size={16} />}
              >
                Choose File
              </Button>
            </div>
          </div>
        )}
      </GlassCard>

      {validationError && (
        <Card variant="outlined" padding="sm">
          <p
            className="text-xs font-medium"
            style={{ color: 'var(--token-semantic-colors-negative)' }}
          >
            {validationError}
          </p>
        </Card>
      )}

      {/* Optional Trip Selection */}
      <Card variant="outlined" padding="md" className="space-y-3">
        <div className="flex items-center gap-2">
          <AppIcon name="briefcase" size={16} color="var(--token-semantic-colors-accent)" />
          <Typography variant="caption" weight="semibold" color="textSecondary">
            Link to Trip (Optional)
          </Typography>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedTripId('')}
            className="rounded-full border px-3 py-1.5 text-xs font-medium"
            style={{
              borderColor: !selectedTripId
                ? 'var(--token-semantic-colors-accent)'
                : 'var(--token-semantic-colors-border)',
              backgroundColor: !selectedTripId
                ? 'var(--token-semantic-colors-accent)'
                : 'var(--token-semantic-colors-surface)',
              color: !selectedTripId
                ? 'var(--token-semantic-colors-accent-on)'
                : 'var(--token-semantic-colors-text-secondary)',
            }}
          >
            No Trip Selected
          </button>

          {trips.map((trip) => {
            const active = selectedTripId === trip._id;
            return (
              <button
                key={trip._id}
                type="button"
                onClick={() => setSelectedTripId(trip._id)}
                className="rounded-full border px-3 py-1.5 text-xs font-medium"
                style={{
                  borderColor: active
                    ? 'var(--token-semantic-colors-accent)'
                    : 'var(--token-semantic-colors-border)',
                  backgroundColor: active
                    ? 'var(--token-semantic-colors-accent)'
                    : 'var(--token-semantic-colors-surface)',
                  color: active
                    ? 'var(--token-semantic-colors-accent-on)'
                    : 'var(--token-semantic-colors-text-secondary)',
                }}
              >
                {trip.title}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="ghost"
          onClick={() =>
            router.push(
              selectedTripId
                ? `/receipts/confirm?tripId=${encodeURIComponent(selectedTripId)}`
                : '/receipts/confirm',
            )
          }
        >
          Enter Manually Instead
        </Button>

        <Button
          variant="primary"
          disabled={!selectedFile}
          isLoading={isUploading}
          onClick={() => void handleUploadAndProceed()}
          leftIcon={<AppIcon name="upload" size={16} />}
        >
          Upload & Extract Receipt
        </Button>
      </div>
    </div>
  );
}
