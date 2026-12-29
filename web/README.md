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
| `/` | A vibe form, search by song or artist, and what other visitors asked for lately (as the AI described it); the query lives in the URL (`/?q=brooklyn+baby`), so searches can be shared |
| `/vibe` | Ten tracks the AI picked for a vibe described in free text (`/vibe?vibe=rainy+sunday+morning`), with how it read the vibe and why it picked each track |
| `/tracks/[id]` | The chosen track and ten tracks the AI picked for it, each with its reason |
| `/catalog` | What the catalog holds and what it doesn't: totals, how its tracks spread over five audio features, the artists with the most tracks, all 114 genres, and its known gaps |

When a song is not in the catalog, or the results may not be the one the visitor meant, the search offers to find songs that sound like it: the AI reads the song it knows and picks from the catalog, through the vibe page (`songs that sound like "espresso sabrina"`). It is a button, not a link, so it is never prefetched and the AI is only called when the visitor asks.

Every track is shown with Spotify's embed player. When the AI is unavailable, a track page shows the 10 closest in sound instead and says so; a vibe page asks to try again.

## How it talks to the API

Pages are Server Components: they call the API from the Next.js server and send ready HTML to the browser. The browser never calls the API directly, so the API's address stays private and the API needs no CORS setup. `src/lib/api.ts` imports `server-only`, which makes the build fail if a browser component ever imports it.

Cache Components is enabled: each page is prerendered as a static shell (title, search form) and the data-dependent parts stream in through `<Suspense>`. Search answers are cached for a day and the catalog overview for an hour with `'use cache'`, since the catalog only changes when the data is reloaded; the catalog page still renders per request, so building the site does not need the API. Recommendations are not: a model answer can take longer than the 54 seconds Next.js gives a `'use cache'` function to fill, so the API caches them instead. They are also rate-limited per visitor: the server passes on the visitor's address to the API in `X-Forwarded-For`, and a page shows a message when the limit is reached.

## Structure

```
src/
  app/          routes (page.tsx), layout, not-found and error pages
  components/   SearchForm (song and vibe forms), FindSimilar, HistogramChart, Recommendations, Skeleton, MoodBackground, RecentFeed, Loading, CassetteIcon, SpotifyEmbed, Genres
  lib/          API client (server-only) and response types
```

Styles are CSS Modules (one `.module.css` per component, scoped to it) with shared colors as CSS variables in `app/globals.css`.

The look is a cassette mixtape, a sibling of the VHS tapes in the author's portfolio: the same night palette, the pixel font Pixelify Sans for headings (self-hosted by `next/font`, so the browser makes no request to Google), recommendations as the two sides of a tape (A1-A5, B1-B5) with the AI's reasons as liner notes, and recent requests as tapes on a shelf whose label color follows their genre. Behind each mixtape a glow is drawn from the average audio features of its tracks (`src/lib/mood.ts`): valence sets the color, from cold blue for sad mixtapes to warm amber for happy ones (in OKLCH, with lightness rising so yellow does not turn brown); energy sets how bright it glows and how fast it drifts; the glow swells once per bar at the mixtape's tempo, more for danceable ones; acousticness adds film grain. It is plain CSS driven by custom properties set on the server: no image, no extra request, no tokens, and no client JavaScript. While data loads, each part shows a skeleton in its own shape (blank tapes for the recent feed, blank cards for search results, blank charts for the catalog), built with the real components' layout classes so nothing moves when the content arrives; screen readers hear a status message instead. A mixtape takes the AI 5 to 50 seconds, so its skeleton comes with the turning reels and a message, since a still skeleton that long looks frozen. The reels, the skeletons' shimmer and the glow stop moving for visitors who ask for reduced motion.
