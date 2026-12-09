import type { Metadata } from 'next';
import Link from 'next/link';
import React from 'react';
import { AppIcon } from '@/design-system/components/AppIcon';

export const metadata: Metadata = {
  title: 'Privacy Policy | Wakeru',
  description:
    'Wakeru Privacy Policy under India’s Digital Personal Data Protection Act, 2023 (DPDP Act), detailing data storage, processors, retention, and user rights.',
};

const STORAGE_ROWS = [
  {
    data: 'User accounts, trips, expenses, settlements & fallback preferences',
    store: 'MongoDB Atlas (MONGODB_URI)',
    region: 'ap-south-1 (Mumbai) — verify cluster in Atlas Console',
    crossBorder: 'No if ap-south-1; Yes if hosted outside India',
  },
  {
    data: 'Marketplace catalog, bookings, payouts & user_consent records',
    store: 'NeonDB PostgreSQL (AD_DATABASE_URL, CONTROL_DATABASE_URL)',
    region: 'aws-ap-south-1 / aws-ap-southeast-1 (Singapore)',
    crossBorder: 'Flagged when Neon project runs outside India (e.g., Singapore/US)',
  },
  {
    data: 'Auth credentials, OAuth federation, password reset & FCM push tokens',
    store: 'Google Firebase (wareku-9e073)',
    region: 'Global / US Identity Platform',
    crossBorder: 'Yes (Cross-border transfer to Google Cloud)',
  },
  {
    data: 'Receipt media, avatars & vendor business imagery',
    store: 'Cloudinary CDN',
    region: 'Regional bucket + global edge CDN',
    crossBorder: 'Yes (Global CDN edge caching)',
  },
  {
    data: 'Rate-limiting counters, Bull queues & ledger cache',
    store: 'Redis (REDIS_URL)',
    region: 'Co-located with Render backend region',
    crossBorder: 'Same region as Render API deployment',
  },
];

const PROCESSOR_ROWS = [
  { name: 'Google Firebase (Auth & FCM)', purpose: 'Sign-in, OAuth, verification/reset links, push notifications' },
  { name: 'NeonDB (PostgreSQL)', purpose: 'Transactional bookings, payouts, fee rules, and user_consent storage' },
  { name: 'MongoDB Atlas', purpose: 'Traveler accounts, group trips, expense splits, settlements' },
  { name: 'Vercel', purpose: 'Next.js web application and BFF routing (wakeru-web)' },
  { name: 'Render', purpose: 'Node.js / Express backend API hosting (wakeru)' },
  { name: 'Google Cloud Vision / Tesseract OCR', purpose: 'Automated receipt parsing (only when Camera/OCR consent is enabled)' },
  { name: 'Razorpay / Stripe', purpose: 'Booking checkout, escrow settlements, host payouts' },
  { name: 'Brevo', purpose: 'Verification, password reset, and security alert emails' },
  { name: 'Cloudinary', purpose: 'Profile, receipt, and business media hosting' },
];

