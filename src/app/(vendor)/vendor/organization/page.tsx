'use client';

import React, { useEffect, useId, useState } from 'react';
import { vendorApi } from '@/api/vendor';
import type { VendorOrganizationPortfolio } from '@/types/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/design-system/components/Card';
import { Button } from '@/design-system/components/Button';
import { Badge } from '@/design-system/components/Badge';

export default function VendorOrganizationPage() {
  const formTitleId = useId();
  const [org, setOrg] = useState<VendorOrganizationPortfolio | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [slug, setSlug] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    vendorApi
      .getOrganization()
      .then((data) => {
        setOrg(data);
        setDisplayName(data?.displayName || '');
        setLegalName(data?.legalName || '');
        setSlug(data?.slug || '');
        setLogoUrl(data?.logoUrl || '');
        setBio(data?.bio || '');
      })
      .catch((err) => setError(err?.message || 'Failed to load organization profile'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const updated = await vendorApi.updateOrganization({
        displayName: displayName.trim(),
        legalName: legalName.trim() || undefined,
        slug: slug.trim() || undefined,
        logoUrl: logoUrl.trim() || undefined,
        bio: bio.trim() || undefined,
      });
      setOrg(updated);
      setMessage('Organization portfolio saved and synced to discovery pages.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not update organization profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 sm:p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--color-wakeru-text-primary)]">
            Organization Portfolio
          </h1>
          <p className="text-sm text-[var(--color-wakeru-text-secondary)] mt-1">
            Parent legal identity linking all of your live listings and trust credentials.
          </p>
        </div>
        {org ? (
          <div className="flex items-center gap-2">
            <Badge variant={org.legalStatus === 'VERIFIED' ? 'success' : 'default'}>
              {org.legalStatus}
            </Badge>
            <Badge variant="default">
              {org.yearsActive ?? 1} yr{(org.yearsActive ?? 1) === 1 ? '' : 's'} active
            </Badge>
          </div>
        ) : null}
      </div>

      {loading ? (
        <Card className="p-8 text-sm text-[var(--color-wakeru-text-secondary)]">
          Loading organization portfolio...
        </Card>
      ) : (
        <>
          {org ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card>
                <CardContent className="pt-5">
                  <p className="text-xs uppercase font-bold text-[var(--color-wakeru-text-secondary)]">
                    Aggregate Rating
                  </p>
                  <p className="text-2xl font-extrabold mt-1">
                    {org.aggregateRating > 0 ? `${org.aggregateRating.toFixed(1)} ★` : 'New'}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-5">
                  <p className="text-xs uppercase font-bold text-[var(--color-wakeru-text-secondary)]">
                    Verified Reviews
                  </p>
                  <p className="text-2xl font-extrabold mt-1">
                    {org.totalVerifiedReviews ?? 0}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-5">
                  <p className="text-xs uppercase font-bold text-[var(--color-wakeru-text-secondary)]">
                    Public Slug
                  </p>
                  <p className="text-sm font-mono font-bold mt-2 truncate">
                    /org/{org.slug}
                  </p>
                </CardContent>
              </Card>
            </div>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle id={formTitleId}>Portfolio Identity &amp; Trust Bio</CardTitle>
            </CardHeader>
            <CardContent>
              <form aria-labelledby={formTitleId} onSubmit={handleSave} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="org-display-name" className="text-xs font-semibold">
                      Display Name <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="org-display-name"
                      name="displayName"
                      required
                      value={displayName}
                      onChange={e => setDisplayName(e.target.value)}
                      className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="org-legal-name" className="text-xs font-semibold">
                      Registered Legal Entity Name
                    </label>
                    <input
                      id="org-legal-name"
                      name="legalName"
                      value={legalName}
                      onChange={e => setLegalName(e.target.value)}
                      className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="org-slug" className="text-xs font-semibold">
                      Public Portfolio Slug
                    </label>
                    <input
                      id="org-slug"
                      name="slug"
                      value={slug}
                      onChange={e => setSlug(e.target.value)}
                      className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm font-mono"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="org-logo-url" className="text-xs font-semibold">
                      Logo Image URL
                    </label>
                    <input
                      id="org-logo-url"
                      name="logoUrl"
                      type="url"
                      value={logoUrl}
                      onChange={e => setLogoUrl(e.target.value)}
                      className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="org-bio" className="text-xs font-semibold">
                    Company Bio &amp; Safety Standards
                  </label>
                  <textarea
                    id="org-bio"
                    name="bio"
                    rows={4}
                    value={bio}
                    onChange={e => setBio(e.target.value)}
                    className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm"
                  />
                </div>

                {error ? (
                  <p role="status" className="text-xs font-semibold text-rose-600">
                    {error}
                  </p>
                ) : null}
                {message ? (
                  <p role="status" className="text-xs font-semibold text-emerald-600">
                    {message}
                  </p>
                ) : null}

                <div className="flex justify-end">
                  <Button type="submit" variant="primary" isLoading={saving}>
                    Save Portfolio Settings
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
