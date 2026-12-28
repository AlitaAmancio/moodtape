import type { AudioFeatures, Track } from './types';

/** How a mixtape sounds, turned into the numbers its background is drawn with. */
export interface Mood {
  /** OKLCH hue: sad mixtapes sit at cold blue, happy ones go around through purple and pink to warm yellow. */
  hue: number;
  /** OKLCH lightness: rises with valence, since a dark yellow reads as olive or brown, not as sunshine. */
  light: number;
  /** Opacity of the colored glow: calm mixtapes barely glow, energetic ones glow bright. */
  glow: number;
  /** One bar (four beats) at the mixtape's average tempo: the glow breathes in time with the music. */
  barSeconds: number;
  /** How much the glow swells on each bar: more for danceable mixtapes. */
  pulse: number;
  /** One turn of the slow drift: energetic mixtapes move faster. */
  driftSeconds: number;
  /** Film grain over the glow: organic texture for acoustic mixtapes, clean for electronic ones. */
  grain: number;
}

// The average of the tracks actually picked, so a track page and a vibe page are drawn the same way.
export function mixtapeMood(tracks: Track[]): Mood | null {
  if (tracks.length === 0) {
    return null;
  }
  const average = (feature: keyof AudioFeatures) =>
    tracks.reduce((sum, track) => sum + track.audioFeatures[feature], 0) / tracks.length;

  const valence = average('valence');
  const energy = average('energy');
  // A few catalog tracks have a tempo of 0 (no beat detected): keep the pulse within a playable range.
  const tempo = Math.min(Math.max(average('tempo'), 60), 180);

  return {
    hue: Math.round(230 + valence * 200) % 360,
    light: round(0.42 + valence * 0.28),
    glow: round(0.3 + energy * 0.35),
    barSeconds: round((4 * 60) / tempo),
    pulse: round(1 + average('danceability') * 0.1),
    driftSeconds: Math.round(90 - energy * 60),
    grain: round(0.05 + average('acousticness') * 0.15),
  };
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
