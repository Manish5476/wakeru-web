import apiClient, { fetchClient } from './client';
import {
  PlatformFlagsSchema,
  RegionLaunchConfigSchema,
  validateContract,
} from './schemas';
import type {
  AuditLog,
  BookingRequest,
  Business,
  BusinessMedia,
  Campaign,
  DemandInsight,
  PlatformFlags,
  RegionLaunchConfig,
  Reservation,
  VendorProfile,
} from '@/types/local.types';

function unwrap<T>(res: { data?: T } | T): T {
  if (res && typeof res === 'object' && 'data' in res && res.data !== undefined) {
    return res.data;
  }
  return res as T;
}

export interface AdminPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const localAdminApi = {
  getBusinesses: (page = 1, status?: string) =>
    apiClient.get<{
      success: boolean;
      data: Business[];
      pagination?: AdminPagination;
    }>('/admin/businesses', {
      params: { page, ...(status && status !== 'ALL' ? { status } : {}) },
    }),

  getBusinessById: (id: string) =>
    apiClient.get<{ success: boolean; data: Business }>(
      `/admin/businesses/${id}`,
    ),

  verifyBusiness: (
    id: string,
    verificationStatus: 'VERIFIED' | 'REJECTED' | 'REVOKED' | string,
    rejectionReason?: string,
  ) => {
    const upper = String(verificationStatus).toUpperCase();
    const isApproved =
      upper === 'VERIFIED' || upper === 'APPROVE' || upper === 'APPROVED';
    const normalizedStatus: 'VERIFIED' | 'REJECTED' | 'REVOKED' = isApproved
      ? 'VERIFIED'
      : upper === 'REVOKED'
        ? 'REVOKED'
        : 'REJECTED';

    return apiClient.patch<{ success: boolean; data: Business }>(
      `/admin/businesses/${id}/verify`,
      {
        verificationStatus: normalizedStatus,
        status: isApproved ? 'approved' : 'rejected',
        action: isApproved ? 'approve' : 'reject',
        rejectionReason:
          rejectionReason ||
          (!isApproved
            ? 'Listing details do not meet marketplace verification requirements.'
            : undefined),
      },
    );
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
    fetchClient<Record<string, unknown>>(
      `/admin/verifications/${verificationId}/review`,
      {
        method: 'POST',
        body: payload,
      },
    ),

  getMediaQueue: () =>
    apiClient.get<{ success: boolean; data: BusinessMedia[] }>('/admin/media'),

  reviewMedia: (
    id: string,
    moderationStatus: 'APPROVED' | 'REJECTED' | 'HIDDEN' | string,
    reason?: string,
  ) => {
    const upper = String(moderationStatus).toUpperCase();
    const action =
      upper === 'APPROVED' || upper === 'APPROVE'
        ? 'approve'
        : upper === 'HIDDEN'
          ? 'hide'
          : 'reject';
    const normalized =
      upper === 'APPROVE'
        ? 'APPROVED'
        : upper === 'REJECT'
          ? 'REJECTED'
          : upper;

    return apiClient.post<{ success: boolean }>(`/admin/media/${id}/review`, {
      action,
      moderationStatus: normalized,
      status: normalized,
      reason:
        reason ||
        (action !== 'approve'
          ? 'Media violates content guidelines.'
          : undefined),
    });
  },

  getReviewReports: (status = 'pending') =>
    apiClient.get<{ success: boolean; data: Array<Record<string, unknown>> }>(
      '/admin/reviews/reports',
      status && status !== 'ALL' ? { params: { status: status.toLowerCase() } } : undefined,
    ),

  dismissReviewReport: (reportId: string) =>
    apiClient.patch<{ success: boolean }>(
      `/admin/reviews/reports/${reportId}/dismiss`,
    ),

  deleteReview: (reviewId: string) =>
    apiClient.delete<{ success: boolean }>(`/admin/reviews/${reviewId}`),

  getVendors: (page = 1) =>
    apiClient.get<{
      success: boolean;
      data: VendorProfile[];
      pagination?: AdminPagination;
    }>('/admin/vendors', {
      params: { page },
    }),

  suspendVendor: (id: string) =>
    apiClient.patch<{ success: boolean }>(`/admin/vendors/${id}/suspend`, {
      action: 'suspend',
    }),

  getBookingQueue: (page = 1, limit = 100) =>
    apiClient.get<{
      success: boolean;
      data: BookingRequest[];
      pagination?: AdminPagination;
    }>(
      '/admin/booking-requests',
      { params: { page, limit } },
    ),

  getBookingById: (id: string) =>
    apiClient.get<{ success: boolean; data: BookingRequest }>(
      `/admin/booking-requests/${id}`,
    ),

  getReservations: (page = 1) =>
    apiClient.get<{ success: boolean; data: Reservation[] }>(
      '/admin/reservations',
      { params: { page } },
    ),

  getReservationById: (id: string) =>
    apiClient.get<{ success: boolean; data: Reservation }>(
      `/admin/reservations/${id}`,
    ),

  getCampaigns: (page = 1) =>
    apiClient.get<{ success: boolean; data: Campaign[] }>(
      '/admin/campaigns',
      { params: { page } },
    ),

  reviewCampaign: (
    id: string,
    status: 'active' | 'rejected' | string,
    reason?: string,
  ) => {
    const upper = String(status).toUpperCase();
    const action =
      upper === 'ACTIVE' || upper === 'APPROVE' || upper === 'APPROVED'
        ? 'approve'
        : 'reject';
    return apiClient.post<{ success: boolean }>(
      `/admin/campaigns/${id}/review`,
      {
        action,
        status: action === 'approve' ? 'active' : 'rejected',
        reason:
          reason ||
          (action !== 'approve'
            ? 'Campaign violates advertising guidelines.'
            : undefined),
      },
    );
  },

  getAuditLogs: (page = 1) =>
    apiClient.get<{
      success: boolean;
      data: AuditLog[];
      pagination?: AdminPagination;
    }>('/admin/local/audit-logs', {
      params: { page },
    }),

  getDemandInsights: (city?: string) =>
    apiClient.get<{ success: boolean; data: DemandInsight[] }>(
      '/admin/demand-insights',
      { params: city ? { city } : undefined },
    ),

  getStats: () =>
    apiClient.get<{ success: boolean; data: Record<string, unknown> }>(
      '/admin/stats',
    ),

  getFlags: async (): Promise<PlatformFlags> => {
    const res = await fetchClient<{ data: PlatformFlags }>('/admin/flags');
    return validateContract(
      PlatformFlagsSchema,
      unwrap(res),
      'GET /admin/flags',
    ) as unknown as PlatformFlags;
  },

  updateFlags: async (
    payload: Partial<PlatformFlags>,
  ): Promise<PlatformFlags> => {
    const res = await fetchClient<{ data: PlatformFlags }>('/admin/flags', {
      method: 'PATCH',
      body: payload,
    });
    return validateContract(
      PlatformFlagsSchema,
      unwrap(res),
      'PATCH /admin/flags',
    ) as unknown as PlatformFlags;
  },

  getRegions: async (): Promise<RegionLaunchConfig[]> => {
    const res = await fetchClient<{ data: RegionLaunchConfig[] }>(
      '/admin/regions',
    );
    const items = unwrap(res);
    return (Array.isArray(items) ? items : []).map((region) =>
      validateContract(RegionLaunchConfigSchema, region, 'GET /admin/regions'),
    ) as unknown as RegionLaunchConfig[];
  },

  updateRegionFlags: async (
    regionCode: string,
    payload: Partial<
      Pick<
        RegionLaunchConfig,
        'marketplaceEnabled' | 'checkoutEnabled' | 'isActive' | 'readOnlyMode'
      >
    >,
  ): Promise<RegionLaunchConfig> => {
    const res = await fetchClient<{ data: RegionLaunchConfig }>(
      `/admin/regions/${encodeURIComponent(regionCode)}`,
      {
        method: 'PATCH',
        body: payload,
      },
    );
    return unwrap(res);
  },
};

export const adminApi = {
  ...localAdminApi,
  getBusinessById: async (id: string): Promise<Business> => {
    const res = await localAdminApi.getBusinessById(id);
    return unwrap(res);
  },
};
