import { redirect } from 'next/navigation';

export default function LegacyReceiptScannerRedirectPage() {
  redirect('/receipts/upload');
}
