export type BusinessCategory =
  | 'STAY'
  | 'DINING'
  | 'TRANSPORT'
  | 'RENTAL'
  | 'ACTIVITY'
  | 'hotel'
  | 'resort'
  | 'homestay'
  | 'hostel'
  | 'restaurant'
  | 'cafe'
  | 'bakery'
  | 'cab'
  | 'taxi'
  | 'bike_rental'
  | 'car_rental'
  | 'tour_guide'
  | 'tour_operator'
  | 'activity_provider'
  | 'shop'
  | 'travel_agent'
  | 'photographer'
  | (string & {});
export type VerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'REVOKED';

export interface Business {
  id: string;
  vendorId: string;
  businessName: string;
  category: BusinessCategory;
  description?: string;
  location?: any; 
  address: string;
  city: string;
  country: string;
  latitude?: number;
  longitude?: number;
  phone?: string;
  whatsapp?: string;
  googleMapsUrl?: string;
  status: 'active' | 'suspended' | 'closed' | 'draft';
  verificationStatus: VerificationStatus;
  kycState?:
    | 'DRAFT'
    | 'KYC_SUBMITTED'
    | 'UNDER_REVIEW'
    | 'APPROVED_LIVE'
    | 'REJECTED'
    | 'SUSPENDED_DOCS_EXPIRED'
    | string;
  organizationId?: string | null;
  blueprintId?: string | null;
  createdAt: string;
  updatedAt: string;
  rating?: number;
  reviewCount?: number;
  media?: BusinessMedia[];
  offers?: BusinessOffer[];
  services?: BusinessService[];
  reviews?: BusinessReview[];
}

export interface BusinessMedia {
  id: string;
  businessId: string;
  url: string;
  provider: string;
  mediaType: 'image' | 'video' | 'logo' | 'cover';
  altText?: string;
  isCover?: boolean;
  sortOrder: number;
  moderationStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'HIDDEN';
  createdAt: string;
}

export interface BusinessOffer {
  id: string;
  businessId: string;
  title: string;
  description?: string;
  discountType: string;
  discountValue?: number;
  status: 'active' | 'inactive' | 'expired';
  startAt?: string;
  endAt?: string;
}

export interface BusinessService {
  id: string;
  businessId: string;
  name?: string;
  serviceName?: string;
  serviceType?: string;
  description?: string;
  priceMinor?: number;
  basePriceMinor?: number;
  currency?: string;
  priceUnit?: string;
  isAvailable?: boolean;
  maxCapacity?: number;
  imageUrl?: string;
  imageUrls?: string[];
  facilities?: string[];
  attributes?: Record<string, any>;
}

