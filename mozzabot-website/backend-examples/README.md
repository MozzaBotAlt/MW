# GAPIM social-posts endpoint example

This is a backend integration example for the separate Express service at `https://gapim.onrender.com`; it is not deployed by the Vercel frontend project. Copy `social-posts-router.example.mjs` into GAPIM as `social-posts-router.mjs`, then mount it with:

```js
import express from "express";
import {
  socialCors,
  socialImageDirectory,
  socialPostsRouter
} from "./social-posts-router.mjs";

const app = express();
app.use(express.json());
app.use("/api", socialCors, socialPostsRouter);
app.use(
  "/uploads/social",
  socialCors,
  express.static(socialImageDirectory, { maxAge: "1y", immutable: true })
);
```

Set these Render environment variables:

- `INSTAGRAM_GRAPH_API_VERSION`: a Graph API version enabled for the Instagram account.
- `INSTAGRAM_USER_ID`: the Instagram professional account ID.
- `INSTAGRAM_ACCESS_TOKEN`: a long-lived token with permission to read account media.
- `SOCIAL_SYNC_TOKEN`: a random secret used only by the sync caller.
- `SOCIAL_STORAGE_DIR`: a path on a mounted Render persistent disk, such as `/var/data/social`.
- `SOCIAL_FRONTEND_ORIGINS`: comma-separated exact origins, including `https://mozzabot.vercel.app` and any required Vercel preview/custom domains.
- `PUBLIC_API_ORIGIN`: `https://gapim.onrender.com`.

The endpoint contract consumed by the static frontend is `GET /api/social-posts`, returning an array with `id`, `label`, `alt`, `permalink`, and `imageUrl`. The `imageUrl` values point to files served from `/uploads/social/`; the service stores media on the persistent disk and serves a generated fallback image when a Graph API image cannot be cached. The newest three media items receive the labels in order: Product update, Behind the build, Community. CORS and `Cross-Origin-Resource-Policy: cross-origin` are enabled for the configured frontend origins so both the JSON and cached image files can be used by Vercel. Configure a scheduled POST to `/api/admin/sync-social-posts` with `Authorization: Bearer <SOCIAL_SYNC_TOKEN>` to refresh the cache. Do not expose the Graph API token or sync token to the frontend.

The frontend reads the live API and retains local fallback cards if GAPIM is unavailable. The live endpoint must be enabled and configured in GAPIM before its posts can replace those fallbacks.
