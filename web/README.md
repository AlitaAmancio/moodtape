# moodtape web

Next.js front end (App Router, React Server Components). Setup is described in the [root README](../README.md); from the repository root, `npm run dev` starts it together with the API.

```bash
npm run dev     # http://localhost:3001 (the API uses 3000)
npm run build
npm run lint
```

`API_URL` (in `.env.local`, see `.env.example`) points to the moodtape API.

## Pages

| Route | What it shows |
|---|---|
| `/` | Search by song or artist; the query lives in the URL (`/?q=brooklyn+baby`), so searches can be shared |
| `/tracks/[id]` | The chosen track and the 10 closest in sound, each with Spotify's embed player |

## How it talks to the API

Pages are Server Components: they call the API from the Next.js server and send ready HTML to the browser. The browser never calls the API directly, so the API's address stays private and the API needs no CORS setup. `src/lib/api.ts` imports `server-only`, which makes the build fail if a browser component ever imports it.

Cache Components is enabled: each page is prerendered as a static shell (title, search form) and the data-dependent parts stream in through `<Suspense>`. API answers are cached for a day with `'use cache'`, since the catalog only changes when the data is reloaded.

## Structure

```
src/
  app/          routes (page.tsx), layout, not-found and error pages
  components/   SearchForm, SpotifyEmbed, Genres
  lib/          API client (server-only) and response types
```

Styles are CSS Modules (one `.module.css` per component, scoped to it) with shared colors as CSS variables in `app/globals.css`.
