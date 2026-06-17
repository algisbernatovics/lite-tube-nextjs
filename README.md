# Lite Tube Next.js

Live app: [https://ltube.vercel.app](https://ltube.vercel.app)

A Next.js YouTube viewer focused on a cleaner watching/searching experience with typed helpers and fallback data handling.

## Overview

Lite Tube is a portfolio-focused YouTube viewing app built with Next.js, React, and TypeScript. It supports YouTube search and direct video input while keeping the interface lighter than the standard YouTube experience.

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

## Project Structure

- `src/lib/youtube.ts` - YouTube data access
- `src/lib/youtube-input.ts` - video URL/input parsing
- `src/lib/rate-limit.ts` - request throttling helper
- `src/lib/useFavorites.ts` - favorites state helper
- `src/app/` - App Router pages

## Getting Started

Install dependencies and start development:

```bash
npm install
npm run dev
```

Open the local URL shown by Next.js.

For API-backed requests, add `YOUTUBE_API_KEY` to your environment.

## Portfolio Notes

- Shows practical Next.js API integration and typed utility design.
- Demonstrates frontend UX work around third-party video data.
- Includes production deployment experience through Vercel.

## Status

Portfolio-ready Next.js application.
