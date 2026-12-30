import { Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { AiService } from '@nestjs/ai';
import type { Track } from '../database/schema.js';
import { toTrackResponse } from '../tracks/track-response.js';
import { AUDIO_FEATURES, type FeatureStats, TracksRepository } from '../tracks/tracks.repository.js';
import { RecentRecommendationsRepository } from './recent-recommendations.repository.js';
import { describePrompt, INSTRUCTIONS, listenerRequest, pickPrompt } from './recommendations.prompts.js';
import {
  type Language,
  picksSchema,
  type RecentRecommendationsResponse,
  type RecommendationsResponse,
  type VibeProfile,
  vibeProfileSchema,
} from './recommendations.schemas.js';

/** Tracks returned per request. */
const COUNT = 10;
/** Candidates the model chooses from: the closest in sound within the chosen genres. */
const POOL_SIZE = 50;
/** Model answers are kept a day, in memory, for at most this many requests. */
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_SIZE = 500;
/** Picks shown per entry of the recent feed. */
const RECENT_PICKS = 3;

interface Catalog {
  genres: string[];
  stats: FeatureStats;
}

@Injectable()
export class RecommendationsService {
  private readonly logger = new Logger(RecommendationsService.name);
  private catalog?: Promise<Catalog>;
  private readonly cache = new Map<string, { expires: number; value: RecommendationsResponse }>();

  constructor(
    private readonly ai: AiService,
    private readonly tracks: TracksRepository,
    private readonly recentRepository: RecentRecommendationsRepository,
  ) {}

  /** Recent model-assisted recommendations that the model judged fit to show to everyone. */
  async recent(limit: number, language: Language): Promise<RecentRecommendationsResponse> {
    const rows = await this.recentRepository.list(limit, language);
    const ids = rows.flatMap((row) => [
      ...(row.referenceTrackId ? [row.referenceTrackId] : []),
      ...row.trackIds.slice(0, RECENT_PICKS),
    ]);
    const byId = new Map((await this.tracks.findByIds([...new Set(ids)])).map((t) => [t.trackId, t]));
    // A track missing after a catalog reload is skipped, and so is an entry left with no picks.
    const recent = rows.flatMap((row) => {
      const reference = row.referenceTrackId ? byId.get(row.referenceTrackId) : undefined;
      const picks = row.trackIds.slice(0, RECENT_PICKS).flatMap((id) => byId.get(id) ?? []);
      if (picks.length === 0 || (row.referenceTrackId && !reference)) {
        return [];
      }
      return [
        {
          createdAt: row.createdAt.toISOString(),
          reference: reference ? toTrackResponse(reference) : null,
          vibe: { description: row.description, genres: row.genres },
          tracks: picks.map(toTrackResponse),
        },
      ];
    });
    return { recent };
  }

  /** A free-text vibe: without the model there is nothing to search with, so its failure is a 503. */
  async forVibe(vibe: string, language: Language): Promise<RecommendationsResponse> {
    return this.cached(`${language}:vibe:${vibe.toLowerCase()}`, () => this.recommendForVibe(vibe, language));
  }

  /** A catalog track: its real audio features are the target; without the model, plain audio similarity. */
  async forTrack(id: string, language: Language): Promise<RecommendationsResponse> {
    return this.cached(`${language}:track:${id}`, () => this.recommendForTrack(id, language));
  }

  private async recommendForVibe(vibe: string, language: Language): Promise<RecommendationsResponse> {
    const reference = listenerRequest(vibe);
    const profile = await this.describe(reference, language);
    if (!profile) {
      throw new ServiceUnavailableException('The recommendation model is unavailable, try again later');
    }
    const target = await this.standardize(profile.features);
    return this.recommend({ reference, profile, target, language });
  }

  private async recommendForTrack(id: string, language: Language): Promise<RecommendationsResponse> {
    const track = await this.tracks.findById(id);
    if (!track) {
      throw new NotFoundException(`Track ${id} not found`);
    }
    const reference = `the song "${track.trackName}" by ${track.artists.join(', ')}`;
    const profile = await this.describe(reference, language);
    return this.recommend({ reference, profile, target: track.features, referenceTrack: track, language });
  }

  private async recommend({
    reference,
    profile,
    target,
    referenceTrack,
    language,
  }: {
    reference: string;
    profile: VibeProfile | null;
    target: number[];
    referenceTrack?: Track;
    language: Language;
  }): Promise<RecommendationsResponse> {
    const excludeId = referenceTrack?.trackId;
    let candidates = await this.tracks.findNearest(target, {
      limit: POOL_SIZE,
      excludeId,
      genres: profile?.genres,
    });
    if (candidates.length < COUNT) {
      // The chosen genres are too narrow for this point: search the whole catalog instead.
      candidates = await this.tracks.findNearest(target, { limit: POOL_SIZE, excludeId });
    }

    const picks = profile ? await this.pick(reference, profile, candidates, language) : null;
    const chosen = picks ?? candidates.slice(0, COUNT).map((track) => ({ track, reason: null }));
    if (profile && picks && isShareable(profile)) {
      await this.share(profile, picks.map(({ track }) => track.trackId), referenceTrack?.trackId ?? null, language);
    }

    return {
      reference: referenceTrack ? toTrackResponse(referenceTrack) : null,
      vibe: profile ? { description: profile.description, genres: profile.genres } : null,
      aiAssisted: picks !== null,
      tracks: chosen.map(({ track, reason }) => ({ ...toTrackResponse(track), reason })),
    };
  }

  /**
   * Each answer costs two model calls of the free tier's quota and takes tens of seconds. Only
   * model-assisted answers are kept: a fallback is retried on the next request.
   */
  private async cached(
    key: string,
    compute: () => Promise<RecommendationsResponse>,
  ): Promise<RecommendationsResponse> {
    const hit = this.cache.get(key);
    if (hit && hit.expires > Date.now()) {
      return hit.value;
    }
    const value = await compute();
    if (value.aiAssisted) {
      this.cache.delete(key);
      this.cache.set(key, { expires: Date.now() + CACHE_TTL_MS, value });
      if (this.cache.size > CACHE_SIZE) {
        // A Map iterates in insertion order: the first key is the oldest entry.
        this.cache.delete(this.cache.keys().next().value!);
      }
    }
    return value;
  }

  /** Adds a request to the public feed. Failing to record it never fails the request. */
  private async share(profile: VibeProfile, trackIds: string[], referenceTrackId: string | null, language: Language) {
    try {
      await this.recentRepository.add({
        language,
        referenceTrackId,
        description: profile.description,
        genres: profile.genres,
        trackIds,
      });
    } catch (error) {
      this.logger.warn(`recording a recent recommendation failed: ${String(error)}`);
    }
  }

  /** Step 1: the model's reading of the reference. Null when the model fails. */
  private async describe(reference: string, language: Language): Promise<VibeProfile | null> {
    const { genres } = await this.loadCatalog();
    try {
      const { object } = await this.ai.generateObject({
        instructions: INSTRUCTIONS,
        prompt: describePrompt(reference, genres, language),
        schema: vibeProfileSchema,
        label: 'describe-vibe',
      });
      // The genre list is in the prompt, not in the schema (the API rejects an enum of 114
      // values), so names the catalog doesn't have are dropped here.
      const valid = object.genres.filter((genre) => genres.includes(genre));
      return { ...object, genres: valid.length > 0 ? valid : genres };
    } catch (error) {
      this.logger.warn(`describe failed: ${String(error)}`);
      return null;
    }
  }

  /** Step 2: the model chooses among real catalog tracks. Null when the model fails. */
  private async pick(reference: string, profile: VibeProfile, candidates: Track[], language: Language) {
    try {
      const { object } = await this.ai.generateObject({
        instructions: INSTRUCTIONS,
        prompt: pickPrompt(reference, profile, candidates, COUNT, language),
        schema: picksSchema,
        label: 'pick-tracks',
      });
      const seen = new Set<number>();
      const picks = object.picks
        .filter(({ id }) => id >= 1 && id <= candidates.length && !seen.has(id) && seen.add(id))
        .slice(0, COUNT)
        .map(({ id, reason }) => ({ track: candidates[id - 1], reason }));
      return picks.length > 0 ? picks : null;
    } catch (error) {
      this.logger.warn(`pick failed: ${String(error)}`);
      return null;
    }
  }

  /** Puts estimated raw features on the scale of the stored vectors. */
  private async standardize(features: VibeProfile['features']): Promise<number[]> {
    const { stats } = await this.loadCatalog();
    return AUDIO_FEATURES.map((feature) => {
      const value = clamp(feature, features[feature]);
      return (value - stats[feature].mean) / stats[feature].std;
    });
  }

  /** Genres and feature statistics change only when the data is reloaded: read them once. */
  private loadCatalog(): Promise<Catalog> {
    this.catalog ??= Promise.all([this.tracks.listGenres(), this.tracks.featureStats()])
      .then(([genres, stats]) => ({ genres, stats }))
      .catch((error: unknown) => {
        this.catalog = undefined; // let the next request try again
        throw error;
      });
    return this.catalog;
  }
}

function clamp(feature: (typeof AUDIO_FEATURES)[number], value: number): number {
  const [min, max] = feature === 'loudness' ? [-60, 5] : feature === 'tempo' ? [30, 250] : [0, 1];
  return Math.min(max, Math.max(min, value));
}

/** Longest description shown in the public feed; the prompt asks for one or two sentences. */
const MAX_SHARED_DESCRIPTION = 300;
/** Links, e-mail addresses, handles and phone-like digit runs: never expected in a description. */
const CONTACT_LIKE = /https?:|www\.|\.(com|net|org|io|br)\b|@|\d[\d\s().-]{6,}\d/i;

/**
 * The model's own judgement, checked in code as well: a request crafted to steer the model can
 * also make it claim the description is shareable.
 */
function isShareable({ shareable, description }: VibeProfile): boolean {
  return shareable && description.length <= MAX_SHARED_DESCRIPTION && !CONTACT_LIKE.test(description);
}
