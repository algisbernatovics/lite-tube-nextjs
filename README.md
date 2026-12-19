# LiteTube

LiteTube is a focused YouTube client for music mixes, live sessions, and study playlists. It keeps search, playback, and favorites in a compact interface with local state and no account.

Live app: [ltube.vercel.app](https://ltube.vercel.app)

| Dark | Light |
| --- | --- |
| ![LiteTube home in dark mode](docs/screenshots/home-dark.png) | ![LiteTube home in light mode](docs/screenshots/home-light.png) |

![LiteTube watch page](docs/screenshots/watch-dark.png)

## Features

- Search YouTube from the header and browse trending feeds, with genre links for curated searches.
- Watch videos in a privacy-enhanced YouTube embed with auto-advance through the active search or favorites queue.
- Save favorites locally, remove them individually or clear the list, and keep saved videos across tabs.
- Resume playback after the last queue item with a replay control instead of YouTube's end screen.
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
    videos/             video cards, feeds, curated genre links
    watch/              player wrapper, queue logic, chapters, sharing
    favorites/          local storage schema, store, save control, favorites page
    theme/              theme bootstrap and store
  lib/
    youtube/            server-only provider, parsers, input helpers
    site.ts             site constants and canonical URL helper
    watch-url.ts        watch link builder
```

`src/app` holds thin route components. `src/features` holds the client behaviour and page sections. `src/lib/youtube` is the only place that talks to YouTube and is marked with `server-only`; its parsing functions accept `unknown` payloads and validate fields before use.

The watch queue is derived from the `q` search parameter on the server or from saved favorites in the browser. Queue selection and chapter parsing are pure functions with unit tests. The player reacts to YouTube's end state and calls `loadVideoById` for the next item, which avoids polling the player.

## Data sources

The app works with or without a YouTube Data API key.

- With `YOUTUBE_API_KEY`, feeds use the YouTube Data API search endpoint and fetch durations with a second videos request. Watch pages use video details, statistics, and descriptions. This path provides view counts and chapters.
- Without a key, or when the API request fails, feeds read public YouTube search results. Watch pages fall back to YouTube oEmbed, which provides the title, channel, and thumbnail only.

The oEmbed watch path does not provide descriptions, view counts, durations, or chapters. Feed durations come from the search results page when available. The interface omits fields that are unavailable.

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

Unit tests cover YouTube input validation, response parsing, API and fallback routing, chapter parsing, queue selection, watch URL building, favorites validation and storage, share fallback behavior, and the store behind favorites.

`npm run test:e2e` starts a local fixture server and a Next.js development server. The fixture server replaces the YouTube API through `YOUTUBE_API_BASE_URL` and `YOUTUBE_WEB_ORIGIN`, so browser tests do not call YouTube and do not require an API key. Install Chromium once before running them:

```bash
npx playwright install chromium
npm run test:e2e
```

The browser suite covers feed search, theme persistence, watch chapters and sharing, favorites persistence and legacy storage migration, and mobile navigation. GitHub Actions runs typecheck, lint, unit tests, build, and browser tests on pushes to `main` and on pull requests.

## Design

The interface follows the Stitch LiteTube design system. Design tokens live in `src/app/globals.css`: the dark and light palettes, radius scale, type scale, and motion rules. Fonts are loaded with `next/font` (Alata, Instrument Sans, and Spline Sans Mono). Components use `lucide-react` icons instead of the Material Symbols font.

## Deployment

Vercel serves `main` from GitHub. Set `YOUTUBE_API_KEY` in the Vercel project for the API metadata path. `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_GA_MEASUREMENT_ID` are optional for canonical URLs and analytics. No other configuration is required.

## License

MIT. See [LICENSE](LICENSE).
