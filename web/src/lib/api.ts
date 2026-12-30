import 'server-only';
import { cacheLife } from 'next/cache';
import { headers } from 'next/headers';
import { connection } from 'next/server';
import { getLocale } from '@/i18n/dictionary';
import type {
  Catalog,
  RecentRecommendation,
  RecentRecommendationsResponse,
  RecommendationsResponse,
  SearchTracksResponse,
  Track,
} from './types';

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

export async function getCatalog(): Promise<Catalog | null> {
  'use cache';
  cacheLife('hours');
  return getJson<Catalog>(apiUrl('/catalog'));
}

// Recommendations are not cached here: a model answer can take longer than the time Next.js gives
// a "use cache" function to fill. The API caches them instead.

export type RecommendationsResult =
  | { status: 'ok'; data: RecommendationsResponse }
  | { status: 'not-found' }
  /** This visitor asked for too many recommendations (the API answered 429). */
  | { status: 'rate-limited' }
  /** The model could not be reached for a free-text vibe (503). */
  | { status: 'unavailable' };

async function getRecommendations(url: URL): Promise<RecommendationsResult> {
  // The model writes its descriptions and reasons in the visitor's language.
  url.searchParams.set('lang', await getLocale());
  // The API limits requests per client address. It sees this server's address, so the
  // visitor's is passed on, as a proxy would.
  const visitor = (await headers()).get('x-forwarded-for');
  const response = await fetch(url, { headers: visitor ? { 'x-forwarded-for': visitor } : {} });
  switch (response.status) {
    case 404:
      return { status: 'not-found' };
    case 429:
      return { status: 'rate-limited' };
    case 503:
      return { status: 'unavailable' };
  }
  if (!response.ok) {
    throw new Error(`moodtape API answered ${response.status} for ${url.pathname}`);
  }
  return { status: 'ok', data: (await response.json()) as RecommendationsResponse };
}

export function getTrackRecommendations(id: string): Promise<RecommendationsResult> {
  return getRecommendations(apiUrl(`/tracks/${id}/recommendations`));
}

export function getVibeRecommendations(vibe: string): Promise<RecommendationsResult> {
  const url = apiUrl('/recommendations');
  url.searchParams.set('vibe', vibe);
  return getRecommendations(url);
}

/** What other visitors asked for lately. Read at request time; an empty list if the API fails. */
export async function getRecentRecommendations(): Promise<RecentRecommendation[]> {
  await connection();
  const url = apiUrl('/recommendations/recent');
  url.searchParams.set('limit', '6');
  // Only requests made in this language: the model wrote their descriptions in it.
  url.searchParams.set('lang', await getLocale());
  try {
    const data = await getJson<RecentRecommendationsResponse>(url);
    return data?.recent ?? [];
  } catch {
    return [];
  }
}
