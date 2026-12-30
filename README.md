# moodtape

> Work in progress

Describe the vibe you're in the mood for, such as *"melancholic but danceable, for a late-night drive"*, and get songs that match.

So far the project covers data preparation (cleaning a public dataset of Spotify tracks and choosing the audio features that describe how a track sounds), an experiment showing that audio similarity alone is not enough while combining it with a language model's knowledge of music is, and an API and web app that run that combination: describe a vibe or pick a song, and get ten tracks from the catalog, each with the reason it was picked. The site and the AI's answers are in English, Portuguese and Spanish.

## How it works so far

```
Kaggle dataset (114,000 rows)
        │
        ▼
analysis/moodtape_analysis.ipynb
  • remove duplicates            → 81,343 unique tracks
  • select 9 audio features      → standardize them
  • explore clusters (K-Means)   → describe the catalog
  • nearest-neighbour search     → similar tracks
        │
        ▼
analysis/data/
  tracks_clean.parquet   tracks, metadata and standardized feature vectors
  scaler.json            mean and standard deviation of each feature
        │
        ▼
analysis/vibe_experiment.ipynb
  • audio similarity + genres + LLM pick (Google Gemini)
  • compared with audio-only recommendations
```

## Results

**Data cleaning.** The raw dataset has 114,000 rows, but the same track is listed once per genre it belongs to, and the same song can appear under several Spotify IDs (single and album releases). After removing duplicates and merging their genres, **81,343 unique tracks** remain.

**Features.** Only the 9 continuous audio features are used: danceability, energy, loudness, speechiness, acousticness, instrumentalness, liveness, valence and tempo. Categorical or non-audio columns (`key`, `mode`, `time_signature`, `explicit`, `duration_ms`) showed no meaningful relation to mood and distort distances, so they are kept only as metadata.

**Clusters.** K-Means with **k = 7** (chosen with the elbow method and silhouette score) finds recognizable sound profiles: soft acoustic songs, loud and intense tracks, spoken word, energetic instrumentals, calm instrumentals, upbeat dance tracks and live recordings. Still, every silhouette score is below 0.26: tracks form a **continuum**, not well-separated groups.

**Similarity.** Because of that, similar tracks are found with **k-nearest neighbours** on all 9 standardized features instead of "tracks from the same cluster". The first version of the notebook ranked tracks by distance in a 3D PCA projection. One of its top-5 matches for "Brooklyn Baby" (Lana Del Rey) was a black metal track that, measured on the full features, is the **38,724th** closest track: about as similar as a random one. The full before/after comparison is in [analysis/baseline_results.md](analysis/baseline_results.md).

**Audio similarity is not enough.** Even the true nearest neighbours often feel like a different vibe: for "Brooklyn Baby" they include dubstep, emo and show tunes. Audio features describe how a track sounds, not its style or context.

**Adding a language model.** [analysis/vibe_experiment.ipynb](analysis/vibe_experiment.ipynb) compares three ways of recommending, for three reference songs and one free-text vibe (*"melancholic but danceable, for a late-night drive"*):

| Variant | How it works | Result |
|---|---|---|
| Audio only | 10 nearest tracks on the 9 features | Styles all over the place in every case |
| Audio + genres | Same, restricted to genres the LLM picks from the dataset's 114 | Better, but the dataset's genre labels are noisy |
| Audio + genres + LLM pick | The LLM chooses 10 of the 50 closest tracks in those genres and explains each choice | Coherent lists in all four cases |

The LLM (Google Gemini, free tier) only chooses among real tracks from the catalog, never suggests its own. When the reference is not in the catalog, it estimates the 9 audio features; those estimates are rough, but the genre filter and the final pick compensate. Judged by a listener who knows the reference songs, the picks match the vibe but lean towards **discovery**: mostly unfamiliar tracks, and the familiar ones make sense without being the obvious choice a streaming service would make from listening behaviour.

