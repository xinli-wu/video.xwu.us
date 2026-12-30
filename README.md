# video.xwu.us

Frontend for **uTube**, a small YouTube search/watch app. It talks to the API in the sibling repo [`api.video.xwu.us`](../api.video.xwu.us).

## Stack

- [Vite](https://vite.dev) + [React 19](https://react.dev) + TypeScript
- [MUI](https://mui.com) (Material UI 9) with light/dark theme switch
- [React Router 7](https://reactrouter.com)
- [Video.js 8](https://videojs.com) (pinned to the v8 legacy line, which is maintained with security fixes through 2028; the `video.js@10` package contains no player itself and has a different API)
- Search via the YouTube Data API (proxied by the backend), voice input via the Web Speech API, search history in `localStorage`

## Features

- `/` — home page with logo and search box (text or voice input)
- `/search?q=...` — search results grid of playable video cards
- `/watch?v=...` — watch page with Video.js player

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

`pnpm build` outputs static files to `dist/`. Serve `dist/` with an SPA fallback (all routes → `index.html`).
