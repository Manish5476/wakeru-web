import { redirect } from 'next/navigation';

export default async function LegacyTripReceiptScanRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/receipts/upload?tripId=${encodeURIComponent(id)}`);
}
