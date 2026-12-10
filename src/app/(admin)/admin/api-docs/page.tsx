import { PageHeader } from '@/design-system/components/CompactShellPrimitives';
import { serverEnv } from '@/env/server';

export const dynamic = 'force-dynamic';

export default async function AdminApiDocsPage() {
  const apiBaseUrl = serverEnv.WAKERU_API_BASE_URL.replace(/\/+$/, '');
  const backendOrigin = new URL(apiBaseUrl).origin;
  const docsUrl = new URL('/api-docs/', backendOrigin).toString();
  let docsStatus: number | null = null;
  let docsAvailable = false;

  try {
    const response = await fetch(docsUrl, {
      cache: 'no-store',
      signal: AbortSignal.timeout(6_000),
    });
    docsStatus = response.status;
    docsAvailable =
      response.ok &&
      (response.headers.get('content-type') || '').includes('text/html');
    await response.body?.cancel();
  } catch {
    docsStatus = null;
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <PageHeader
        eyebrow="System"
        title="Backend API docs"
        subtitle="Swagger is served from the backend host root, separately from the versioned API."
      />
      <section
        className="rounded-xl border p-4"
        style={{
          borderColor: docsAvailable
            ? 'var(--token-semantic-colors-feedback-success-border)'
            : 'var(--token-semantic-colors-feedback-warning-border)',
          backgroundColor: docsAvailable
            ? 'var(--token-semantic-colors-feedback-success-background)'
            : 'var(--token-semantic-colors-feedback-warning-background)',
          color: docsAvailable
            ? 'var(--token-semantic-colors-feedback-success-text)'
            : 'var(--token-semantic-colors-feedback-warning-text)',
        }}
        aria-live="polite"
      >
        <p className="text-sm font-semibold">
          {docsAvailable ? 'Swagger UI is available' : 'Swagger UI is not available'}
        </p>
        <p className="mt-1 text-sm text-primary">
          {docsAvailable
            ? 'The backend responded with a Swagger page. Open it directly or browse it below.'
            : docsStatus === null
              ? 'The backend docs endpoint could not be reached. Check the backend service status and URL.'
              : `The backend host returned HTTP ${docsStatus} at the root-level docs URL. Swagger must be enabled on the backend.`}
        </p>
      </section>

      <div className="grid gap-3 md:grid-cols-2">
        <section className="min-w-0 rounded-lg border border-default bg-surface-raised p-4">
          <h2 className="text-sm font-semibold text-primary">Versioned API base</h2>
          <code className="mt-2 block break-all text-sm text-secondary">{apiBaseUrl}</code>
          <p className="mt-2 text-xs text-tertiary">
            Application requests use this configured API base, normally ending in /api/v1.
          </p>
        </section>
        <section className="min-w-0 rounded-lg border border-default bg-surface-raised p-4">
          <h2 className="text-sm font-semibold text-primary">Root-level Swagger URL</h2>
          <a
            href={docsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 block break-all text-sm font-medium text-accent hover:underline"
          >
            {docsUrl}
          </a>
          <p className="mt-2 text-xs text-tertiary">
            This URL intentionally omits /api/v1.
          </p>
        </section>
      </div>

      {docsAvailable ? (
        <section className="flex min-h-[32rem] flex-1 flex-col overflow-hidden rounded-lg border border-default bg-surface-raised">
          <div className="flex items-center justify-between gap-3 border-b border-subtle px-4 py-3">
            <p className="text-sm text-secondary">Backend Swagger UI</p>
            <a
              href={docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 text-sm font-medium text-accent hover:underline"
            >
              Open in new tab
            </a>
          </div>
          <iframe
            title="Backend Swagger documentation"
            src="/api-docs/"
            className="min-h-[32rem] w-full flex-1 bg-surface-raised"
          />
        </section>
      ) : (
        <section className="rounded-lg border border-default bg-surface-raised p-4">
          <h2 className="text-sm font-semibold text-primary">Backend action required</h2>
          <p className="mt-2 text-sm text-secondary">
            The web app proxy is already requesting /api-docs from the backend host root. Add or enable the Swagger UI route on the backend deployment, then reload this page.
          </p>
          <a
            href={backendOrigin}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex text-sm font-medium text-accent hover:underline"
          >
            Open backend root
          </a>
        </section>
      )}
    </div>
  );
}
