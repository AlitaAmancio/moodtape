import 'server-only';
import { cacheLife } from 'next/cache';
import type { SearchTracksResponse, SimilarTracksResponse, Track } from './types';

/** Spotify track IDs: 22 letters and digits. */
export const TRACK_ID = /^[0-9A-Za-z]{22}$/;

function apiUrl(path: string): URL {
  const base = process.env.API_URL;
  if (!base) {
    throw new Error('API_URL is not set: copy web/.env.example to web/.env.local');
  }
  return new URL(path, base);
}

/** Parsed JSON, or null when the API answers 404. Other failures throw (shown by error.tsx). */
async function getJson<T>(url: URL): Promise<T | null> {
  const response = await fetch(url);
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`moodtape API answered ${response.status} for ${url.pathname}`);
  }
  return (await response.json()) as T;
}

// The catalog only changes when the data is reloaded, so API answers are cached for a day.

export async function searchTracks(query: string): Promise<Track[]> {
  'use cache';
  cacheLife('days');
  const url = apiUrl('/tracks/search');
  url.searchParams.set('q', query);
  url.searchParams.set('limit', '10');
  const data = await getJson<SearchTracksResponse>(url);
  return data?.results ?? [];
}

export async function getSimilarTracks(id: string): Promise<SimilarTracksResponse | null> {
  'use cache';
  cacheLife('days');
  return getJson<SimilarTracksResponse>(apiUrl(`/tracks/${id}/similar`));
}
