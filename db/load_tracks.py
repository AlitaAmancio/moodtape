"""Load analysis/data/tracks_clean.parquet into the Postgres `tracks` table.

Usage (from the project root, with the database running and migrated):
    npm --prefix api run db:migrate   # the API owns the schema (api/src/database/schema.ts)
    python db/load_tracks.py

Replaces all rows in one transaction, so it can be run again after the notebook re-exports the
data. Connection settings come from .env (defaults match docker-compose.yml).
"""
from pathlib import Path

import numpy as np
import pandas as pd
import psycopg

ROOT = Path(__file__).resolve().parent.parent
PARQUET = ROOT / 'analysis' / 'data' / 'tracks_clean.parquet'

FEATURES = ['danceability', 'energy', 'loudness', 'speechiness', 'acousticness',
            'instrumentalness', 'liveness', 'valence', 'tempo']
COLUMNS = ['track_id', 'track_name', 'artists', 'album_name', 'genres', 'popularity', 'explicit',
           'duration_ms', 'key', 'mode', 'time_signature', *FEATURES, 'features']


def read_env(path=ROOT / '.env'):
    """Minimal .env reader (KEY=value lines)."""
    if not path.exists():
        return {}
    env = {}
    for line in path.read_text().splitlines():
        if '=' in line and not line.lstrip().startswith('#'):
            key, value = line.split('=', 1)
            env[key.strip()] = value.strip()
    return env


def connection_string():
    env = read_env()
    user = env.get('POSTGRES_USER') or 'moodtape'
    password = env.get('POSTGRES_PASSWORD') or 'moodtape'
    db = env.get('POSTGRES_DB') or 'moodtape'
    port = env.get('POSTGRES_PORT') or '5432'
    return f'postgresql://{user}:{password}@localhost:{port}/{db}'


def to_vector(values):
    """pgvector text format: '[0.1,0.2,...]'."""
    return '[' + ','.join(f'{v:.6f}' for v in values) + ']'


def main():
    tracks = pd.read_parquet(PARQUET)
    assert len(tracks['features_scaled'].iloc[0]) == len(FEATURES)
    rows = (
        (r.track_id, r.track_name, list(r.artists), r.album_name, list(r.genres), int(r.popularity),
         bool(r.explicit), int(r.duration_ms), int(r.key), int(r.mode), int(r.time_signature),
         *(float(getattr(r, f)) for f in FEATURES), to_vector(np.asarray(r.features_scaled)))
        for r in tracks.itertuples(index=False)
    )

    with psycopg.connect(connection_string()) as conn:   # one transaction: all rows or none
        conn.execute('TRUNCATE tracks')   # fails if the table is missing: run the migrations first
        with conn.cursor().copy(f"COPY tracks ({', '.join(COLUMNS)}) FROM STDIN") as copy:
            for row in rows:
                copy.write_row(row)
        count = conn.execute('SELECT count(*) FROM tracks').fetchone()[0]

    print(f'Loaded {count:,} tracks')


if __name__ == '__main__':
    main()
