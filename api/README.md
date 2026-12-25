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

## Structure

```
src/
  database/   Drizzle schema (the tracks table) and the injected database type
  tracks/     controller (HTTP), service (rules, response shape), repository (queries), Zod schemas
drizzle/      generated SQL migrations
test/         end-to-end tests
```
