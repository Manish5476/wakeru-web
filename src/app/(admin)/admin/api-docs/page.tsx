import { PageHeader } from '@/design-system/components/CompactShellPrimitives';

export default function AdminApiDocsPage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <PageHeader
        eyebrow="System"
        title="API documentation"
        subtitle="Browse the backend Swagger documentation and available API endpoints."
      />
      <div className="flex min-h-[32rem] flex-1 flex-col overflow-hidden rounded-xl border border-default bg-surface-raised">
        <div className="flex items-center justify-between gap-3 border-b border-subtle px-4 py-3">
          <p className="text-sm text-secondary">
            Swagger UI is served through this app so it works with port forwarding.
          </p>
          <a
            href="/api-docs/"
            target="_blank"
            rel="noreferrer"
            className="shrink-0 text-sm font-medium text-accent hover:underline"
          >
            Open in new tab
          </a>
        </div>
        <iframe
          title="Backend API documentation"
          src="/api-docs/"
          className="min-h-[32rem] w-full flex-1 bg-white"
        />
      </div>
    </div>
  );
}
