# Wakeru Privacy Policy (India — DPDP Act, 2023)

> **IMPORTANT LEGAL NOTICE (DRAFT TEMPLATE):**  
> This Privacy Policy is an engineering and compliance template prepared for **Wakeru**. It **does not constitute legal advice** and **must be reviewed and approved by qualified Indian legal counsel** before final public release, commercial launch, or submission to regulators. Replace all bracketed placeholders (such as `[LEGAL_ENTITY_NAME]`, `[GRIEVANCE_OFFICER_NAME]`, and `[OFFICE_ADDRESS_INDIA]`) with verified company details prior to publishing.

- **Product:** Wakeru (`https://www.wakeru.net`, Wakeru Web, Wakeru Mobile / TripSplit)
- **Data Fiduciary:** `[LEGAL_ENTITY_NAME]` (`"Wakeru"`, `"we"`, `"us"`, `"our"`)
- **Effective Date:** `[EFFECTIVE_DATE]`
- **Last Updated:** December 9, 2026
- **Governing Law:** Information Technology Act, 2000 (read with SPDI Rules) and India's Digital Personal Data Protection Act, 2023 (`DPDP Act`)

---

## 1. Scope & Children's Privacy (Under 18)

This Privacy Policy applies to all personal data processed when you use the Wakeru web application (`https://www.wakeru.net`), Wakeru mobile applications (Android/iOS), direct local stay/dining/transport booking flows, and associated APIs.

**Under-18 Restriction:** Wakeru is intended strictly for individuals aged **18 years or older**. We do **not knowingly collect or process personal data from children or minors under 18 years of age**. If you are under 18, do not register an account or submit personal data on Wakeru. If we learn that personal data of a person under 18 has been collected without verifiable parental/guardian consent as mandated under Section 9 of the DPDP Act, we will promptly delete or anonymize that data upon notice at `support@wakeru.net`.

---

## 2. Personal Data We Collect

We follow data minimization principles and process only the categories needed for requested features or explicitly permitted by your consent:

1. **Account & Identity Data (Essential):** Name, display name, email address, phone number, Firebase Authentication UID (`firebaseUid`), hashed/encrypted sign-in metadata, TOTP 2FA status, active sessions, and chosen role (`traveler`, `vendor`/`host`, or `admin`).
2. **Trip, Expense & Settlement Ledger Data (Essential for Service):** Group trips, stop itineraries, shared expenses, itemized splits, multi-currency amounts, settlement records, payment reminders, and encrypted personal expense notes.
3. **Receipt Images & OCR Extracted Metadata (Optional Consent — Camera / Media):** Receipt photos or uploaded bills captured for automated Optical Character Recognition (OCR) and merchant/amount parsing.
4. **Location Data (Optional Consent — Location):** Destination coordinates, route stop pins, approximate device/city location for map visualization (`OpenStreetMap`/`Nominatim` geocoding) and local discovery (`Discover`).
5. **Contacts & Companion Invites (Optional Consent — Contacts):** Email addresses or contact lookup queries entered when searching friends, inviting co-travelers, or requesting shared trip splits.
6. **Device, Session & Product Analytics Data (Essential Security + Optional Analytics):** IP address, device/OS version, HTTP session cookies, crash diagnostics, and anonymized telemetry (when product analytics consent is granted).
7. **Host / Vendor Business & Financial Records (Required for Hosts/Vendors):** Business registration name, trade license/KYC document references, GSTIN/tax registration details, service listings, booking/payout ledgers, encrypted UPI ID / bank account details (AES-256-GCM encrypted at rest with HMAC blind indexes), and Razorpay/Stripe settlement identifiers.

---

## 3. Legal Basis Under the DPDP Act, 2023

Under India's **Digital Personal Data Protection Act, 2023**:

- **Explicit, Informed Consent (Section 6):** Optional categories — **Location**, **Camera / Receipt OCR**, **Contacts Discovery**, **Marketing Communications**, and **Anonymized Analytics** — are **OFF by default** (no pre-ticked boxes) and are processed only after you grant granular, affirmative consent via the first-visit consent banner or `/settings/privacy`.
- **Certain Legitimate Uses (Section 7):** Essential authentication tokens, fraud/abuse prevention, 2FA verification, session security, and personal data voluntarily provided by you to create a trip split or booking.
- **Compliance with Indian Law & Tax Obligations:** Retention of verified booking invoices, GST records, payout ledgers, and audit trails required under the Companies Act, Income-tax Act, 1961, GST laws, RBI/payment intermediary rules, or lawful government requests.

---

## 4. Where Your Data Is Stored & Cross-Border Transfer Disclosure

Wakeru stores different operational domains across purpose-built cloud databases and infrastructure providers. Regions listed reflect target primary deployments (India `ap-south-1` Mumbai preferred where available; verify active cluster regions in each dashboard per `devops/databases/`):

