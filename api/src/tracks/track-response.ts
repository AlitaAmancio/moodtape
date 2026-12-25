import type { Track } from '../database/schema.js';
import type { TrackResponse } from './tracks.schemas.js';

/** Public shape of a track: internal columns such as the standardized vector stay in the database. */
export function toTrackResponse(track: Track): TrackResponse {
  return {
    id: track.trackId,
    name: track.trackName,
    artists: track.artists,
    album: track.albumName,
    genres: track.genres,
    popularity: track.popularity,
    explicit: track.explicit,
    durationMs: track.durationMs,
    audioFeatures: {
      danceability: track.danceability,
      energy: track.energy,
      loudness: track.loudness,
      speechiness: track.speechiness,
      acousticness: track.acousticness,
      instrumentalness: track.instrumentalness,
      liveness: track.liveness,
      valence: track.valence,
      tempo: track.tempo,
    },
  };
}
