# moodtape API

NestJS API over the `tracks` table (PostgreSQL + pgvector, queried with Drizzle ORM). Setup is described in the [root README](../README.md).

```bash
npm run start:dev    # http://localhost:3000, restarts on changes
npm test             # unit tests
npm run test:e2e     # end-to-end tests, against the local database (migrated and loaded)
npm run db:generate  # new migration after changing src/database/schema.ts
npm run db:migrate   # apply pending migrations
```

## Endpoints

### `GET /tracks/search`

Tracks whose name or artists match the query, best match first. Tolerates typos and ignores accents and case: `brookln baby` finds "Brooklyn Baby", `cassia eller` finds Cássia Eller.

| Parameter | In | Description |
|---|---|---|
| `q` | query | Search text, 2–100 characters (track name, artist, or both) |
| `limit` | query | Number of results, 1–25 (default 10) |

```bash
curl "localhost:3000/tracks/search?q=poltergeist%20banks&limit=3"
```

```json
{ "results": [{ "id": "...", "name": "Poltergeist", "artists": ["BANKS"], "...": "..." }] }
```

Matching uses PostgreSQL's `pg_trgm` extension (trigram similarity) on a generated column that holds the lowercase, accent-free name and artists, with a GIN trigram index. Equally good matches are ordered by popularity.

Errors: `400` when `q` is missing or shorter than 2 characters.

### `GET /tracks/:id/similar`

Tracks closest to the given track on the 9 standardized audio features (Euclidean distance), closest first.

| Parameter | In | Description |
|---|---|---|
| `id` | path | Spotify track ID of the reference track (22 letters and digits) |
| `limit` | query | Number of tracks to return, 1–50 (default 10) |
| `genres` | query | Optional, comma-separated: only tracks in at least one of these genres |

```bash
curl "localhost:3000/tracks/3PWYDDiIbO4gTPArrAtir0/similar?limit=3&genres=indie,indie-pop"
```

```json
{
  "track": { "id": "3PWYDDiIbO4gTPArrAtir0", "name": "Brooklyn Baby", "artists": ["Lana Del Rey"], "...": "..." },
  "similar": [
    { "id": "...", "name": "Cigarette Duet", "artists": ["Princess Chelsea"], "genres": ["indie-pop"], "distance": 0.912, "...": "..." }
  ]
}
```

Each track includes its metadata and raw audio features (`audioFeatures`); the standardized vector used for the search is not exposed.

Errors: `400` for an invalid id or query parameter, `404` for a track that is not in the catalog.

### `GET /recommendations` and `GET /tracks/:id/recommendations`

Ten tracks for a vibe described in free text, or for a catalog track, each with a short reason. The flow, validated in `analysis/vibe_experiment.ipynb`, uses Google Gemini (free tier, `gemini-3.5-flash-lite`) through `@nestjs/ai`:

1. The model describes the reference and picks 3–8 genres from the catalog's list. For a vibe, it also estimates the 9 audio features, which are clamped to their ranges and standardized with the catalog's mean and standard deviation.
2. The target is the reference track's real features, or the estimate for a vibe.
3. The database returns the 50 tracks closest in sound within those genres, or in the whole catalog when the genres hold fewer than 10.
4. The model picks 10 of these 50 and explains each. It only sees numbered candidates, so it cannot suggest a track outside the catalog.

| Parameter | In | Description |
|---|---|---|
| `vibe` | query | `/recommendations` only: the vibe, 3–200 characters |
| `id` | path | `/tracks/:id/recommendations` only: Spotify track ID of the reference track |
| `lang` | query | Language the model writes the description and reasons in: `en` (default), `pt` or `es`. Genre names stay as the catalog spells them |

```bash
curl -G localhost:3000/recommendations --data-urlencode "vibe=melancholic but danceable, for a late-night drive"
```

```json
{
  "reference": null,
  "vibe": { "description": "A moody fusion of poignant emotion and hypnotic rhythm...", "genres": ["deep-house", "synth-pop", "trip-hop"] },
  "aiAssisted": true,
  "tracks": [
    { "id": "...", "name": "Empty Floor", "artists": ["Jan Blomqvist"], "reason": "Hypnotic minimal deep house with emotional vocals, ideal for late-night driving.", "...": "..." }
  ]
}
```

Model calls are retried on rate limits and overloads (`429`, `503`), then moved to a fallback model (`gemini-3.5-flash`), since free-tier quotas are counted per model. If both fail, a track reference falls back to plain audio similarity (`aiAssisted: false`, every `reason` null). A free-text vibe has nothing to search with, so it fails with `503`. A request makes two model calls and takes about 5–10 seconds (30–50 on the fallback model), so model-assisted answers are cached in memory for a day (up to 500 requests); fallback answers are not cached.

