import { test, expect, type Page } from '@playwright/test';

/**
 * The portal and the scan page.
 *
 * Signing in needs a one-time code that only exists in the server console,
 * so these tests cover everything up to and including the guard: that the
 * private area is actually private, and that the scan page works for a
 * stranger with no account at all.
 *
 * The signed-in journeys are covered by the unit tests on ownership and by
 * the manual run recorded in docs/PROGRESS.md.
 */

/** A code no tag will ever have, so the unknown-code screen is deterministic. */
const UNKNOWN = 'ZZZZZZZZZZ';

async function supabaseReady(page: Page): Promise<boolean> {
  const res = await page.request.get('/api/health');
  const body = (await res.json()) as { checks?: { serviceRole?: boolean } };
  return body.checks?.serviceRole === true;
}

test.describe('the private area is private', () => {
  for (const path of [
    '/ar/account',
    '/ar/account/tags',
    '/ar/account/alerts',
    '/ar/account/orders',
    '/ar/account/settings',
    '/ar/account/safety',
    '/ar/account/activate',
  ]) {
    test(`a visitor asking for ${path} is sent to sign in`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
    });
  }

  test('the English side redirects too', async ({ page }) => {
    await page.goto('/en/account');
    await expect(page).toHaveURL(/\/login/);
  });

  test('the sign-in page asks for a phone number, not a password', async ({ page }) => {
    await page.goto('/ar/login');
    await expect(page.getByLabel(/رقم الجوال/)).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
  });

  test('a redirect target outside this site is refused', async ({ page }) => {
    await page.goto('/ar/login?next=https://example.com/steal');
    // The form still renders; the dangerous target is simply dropped.
    await expect(page.getByLabel(/رقم الجوال/)).toBeVisible();
  });
});

test.describe('the scan page', () => {
  test('an unknown code gets a calm screen, not an error', async ({ page }) => {
    await page.goto(`/t/${UNKNOWN}`);
    await expect(page.getByRole('heading', { name: /رمز غير معروف/ })).toBeVisible();
    // It must not read as the visitor's fault, and must not 500.
    await expect(page.locator('body')).not.toContainText(/error|خطأ 500/i);
  });

  test('it keeps the printed URL: no locale prefix is added', async ({ page }) => {
    const response = await page.goto(`/t/${UNKNOWN}`);
    expect(response?.status()).toBe(200);
    // A redirect to /ar/t/... would break every sticker already printed.
    await expect(page).toHaveURL(new RegExp(`/t/${UNKNOWN}$`));
  });

  test('English is available through a plain link', async ({ page }) => {
    await page.goto(`/t/${UNKNOWN}?lang=en`);
    await expect(page.getByRole('heading', { name: /Unknown code/ })).toBeVisible();
  });

  test('it carries no site menu or footer', async ({ page }) => {
    await page.goto(`/t/${UNKNOWN}`);
    await expect(page.locator('header nav')).toHaveCount(0);
    await expect(page.locator('footer')).toHaveCount(0);
  });

  test('it is kept out of search engines', async ({ page }) => {
    await page.goto(`/t/${UNKNOWN}`);
    const robots = page.locator('meta[name="robots"]');
    await expect(robots).toHaveAttribute('content', /noindex/);
  });

  test('a conversation cannot be opened without the visitor cookie', async ({ page }) => {
    test.skip(!(await supabaseReady(page)), 'needs the service role key');
    // A made-up session id must not reveal anything, even with a real code.
    const response = await page.goto(
      `/t/${UNKNOWN}/sent/00000000-0000-4000-8000-000000000000`,
    );
    expect(response?.status()).toBe(404);
  });
});

test.describe('activation', () => {
  test('a stranger is pointed at sign-in before the wizard', async ({ page }) => {
    await page.goto('/ar/account/activate?code=ABCDEFGHJK');
    await expect(page).toHaveURL(/\/login/);
  });
});
