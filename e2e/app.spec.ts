import { expect, test } from '@playwright/test';

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    try {
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    } catch {
      // Ignore browsers that do not allow overriding navigator.share.
    }
  });

  await context.route('**/*', (route) => {
    const hostname = new URL(route.request().url()).hostname;

    if (hostname === '127.0.0.1' || hostname === 'localhost') {
      return route.continue();
    }

    return route.abort();
  });
});

test('searches the feed and persists the theme', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1, name: 'Trending Music' })).toBeVisible();
  await expect(page.getByText('3 videos')).toBeVisible();
  await expect(page.getByRole('link', { name: /Midnight Drive Mix/ })).toBeVisible();

  const html = page.locator('html');
  await expect(html).toHaveClass(/\bdark\b/);

  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await expect(html).toHaveClass(/\blight\b/);
  await expect(page.getByRole('button', { name: 'Switch to dark mode' })).toBeVisible();

  await page.reload();
  await expect(html).toHaveClass(/\blight\b/);

  const search = page.getByRole('searchbox', { name: 'Search videos' });
  await search.fill('lofi');
  await search.press('Enter');

  await expect(page).toHaveURL(/\/\?q=lofi$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Results for "lofi"' })).toBeVisible();
  await expect(page.getByText('2 videos')).toBeVisible();
  await expect(page.getByRole('link', { name: /Late Night Vinyl Sessions/ })).toBeVisible();

  await page.goto('/?q=');
  await expect(page.getByRole('heading', { level: 1, name: 'Trending Music' })).toBeVisible();
  await expect(page.getByText('3 videos')).toBeVisible();
});

test('saves a video to favorites, keeps it after reload, and removes it', async ({ page }) => {
  await page.goto('/watch?v=vidTrend001&q=trending%20music');

  await expect(page.getByRole('heading', { level: 1, name: 'Midnight Drive Mix' })).toBeVisible();
  await expect(page.getByText('69.6M views')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Midnight Drive Mix' })).toBeVisible();

  await page.getByRole('button', { name: 'Show chapters' }).click();
  await expect(page.getByRole('button', { name: /3:12\s+Neon Roads/ })).toBeVisible();

  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Saved' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );

  await page.getByRole('link', { name: 'Favorites' }).click();
  await expect(page).toHaveURL(/\/favorites$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Favorites' })).toBeVisible();
  await expect(page.getByText('1 saved')).toBeVisible();
  await expect(page.getByRole('link', { name: /Midnight Drive Mix/ })).toBeVisible();

  await page.reload();
  await expect(page.getByText('1 saved')).toBeVisible();
  await expect(page.getByRole('link', { name: /Midnight Drive Mix/ })).toBeVisible();

  await page.getByRole('button', { name: 'Remove Midnight Drive Mix from favorites' }).click();
  await expect(page.getByText('0 saved')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'No favorites yet' })).toBeVisible();
});

test('copies the watch link from the share button', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/watch?v=vidTrend002');

  await expect(
    page.getByRole('heading', { level: 1, name: /Rainy Night Focus/ })
  ).toBeVisible();

  await page.getByRole('button', { name: 'Share' }).click();
  await expect(page.getByRole('button', { name: 'Link copied' })).toBeVisible();
  await expect(page.getByText('Link copied to clipboard.')).toBeAttached();
});

test('migrates favorites saved by the previous LiteTube version', async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      'litetube_favorites',
      JSON.stringify([
        {
          id: 'vidLofi0002',
          title: 'Morning Acoustic',
          channelTitle: 'Morning Serenity',
          thumbnail: 'https://i.ytimg.com/vi/vidLofi0002/hqdefault.jpg',
        },
      ])
    );
  });

  await page.goto('/favorites');

  await expect(page.getByText('1 saved')).toBeVisible();
  await expect(page.getByRole('link', { name: /Morning Acoustic/ })).toBeVisible();
});

test.describe('mobile layout', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('uses bottom navigation without horizontal overflow', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1, name: 'Trending Music' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'About' })).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasHorizontalOverflow).toBe(false);

    await page.getByRole('link', { name: 'About' }).click();
    await expect(page).toHaveURL(/\/about$/);
    await expect(page.getByRole('heading', { level: 1, name: 'About LiteTube' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'GitHub repository' })).toBeVisible();
  });
});
