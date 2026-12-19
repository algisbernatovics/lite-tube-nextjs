# LiteTube

LiteTube is a focused YouTube client for music mixes, live sessions, and study playlists. It keeps search, playback, and favorites in a compact interface with local state and no account.

Live app: [ltube.vercel.app](https://ltube.vercel.app)  
Source code: [github.com/algisbernatovics/lite-tube-nextjs](https://github.com/algisbernatovics/lite-tube-nextjs)

| Dark | Light |
| --- | --- |
| ![LiteTube home in dark mode](docs/screenshots/home-dark.png) | ![LiteTube home in light mode](docs/screenshots/home-light.png) |

![LiteTube watch page](docs/screenshots/watch-dark.png)

## Features

- Search YouTube from the header and browse trending feeds with videos and playlists, plus genre links for curated searches.
- Paste a YouTube video or playlist URL into search to open it directly.
- Open a playlist page with its summary and **Play all**, then watch with playlist position, previous and next controls.
- Choose **None**, **Repeat**, or **Shuffle** playback for YouTube playlists and local favorites. The mode is kept in the watch URL.
- Save favorites locally, remove them individually or clear the list, and keep saved videos across tabs. Favorites include **Play all** and use the same playlist controls.
- Resume playback after the last queue item with a replay control instead of YouTube's end screen.
- Skip videos the embedded player cannot play, such as age-restricted videos or videos with embedding disabled. A short notice names the skipped video, and if none remain the player links to YouTube instead of looping.
- Open timestamped descriptions as seekable chapters when the video metadata includes them.
- Share the current watch URL through the Web Share API or copy it to the clipboard.
- Switch between dark and light themes with the choice stored in the browser.
- Use the desktop sidebar or the mobile bottom navigation at any viewport width.
- Index pages with Next.js metadata, Open Graph tags, `robots.txt`, and a sitemap.

## Stack

- Next.js 16 with the App Router and React 19
- TypeScript in strict mode
- Tailwind CSS 4
- `react-youtube` for embedded playback
- `lucide-react` for interface icons
- Vitest and Testing Library for unit tests
- Playwright for browser tests

## Architecture

```text
src/
  app/                  routes, metadata, route handlers, global styles
  components/           layout shell and reusable UI primitives
  features/
    videos/             video and playlist cards, feeds, curated genre links
    watch/              player wrapper, playback engine, playlist bar, chapters, sharing
    favorites/          local storage schema, store, save control, favorites page
    theme/              theme bootstrap and store
  lib/
    youtube/            server-only provider, parsers, input helpers
    site.ts             site constants and canonical URL helper
    watch-url.ts        watch link builder and playback mode parsing
```

`src/app` holds thin route components. `src/features` holds the client behaviour and page sections. `src/lib/youtube` is the only place that talks to YouTube and is marked with `server-only`; its parsing functions accept `unknown` payloads and validate fields before use.

The watch queue comes from a YouTube playlist, the search that opened the video, or local favorites. Playback modes and queue selection live in `src/features/watch/playback.ts` as pure functions with unit tests. The player reacts to YouTube's end state and calls `loadVideoById` for the next item, which avoids polling the player. Playlist and favorites mode controls update the watch URL so reload and sharing keep the same context.

## Data sources

The app works with or without a YouTube Data API key.

- With `YOUTUBE_API_KEY`, feeds use the YouTube Data API search endpoint for videos and playlists, and fetch durations and playlist counts with follow-up requests. Watch pages use video details, statistics, and descriptions. Playlist pages use the playlists and playlistItems endpoints, paginate up to 200 items, and enrich item durations. This path provides view counts and chapters.
- Without a key, or when the API request fails, feeds read public YouTube search results, including playlist cards. Watch pages fall back to YouTube oEmbed, which provides the title, channel, and thumbnail only. Playlist pages read the public playlist page and return the playable items present in its initial data.

The oEmbed watch path does not provide descriptions, view counts, durations, or chapters. Feed and playlist durations come from the public pages when available. The interface omits fields that are unavailable.

## Getting started

Use Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `YOUTUBE_API_KEY` | No | Enables the YouTube Data API path for feeds and video details. |
| `NEXT_PUBLIC_SITE_URL` | No | Absolute site URL for canonical links, Open Graph metadata, and the sitemap. Defaults to `https://ltube.vercel.app`. |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | No | Google Analytics 4 measurement ID. The analytics script loads only when this variable is set. |

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` | Create a production build. |
| `npm run start` | Serve the production build. |
| `npm run lint` | Run ESLint. |
| `npm run typecheck` | Run TypeScript without emitting files. |
| `npm test` | Run Vitest unit and component tests. |
| `npm run test:e2e` | Run Playwright browser tests against local fixtures. |

## Testing

Unit and component tests cover YouTube input and URL parsing, video and playlist response parsing, API and fallback routing, playlist pagination, chapter parsing, playback modes including seeded shuffle, skipping unembeddable videos without loops, playlist controls, favorites validation and storage, share fallback behavior, and the store behind favorites.

`npm run test:e2e` starts a local fixture server and a Next.js development server. The fixture server replaces the YouTube API through `YOUTUBE_API_BASE_URL` and `YOUTUBE_WEB_ORIGIN`, so browser tests do not call YouTube and do not require an API key. Install Chromium once before running them:

```bash
npx playwright install chromium
npm run test:e2e
```

The browser suite covers feed search, playlist discovery and redirects, playlist playback controls, favorites as a playlist, playback mode state, the founder section, theme persistence, watch chapters and sharing, favorites persistence and legacy storage migration, and mobile navigation. GitHub Actions runs typecheck, lint, unit tests, build, and browser tests on pushes to `main` and on pull requests.

## SEO and indexing

`src/lib/seo.ts` builds titles, descriptions, canonical URLs, Open Graph, Twitter cards, and JSON-LD for every route. Home, About, Trending, valid playlist pages, and valid watch pages are indexable. Search result pages (`/?q=`) and Favorites are `noindex, follow`, and `/api/` is disallowed in `robots.txt`. The sitemap lists `/`, `/trending`, and `/about`. `public/og-default.png` is the default 1200×630 social preview.

Structured data covers `WebSite` and `WebApplication` on the home page, `AboutPage` and `Person` on About, `CollectionPage` and `ItemList` on playlist pages, and `VideoObject` on watch pages when YouTube returns an upload date.

To get the site into Google, submit `https://ltube.vercel.app/sitemap.xml` in Search Console and request indexing for the main pages. The remaining portfolio and indexing follow-ups are tracked in [TODO.md](TODO.md).

## Design

The interface follows the Stitch LiteTube design system, with playlist controls, playlist cards, and the founder section designed in the Google Stitch project before implementation. Design tokens live in `src/app/globals.css`: the dark and light palettes, radius scale, type scale, and motion rules. Fonts are loaded with `next/font` (Alata, Instrument Sans, and Spline Sans Mono). Components use `lucide-react` icons instead of the Material Symbols font.

## Deployment

Vercel serves `main` from GitHub. Set `YOUTUBE_API_KEY` in the Vercel project for the API metadata path. `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_GA_MEASUREMENT_ID` are optional for canonical URLs and analytics. No other configuration is required.

## License

MIT. See [LICENSE](LICENSE).
