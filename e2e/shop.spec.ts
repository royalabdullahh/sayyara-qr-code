import { test, expect, type Page } from '@playwright/test';

/**
 * The journeys that matter: finding a tag, buying it, and getting the
 * language right. Each test states what a buyer is trying to do, so a
 * failure names a broken journey rather than a broken selector.
 */

async function addFirstProductToCart(page: Page, locale: 'ar' | 'en') {
  await page.goto(`/${locale}/shop/car-tag`);
  const add = page.getByRole('button', {
    name: locale === 'ar' ? /أضف إلى السلة/ : /add to cart/i,
  });
  await expect(add).toBeEnabled();
  await add.click();
  // The button confirms before the row is readable; wait for that rather
  // than a fixed pause.
  await expect(add).toBeEnabled({ timeout: 10_000 });
  await page.waitForTimeout(600);
}

/** True when the cart cannot persist, i.e. no service-role key is set. */
async function cartUnavailable(page: Page): Promise<boolean> {
  const res = await page.request.get('/api/health');
  const body = (await res.json()) as { checks?: { serviceRole?: boolean } };
  return body.checks?.serviceRole !== true;
}

test.describe('the shop', () => {
  test('the Arabic homepage loads right-to-left with its hero and products', async ({ page }) => {
    await page.goto('/ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: /اطلب ملصقك/ }).first()).toBeVisible();
  });

  test('the English homepage loads left-to-right', async ({ page }) => {
    await page.goto('/en');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('switching language keeps you on the same page', async ({ page }) => {
    await page.goto('/ar/shop/car-tag');
    // The switch is in the header on desktop and in the menu on a phone.
    const menu = page.getByRole('button', { name: /القائمة|menu/i });
    if (await menu.isVisible()) await menu.click();
    await page.getByRole('link', { name: 'English' }).first().click();
    await expect(page).toHaveURL(/\/en\/shop\/car-tag/);
  });

  test('the category filter lives in the URL so it can be shared', async ({ page }) => {
    await page.goto('/ar/shop');
    await page.getByRole('link', { name: 'الباقات' }).click();
    await expect(page).toHaveURL(/category=packs/);
    await expect(page.getByRole('article').first()).toBeVisible();
  });

  test('a product page shows a price and an add-to-cart button', async ({ page }) => {
    await page.goto('/ar/shop/car-tag');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText(/ر\.س/).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /أضف إلى السلة/ })).toBeVisible();
  });

  test('an empty cart offers a way back to the shop', async ({ page }) => {
    await page.goto('/ar/cart');
    await expect(page.getByText(/سلتك فارغة/)).toBeVisible();
    await expect(page.getByRole('link', { name: /تابع التسوق/ })).toBeVisible();
  });

  test('checkout with an empty cart sends you to the shop', async ({ page }) => {
    await page.goto('/ar/checkout');
    await expect(page).toHaveURL(/\/ar\/shop$/);
  });
});

test.describe('buying a tag', () => {
  test('a tag can be added to the cart and reaches checkout', async ({ page }) => {
    test.skip(await cartUnavailable(page), 'needs SUPABASE_SERVICE_ROLE_KEY');

    await addFirstProductToCart(page, 'ar');
    await page.goto('/ar/cart');

    // The cart must really hold the line: an empty cart here is a failure,
    // not a reason to skip.
    await expect(page.getByText(/سلتك فارغة/)).toBeHidden();
    await expect(page.getByRole('link', { name: /إتمام الطلب/ })).toBeVisible();
    await page.getByRole('link', { name: /إتمام الطلب/ }).click();
    await expect(page).toHaveURL(/\/ar\/checkout/);
    await expect(page.getByLabel(/الاسم الكامل/)).toBeVisible();
  });

  test('checkout refuses to submit without the required details', async ({ page }) => {
    test.skip(await cartUnavailable(page), 'needs SUPABASE_SERVICE_ROLE_KEY');

    await addFirstProductToCart(page, 'ar');
    await page.goto('/ar/checkout');
    await expect(page).toHaveURL(/checkout/);

    await page.getByRole('button', { name: /تأكيد الطلب/ }).click();
    // Still on checkout, with the first problem reported.
    await expect(page).toHaveURL(/checkout/);
    await expect(page.getByRole('alert').first()).toBeVisible();
  });

  test('a bad phone number is rejected before the order is sent', async ({ page }) => {
    test.skip(await cartUnavailable(page), 'needs SUPABASE_SERVICE_ROLE_KEY');

    await addFirstProductToCart(page, 'ar');
    await page.goto('/ar/checkout');
    await expect(page).toHaveURL(/checkout/);

    await page.getByLabel(/الاسم الكامل/).fill('أحمد المطيري');
    await page.locator('#phone').fill('0401234567'); // a landline, not a mobile
    await page.getByRole('button', { name: /تأكيد الطلب/ }).click();
    await expect(page.getByText(/رقم جوال سعودي صحيح/)).toBeVisible();
  });
});

test.describe('tracking and content', () => {
  test('tracking tells you nothing about an order that is not yours', async ({ page }) => {
    await page.goto('/ar/track');
    await page.locator('#orderNo').fill('SC-99999');
    await page.locator('#phone').fill('501234567');
    await page.getByRole('button', { name: /عرض الحالة/ }).click();
    await expect(page.getByRole('alert')).toBeVisible();
  });

  test('the demo scan page sends a message end to end', async ({ page }) => {
    await page.goto('/ar/demo');
    await page.getByRole('button', { name: /السيارة تسد الطريق/ }).click();
    await page.getByRole('button', { name: /^إرسال$/ }).click();
    await expect(page.getByText(/تم إرسال رسالتك/)).toBeVisible({ timeout: 10_000 });
  });

  test('the FAQ answers open and close', async ({ page }) => {
    await page.goto('/ar/faq');
    // Pinned by its control id: a locator keyed on the expanded state
    // would re-resolve to a different group's open item after the click.
    const first = page.locator('button[aria-controls]').first();
    await expect(first).toBeVisible();

    const wasOpen = (await first.getAttribute('aria-expanded')) === 'true';
    await first.click();
    await expect(first).toHaveAttribute('aria-expanded', wasOpen ? 'false' : 'true');

    await first.click();
    await expect(first).toHaveAttribute('aria-expanded', wasOpen ? 'true' : 'false');
  });

  test('legal pages are marked as drafts, not passed off as final', async ({ page }) => {
    await page.goto('/ar/privacy');
    // The warning names what still needs a lawyer; "draft" alone also
    // appears in the lede, so match the sentence, not the word.
    await expect(page.getByText(/بحاجة إلى مراجعة محامٍ/)).toBeVisible();
    // And the placeholders a lawyer must replace are really marked up.
    await expect(page.locator('mark').first()).toBeVisible();
  });

  test('an unknown page returns a real 404', async ({ page }) => {
    const res = await page.goto('/ar/this-page-does-not-exist');
    expect(res?.status()).toBe(404);
  });
});
