'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { feedbackApi } from '@/api/feedback';
import { useAuth } from '@/features/auth/AuthContext';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Typography } from '@/design-system/components/Typography';

type FeedbackCategory = 'bug' | 'feature' | 'love' | 'performance' | 'design' | 'other';

const CATEGORIES: Array<{ value: FeedbackCategory; label: string }> = [
  { value: 'bug', label: 'Bug Report' },
  { value: 'feature', label: 'Feature Idea' },
  { value: 'love', label: 'Love / Praise' },
  { value: 'performance', label: 'Performance' },
  { value: 'design', label: 'Design / UI' },
  { value: 'other', label: 'Other' },
];

const RATINGS = [
  { score: 1, label: '1 · Poor' },
  { score: 2, label: '2 · Fair' },
  { score: 3, label: '3 · Good' },
  { score: 4, label: '4 · Great' },
  { score: 5, label: '5 · Excellent' },
];

export function FeedbackClient() {
  const router = useRouter();
  const { user } = useAuth();

  const [rating, setRating] = useState<number>(5);
  const [category, setCategory] = useState<FeedbackCategory>('feature');
  const [feedback, setFeedback] = useState<string>('');
  const [isAnonymous, setIsAnonymous] = useState<boolean>(false);
  const [files, setFiles] = useState<File[]>([]);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const submitMutation = useMutation({
    mutationFn: () =>
      feedbackApi.create({
        rating,
        category,
        feedback: feedback.trim(),
        displayName: isAnonymous ? 'Anonymous' : user?.displayName || 'Traveler',
        attachments: files.length > 0 ? files : undefined,
        deviceInfo: {
          platform: 'web',
          screenSize:
            typeof window !== 'undefined'
              ? `${window.innerWidth}x${window.innerHeight}`
              : 'desktop',
        },
      }),
    onSuccess: (res) => {
      const id = res.data?.feedback?._id || `FB-${Date.now().toString(36).toUpperCase()}`;
      setSubmittedRef(id);
      showToast.success('Thank You!', 'Your feedback has been submitted.');
    },
    onError: (err: unknown) => {
      showToast.error(
        'Submission Failed',
        err instanceof Error ? err.message : 'Unable to submit feedback.',
      );
    },
  });

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files || []);
    setFiles((prev) => [...prev, ...incoming].slice(0, 3));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedback.trim()) {
      showToast.warning('Feedback Required', 'Please share your message before submitting.');
      return;
    }
    submitMutation.mutate();
  };

  if (submittedRef) {
    return (
      <div className="mx-auto max-w-xl">
        <GlassCard variant="prominent" padding="lg">
          <div className="space-y-4 text-center">
            <AppIcon
              name="check-circle"
              size={44}
              color="var(--token-semantic-colors-positive)"
            />
            <Typography variant="h1" weight="bold" color="textPrimary">
              Feedback Received
            </Typography>
            <Typography variant="body" color="textSecondary">
              Reference ID: <Badge variant="info" size="sm">{submittedRef}</Badge>
            </Typography>
            <div className="flex justify-center gap-3 pt-2">
              <Button variant="outline" onClick={() => router.push('/profile/reviews')}>
                View Reviews
              </Button>
              <Button variant="primary" onClick={() => router.push('/profile')}>
                Back to Profile
              </Button>
            </div>
          </div>
        </GlassCard>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          leftIcon={<AppIcon name="arrow-left" size={18} />}
        >
          Back
        </Button>
        <div>
          <Typography variant="h1" weight="bold" color="textPrimary">
            Send Feedback
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Report issues, request enhancements, or rate your experience.
          </Typography>
        </div>
      </div>

      <Card variant="outlined" padding="lg" className="space-y-5">
        <div className="space-y-2">
          <Typography variant="caption" weight="semibold" color="textSecondary">
            Overall Rating
          </Typography>
          <div className="flex flex-wrap gap-2">
            {RATINGS.map((r) => (
              <Button
                key={r.score}
                type="button"
                size="sm"
                variant={rating === r.score ? 'primary' : 'outline'}
                onClick={() => setRating(r.score)}
              >
                {r.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Typography variant="caption" weight="semibold" color="textSecondary">
            Category
          </Typography>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <Button
                key={cat.value}
                type="button"
                size="sm"
                variant={category === cat.value ? 'primary' : 'outline'}
                onClick={() => setCategory(cat.value)}
              >
                {cat.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold text-text-secondary">
              Detailed Feedback
            </label>
            <Typography variant="caption" color="textSecondary" className="tabular-nums">
              {feedback.length}/1000
            </Typography>
          </div>
          <textarea
            rows={5}
            maxLength={1000}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Tell us what happened or what you'd love to see..."
            className="w-full rounded-xl border p-3 text-sm"
            style={{
              borderColor: 'var(--token-semantic-colors-border)',
              backgroundColor: 'var(--token-semantic-colors-surface)',
              color: 'var(--token-semantic-colors-text-primary)',
            }}
          />
        </div>

        <div className="space-y-2">
          <Typography variant="caption" weight="semibold" color="textSecondary">
            Screenshots (Optional, max 3)
          </Typography>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleFilePick}
            className="block w-full text-xs text-text-secondary"
          />
          {files.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {files.map((f, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5"
                  style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
                >
                  <Badge variant="info" size="sm">
                    {f.name}
                  </Badge>
                  <button
                    type="button"
                    aria-label={`Remove ${f.name}`}
                    onClick={() =>
                      setFiles((prev) => prev.filter((_, fileIdx) => fileIdx !== idx))
                    }
                    className="text-xs font-semibold text-text-secondary cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 pt-1">
          <Typography variant="body" color="textPrimary">
            Submit anonymously
          </Typography>
          <button
            type="button"
            role="switch"
            aria-checked={isAnonymous}
            onClick={() => setIsAnonymous((v) => !v)}
            className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors"
            style={{
              backgroundColor: isAnonymous
                ? 'var(--token-semantic-colors-accent)'
                : 'var(--token-semantic-colors-surface-muted)',
            }}
          >
            <span
              className="inline-block h-4 w-4 rounded-full transition-transform"
              style={{
                transform: isAnonymous ? 'translateX(1.375rem)' : 'translateX(0.25rem)',
                backgroundColor: 'var(--token-semantic-colors-surface)',
              }}
            />
          </button>
        </div>
      </Card>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          isLoading={submitMutation.isPending}
          leftIcon={<AppIcon name="send" size={16} />}
        >
          Submit Feedback
        </Button>
      </div>
    </form>
  );
}
