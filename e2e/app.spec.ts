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

test('discovers a playlist, opens it, and keeps playlist context on watch', async ({ page }) => {
  await page.goto('/?q=lxst');

  await expect(page.getByRole('heading', { level: 1, name: 'Results for "lxst"' })).toBeVisible();
  await expect(page.getByText('2 playlists · 3 videos')).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Playlists' })).toBeVisible();

  const playlistCard = page.getByRole('link', { name: /LXST CXNTURY — Kolekcija/ });
  await expect(playlistCard).toHaveAttribute('href', '/playlist?list=PLtest0000000001');
  await playlistCard.click();

  await expect(page).toHaveURL(/\/playlist\?list=PLtest0000000001$/);
  await expect(
    page.getByRole('heading', { level: 1, name: 'LXST CXNTURY — Kolekcija' })
  ).toBeVisible();

  await page.getByRole('link', { name: 'Play all' }).click();
  await expect(page).toHaveURL(/\/watch\?v=vidTrend001&list=PLtest0000000001$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Midnight Drive Mix' })).toBeVisible();

  const bar = page.getByRole('region', { name: 'Playlist playback controls' });
  await expect(bar).toBeVisible();
  await expect(bar.getByRole('link', { name: 'LXST CXNTURY — Kolekcija' })).toBeVisible();
  await expect(bar.getByText('1 of 3')).toBeVisible();

  await bar.getByRole('button', { name: 'Repeat' }).click();
  await expect(bar.getByRole('button', { name: 'Repeat' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/mode=repeat$/);

  await bar.getByRole('button', { name: 'Shuffle' }).click();
  await expect(bar.getByRole('button', { name: 'Shuffle' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/mode=shuffle$/);
});

test('redirects a pasted YouTube playlist URL to the playlist page', async ({ page }) => {
  await page.goto('/');
  const search = page.getByRole('searchbox', { name: 'Search videos' });
  await search.fill('https://www.youtube.com/playlist?list=PLtest0000000001');
  await search.press('Enter');

  await expect(page).toHaveURL(/\/playlist\?list=PLtest0000000001$/);
  await expect(
    page.getByRole('heading', { level: 1, name: 'LXST CXNTURY — Kolekcija' })
  ).toBeVisible();
});

test('plays favorites as a playlist and changes its playback mode', async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      'litetube:favorites:v1',
      JSON.stringify([
        {
          id: 'vidLofi0001',
          title: 'Late Night Vinyl Sessions',
          channelTitle: 'Music Hunter',
          thumbnailUrl: 'https://i.ytimg.com/vi/vidLofi0001/hqdefault.jpg',
          durationSeconds: 4328,
        },
        {
          id: 'vidLofi0002',
          title: 'Morning Acoustic',
          channelTitle: 'Morning Serenity',
          thumbnailUrl: 'https://i.ytimg.com/vi/vidLofi0002/hqdefault.jpg',
          durationSeconds: 2480,
        },
      ])
    );
  });

  await page.goto('/favorites');
  const playAll = page.getByRole('link', { name: 'Play all' });
  await expect(playAll).toHaveAttribute('href', '/watch?v=vidLofi0001&list=favorites');
  await playAll.click();

  await expect(page).toHaveURL(/\/watch\?v=vidLofi0001&list=favorites$/);
  const bar = page.getByRole('region', { name: 'Playlist playback controls' });
  await expect(bar.getByRole('link', { name: 'Favorites' })).toHaveAttribute('href', '/favorites');
  await expect(bar.getByText('1 of 2')).toBeVisible();

  await bar.getByRole('button', { name: 'Shuffle' }).click();
  await expect(page).toHaveURL(/mode=shuffle$/);
  await expect(bar.getByRole('button', { name: 'Shuffle' })).toHaveAttribute('aria-pressed', 'true');
});

test('shows the founder story and project details on the about page', async ({ page }) => {
  await page.goto('/about');

  await expect(
    page.getByRole('heading', { level: 2, name: 'Built by Aļģis Bernatovičs' })
  ).toBeVisible();
  await expect(page.getByText(/I use YouTube mostly for music/)).toBeVisible();
  await expect(page.getByText(/PHP\/Laravel, Go, and Next\.js/)).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Playback' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'YouTube data' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Favorites and theme' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'GitHub', exact: true })).toHaveAttribute(
    'href',
    'https://github.com/algisbernatovics'
  );
  await expect(page.getByRole('link', { name: 'LinkedIn', exact: true })).toHaveAttribute(
    'href',
    'https://www.linkedin.com/in/algisbernatovics'
  );
  await expect(page.getByRole('link', { name: 'GitHub repository' })).toHaveAttribute(
    'href',
    'https://github.com/algisbernatovics/lite-tube-nextjs'
  );
  await expect(page.getByRole('link', { name: 'algis.bernatovics@gmail.com' })).toHaveAttribute(
    'href',
    'mailto:algis.bernatovics@gmail.com'
  );
  await expect(page.getByRole('link', { name: 'source code' })).toHaveAttribute(
    'href',
    'https://github.com/algisbernatovics/lite-tube-nextjs'
  );
});

