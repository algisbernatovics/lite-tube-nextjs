# LiteTube SEO and Share Design

## Goal

Improve search and social metadata, fix the broken share action on watch pages, update the canonical domain to `https://ltube.vercel.app`, and remove low-risk UX bugs in the current app shell.

## Scope

- Add shared site configuration for canonical URL generation.
- Strengthen root metadata with canonical, Open Graph, Twitter, and robots defaults.
- Add watch-page metadata based on YouTube video data so shared links render the correct title and description.
- Fix the watch-page share button with Web Share support, clipboard fallback, and visible status feedback.
- Remove or fix broken navigation paths and obvious API failure cases.

## Approach

Use Next.js App Router metadata APIs instead of custom tags in client components. Keep the existing architecture and reuse YouTube API access through a shared server utility so route handlers and metadata generation stay consistent.

## Error Handling

- If `YOUTUBE_API_KEY` is missing, API routes return a clear server error.
- If video metadata fetch fails during `generateMetadata`, the watch page falls back to safe generic metadata instead of breaking rendering.
- If native share is unavailable, use clipboard copy. If clipboard copy fails, show an error message instead of silently doing nothing.

## Validation

- Run lint and production build.
- Verify the watch page emits video-specific metadata.
- Verify the share button works on browsers with and without the Web Share API.
