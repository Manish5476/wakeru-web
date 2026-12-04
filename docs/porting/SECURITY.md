# Security Remediation & Secret Rotation

## Summary

Prior to this porting effort, `.env.example` in `wakeru-web` contained a populated auth-signing secret alongside placeholder values. All values in `.env.example` have been replaced with placeholder variable names (`<VARIABLE_NAME>`), and `npm run check:env-example` (`scripts/check-env-example.mjs`) enforces that every assignment in `.env.example` uses an uppercase `<VARIABLE_NAME>` placeholder.

## Variables Requiring Immediate Rotation

If the repository history or any prior clone/artifact exposed the previous `.env.example` contents, rotate the following server-side signing secrets immediately in all deployment environments (local, staging, production, Vercel):

- `AUTH_SECRET` — HMAC/session signing secret used by the Next.js BFF (`src/env/server.ts`, `src/server/auth.ts`).
- `WAKERU_BFF_SECRET` — Primary BFF step-up and session signing secret (`src/env/server.ts`, `src/server/auth.ts`).

## Verification Guardrails

- `.env.example` must contain only `<UPPER_SNAKE_CASE>` placeholders and is checked via `npm run check:env-example`.
- `.env*` files are gitignored via `.gitignore`.
- No tokens or signing secrets may be stored in `localStorage` or exposed in `NEXT_PUBLIC_*` variables or client bundles.
- All authenticated backend tokens (`wakeru_access_token`, `wakeru_refresh_token`, `wakeru_vendor_token`, `wakeru_payout_stepup`) are stored exclusively in `HttpOnly`, `SameSite=Lax` cookies managed by the Next.js BFF (`src/server/auth.ts`).
