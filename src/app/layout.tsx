import type { Metadata } from 'next';
import {
  Bricolage_Grotesque,
  IBM_Plex_Mono,
  Instrument_Sans,
  Inter,
} from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { themePresets } from '@/design-system/tokens/generated';
import { AppProviders } from './providers';

const displayFont = Bricolage_Grotesque({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-loaded-display',
});

const bodyFont = Instrument_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-loaded-body',
});

const monoFont = IBM_Plex_Mono({
  weight: ['400', '500', '600'],
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  variable: '--font-loaded-mono',
});

const sansFont = Inter({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  variable: '--font-loaded-sans',
});

const themeInitScript = `try{var p=localStorage.getItem('wakeru-theme-preset');var a=${JSON.stringify(themePresets)};if(a.includes(p)){document.documentElement.dataset.theme=p;}}catch{}`;

export const metadata: Metadata = {
  title: 'TripSplit — Group Travel Expenses & Smart Bill Splitting OS',
  description:
    'Effortlessly manage shared group travel expenses, multi-currency budgets with live FX rates, simplify group debts with min-cash-flow algorithms, and scan receipts with on-device AI.',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme="light"
      className={`${displayFont.variable} ${bodyFont.variable} ${monoFont.variable} ${sansFont.variable}`}
      suppressHydrationWarning
    >
      <head>
        <Script id="theme-init" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
      </head>
      <body className="antialiased min-h-screen">
        <AppProviders>
          <div className="min-h-screen flex flex-col">{children}</div>
        </AppProviders>
      </body>
    </html>
  );
}