Each request may spend two calls of the model's free daily quota, so these routes have limits of their own: 5 requests a minute and 50 a day per client address, and 300 a day for all clients together, a cap that holds even if a client fakes its address. The other routes allow 60 requests a minute per address. Counts are kept in memory.

The web app calls the API from its server, so the API would see one address for every visitor. The web server passes on the visitor's address in `X-Forwarded-For`, and the API trusts that header only from the proxies in `TRUST_PROXY` (default `loopback`: a server on the same machine).

Errors: `400` for an invalid vibe or id, `404` for a track that is not in the catalog, `429` with `Retry-After` (seconds) when a limit is reached, `503` when the model is unavailable for a vibe.

### `GET /recommendations/recent`

What other listeners asked for lately, newest first: for each request, the model's description and genres, the reference track if there was one, and the model's first three picks.

| Parameter | In | Description |
|---|---|---|
| `limit` | query | Number of entries, 1–20 (default 8) |
| `lang` | query | Only requests made in this language (`en` by default, `pt`, `es`): the model wrote their descriptions in it |

Free text typed by a visitor is never stored or shown: the feed shows the model's description, which the prompt keeps free of names and personal details ("music to forget Anna from work" becomes "music for moving on"). A request enters the feed only when the model answered both steps and:

- the model judged its description fit to show (`shareable` in its answer: false for hateful, sexual or violent requests, requests that are not about music, and text that tries to give it instructions);
- the code agrees: the description is at most 300 characters and has no link, e-mail address, handle or phone-like number. A request crafted to steer the model could also make it claim the description is shareable, so this check doesn't rely on the model.

In the prompt, the visitor's text sits between `<listener_request>` tags that the instructions declare to be data, never instructions; angle brackets are removed from it, so it cannot close the tags early. All database queries are parameterized (Drizzle), and the visitor's text never reaches the database.

What a crafted request can make the model do is bounded by the code, not by the model's obedience. The model has no tools: it can't query the database, call other services or trigger actions, only return JSON in a fixed schema that the code validates. Each request makes at most two model calls in a fixed order (no agent loop), each capped at 1,500 output tokens (a normal answer uses about 200-400) and 30 seconds, with at most 3 attempts per model. With the rate limits above, that bounds the quota one visitor, or everyone together, can spend. Every model call's token usage is logged (`AiUsage`). The table keeps the latest 100 entries. Track IDs are not foreign keys, because `db/load_tracks.py` truncates and reloads the tracks; entries whose tracks left the catalog are skipped.

```json
{
  "recent": [
    {
      "createdAt": "2026-12-25T14:37:43.579Z",
      "reference": null,
      "vibe": { "description": "Energetic and bright 1980s electronic music...", "genres": ["synth-pop", "new-wave"] },
      "tracks": [{ "id": "...", "name": "Things Can Only Get Better", "artists": ["Howard Jones"], "...": "..." }]
    }
  ]
}
```

Errors: `400` for an invalid `limit`. This route reads only the database, so it has the general rate limit, not the model's.

### `GET /catalog`

What the catalog holds, for the web's catalog page: the number of tracks and artists, tracks per genre, the ten artists with the most tracks, and histograms of five audio features (valence, energy, danceability and acousticness in ten bins from 0 to 1; tempo in seven bins of 20 bpm from 60 to 200, the edge bins open-ended, without the tracks whose tempo is 0).

```json
{
  "tracks": 81343,
  "artists": 29859,
  "genres": [{ "name": "acoustic", "tracks": 941 }, "..."],
  "topArtists": [{ "name": "Pritam", "tracks": 315 }, "..."],
  "distributions": { "valence": { "min": 0, "max": 1, "counts": [7169, 8988, "..."] }, "...": "..." },
  "tracksWithoutTempo": 145
}
```

All of it is computed in SQL (`unnest` for the genre and artist arrays, `width_bucket` for the bins), about a second over the whole table. The catalog only changes when `db/load_tracks.py` reloads it, so the answer is kept in memory for an hour and shared by every visitor; a failed computation is not kept.

## Structure

```
src/
  database/   Drizzle schema (the tracks table) and the injected database type
  tracks/     controller (HTTP), service (rules, response shape), repository (queries), Zod schemas
  catalog/    the catalog overview: SQL aggregates, cached in memory
  recommendations/  the model-assisted flow: service, prompts, schemas of the model's answers
drizzle/      generated SQL migrations
test/         end-to-end tests
```