An earlier check of Last.fm artist tags as a source of style context is in [analysis/lastfm_feasibility.ipynb](analysis/lastfm_feasibility.ipynb): the tags describe style but rarely mood, and their terms of use restrict public use, so they were not adopted.

## Project structure

```
analysis/   Data exploration, cleaning, feature preparation and recommendation experiments (Python notebooks)
api/        NestJS API (TypeScript): track search, similar tracks and AI-assisted recommendations (Google Gemini), database schema and migrations (Drizzle ORM); see api/README.md
db/         Database init scripts and the script that loads the tracks
web/        Next.js front end (React): describe a vibe or search a song, hear the picks with their reasons; see web/README.md
```

The repository is a small monorepo: the root `package.json` only orchestrates the two Node projects (`npm run dev` starts the database, the API and the front end together).

## Running locally

**Data analysis** (Python 3.13):

```bash
python -m venv .venv
.venv/Scripts/activate                  # Windows; on macOS/Linux: source .venv/bin/activate
pip install -r analysis/requirements.txt
nbstripout --install --attributes .gitattributes   # strip notebook outputs on commit
git config core.hooksPath .githooks                # reject commit messages that aren't Conventional Commits
```

Then run `analysis/moodtape_analysis.ipynb` from top to bottom. It downloads the dataset from Kaggle (no credentials needed) and writes the clean files to `analysis/data/`, which is git-ignored.

The experiment notebooks call external APIs and need free keys in `.env` (copy `.env.example`): `GEMINI_API_KEY` for `vibe_experiment.ipynb` and the API's recommendations (create it in a Google Cloud project **without billing**, so it stays on the free tier) and `LASTFM_API_KEY` for `lastfm_feasibility.ipynb`. API responses are cached in `analysis/data/`, so re-running does not call the APIs again.

**Database** (Docker, Node.js 22): a PostgreSQL 17 container with the pgvector extension is defined in `docker-compose.yml`. Tracks are stored in a `tracks` table, with the 9 standardized features in a pgvector `vector(9)` column. The API owns the schema: it is defined with [Drizzle ORM](https://orm.drizzle.team) in [api/src/database/schema.ts](api/src/database/schema.ts), which also explains the indexing choices, and applied through versioned migrations in `api/drizzle/`. The Python script only loads the data.

```bash
cp .env.example .env                    # defaults work out of the box
cp web/.env.example web/.env.local      # where the front end finds the API
npm install                             # installs the root, api/ and web/
docker compose up -d                    # starts Postgres on localhost:5432
npm --prefix api run db:migrate         # creates the tables
python db/load_tracks.py                # loads analysis/data/tracks_clean.parquet (run the notebook first)
```

**App:** with the data loaded, one command starts everything:

```bash
npm run dev    # database (Docker), API on localhost:3000, front end on localhost:3001
```

Drizzle was chosen over TypeORM and Prisma because it supports pgvector natively (a `vector` column type and distance functions such as `l2Distance`), so the similarity query stays typed instead of falling back to raw SQL.

## Known limitations

- Spotify no longer provides audio features to new apps (since November 2024), so they come from a public Kaggle dataset ([Spotify Tracks Attributes and Popularity](https://www.kaggle.com/datasets/melissamonfared/spotify-tracks-attributes-and-popularity)). The catalog is limited to the tracks in that dataset.
- Audio features describe how a track sounds, not its style, era, lyrics or cultural context. Tracks that are close on these features can still feel like a completely different vibe to a listener; the LLM step addresses this, but its quality was judged on only four cases by one listener.
- The LLM knows popular tracks better than obscure ones, so its picks may favour them. It runs on a free tier with daily quotas, and model availability can change. To keep within the quota, the API caches answers for a day and limits recommendations per visitor (5 a minute, 50 a day) and in total (300 a day); rate-limit counts and the cache live in memory, so they reset when the API restarts and are not shared between instances.
- The dataset is not redistributed in this repository; it is downloaded when the notebook runs.
