import { fetchClient } from './client';
import type {
  Business,
  BusinessOffer,
  BusinessService,
  BookingRequest,
  Reservation,
  BusinessReview,
  VendorOrganizationPortfolio,
  ServiceTimeSlot,
} from '../types/api';

const SAVED_VENUES_KEY = 'wakeru_saved_venues';

function unwrap<T>(res: any): T {
  if (res && typeof res === 'object' && 'data' in res && res.data !== undefined) {
    return res.data as T;
  }
  return res as T;
}

export const discoveryApi = {
  // Discovery
  getNearbyBusinesses: (lat: number, lng: number, radius?: number): Promise<{ data: Business[] }> =>
    fetchClient<{ data: Business[] }>('/discover/businesses/nearby', {
      params: { lat, lng, radius },
    }),

  getDestinationBusinesses: (
    city: string,
    country: string,
    category?: string,
  ): Promise<{ data: Business[] }> =>
    fetchClient<{ data: Business[] }>('/discover/businesses/destination', {
      params: { city, country, category },
    }),

  compareBusinesses: (ids: string): Promise<{ data: Business[] }> =>
    fetchClient<{ data: Business[] }>('/discover/businesses/compare', {
      params: { ids },
    }),

  getBusinessDetail: async (id: string): Promise<Business> => {
    const res = await fetchClient<any>(`/discover/businesses/${id}`);
    return unwrap<Business>(res);
  },

  getOrganizationPortfolio: async (slug: string): Promise<VendorOrganizationPortfolio> => {
    const res = await fetchClient<any>(`/discover/org/${encodeURIComponent(slug)}`);
    return unwrap<VendorOrganizationPortfolio>(res);
  },

  // Services, Time Slots & Inventory Holds
  getBusinessServices: (id: string): Promise<{ data: BusinessService[] }> =>
    fetchClient<{ data: BusinessService[] }>(`/discover/businesses/${id}/services`),

  getServiceTimeSlots: async (
    serviceId: string,
    params?: { from?: string; to?: string },
  ): Promise<{ data: ServiceTimeSlot[] }> => {
    const res = await fetchClient<any>(`/discover/services/${serviceId}/time-slots`, { params });
    return { data: Array.isArray(res?.data) ? res.data : [] };
  },

  createServiceHold: (serviceId: string, payload: any, idempotencyKey?: string) =>
    fetchClient<any>(`/discover/services/${serviceId}/holds`, {
      method: 'POST',
      body: JSON.stringify(payload),
      idempotencyKey,
    }),

  releaseServiceHold: (holdId: string) =>
    fetchClient<any>(`/discover/holds/${holdId}`, { method: 'DELETE' }),

  checkoutBooking: (
    bookingRequestId: string,
    payload: { paymentMode: 'ONLINE_ESCROW' | 'PAY_AT_HOST'; idempotencyKey?: string },
  ) =>
    fetchClient<any>(`/discover/bookings/${bookingRequestId}/checkout`, {
      method: 'POST',
      body: JSON.stringify(payload),
      idempotencyKey: payload.idempotencyKey,
    }),

  getBusinessOffers: (id: string) =>
    fetchClient<{ data: BusinessOffer[] }>(`/discover/businesses/${id}/offers`),

  recordInteraction: (id: string, type: 'view' | 'click' | 'save' | 'share') =>
    fetchClient(`/discover/businesses/${id}/interactions`, {
      method: 'POST',
      body: JSON.stringify({ type }),
    }),

  reportBusiness: (id: string, reason: string) =>
    fetchClient(`/discover/businesses/${id}/report`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  // Bookings
  createBookingRequest: async (
    businessId: string,
    payload: any,
    idempotencyKey: string,
  ): Promise<BookingRequest> => {
    const res = await fetchClient<any>(
      `/discover/businesses/${businessId}/booking-requests`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
        idempotencyKey,
      },
    );
    return unwrap<BookingRequest>(res);
  },

  getTravelerBookings: (): Promise<{ data: BookingRequest[] }> =>
    fetchClient<{ data: BookingRequest[] }>('/discover/traveler/bookings'),

  cancelBookingRequest: (requestId: string, reason?: string) =>
    fetchClient<any>(`/discover/booking-requests/${requestId}/cancel`, {
      method: 'POST',
      body: JSON.stringify(reason ? { reason } : {}),
    }),

  getBookingDetail: async (id: string): Promise<BookingRequest> => {
    const res = await fetchClient<any>(`/discover/traveler/bookings/${id}`);
    return unwrap<BookingRequest>(res);
  },

  getReservationDetail: async (id: string): Promise<Reservation> => {
    const res = await fetchClient<any>(`/discover/traveler/reservations/${id}`);
    return unwrap<Reservation>(res);
  },

  getTravelerReservationDetail: (id: string) =>
    fetchClient<any>(`/discover/traveler/reservations/${id}`),

  // Local Saved Bookmark IDs (data fetched live from compareBusinesses)
  getSavedVenueIds: (): string[] => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(SAVED_VENUES_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  },

  toggleSaveVenue: (venueId: string): boolean => {
    if (typeof window === 'undefined') return false;
    const current = discoveryApi.getSavedVenueIds();
    const isSaved = !current.includes(venueId);
    const updated = isSaved ? [venueId, ...current] : current.filter(id => id !== venueId);
    localStorage.setItem(SAVED_VENUES_KEY, JSON.stringify(updated));
    return isSaved;
  },

  // Reviews
  getBusinessReviews: (id: string): Promise<{ data: BusinessReview[] }> =>
    fetchClient<{ data: BusinessReview[] }>(`/discover/businesses/${id}/reviews`),

  getBusinessReviewsSummary: (id: string) =>
    fetchClient(`/discover/businesses/${id}/reviews/summary`),

  createReview: async (
    businessId: string,
    payload: any,
    idempotencyKey: string,
  ): Promise<BusinessReview> => {
    const res = await fetchClient<any>(`/discover/businesses/${businessId}/reviews`, {
      method: 'POST',
      body: JSON.stringify(payload),
      idempotencyKey,
    });
    return unwrap<BusinessReview>(res);
  },

  reportReview: (reviewId: string, reason: string) =>
    fetchClient(`/discover/reviews/${reviewId}/report`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  // Advertising
  recordAdEvent: (campaignId: string, type: 'impression' | 'click') =>
    fetchClient('/discover/events', {
      method: 'POST',
      body: JSON.stringify({ campaignId, type }),
    }),

  getEligibleCampaigns: (category: string, city: string) =>
    fetchClient<any>('/discover/campaigns/eligible', {
      params: { category, city },
    }),
};
