import type { Metadata, Viewport } from 'next';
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

const darkPresetsList = [
  'dark',
  'midnight',
  'monochrome',
  'gold',
  'obsidian',
  'emerald',
  'amethyst',
  'titanium',
];

const themeInitScript = `try{var m=localStorage.getItem('themeMode')||'system';var p=localStorage.getItem('themePreset')||localStorage.getItem('wakeru-theme-preset');var a=${JSON.stringify(themePresets)};var d=${JSON.stringify(darkPresetsList)};var sysDark=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;if(m==='system'&&(!p||p==='light'||p==='dark')){p=sysDark?'dark':'light';}if(!a.includes(p)){p=sysDark?'dark':'light';}document.documentElement.dataset.theme=p;document.documentElement.style.colorScheme=d.includes(p)?'dark':'light';var cs=localStorage.getItem('cardSurfaceStyle')||localStorage.getItem('cardStyle');if(cs){document.documentElement.dataset.cardStyle=cs;}var fp=localStorage.getItem('fontPreset');if(fp){document.documentElement.dataset.fontPreset=fp;}}catch{}`;

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f5edde' },
    { media: '(prefers-color-scheme: dark)', color: '#0c1420' },
  ],
};

export const metadata: Metadata = {
  title: 'TripSplit — Group Travel Expenses & Smart Bill Splitting OS',
  description:
    'Effortlessly manage shared group travel expenses, multi-currency budgets with live FX rates, simplify group debts with min-cash-flow algorithms, and scan receipts with on-device AI.',
  applicationName: 'TripSplit',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'TripSplit',
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { url: '/icons/icon.svg', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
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
        <meta name="color-scheme" content="light dark" />
        <Script id="theme-init" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
      </head>
      <body className="antialiased min-h-dvh">
        <AppProviders>
          <div className="min-h-dvh flex flex-col">{children}</div>
        </AppProviders>
      </body>
    </html>
  );
}
