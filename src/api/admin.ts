import { fetchClient } from './client';
import type { Business, BusinessMedia, PlatformFlags, RegionLaunchConfig, Vendor } from '../types/api';

function unwrap<T>(res: any): T {
  if (res && typeof res === 'object' && 'data' in res && res.data !== undefined) {
    return res.data as T;
  }
  return res as T;
}

export const adminApi = {
  // Businesses & KYC Moderation
  getBusinesses: (page = 1, status?: string): Promise<{ data: Business[]; pagination: any }> =>
    fetchClient<{ data: Business[]; pagination: any }>('/admin/businesses', {
      params: { page, ...(status && status !== 'ALL' ? { status } : {}) },
    }),

  getBusinessById: async (id: string): Promise<Business> => {
    const res = await fetchClient<any>(`/admin/businesses/${id}`);
    return unwrap<Business>(res);
  },

  verifyBusiness: (
    id: string,
    statusOrAction: string,
    reason?: string,
  ) => {
    const upper = String(statusOrAction).toUpperCase();
    const action: 'approve' | 'reject' =
      upper === 'APPROVE' || upper === 'APPROVED' || upper === 'VERIFIED'
        ? 'approve'
        : 'reject';

    return fetchClient(`/admin/businesses/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({
        action,
        ...(action === 'reject'
          ? {
              reason: reason?.trim() || 'Does not meet verification criteria',
              rejectionReason: reason?.trim() || 'Does not meet verification criteria',
            }
          : {}),
      }),
    });
  },

  reviewVerification: (
    verificationId: string,
    payload: {
      action: 'verify' | 'reject' | 'suspend';
      reason?: string;
      phoneVerified?: boolean;
      locationVerified?: boolean;
      documentsVerified?: boolean;
    },
  ) =>
    fetchClient(`/admin/verifications/${verificationId}/review`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Media Moderation
  getMediaQueue: (): Promise<{ data: BusinessMedia[] }> =>
    fetchClient<{ data: BusinessMedia[] }>('/admin/media'),

  reviewMedia: (id: string, status: string, reason?: string) => {
    const upper = String(status).toUpperCase();
    const action = upper === 'APPROVED' || upper === 'APPROVE' ? 'approve' : 'reject';
    return fetchClient(`/admin/media/${id}/review`, {
      method: 'POST',
      body: JSON.stringify({
        action,
        moderationStatus: upper === 'APPROVE' ? 'APPROVED' : upper === 'REJECT' ? 'REJECTED' : upper,
        ...(reason ? { reason } : {}),
      }),
    });
  },

  // Vendors
  getVendors: (page = 1): Promise<{ data: Vendor[]; pagination: any }> =>
    fetchClient<{ data: Vendor[]; pagination: any }>('/admin/vendors', {
      params: { page },
    }),

  suspendVendor: (id: string) =>
    fetchClient(`/admin/vendors/${id}/suspend`, {
      method: 'PATCH',
      body: JSON.stringify({ action: 'suspend' }),
    }),

  // Reviews & Reports
  getReviewReports: () => fetchClient<any>('/admin/reviews/reports'),

  dismissReviewReport: (reportId: string) =>
    fetchClient(`/admin/reviews/reports/${reportId}/dismiss`, { method: 'PATCH' }),

  deleteReview: (reviewId: string) =>
    fetchClient(`/admin/reviews/${reviewId}`, { method: 'DELETE' }),

  // Bookings & Reservations
  getBookingQueue: (page = 1) =>
    fetchClient<any>('/admin/booking-requests', { params: { page } }),

  getBookingById: (id: string) =>
    fetchClient<any>(`/admin/booking-requests/${id}`),

  getReservations: (page = 1) =>
    fetchClient<any>('/admin/reservations', { params: { page } }),

  getReservationById: (id: string) =>
    fetchClient<any>(`/admin/reservations/${id}`),

  // Advertising Campaigns
  getCampaigns: (page = 1) =>
    fetchClient<any>('/admin/campaigns', { params: { page } }),

  reviewCampaign: (id: string, status: string, reason?: string) => {
    const upper = String(status).toUpperCase();
    const action = upper === 'ACTIVE' || upper === 'APPROVE' || upper === 'APPROVED' ? 'approve' : 'reject';
    return fetchClient(`/admin/campaigns/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ action, ...(reason ? { reason } : {}) }),
    });
  },

  // Analytics, Insights & Runtime Flags
  getDemandInsights: (city?: string) =>
    fetchClient<any>('/admin/demand-insights', { params: city ? { city } : undefined }),

  getStats: () => fetchClient<any>('/admin/stats'),

  getAuditLogs: (page = 1) =>
    fetchClient<any>('/admin/local/audit-logs', { params: { page } }),

  getFlags: async (): Promise<PlatformFlags> => {
    const res = await fetchClient<any>('/admin/flags');
    return unwrap<PlatformFlags>(res);
  },

  updateFlags: async (payload: Partial<PlatformFlags>): Promise<PlatformFlags> => {
    const res = await fetchClient<any>('/admin/flags', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return unwrap<PlatformFlags>(res);
  },

  getRegions: async (): Promise<RegionLaunchConfig[]> => {
    const res = await fetchClient<any>('/admin/regions');
    return unwrap<RegionLaunchConfig[]>(res);
  },

  updateRegionFlags: async (
    regionCode: string,
    payload: Partial<Pick<RegionLaunchConfig, 'marketplaceEnabled' | 'checkoutEnabled' | 'isActive' | 'readOnlyMode'>>,
  ): Promise<RegionLaunchConfig> => {
    const res = await fetchClient<any>(`/admin/regions/${encodeURIComponent(regionCode)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return unwrap<RegionLaunchConfig>(res);
  },
};