export interface MasterCategory {
  id: string;
  slug: string;
  name: string;
  description?: string;
  icon?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface MasterItem {
  id: string;
  categoryId?: string;
  code: string;
  name: string;
  description?: string;
  icon?: string;
  sortOrder?: number;
  isActive?: boolean;
  metadata?: Record<string, any>;
}

export interface BusinessReview {
  id: string;
  businessId: string;
  travelerHash: string;
  rating: number;
  comment?: string;
  provenance: string;
  createdAt: string;
  vendorReply?: string;
}

export interface BookingRequest {
  id: string;
  bookingReference: string;
  businessId: string;
  travelerHash: string;
  status:
    | 'REQUESTED'
    | 'ACCEPTED'
    | 'DECLINED'
    | 'CANCELLED'
    | 'EXPIRED'
    | 'pending'
    | 'accepted'
    | 'confirmed'
    | 'declined'
    | 'cancelled'
    | 'completed';
  priceSnapshotMinor: number;
  currency: string;
  serviceId?: string;
  bookingDate: string;
  createdAt: string;
  businessName?: string;
  serviceName?: string;
  rejectionReason?: string;
  reason?: string;
  guestCount?: number;
  unitsCount?: number;
  paymentMode?: 'ONLINE_ESCROW' | 'PAY_AT_HOST' | string;
  fulfillmentMode?: 'VAULT_UNLOCK' | 'OTP_START_END' | 'QR_CHECKIN' | 'DELIVERY_PROOF' | string;
  fulfillmentPayload?: FulfillmentPayload | null;
  customInputs?: Record<string, any> | null;
  tripId?: string | null;
}

export interface DigitalKey {
  code: string;
  pin?: string;
  doorName?: string;
  validUntil?: string;
  wifiSsid?: string;
  wifiPassword?: string;
  bluetoothBeaconId?: string;
}

export interface Reservation {
  id: string;
  bookingRequestId: string;
  bookingReference?: string;
  businessId?: string;
  businessName?: string;
  businessAddress?: string;
  businessCity?: string;
  businessCountry?: string;
  latitude?: number;
  longitude?: number;
  googleMapsUrl?: string;
  phone?: string;
  serviceName?: string;
  priceMinor?: number;
  currency?: string;
  status: 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';
  vendorConfirmedAt: string;
  bookingDate?: string;
  digitalKey?: DigitalKey;
  cancellationReason?: string;
}

export interface Vendor {
  id: string;
  email: string;
  name: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'active' | 'suspended';
}

export interface BlueprintFieldDef {
  key: string;
  label: string;
  type: 'string' | 'number' | 'boolean' | 'enum' | 'date';
  required?: boolean;
  options?: string[];
  min?: number;
  max?: number;
  unit?: string;
}

export interface BlueprintFormSchema {
  fields: BlueprintFieldDef[];
}

export interface ServiceBlueprint {
  id: string;
  masterItemId: string;
  masterItemSlug: string;
  schedulingMode:
    | 'DATE_RANGE'
    | 'TIME_SLOT'
    | 'ROUTE_DISPATCH'
    | 'QUANTITY_ORDER'
    | 'QUOTE_MILESTONE';
  pricingModel: string;
  fulfillmentMode: 'QR_CHECKIN' | 'OTP_START_END' | 'VAULT_UNLOCK' | 'DELIVERY_PROOF';
  bookingFlowMode: string;
  requiredKycDocs: string[];
  vendorFormSchema: BlueprintFormSchema;
  travelerFormSchema: BlueprintFormSchema;
  cancellationDefault: string;
  version: number;
  isActive: boolean;
}

export interface VendorOrganizationPortfolio {
  id: string;
  regionCode: string;
  slug: string;
  displayName: string;
  legalName?: string | null;
  legalStatus: string;
  logoUrl?: string | null;
  bio?: string | null;
  aggregateRating: number;
  totalVerifiedReviews: number;
  yearsActive: number;
  businessesCount?: number;
  businesses?: Business[];
}

export interface VerificationDocumentInput {
  documentType: string;
  documentUrl: string;
  issuedAt?: string;
  expiresAt: string;
}

export interface ServiceAvailabilityOverride {
  id: string;
  businessId: string;
  serviceId?: string | null;
  startDate: string;
  endDate: string;
  isBlocked: boolean;
  priceOverrideMinor?: number | null;
  unitsAvailableOverride?: number | null;
  note?: string | null;
  service?: {
    id: string;
    serviceName: string;
    serviceType?: string;
  } | null;
}

export interface ServiceTimeSlot {
  id: string;
  regionCode: string;
  serviceId: string;
  slotDate: string;
  startTime: string;
  endTime?: string | null;
  totalSeats: number;
  heldSeats: number;
  bookedSeats: number;
  availableSeats: number;
  isBlocked: boolean;
}

export interface FulfillmentPayload {
  mode: 'VAULT_UNLOCK' | 'OTP_START_END' | 'QR_CHECKIN' | 'DELIVERY_PROOF';
  vaultPin?: string;
  wifiSsid?: string | null;
  wifiPassword?: string | null;
  exactAddress?: string | null;
  checkInInstructions?: string;
  vehiclePlate?: string | null;
  vehicleModel?: string | null;
  driverName?: string | null;
  driverPhone?: string | null;
  qrReference?: string;
  meetingPoint?: string | null;
  checkInWindow?: string;
  reference?: string;
  instructions?: string;
  // Intentionally never populated in vendor-facing DTOs:
  rideStartOtp?: never;
}

export interface VendorPayoutAccount {
  id: string;
  vendorAccountId: string;
  accountHolderName?: string | null;
  upiId?: string | null;
  bankName?: string | null;
  accountNumberLast4?: string | null;
  ifscCode?: string | null;
  razorpayLinkedAccountId?: string | null;
  stripeConnectedAccountId?: string | null;
  payoutsEnabled?: boolean;
  iban?: string | null;
  swiftCode?: string | null;
  bankCountry?: string | null;
  payoutCurrency?: string;
  kycStatus?: string;
  walletBalanceMinor?: string;
  pendingEscrowMinor?: string;
  payoutSchedule: 'daily' | 'weekly' | 'monthly' | string;
  isVerified: boolean;
}

export interface VendorWalletSummary {
  vendorAccountId: string;
  currency: string;
  walletBalanceMinor: string;
  pendingEscrowMinor: string;
  razorpayLinkedAccountId?: string | null;
  kycStatus?: string;
  isVerified: boolean;
  recentPayoutBatches: Array<{
    id: string;
    totalAmountMinor: string;
    currency: string;
    status: string;
    processedAt?: string | null;
    createdAt: string;
  }>;
}

export interface VendorWalletLedgerEntry {
  id: string;
  entryType: string;
  bucket: string;
  amountMinor: string;
  balanceAfterMinor: string;
  currency: string;
  bookingCurrency?: string | null;
  settlementCurrency?: string | null;
  fxRate?: number | null;
  fxQuoteId?: string | null;
  bookingPaymentId?: string | null;
  reservationId?: string | null;
  metadata?: Record<string, any> | null;
  createdAt: string;
}

export interface VendorGstStatement {
  vendorAccountId: string;
  currency: string;
  totals: {
    bookingsCount: number;
    grossVolumeMinor: string;
    platformFeeTotalMinor: string;
    taxTotalMinor: string;
    hostNetTotalMinor: string;
  };
  sacSummary: Array<{
    sacHsnCode: string;
    count: number;
    grossMinor: string;
    platformFeeMinor: string;
    taxMinor: string;
    hostNetMinor: string;
  }>;
  lineItems: Array<{
    bookingPaymentId: string;
    bookingReference?: string | null;
    businessId: string;
    businessName?: string | null;
    sacHsnCode: string;
    paymentMode: string;
    currency: string;
    grossAmountMinor: string;
    platformFeeMinor: string;
    taxMinor: string;
    hostReceivesMinor: string;
    capturedAt: string;
  }>;
}

export interface RegionLaunchConfig {
  regionCode: string;
  countryCodes: string[];
  displayName: string;
  defaultCurrency: string;
  dbShardUrlEnvKey: string;
  isActive: boolean;
  readOnlyMode: boolean;
  marketplaceEnabled: boolean;
  checkoutEnabled: boolean;
  updatedAt?: string;
}

export interface PlatformFlags {
  adsEnabled: boolean;
  marketplaceEnabled: boolean;
  regions?: Record<
    string,
    {
      isActive: boolean;
      readOnlyMode: boolean;
      marketplaceEnabled: boolean;
      checkoutEnabled: boolean;
      defaultCurrency: string;
    }
  >;
  updatedAt?: string;
}
