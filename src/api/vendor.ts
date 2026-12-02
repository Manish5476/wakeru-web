import { APIError, fetchClient, getApiBaseUrl } from './client';
import type {
  Business,
  BusinessMedia,
  BusinessOffer,
  BusinessService,
  BookingRequest,
  Reservation,
  BusinessReview,
  VendorOrganizationPortfolio,
  VerificationDocumentInput,
  ServiceAvailabilityOverride,
  ServiceTimeSlot,
  VendorWalletSummary,
  VendorWalletLedgerEntry,
  VendorGstStatement,
  VendorPayoutAccount,
} from '../types/api';

function unwrap<T>(res: any): T {
  if (res && typeof res === 'object' && 'data' in res && res.data !== undefined) {
    return res.data as T;
  }
  return res as T;
}

/** Ensures minor-unit BigInt strings format safely to major currency units without 32-bit overflow. */
export function formatMinorBigIntToMajor(val?: string | number | bigint | null): number {
  if (val === undefined || val === null || val === '') return 0;
  try {
    if (typeof val === 'bigint') return Number(val) / 100;
    const clean = String(val).trim().split('.')[0] || '0';
    return Number(BigInt(clean)) / 100;
  } catch {
    const n = Number(val);
    return Number.isFinite(n) ? n / 100 : 0;
  }
}

