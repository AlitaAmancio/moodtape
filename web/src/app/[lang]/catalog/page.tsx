import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { HistogramChart, HistogramSkeleton } from '@/components/HistogramChart';
import { Bone, LoadingStatus } from '@/components/Skeleton';
import { getDictionary } from '@/i18n/dictionary';
import type { Dictionary } from '@/i18n/dictionaries/en';
import { getCatalog } from '@/lib/api';
import type { Histogram } from '@/lib/types';
import styles from './page.module.css';

const UNIT_FEATURES = ['valence', 'energy', 'danceability', 'acousticness'] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.meta.catalogTitle };
}

export default async function CatalogPage() {
  const t = await getDictionary();
  return (
    <div className={styles.page}>
      <Link href={`/${t.locale}`} className={styles.back}>
        {t.mixtape.newSearch}
      </Link>
      <section>
        <h1 className={styles.title}>{t.catalog.title}</h1>
        <p className={styles.lead}>{t.catalog.lead}</p>
      </section>
      <Suspense fallback={<CatalogSkeleton t={t} />}>
        <CatalogOverview t={t} />
      </Suspense>
    </div>
  );
}

async function CatalogOverview({ t }: { t: Dictionary }) {
  // Rendered per request rather than at build time, so building the site does not need the API running.
  await connection();
  const catalog = await getCatalog();
  if (!catalog) {
    return <p className={styles.lead}>{t.catalog.unavailable}</p>;
  }

  const full = new Intl.NumberFormat(t.intl);
  const { distributions } = catalog;
  const genreCounts = catalog.genres.map((genre) => genre.tracks);
  const topCount = catalog.topArtists[0]?.tracks ?? 1;
  const { missing } = t.catalog;

  return (
    <>
      <dl className={styles.tiles}>
        <Tile label={t.catalog.tracks} value={full.format(catalog.tracks)} />
        <Tile label={t.catalog.artists} value={full.format(catalog.artists)} />
        <Tile label={t.catalog.genres} value={full.format(catalog.genres.length)} />
      </dl>

      <section className={styles.section}>
        <h2 className={styles.heading}>{t.catalog.soundHeading}</h2>
        <p className={styles.note}>{t.catalog.soundNote}</p>
        <div className={styles.charts}>
          {UNIT_FEATURES.map((feature) => {
            const chart = t.catalog.charts[feature];
            return (
              <HistogramChart
                key={feature}
                t={t}
                title={chart.title}
                axis={[chart.low, chart.high]}
                histogram={distributions[feature]}
                binLabel={unitBin(distributions[feature], t.intl)}
              />
            );
          })}
          <HistogramChart
            t={t}
            title={t.catalog.charts.tempo.title}
            axis={[t.chart.under(distributions.tempo.min + 20), t.chart.over(distributions.tempo.max - 20)]}
            histogram={distributions.tempo}
            binLabel={tempoBin(distributions.tempo, t)}
          />
        </div>
      </section>

      <div className={styles.columns}>
        <section className={styles.section}>
          <h2 className={styles.heading}>{t.catalog.topArtists}</h2>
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
          <h2 className={styles.heading}>{t.catalog.missingHeading}</h2>
          <ul className={styles.missing}>
            <li>
              <strong>{missing.notAll.title}</strong>{' '}
              {missing.notAll.text(
                catalog.genres.length,
                full.format(Math.min(...genreCounts)),
                full.format(Math.max(...genreCounts)),
              )}
            </li>
            <li>
              <strong>{missing.notRecent.title}</strong> {missing.notRecent.text}
            </li>
            <li>
              <strong>{missing.looseGenres.title}</strong> {missing.looseGenres.text}
            </li>
            <li>
              <strong>{missing.noBeat.title(full.format(catalog.tracksWithoutTempo))}</strong> {missing.noBeat.text}
            </li>
            <li>
              <strong>{missing.noLyrics.title}</strong> {missing.noLyrics.text}
            </li>
          </ul>
          <p className={styles.note}>
            {t.catalog.lookingFor} <Link href={`/${t.locale}`}>{t.catalog.searchForIt}</Link> {t.catalog.lookingForEnd}
          </p>
        </section>
      </div>

      <section className={styles.section}>
        <h2 className={styles.heading}>{t.catalog.allGenres(catalog.genres.length)}</h2>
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

function CatalogSkeleton({ t }: { t: Dictionary }) {
  const titles = [...UNIT_FEATURES.map((feature) => t.catalog.charts[feature].title), t.catalog.charts.tempo.title];
  return (
    <>
      <LoadingStatus>{t.catalog.loading}</LoadingStatus>
      <div className={styles.tiles} aria-hidden="true">
        {[t.catalog.tracks, t.catalog.artists, t.catalog.genres].map((label) => (
          <div key={label} className={styles.tile}>
            <span className={styles.tileLabel}>{label}</span>
            <Bone width="60%" height="1.8rem" />
          </div>
        ))}
      </div>
      <section className={styles.section} aria-hidden="true">
        <h2 className={styles.heading}>{t.catalog.soundHeading}</h2>
        <p className={styles.note}>{t.catalog.soundNote}</p>
        <div className={styles.charts}>
          {titles.map((title) => (
            <HistogramSkeleton key={title} title={title} />
          ))}
        </div>
      </section>
    </>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.tile}>
      <dt className={styles.tileLabel}>{label}</dt>
      <dd className={styles.tileValue}>{value}</dd>
    </div>
  );
}

function binWidth({ min, max, counts }: Histogram): number {
  return (max - min) / counts.length;
}

/** "0.3–0.4" in English, "0,3–0,4" in Portuguese and Spanish. */
function unitBin(histogram: Histogram, intl: string) {
  const width = binWidth(histogram);
  const decimal = new Intl.NumberFormat(intl, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return (index: number) =>
    `${decimal.format(histogram.min + index * width)}–${decimal.format(histogram.min + (index + 1) * width)}`;
}

function tempoBin(histogram: Histogram, t: Dictionary) {
  const width = binWidth(histogram);
  const last = histogram.counts.length - 1;
  return (index: number) => {
    const from = histogram.min + index * width;
    if (index === 0) return t.chart.under(from + width);
    if (index === last) return t.chart.over(from);
    return t.chart.between(from, from + width);
  };
}