| Data Category | Primary Store | Target Hosting Region | Cross-Border Transfer Flag | Safeguards |
| :--- | :--- | :--- | :--- | :--- |
| User profiles, trips, expenses, settlements, consent fallback | **MongoDB Atlas** (`MONGODB_URI`) | `ap-south-1` (Mumbai, India) *[Verify active Atlas cluster region]* | **No** if `ap-south-1`; **Yes (US/EU)** if cluster is outside India | TLS 1.2+ in transit, encryption at rest, AES-256-GCM field encryption for PII/UPI/bank numbers |
| Regional marketplace catalog, bookings, vendor payouts, `user_consent` (`control` schema) | **NeonDB PostgreSQL** (`AD_DATABASE_URL`, `CONTROL_DATABASE_URL`) | `aws-ap-south-1` / `aws-ap-southeast-1` *[Verify active Neon project region]* | **Flagged if Neon project is Singapore (`ap-southeast-1`) or US** | SSL/TLS (`sslmode=require`), isolated `control` and `public` schemas |
| Auth identities, OAuth federation, password reset tokens, FCM device tokens | **Firebase (Google Cloud)** (`wareku-9e073`) | Global / Multi-region Google Cloud (US / Global Identity Platform) | **Yes (Cross-border to Google Cloud / US infrastructure)** | Permitted unless restricted by DPDP Section 16 Central Govt blacklist; signed JWT/ID tokens, OAuth2 |
| Receipt media & business uploads | **Cloudinary** (`CLOUDINARY_*`) | Global CDN / Regional storage bucket | **Yes (CDN edge caching)** | Signed uploads, scoped media URLs |
| Ephemeral rate limits, job queues, ledger cache | **Redis** (`REDIS_URL`) | Co-located with backend API region | **Same region as Render service** | Short TTLs, AUTH-protected connection |

---

## 5. Third-Party Data Processors

We engage vetted third-party processors strictly for operating, securing, and delivering Wakeru services:

| Processor | Role | Data Shared |
| :--- | :--- | :--- |
| **Google Firebase (Auth & Cloud Messaging)** | Identity verification, OAuth login, reset/verification token generation, FCM push notifications | Email, UID, OAuth tokens, device push token |
| **NeonDB (Serverless PostgreSQL)** | Transactional marketplace ledgers, vendor services, `user_consent` audit log | User ID, booking/payout rows, consent categories & timestamps |
| **MongoDB Atlas** | Core user accounts, trips, expenses, settlements, privacy preferences | User profile, encrypted PII, shared trip ledger data |
| **Vercel** | Next.js web hosting, BFF API routing, edge static assets (`wakeru-web`) | HTTP requests, IP address, encrypted HttpOnly session cookies |
| **Render** | Node.js / Express backend API hosting (`wakeru`) | API requests, application logs (redacted of secrets/tokens) |
| **Google Cloud Vision API / Tesseract OCR** *(OCR Vendors)* | Receipt text extraction when you use **Scan Receipt** | Uploaded receipt images (only when Camera/OCR consent is enabled) |
| **Razorpay / Stripe** | Payment processing, escrow splits, and host payouts | Booking amounts, merchant/payout identifiers, payment references |
| **Brevo (SMTP / REST API)** | Transactional emails (verification, password reset, security alerts) | Recipient email, display name, one-time action link |
| **Cloudinary** | Image storage and optimization | Profile photos, receipt media, business cover images |

---

## 6. Data Retention Periods

We retain personal data only as long as necessary for the stated purpose or statutory compliance:

- **Active Account & Trip Data:** Retained while your account remains active so you can inspect historical trips and settlements.
- **Consent Audit Logs (`user_consent`):** Retained for the lifetime of the account plus **3 years** after withdrawal/deletion solely to evidence DPDP compliance.
- **Receipt OCR Images:** Stored while linked to an active expense record; deleted or unlinked upon expense removal or account erasure.
- **Host / Vendor Financial, GST & Tax Records:** **6 to 8 years** (or 8 financial years from the end of the relevant assessment year) as mandated under India's **GST Act**, **Income-tax Act, 1961**, and accounting regulations, even if a host closes their commercial profile earlier.
- **Account Deletion / Anonymization:** Upon a confirmed deletion request, personal identifiers (name, email, encrypted phone, UPI, bank details, Firebase Auth account, and active refresh tokens) are scrubbed or anonymized immediately; shared multi-member ledger totals may retain non-identifying anonymized accounting nodes so other trip members' settlement balances do not break.

---

## 7. Your Rights Under the DPDP Act, 2023

As a Data Principal in India, you have the right to:

1. **Right to Access Information:** Obtain a summary of personal data processed about you and download a portable JSON archive directly via **Request my data** on `/settings/privacy`.
2. **Right to Correction & Updating:** Update inaccurate or incomplete profile, currency, or banking details in Profile Settings.
3. **Right to Erasure:** Request permanent deletion of your account and personal identifiers via **Delete my account** on `/settings/privacy` (subject to mandatory 6–8 year financial/GST retention for hosts/vendors).
4. **Right to Withdraw Consent:** Toggle off any optional consent category (**Location**, **Camera**, **Contacts**, **Marketing**, **Analytics**) at any time on `/settings/privacy`. Withdrawal is as easy as giving consent and does not affect prior lawful processing.
5. **Right to Nominate:** Nominate another individual to exercise your rights in the event of death or incapacity by emailing `support@wakeru.net` (or `[GRIEVANCE_EMAIL]`).
6. **Right to Grievance Redressal:** Lodge a complaint with our Grievance Officer below. If your grievance is not resolved satisfactorily within the statutory timeline, you have the right to escalate a complaint to the **Data Protection Board of India** (`DPB`).

---

## 8. Grievance Officer

In accordance with the DPDP Act, 2023 and the Information Technology Rules, our designated Grievance Officer can be contacted at:

- **Name:** `[GRIEVANCE_OFFICER_NAME]`
- **Designation:** Grievance & Data Protection Officer, `[LEGAL_ENTITY_NAME]`
- **Email:** `support@wakeru.net` *(replace with dedicated `[GRIEVANCE_EMAIL]` before launch)*
- **Postal Address:** `[OFFICE_ADDRESS_INDIA]`
- **Response Timeline:** Acknowledgement within 24–48 hours and resolution within the statutory period (up to 30 days / DPDP prescribed timelines).

---

## 9. Manage Consent Preferences

You can review or update your consent choices, download your data archive, or delete your account at any time at **`/settings/privacy`**.
