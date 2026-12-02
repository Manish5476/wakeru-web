import React from 'react';
import { VendorShell } from '@/features/vendor/VendorShell';

export const dynamic = 'force-dynamic';

export default function VendorLayout({ children }: { children: React.ReactNode }) {
  return <VendorShell>{children}</VendorShell>;
}
