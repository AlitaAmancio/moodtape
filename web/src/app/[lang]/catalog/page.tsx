import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { HistogramChart, HistogramSkeleton } from '@/components/HistogramChart';
import { Bone, LoadingStatus } from '@/components/Skeleton';
import { getCatalog } from '@/lib/api';
import type { Histogram } from '@/lib/types';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'What’s in the catalog · moodtape',
};

const full = new Intl.NumberFormat('en');

export default function CatalogPage() {
  return (
    <div className={styles.page}>
      <Link href="/" className={styles.back}>
        ← New search
      </Link>
      <section>
        <h1 className={styles.title}>What’s in the catalog</h1>
        <p className={styles.lead}>
          Every recommendation comes from this catalog: a public dataset of Spotify tracks. Here is what it holds, and what
          it doesn’t.
        </p>
      </section>
      <Suspense fallback={<CatalogSkeleton />}>
        <CatalogOverview />
      </Suspense>
    </div>
  );
}

async function CatalogOverview() {
  // Rendered per request rather than at build time, so building the site does not need the API running.
  await connection();
  const catalog = await getCatalog();
  if (!catalog) {
    return <p className={styles.lead}>The catalog is unavailable right now. Try again later.</p>;
  }

  const { distributions } = catalog;
  const genreCounts = catalog.genres.map((genre) => genre.tracks);
  const topCount = catalog.topArtists[0]?.tracks ?? 1;

  return (
    <>
      <dl className={styles.tiles}>
        <Tile label="Tracks" value={catalog.tracks} />
        <Tile label="Artists" value={catalog.artists} />
        <Tile label="Genres" value={catalog.genres.length} />
      </dl>

      <section className={styles.section}>
        <h2 className={styles.heading}>How it sounds</h2>
        <p className={styles.note}>How many tracks sit at each point of the audio features the recommendations compare.</p>
        <div className={styles.charts}>
          <HistogramChart title="Mood (valence)" axis={['sad', 'happy']} histogram={distributions.valence} binLabel={unitBin(distributions.valence)} />
          <HistogramChart title="Energy" axis={['calm', 'intense']} histogram={distributions.energy} binLabel={unitBin(distributions.energy)} />
          <HistogramChart title="Danceability" axis={['hard to dance to', 'danceable']} histogram={distributions.danceability} binLabel={unitBin(distributions.danceability)} />
          <HistogramChart title="Acousticness" axis={['electronic', 'acoustic']} histogram={distributions.acousticness} binLabel={unitBin(distributions.acousticness)} />
          <HistogramChart
            title="Tempo"
            axis={[`under ${distributions.tempo.min + 20} bpm`, `${distributions.tempo.max - 20}+ bpm`]}
            histogram={distributions.tempo}
            binLabel={tempoBin(distributions.tempo)}
          />
        </div>
      </section>

      <div className={styles.columns}>
        <section className={styles.section}>
          <h2 className={styles.heading}>Artists with the most tracks</h2>
          <ol className={styles.bars}>
            {catalog.topArtists.map((artist) => (
              <li key={artist.name} className={styles.barRow}>
                <span className={styles.barName}>{artist.name}</span>
                <span className={styles.barTrack}>
                  <span className={styles.bar} style={{ width: `${(artist.tracks / topCount) * 100}%` }} />
                  <span className={styles.barValue}>{full.format(artist.tracks)}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className={styles.section}>
          <h2 className={styles.heading}>What’s not here</h2>
          <ul className={styles.missing}>
            <li>
              <strong>Not all of Spotify.</strong> The dataset took 1,000 tracks from each of {catalog.genres.length}{' '}
              genres; after removing duplicates, each genre keeps {full.format(Math.min(...genreCounts))} to{' '}
              {full.format(Math.max(...genreCounts))}. So a niche genre has about as many tracks as pop.
            </li>
            <li>
              <strong>No recent releases.</strong> The dataset is a fixed snapshot with no release dates, and new tracks
              can’t be added: Spotify no longer gives new apps the audio features the recommendations compare.
            </li>
            <li>
              <strong>Loose genre labels.</strong> Genres come from how the dataset was collected, so a few tracks sit
              in a surprising one.
            </li>
            <li>
              <strong>{full.format(catalog.tracksWithoutTempo)} tracks without a beat</strong> (tempo 0) are left out
              of the tempo chart.
            </li>
            <li>
              <strong>No lyrics</strong>, by design.
            </li>
          </ul>
          <p className={styles.note}>
            Looking for a song that isn’t here? <Link href="/">Search for it</Link> and the AI can still find catalog
            songs that sound like it.
          </p>
        </section>
      </div>

      <section className={styles.section}>
        <h2 className={styles.heading}>All {catalog.genres.length} genres</h2>
        <ul className={styles.genres}>
          {catalog.genres.map((genre) => (
            <li key={genre.name} className={styles.genre}>
              <span>{genre.name}</span>
              <span className={styles.count}>{full.format(genre.tracks)}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

const CHART_TITLES = ['Mood (valence)', 'Energy', 'Danceability', 'Acousticness', 'Tempo'];

function CatalogSkeleton() {
  return (
    <>
      <LoadingStatus>Reading the shelves…</LoadingStatus>
      <div className={styles.tiles} aria-hidden="true">
        {['Tracks', 'Artists', 'Genres'].map((label) => (
          <div key={label} className={styles.tile}>
            <span className={styles.tileLabel}>{label}</span>
            <Bone width="60%" height="1.8rem" />
          </div>
        ))}
      </div>
      <section className={styles.section} aria-hidden="true">
        <h2 className={styles.heading}>How it sounds</h2>
        <p className={styles.note}>How many tracks sit at each point of the audio features the recommendations compare.</p>
        <div className={styles.charts}>
          {CHART_TITLES.map((title) => (
            <HistogramSkeleton key={title} title={title} />
          ))}
        </div>
      </section>
    </>
  );
}

function Tile({ label, value }: { label: string; value: number }) {
  return (
    <div className={styles.tile}>
      <dt className={styles.tileLabel}>{label}</dt>
      <dd className={styles.tileValue}>{full.format(value)}</dd>
    </div>
  );
}

function binWidth({ min, max, counts }: Histogram): number {
  return (max - min) / counts.length;
}

function unitBin(histogram: Histogram) {
  const width = binWidth(histogram);
  return (index: number) => `${(histogram.min + index * width).toFixed(1)}–${(histogram.min + (index + 1) * width).toFixed(1)}`;
}

function tempoBin(histogram: Histogram) {
  const width = binWidth(histogram);
  const last = histogram.counts.length - 1;
  return (index: number) => {
    const from = histogram.min + index * width;
    if (index === 0) return `under ${from + width} bpm`;
    if (index === last) return `${from}+ bpm`;
    return `${from}–${from + width} bpm`;
  };
}