export default function PrivacyPolicyPage() {
  return (
    <div
      className="min-h-dvh px-4 py-8 sm:px-6 lg:px-8"
      style={{ backgroundColor: 'var(--token-semantic-colors-background)' }}
    >
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors"
            style={{
              borderColor: 'var(--token-semantic-colors-border-default)',
              backgroundColor: 'var(--token-semantic-colors-surface)',
              color: 'var(--token-semantic-colors-text-primary)',
            }}
          >
            <AppIcon name="arrow-left" size={14} />
            <span>Back to Wakeru</span>
          </Link>

          <Link
            href="/settings/privacy"
            className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--token-semantic-colors-interaction-primary-default)',
              color: 'var(--token-semantic-colors-interaction-primary-foreground)',
            }}
          >
            <AppIcon name="shield-check" size={14} />
            <span>Manage Consent Preferences</span>
          </Link>
        </div>

        <article
          className="space-y-8 rounded-3xl border p-6 sm:p-10"
          style={{
            borderColor: 'var(--token-semantic-colors-border-default)',
            backgroundColor: 'var(--token-semantic-colors-surface)',
            color: 'var(--token-semantic-colors-text-primary)',
          }}
        >
          {/* Legal Review Notice */}
          <div
            role="note"
            className="rounded-2xl border p-4 text-sm"
            style={{
              borderColor: 'var(--token-semantic-colors-feedback-warning-border)',
              backgroundColor: 'var(--token-semantic-colors-feedback-warning-background)',
              color: 'var(--token-semantic-colors-feedback-warning-text)',
            }}
          >
            <p className="font-bold">Draft Template Notice — Legal Review Required</p>
            <p className="mt-1 opacity-90">
              This Privacy Policy template is tailored to India&apos;s Digital Personal Data Protection
              Act, 2023 (DPDP Act). Have qualified Indian legal counsel review and replace bracketed
              entity and Grievance Officer placeholders before final commercial publication.
            </p>
          </div>

          <header className="space-y-2 border-b pb-6" style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}>
            <p
              className="font-mono text-xs font-semibold uppercase tracking-widest"
              style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
            >
              DPDP Act, 2023 Compliance • Last Updated December 9, 2026
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Wakeru Privacy Policy
            </h1>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--token-semantic-colors-text-secondary)' }}>
              Data Fiduciary: <strong>[LEGAL_ENTITY_NAME]</strong> • Service:{' '}
              <span className="font-mono">https://www.wakeru.net</span> • Contact:{' '}
              <a href="mailto:support@wakeru.net" className="underline">
                support@wakeru.net
              </a>
            </p>
          </header>

          {/* Children under 18 */}
          <section className="space-y-2">
            <h2 className="text-xl font-bold">1. Children&apos;s Privacy (Under 18 Policy)</h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--token-semantic-colors-text-secondary)' }}>
              Wakeru is strictly intended for adults aged <strong>18 years and above</strong>. We do
              not knowingly collect, track, or process personal data from minors under 18 years of
              age. If you believe a minor has registered without verifiable parental consent under
              Section 9 of the DPDP Act, notify{' '}
              <a href="mailto:support@wakeru.net" className="underline">
                support@wakeru.net
              </a>{' '}
              for immediate erasure.
            </p>
          </section>

          {/* Data Collected */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold">2. Data We Collect</h2>
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed" style={{ color: 'var(--token-semantic-colors-text-secondary)' }}>
              <li>
                <strong>Account &amp; Security Data (Essential):</strong> Name, email, phone number,
                Firebase UID, active session metadata, and TOTP 2FA verification status.
              </li>
              <li>
                <strong>Trip, Expense &amp; Settlement Data (Essential):</strong> Group trips, stop
                lists, shared expenses, itemized splits, multi-currency amounts, and encrypted expense
                notes.
              </li>
              <li>
                <strong>Receipt Images &amp; OCR Data (Optional — Camera):</strong> Paper receipt images
                captured or uploaded for automated OCR parsing.
              </li>
              <li>
                <strong>Location Data (Optional — Location):</strong> Coordinates and place names used
                for trip route mapping and nearby venue discovery.
              </li>
              <li>
                <strong>Contacts Data (Optional — Contacts):</strong> Friend emails/identifiers entered
                when inviting co-travelers or resolving split counterparties.
              </li>
              <li>
                <strong>Device &amp; Usage Diagnostics (Essential Security + Optional Analytics):</strong>{' '}
                Browser/device metadata, request IDs, and anonymized feature analytics when opted in.
              </li>
              <li>
                <strong>Host / Vendor Financial &amp; KYC Records:</strong> Business profile, KYC/GST
                identifiers, booking ledgers, and AES-256-GCM encrypted UPI or payout bank details.
              </li>
            </ul>
          </section>

          {/* Legal Basis */}
          <section className="space-y-2">
            <h2 className="text-xl font-bold">3. Legal Basis Under the DPDP Act, 2023</h2>
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed" style={{ color: 'var(--token-semantic-colors-text-secondary)' }}>
              <li>
                <strong>Explicit Consent (Section 6):</strong> Optional Location, Camera/OCR, Contacts,
                Marketing, and Analytics preferences start <strong>OFF by default</strong> (zero
                pre-ticked boxes) and activate only when you explicitly grant consent.
              </li>
              <li>
                <strong>Certain Legitimate Uses (Section 7):</strong> Delivering core trip-splitting
                calculations, maintaining account/session security, and preventing fraud.
              </li>
              <li>
                <strong>Legal Obligation:</strong> Preserving tax, GST, and payment audit records under
                applicable Indian laws.
              </li>
            </ul>
          </section>

          {/* Storage & Cross-Border Table */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold">4. Data Storage &amp; Cross-Border Transfers</h2>
            <div className="overflow-x-auto rounded-2xl border" style={{ borderColor: 'var(--token-semantic-colors-border-default)' }}>
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead style={{ backgroundColor: 'var(--token-semantic-colors-surface-sunken)' }}>
                  <tr>
                    <th className="p-3 font-semibold">Data Domain</th>
                    <th className="p-3 font-semibold">Database / Service</th>
                    <th className="p-3 font-semibold">Hosting Region</th>
                    <th className="p-3 font-semibold">Cross-Border Transfer</th>
                  </tr>
                </thead>
                <tbody>
                  {STORAGE_ROWS.map((row) => (
                    <tr
                      key={row.store}
                      className="border-t align-top"
                      style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
                    >
                      <td className="p-3">{row.data}</td>
                      <td className="p-3 font-mono text-xs">{row.store}</td>
                      <td className="p-3">{row.region}</td>
                      <td className="p-3">{row.crossBorder}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Third-Party Processors */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold">5. Third-Party Processors</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {PROCESSOR_ROWS.map((item) => (
                <div
                  key={item.name}
                  className="rounded-xl border p-3.5 text-sm"
                  style={{
                    borderColor: 'var(--token-semantic-colors-border-light)',
                    backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                  }}
                >
                  <p className="font-semibold">{item.name}</p>
                  <p className="mt-1 text-xs" style={{ color: 'var(--token-semantic-colors-text-secondary)' }}>
                    {item.purpose}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Retention */}
          <section className="space-y-2">
            <h2 className="text-xl font-bold">6. Data Retention Periods</h2>
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed" style={{ color: 'var(--token-semantic-colors-text-secondary)' }}>
              <li>
                <strong>Traveler Account &amp; Trip Data:</strong> Kept while your account is active
                until you request erasure.
              </li>
              <li>
                <strong>Host / Vendor Financial &amp; GST Records:</strong> Retained for{' '}
                <strong>6 to 8 years</strong> as mandated under the Indian GST Act and Income-tax Act,
                1961.
              </li>
              <li>
                <strong>Consent Audit Trail:</strong> Stored in NeonDB (<span className="font-mono">user_consent</span>)
                plus 3 years post-withdrawal/deletion to evidence DPDP compliance.
              </li>
            </ul>
          </section>

          {/* Rights & Grievance Officer */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold">7. Your DPDP Rights &amp; Grievance Officer</h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--token-semantic-colors-text-secondary)' }}>
              You may exercise your rights of <strong>Access</strong> (export archive),{' '}
              <strong>Correction</strong>, <strong>Erasure</strong>,{' '}
              <strong>Consent Withdrawal</strong>, <strong>Nomination</strong>, and{' '}
              <strong>Grievance Redressal</strong> (escalating to the Data Protection Board of India
              if unresolved) at any time via{' '}
              <Link href="/settings/privacy" className="font-semibold underline">
                /settings/privacy
              </Link>
              .
            </p>
            <div
              className="rounded-2xl border p-4 text-sm"
              style={{
                borderColor: 'var(--token-semantic-colors-border-default)',
                backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
              }}
            >
              <p className="font-bold">Grievance Officer Details</p>
              <p className="mt-1" style={{ color: 'var(--token-semantic-colors-text-secondary)' }}>
                Name: <strong>[GRIEVANCE_OFFICER_NAME]</strong> • Email:{' '}
                <a href="mailto:support@wakeru.net" className="underline">
                  support@wakeru.net
                </a>{' '}
                (<span className="font-mono">[GRIEVANCE_EMAIL]</span>) • Address:{' '}
                <strong>[OFFICE_ADDRESS_INDIA]</strong>
              </p>
            </div>
          </section>
        </article>
      </div>
    </div>
  );
}
