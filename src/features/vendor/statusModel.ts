import type {
  ServiceStatus,
  UnifiedBusinessLifecycleState,
} from '@/types/local.types';

export type StatusBadgeVariant = 'default' | 'secondary' | 'destructive' | 'success' | 'warning' | 'danger' | 'neutral';

export function resolveUnifiedBusinessLifecycle(input: {
  status?: string | null;
  kycState?: string | null;
  verificationStatus?: string | null;
  vendorStatus?: string | null;
  isOpen?: boolean | null;
  rejectionReason?: string | null;
  deletedAt?: string | null;
}): UnifiedBusinessLifecycleState {
  const st = String(input.status || '').toLowerCase();
  const kyc = String(input.kycState || '').toUpperCase();
  const verif = String(input.verificationStatus || '').toLowerCase();
  const vendorSt = String(input.vendorStatus || '').toLowerCase();

  if (input.deletedAt || st === 'closed') {
    return {
      stage: 'closed',
      label: 'Closed',
      description: 'This listing has been permanently closed and removed from traveler discovery.',
      tone: 'neutral',
      isPubliclyVisible: false,
      canSubmitForReview: false,
      isLiveOrApproved: false,
    };
  }

  if (
    vendorSt === 'suspended' ||
    st === 'suspended' ||
    verif === 'suspended' ||
    kyc === 'SUSPENDED_DOCS_EXPIRED'
  ) {
    return {
      stage: 'suspended',
      label: 'Suspended',
      description:
        input.rejectionReason ||
        'Listing is temporarily paused from discovery. Resolve compliance items or contact support.',
      tone: 'danger',
      isPubliclyVisible: false,
      canSubmitForReview: true,
      isLiveOrApproved: false,
    };
  }

  if (kyc === 'REJECTED' || verif === 'rejected') {
    return {
      stage: 'changes_requested',
      label: 'Changes Requested',
      description:
        input.rejectionReason ||
        'Updates were requested on your profile or KYC documents before publishing.',
      tone: 'danger',
      isPubliclyVisible: false,
      canSubmitForReview: true,
      isLiveOrApproved: false,
    };
  }

  if (kyc === 'APPROVED_LIVE' || verif === 'verified' || verif === 'approved') {
    if (st === 'inactive' || input.isOpen === false) {
      return {
        stage: 'approved',
        label: 'Approved (Paused)',
        description: 'Verification passed. Resume listing availability anytime to accept bookings.',
        tone: 'warning',
        isPubliclyVisible: false,
        canSubmitForReview: false,
        isLiveOrApproved: true,
      };
    }
    return {
      stage: 'live',
      label: 'Live',
      description: 'Verified and visible to travelers across Wakeru discovery and bookings.',
      tone: 'success',
      isPubliclyVisible: true,
      canSubmitForReview: false,
      isLiveOrApproved: true,
    };
  }

  if (verif === 'under_review' || kyc === 'UNDER_REVIEW') {
    return {
      stage: 'under_review',
      label: 'Under Review',
      description: 'Our operations team is reviewing your documents (SLA: within 24 hours).',
      tone: 'info',
      isPubliclyVisible: false,
      canSubmitForReview: false,
      isLiveOrApproved: false,
    };
  }

  if (kyc === 'KYC_SUBMITTED' || verif === 'submitted') {
    return {
      stage: 'submitted',
      label: 'Submitted',
      description: 'Verification package submitted and waiting for reviewer assignment.',
      tone: 'info',
      isPubliclyVisible: false,
      canSubmitForReview: false,
      isLiveOrApproved: false,
    };
  }

  return {
    stage: 'draft',
    label: 'Draft',
    description:
      'Complete your business details, upload required KYC documents, and configure services to submit.',
    tone: 'warning',
    isPubliclyVisible: false,
    canSubmitForReview: true,
    isLiveOrApproved: false,
  };
}

export function lifecycleToneToBadgeVariant(
  tone: UnifiedBusinessLifecycleState['tone'],
): 'success' | 'warning' | 'danger' | 'neutral' {
  if (tone === 'success') return 'success';
  if (tone === 'danger') return 'danger';
  if (tone === 'warning' || tone === 'info') return 'warning';
  return 'neutral';
}

export function resolveServiceStatusPresentation(input: {
  status?: ServiceStatus | string | null;
  isAvailable?: boolean;
}): {
  status: string;
  label: string;
  variant: 'success' | 'warning' | 'danger' | 'neutral';
  canSubmit: boolean;
} {
  const normalized = String(input.status || '').toLowerCase();
  if (normalized === 'rejected') {
    return { status: 'rejected', label: 'Changes Requested', variant: 'danger', canSubmit: true };
  }
  if (normalized === 'pending_review') {
    return { status: 'pending_review', label: 'Pending Review', variant: 'warning', canSubmit: false };
  }
  if (normalized === 'draft') {
    return { status: 'draft', label: 'Draft', variant: 'neutral', canSubmit: true };
  }
  if (normalized === 'archived') {
    return { status: 'archived', label: 'Archived', variant: 'neutral', canSubmit: false };
  }
  if (normalized === 'paused' || input.isAvailable === false) {
    return { status: 'paused', label: 'Paused', variant: 'warning', canSubmit: false };
  }
  return { status: 'published', label: 'Published', variant: 'success', canSubmit: false };
}
