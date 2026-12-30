# video.xwu.us

Frontend for **uTube**, a small YouTube search/watch app. It talks to the API in the sibling repo [`api.video.xwu.us`](../api.video.xwu.us).

## Stack

- [Vite](https://vite.dev) + [React 19](https://react.dev) + TypeScript
- [React Router 7](https://reactrouter.com)
- [Video.js 8](https://videojs.com) (pinned to the v8 legacy line, which is maintained with security fixes through 2028; the `video.js@10` package contains no player itself and has a different API)
- Custom design tokens and CSS (warm paper light theme, charcoal dark theme, fixed cinema player surround)
- Search via the YouTube Data API (proxied by the backend), local search history and resume state in `localStorage`

## Features

- `/` — home page with search, ideas, recent searches and a local "Continue watching" card
- `/search?q=...` — search results grid/list of lightweight cards with channel, views, date and duration metadata; "More results" pages through the API
- `/watch?v=...&q=...` — watch page with a cinema-skinned Video.js player, metadata, Copy link / Open on YouTube actions and an "Up next" rail from the source search
- Search suggestions with keyboard navigation, persisted light/dark theme (system-first), and a catch-all 404 route
- No feed, autoplay, comments, or voice input

## Development

Requirements: Node.js >= 22 and pnpm. The API must be running (default `http://localhost:4000`).

```sh
pnpm install
pnpm dev
```

Vite serves the app at <http://localhost:5173>.

### Environment variables

Vite only exposes variables prefixed with `VITE_` to the client. Copy `.env.example` to `.env.local` and adjust as needed:

| Variable | Example | Description |
| --- | --- | --- |
| `VITE_API_HOST` | `http://localhost` | API origin |
| `VITE_API_PORT` | `4000` | API port |

The base URL used by the app is `${VITE_API_HOST}:${VITE_API_PORT}/yt`.

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the Vite dev server with HMR |
| `pnpm build` | Typecheck and build the production bundle to `dist/` |
| `pnpm preview` | Preview the production build locally |
| `pnpm typecheck` | Run `tsc --noEmit` |

## Deployment

`pnpm build` outputs static files to `dist/`. The included `vercel.json` sets the output directory to `dist` and adds the SPA fallback (all routes → `index.html`) needed by `/search` and `/watch`.