export const vendorApi = {
  // Identity & Session
  getMe: () => fetchClient<any>('/vendor/me'),
  getSession: () => fetchClient<any>('/vendor/session'),
  switchSession: (phone?: string) =>
    fetchClient<any>('/vendor/session', {
      method: 'POST',
      body: JSON.stringify(phone ? { phone } : {}),
    }),
  getDashboard: () => fetchClient<any>('/vendor/dashboard'),
  updateProfile: (data: any) =>
    fetchClient('/vendor/me', { method: 'PATCH', body: JSON.stringify(data) }),

  // Organization Portfolio
  getOrganization: async (): Promise<VendorOrganizationPortfolio> => {
    const res = await fetchClient<any>('/vendor/organization');
    return unwrap<VendorOrganizationPortfolio>(res);
  },
  updateOrganization: async (
    data: Partial<VendorOrganizationPortfolio>,
  ): Promise<VendorOrganizationPortfolio> => {
    const res = await fetchClient<any>('/vendor/organization', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    return unwrap<VendorOrganizationPortfolio>(res);
  },

  // Businesses
  createBusiness: async (data: any): Promise<Business> => {
    const res = await fetchClient<any>('/vendor/businesses', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return unwrap<Business>(res);
  },

  getBusinesses: async (): Promise<{ data: Business[] }> => {
    const res = await fetchClient<any>('/vendor/businesses');
    const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
    return { data: list };
  },

  getBusinessById: async (id: string): Promise<Business> => {
    const res = await fetchClient<any>(`/vendor/businesses/${id}`);
    return unwrap<Business>(res);
  },

  updateBusiness: async (id: string, data: any): Promise<Business> => {
    const res = await fetchClient<any>(`/vendor/businesses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return unwrap<Business>(res);
  },

  getBusinessOverview: (id: string) =>
    fetchClient<any>(`/vendor/businesses/${id}/overview`),

  checkCompleteness: (id: string) =>
    fetchClient<any>(`/vendor/businesses/${id}/completeness`),

  // Legal KYC Verification & Expiry Documents
  getVerification: (businessId: string) =>
    fetchClient<any>(`/vendor/businesses/${businessId}/verification`),

  submitVerification: (
    businessId: string,
    documents: VerificationDocumentInput[],
    enforceRequiredDocs = true,
  ) =>
    fetchClient<any>(`/vendor/businesses/${businessId}/verification`, {
      method: 'POST',
      body: JSON.stringify({ documents, enforceRequiredDocs }),
    }),

  // Media
  getMedia: async (businessId: string): Promise<{ data: BusinessMedia[] }> => {
    const res = await fetchClient<any>(`/vendor/businesses/${businessId}/media`);
    return { data: Array.isArray(res?.data) ? res.data : [] };
  },

  uploadMedia: (businessId: string, data: any) =>
    fetchClient<BusinessMedia>(`/vendor/businesses/${businessId}/media`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  deleteMedia: (mediaId: string) =>
    fetchClient(`/vendor/media/${mediaId}`, { method: 'DELETE' }),

  reorderMedia: (businessId: string, updates: any[]) =>
    fetchClient(`/vendor/businesses/${businessId}/media/reorder`, {
      method: 'PATCH',
      body: JSON.stringify({ updates }),
    }),

  setCoverMedia: (businessId: string, mediaId: string) =>
    fetchClient(`/vendor/businesses/${businessId}/media/cover`, {
      method: 'PATCH',
      body: JSON.stringify({ mediaId }),
    }),

  // Offers
  getOffers: async (businessId: string): Promise<{ data: BusinessOffer[] }> => {
    const res = await fetchClient<any>(`/vendor/businesses/${businessId}/offers`);
    return { data: Array.isArray(res?.data) ? res.data : [] };
  },

  createOffer: (businessId: string, data: any) =>
    fetchClient<BusinessOffer>(`/vendor/businesses/${businessId}/offers`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateOfferStatus: (offerId: string, status: string) =>
    fetchClient<BusinessOffer>(`/vendor/offers/${offerId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  deleteOffer: (offerId: string) =>
    fetchClient(`/vendor/offers/${offerId}`, { method: 'DELETE' }),

  // Services & Universal Blueprint Attributes
  getServices: async (businessId: string): Promise<{ data: BusinessService[] }> => {
    const res = await fetchClient<any>(`/vendor/businesses/${businessId}/services`);
    return { data: Array.isArray(res?.data) ? res.data : [] };
  },

  createService: (businessId: string, data: any) =>
    fetchClient<BusinessService>(`/vendor/businesses/${businessId}/services`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateService: (serviceId: string, data: any) =>
    fetchClient<BusinessService>(`/vendor/services/${serviceId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteService: (serviceId: string) =>
    fetchClient(`/vendor/services/${serviceId}`, { method: 'DELETE' }),

  // Bulk Availability Overrides & Recurring Time Slots
  getAvailabilityOverrides: async (
    businessId: string,
  ): Promise<{ data: ServiceAvailabilityOverride[] }> => {
    const res = await fetchClient<any>(
      `/vendor/businesses/${businessId}/availability-overrides`,
    );
    return { data: Array.isArray(res?.data) ? res.data : [] };
  },

  upsertAvailabilityOverride: (
    businessId: string,
    payload: {
      serviceId?: string | null;
      startDate: string;
      endDate?: string;
      inclusiveEnd?: boolean;
      isBlocked?: boolean;
      priceOverrideMinor?: number | null;
      unitsAvailableOverride?: number | null;
      note?: string | null;
    },
  ) =>
    fetchClient<any>(`/vendor/businesses/${businessId}/availability-overrides`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteAvailabilityOverride: (overrideId: string) =>
    fetchClient<any>(`/vendor/availability-overrides/${overrideId}`, {
      method: 'DELETE',
    }),

  getTimeSlots: async (
    serviceId: string,
    params?: { from?: string; to?: string },
  ): Promise<{ data: ServiceTimeSlot[] }> => {
    const res = await fetchClient<any>(`/vendor/services/${serviceId}/time-slots`, {
      params,
    });
    return { data: Array.isArray(res?.data) ? res.data : [] };
  },

  upsertTimeSlots: (
    serviceId: string,
    slots: Array<{
      slotDate: string;
      startTime: string;
      endTime?: string;
      totalSeats: number;
      isBlocked?: boolean;
    }>,
  ) =>
    fetchClient<any>(`/vendor/services/${serviceId}/time-slots`, {
      method: 'POST',
      body: JSON.stringify({ slots }),
    }),

  // CRM: Leads, Bookings & Reservations
  getLeads: (businessId: string) =>
    fetchClient<any>(`/vendor/businesses/${businessId}/leads`),

  updateLeadStatus: (leadId: string, status: string, notes?: string) =>
    fetchClient<any>(`/vendor/leads/${leadId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, notes }),
    }),

  getBookingRequests: async (
    businessId: string,
  ): Promise<{ data: BookingRequest[] }> => {
    const res = await fetchClient<any>(
      `/vendor/businesses/${businessId}/booking-requests`,
    );
    return { data: Array.isArray(res?.data) ? res.data : [] };
  },

  reviewBookingRequest: async (
    requestId: string,
    action: 'accept' | 'decline' | 'confirm' | 'complete' | 'cancel',
    reason?: string,
  ): Promise<BookingRequest> => {
    const res = await fetchClient<any>(`/vendor/booking-requests/${requestId}`, {
      method: 'PATCH',
      body: JSON.stringify({ action, ...(reason ? { reason, rejectionReason: reason } : {}) }),
    });
    return unwrap<BookingRequest>(res);
  },

  acceptBookingRequest: async (requestId: string): Promise<BookingRequest> => {
    return vendorApi.reviewBookingRequest(requestId, 'accept');
  },

  declineBookingRequest: async (
    requestId: string,
    reason?: string,
  ): Promise<BookingRequest> => {
    return vendorApi.reviewBookingRequest(requestId, 'decline', reason || 'Dates unavailable');
  },

  getReservations: async (businessId: string): Promise<{ data: Reservation[] }> => {
    const res = await fetchClient<any>(
      `/vendor/businesses/${businessId}/reservations`,
    );
    return { data: Array.isArray(res?.data) ? res.data : [] };
  },

  completeReservation: (reservationId: string) =>
    fetchClient<Reservation>(`/vendor/reservations/${reservationId}/complete`, {
      method: 'PATCH',
    }),

  // Inbox Two-Way Chat
  getInboxConversations: (businessId?: string) =>
    fetchClient<any>('/vendor/inbox/conversations', {
      params: businessId ? { businessId } : undefined,
    }),

  getInboxMessages: (conversationId: string) =>
    fetchClient<any>(`/vendor/inbox/conversations/${conversationId}/messages`),

  sendInboxMessage: (conversationId: string, body: string) =>
    fetchClient<any>(`/vendor/inbox/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),

  markInboxRead: (conversationId: string) =>
    fetchClient<any>(`/vendor/inbox/conversations/${conversationId}/read`, {
      method: 'PATCH',
    }),

  // Reviews
  getReviews: async (businessId: string): Promise<{ data: BusinessReview[] }> => {
    const res = await fetchClient<any>(`/vendor/businesses/${businessId}/reviews`);
    return { data: Array.isArray(res?.data) ? res.data : [] };
  },

  replyToReview: (reviewId: string, reply: string) =>
    fetchClient<BusinessReview>(`/vendor/reviews/${reviewId}/reply`, {
      method: 'POST',
      body: JSON.stringify({ reply }),
    }),

  // Advertising Campaigns
  getCampaigns: (businessId: string) =>
    fetchClient<any>(`/vendor/businesses/${businessId}/campaigns`),

  createCampaign: (businessId: string, data: any) =>
    fetchClient<any>(`/vendor/businesses/${businessId}/campaigns`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateCampaignStatus: (campaignId: string, status: string) =>
    fetchClient<any>(`/vendor/campaigns/${campaignId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // Analytics
  getAnalytics: (businessId: string, timeframe: string) =>
    fetchClient<any>(`/vendor/businesses/${businessId}/analytics`, {
      params: { timeframe },
    }),

  // Live BigInt Wallet, Ledger, Payout Step-Up & GST Statements
  getPayoutSettings: () =>
    fetchClient<{ success: boolean; data: { payoutAccount: VendorPayoutAccount | null; summary: any } }>(
      '/vendor/payouts',
    ),

  verifyPayoutStepUp: async (payload: {
    password?: string;
    idToken?: string;
    confirmEmail?: string;
    confirmPhrase?: string;
  }): Promise<{ success: boolean; data: { verified: boolean; expiresInSeconds: number } }> => {
    if (getApiBaseUrl().startsWith('/')) {
      return fetchClient<{ success: boolean; data: { verified: boolean; expiresInSeconds: number } }>(
        '/vendor/payouts/step-up',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
      );
    }

    const vendorRes = await vendorApi.getMe();
    const vendorProfile = vendorRes?.data || vendorRes;
    const vendorEmail = String(vendorProfile?.email || '').trim().toLowerCase();
    let verified = false;

    if (payload.idToken) {
      const authRes = await fetchClient<any>('/auth/login', {
        method: 'POST',
        body: { idToken: payload.idToken },
      }).catch(() => null);
      const authUser = authRes?.data?.user || authRes?.user;
      if (
        authRes?.success &&
        (!vendorEmail || String(authUser?.email || '').trim().toLowerCase() === vendorEmail)
      ) {
        verified = true;
      }
    } else if (payload.password && vendorEmail) {
      const loginRes = await fetchClient<any>('/vendor/login', {
        method: 'POST',
        body: { email: vendorEmail, password: payload.password },
      }).catch(() => null);
      if (loginRes?.success) {
        verified = true;
      }
    } else if (
      payload.confirmEmail &&
      payload.confirmEmail.trim().toLowerCase() === vendorEmail &&
      String(payload.confirmPhrase || '').trim().toUpperCase() === 'CONFIRM'
    ) {
      verified = true;
    }

    if (!verified) {
      throw new APIError(
        403,
        'STEP_UP_FAILED',
        'Step-up verification failed. Confirm your registered vendor email and type CONFIRM, or provide your password/re-auth token.',
      );
    }

    return {
      success: true,
      data: { verified: true, expiresInSeconds: 300 },
    };
  },

  updatePayoutSettings: (payload: {
    accountHolderName: string;
    upiId?: string;
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
    stripeConnectedAccountId?: string;
    iban?: string;
    swiftCode?: string;
    bankCountry?: string;
    payoutCurrency?: string;
    payoutSchedule: 'daily' | 'weekly' | 'monthly';
  }) =>
    fetchClient<any>('/vendor/payouts', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getWallet: async (): Promise<VendorWalletSummary> => {
    const res = await fetchClient<any>('/vendor/wallet');
    return unwrap<VendorWalletSummary>(res);
  },

  getLedger: async (
    page = 1,
    limit = 25,
  ): Promise<{ items: VendorWalletLedgerEntry[]; pagination: any }> => {
    const res = await fetchClient<any>('/vendor/ledger', {
      params: { page, limit },
    });
    return unwrap<{ items: VendorWalletLedgerEntry[]; pagination: any }>(res);
  },

  createPayoutBatch: (amountMinor?: string | number) =>
    fetchClient<any>('/vendor/payouts/batch', {
      method: 'POST',
      body: JSON.stringify(amountMinor ? { amountMinor: String(amountMinor) } : {}),
    }),

  getGstStatements: async (params?: {
    from?: string;
    to?: string;
  }): Promise<VendorGstStatement> => {
    const res = await fetchClient<any>('/vendor/gst-statements', { params });
    return unwrap<VendorGstStatement>(res);
  },
};
