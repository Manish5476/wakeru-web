'use client';

import React, { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { usersApi } from '@/api/users';
import {
  useUpdateVendorOrganization,
  useVendorOrganization,
} from '@/hooks/useLocal';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { PageHeader } from '@/design-system/components/CompactShellPrimitives';
import { Skeleton } from '@/design-system/components/Feedback';
import { Input } from '@/design-system/components/Input';
import { Typography } from '@/design-system/components/Typography';

interface OrgModel {
  displayName?: string;
  legalName?: string;
  slug?: string;
  bio?: string;
  logoUrl?: string;
  legalStatus?: string;
  yearsActive?: number;
}

function OrganizationFormInner({
  org,
  saving,
  onSave,
}: {
  org: OrgModel | null | undefined;
  saving: boolean;
  onSave: (payload: Record<string, unknown>) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [displayName, setDisplayName] = useState(org?.displayName || '');
  const [legalName, setLegalName] = useState(org?.legalName || '');
  const [slug, setSlug] = useState(org?.slug || '');
  const [bio, setBio] = useState(org?.bio || '');
  const [logoUrl, setLogoUrl] = useState(org?.logoUrl || '');
  const [yearsActive, setYearsActive] = useState(String(org?.yearsActive ?? 1));
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingLogo(true);
      const res = await usersApi.uploadProfilePicture(file);
      if (res.data?.photoURL) {
        setLogoUrl(res.data.photoURL);
        showToast.success('Uploaded', 'Brand logo updated.');
      }
    } catch (err: unknown) {
      showToast.error(
        'Upload Failed',
        err instanceof Error ? err.message : 'Unable to upload logo.',
      );
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() && !legalName.trim()) {
      showToast.warning('Name Required', 'Provide an operator display or legal name.');
      return;
    }

    onSave({
      displayName: displayName.trim(),
      legalName: legalName.trim() || undefined,
      slug: slug.trim() || undefined,
      bio: bio.trim() || undefined,
      logoUrl: logoUrl.trim() || undefined,
      yearsActive: Math.max(1, Number.parseInt(yearsActive || '1', 10) || 1),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoUrl}
            alt={displayName || 'Brand'}
            className="h-12 w-12 rounded-xl object-cover"
          />
        ) : (
          <span
            className="flex h-12 w-12 items-center justify-center rounded-xl"
            style={{
              backgroundColor: 'var(--token-semantic-colors-accent-soft)',
              color: 'var(--token-semantic-colors-accent)',
            }}
          >
            <AppIcon name="briefcase" size={20} />
          </span>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleUploadLogo(e)}
            disabled={uploadingLogo}
            className="hidden"
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            isLoading={uploadingLogo}
            onClick={() => fileRef.current?.click()}
            leftIcon={<AppIcon name="upload" size={14} />}
          >
            Upload Brand Mark
          </Button>
          <Typography variant="caption" color="textSecondary">
            Shown on portfolio and booking cards.
          </Typography>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Input
          label="Brand Display Name"
          placeholder="e.g. Coastal Retreats Hospitality"
          value={displayName}
          onChangeText={setDisplayName}
        />
        <Input
          label="Legal Entity Name"
          placeholder="Registered Pvt Ltd / LLC"
          value={legalName}
          onChangeText={setLegalName}
        />
        <Input
          label="Portfolio URL Slug"
          placeholder="coastal-retreats"
          value={slug}
          onChangeText={setSlug}
        />
        <Input
          label="Years Active"
          type="number"
          min="1"
          value={yearsActive}
          onChangeText={setYearsActive}
        />
      </div>

      <div className="space-y-1">
        <label className="block text-xs font-semibold text-text-secondary">
          Operator Story / Bio
        </label>
        <textarea
          rows={4}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="w-full rounded-xl border p-3 text-sm"
          style={{
            borderColor: 'var(--token-semantic-colors-border)',
            backgroundColor: 'var(--token-semantic-colors-surface)',
            color: 'var(--token-semantic-colors-text-primary)',
          }}
        />
      </div>

      <div className="flex justify-end">
        <Button type="submit" variant="primary" size="sm" isLoading={saving}>
          Save Organization Profile
        </Button>
      </div>
    </form>
  );
}

export default function VendorOrganizationPage() {
  const router = useRouter();
  const { data: org, isLoading, refetch } = useVendorOrganization();
  const updateOrg = useUpdateVendorOrganization();

  if (isLoading && !org) {
    return (
      <div className="space-y-4">
        <Skeleton height={48} />
        <Skeleton height={240} />
      </div>
    );
  }

  const orgModel = org as OrgModel | null | undefined;
  const verified =
    orgModel?.legalStatus === 'VERIFIED' || orgModel?.legalStatus === 'APPROVED';

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageHeader
        eyebrow="Brand Identity"
        title="Operator Organization"
        subtitle="Manage parent hospitality brand details and public discovery portfolio."
        actions={
          <div className="flex items-center gap-2">
            <Badge variant={verified ? 'success' : 'warning'} size="sm">
              {orgModel?.legalStatus || 'PENDING'}
            </Badge>
            {orgModel?.slug ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push(`/discover/org/${orgModel.slug}`)}
              >
                Public Portfolio
              </Button>
            ) : null}
          </div>
        }
      />

      <Card variant="outlined" padding="md">
        <OrganizationFormInner
          key={orgModel?.slug || orgModel?.displayName || 'org'}
          org={orgModel}
          saving={updateOrg.isPending}
          onSave={(payload) =>
            updateOrg.mutate(payload, {
              onSuccess: () => {
                showToast.success('Saved', 'Organization profile synced.');
                void refetch();
              },
              onError: (err: unknown) => {
                showToast.error(
                  'Update Failed',
                  err instanceof Error ? err.message : 'Unable to save organization.',
                );
              },
            })
          }
        />
      </Card>
    </div>
  );
}
