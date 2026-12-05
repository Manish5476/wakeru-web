import { expect, test } from '@playwright/test';

test.describe('Admin Guards & Regional Surface Verification', () => {
  test('1. Server layout & BFF reject unauthenticated access to Admin & Master Admin', async ({
    page,
    request,
  }) => {
    const adminOverviewRes = await request.get('/api/v1/admin/overview');
    expect(adminOverviewRes.status()).toBe(401);

    const masterStatsRes = await request.get('/api/v1/master/admin/stats');
    expect(masterStatsRes.status()).toBe(401);

    await page.goto('/admin/master');
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });

    await page.goto('/admin');
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
  });

  test('2. Public marketing & auth entry points render without hydration or uncaught errors', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await expect(page.locator('body')).toBeVisible();

    await page.goto('/login');
    await expect(page.locator('input[type="email"]')).toBeVisible();

    await page.goto('/register');
    await expect(page.getByRole('heading').first()).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});
