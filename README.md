# Lite Tube Next.js

A Next.js YouTube viewer focused on a cleaner watching/searching experience with typed helpers and fallback data handling.

Live demo: [litetube-njs.vercel.app](https://litetube-njs.vercel.app)

## Overview

Lite Tube is a YouTube viewing app built with Next.js, React, and TypeScript. It supports YouTube search and direct video input while keeping the interface lighter than the standard YouTube experience.

## Features

- Searches and displays YouTube video data.
- Supports direct YouTube video ID/input parsing.
- Uses API calls when a key is available and scraping fallbacks where implemented.
- Includes reusable helpers for rate limiting, favorites, and site metadata.
- Built with the App Router and Tailwind CSS.

## Tech Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- Axios
- react-youtube
- YouTube Data API

## Run

```bash
npm install
npm run dev
```

For API-backed requests, add `YOUTUBE_API_KEY` to your environment.

## Project Structure

- `src/lib/youtube.ts` - YouTube data access
- `src/lib/youtube-input.ts` - video URL/input parsing
- `src/lib/rate-limit.ts` - request throttling helper
- `src/lib/useFavorites.ts` - favorites state helper
- `src/app/` - App Router pages

## Planned Improvements

- Add screenshots or a short demo video.
- Add a short explanation of the API/fallback behavior.
- Add performance notes after a browser audit.

## License

MIT License. See [LICENSE](./LICENSE).