test('publishes canonical metadata, Open Graph previews, and structured data', async ({
  page,
}) => {
  await page.goto('/');

  await expect(page).toHaveTitle('LiteTube | YouTube client for music mixes and playlists');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://ltube.vercel.app'
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow');
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    'content',
    'LiteTube | YouTube client for music mixes and playlists'
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    'https://ltube.vercel.app/og-default.png'
  );
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    'content',
    'summary_large_image'
  );
  await expect(
    page.getByText('Search YouTube videos and playlists, save favorites in your browser')
  ).toBeVisible();

  const homeLd = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').first().textContent()) ?? '{}'
  );
  expect(homeLd['@graph'].map((node: { '@type': string }) => node['@type'])).toEqual([
    'WebSite',
    'WebApplication',
  ]);

  await page.goto('/?q=lxst');
  await expect(page).toHaveTitle('Search: lxst | LiteTube');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://ltube.vercel.app/?q=lxst'
  );

  await page.goto('/favorites');
  await expect(page).toHaveTitle('Favorites | LiteTube');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow');

  await page.goto('/playlist?list=PLtest0000000001');
  await expect(page).toHaveTitle('LXST CXNTURY — Kolekcija | LiteTube');
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    'content',
    'LXST CXNTURY — Kolekcija | LiteTube'
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /i\.ytimg\.com/
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://ltube.vercel.app/playlist?list=PLtest0000000001'
  );
  const playlistLd = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').first().textContent()) ?? '{}'
  );
  expect(playlistLd['@type']).toBe('CollectionPage');
  expect(playlistLd.mainEntity.numberOfItems).toBe(3);

  await page.goto('/watch?v=vidTrend001&q=trending%20music&mode=repeat');
  await expect(page).toHaveTitle('Midnight Drive Mix | LiteTube');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://ltube.vercel.app/watch?v=vidTrend001'
  );
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute(
    'content',
    'video.other'
  );
  const videoLd = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').first().textContent()) ?? '{}'
  );
  expect(videoLd).toMatchObject({
    '@type': 'VideoObject',
    name: 'Midnight Drive Mix',
    uploadDate: '2026-01-02T03:04:05Z',
    embedUrl: 'https://www.youtube-nocookie.com/embed/vidTrend001',
  });

  await page.goto('/about');
  await expect(page).toHaveTitle('About | LiteTube');
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    'content',
    'About | LiteTube'
  );
  const aboutLd = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').first().textContent()) ?? '{}'
  );
  expect(aboutLd).toMatchObject({
    '@type': 'AboutPage',
    mainEntity: { '@type': 'Person', name: 'Aļģis Bernatovičs' },
  });
});

test('serves crawl rules and the indexable sitemap', async ({ page }) => {
  const robots = await page.request.get('/robots.txt');
  expect(robots.ok()).toBe(true);
  const robotsText = await robots.text();
  expect(robotsText).toContain('Allow: /');
  expect(robotsText).toContain('Disallow: /api/');
  expect(robotsText).toContain('Sitemap: https://ltube.vercel.app/sitemap.xml');

  const sitemap = await page.request.get('/sitemap.xml');
  expect(sitemap.ok()).toBe(true);
  const sitemapText = await sitemap.text();
  expect(sitemapText).toContain('<loc>https://ltube.vercel.app/</loc>');
  expect(sitemapText).toContain('<loc>https://ltube.vercel.app/trending</loc>');
  expect(sitemapText).toContain('<loc>https://ltube.vercel.app/about</loc>');
  expect(sitemapText).not.toContain('/favorites');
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
