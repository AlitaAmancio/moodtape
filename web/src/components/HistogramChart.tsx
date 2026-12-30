import type { Dictionary } from '@/i18n/dictionaries/en';
import type { Histogram } from '@/lib/types';
import styles from './HistogramChart.module.css';
import { Bone } from './Skeleton';

interface HistogramChartProps {
  t: Dictionary;
  title: string;
  /** What the low and high ends of the axis mean, in words. */
  axis: [string, string];
  histogram: Histogram;
  /** Name of bin `index`, e.g. "0.3–0.4" or "100–120 bpm". */
  binLabel: (index: number) => string;
}

/** Columns in plain HTML and CSS: a hover or focus tooltip per bin, and the same numbers as a table. */
export function HistogramChart({ t, title, axis, histogram, binLabel }: HistogramChartProps) {
  const full = new Intl.NumberFormat(t.intl);
  const compact = new Intl.NumberFormat(t.intl, { notation: 'compact', maximumFractionDigits: 1 });
  const { counts } = histogram;
  const peak = Math.max(...counts);
  const peakIndex = counts.indexOf(peak);

  return (
    <figure className={styles.figure}>
      <figcaption className={styles.title}>{title}</figcaption>
      <div className={styles.plot}>
        {counts.map((count, index) => {
          const tip = t.chart.tip(binLabel(index), full.format(count));
          return (
            <div key={index} className={styles.slot} tabIndex={0} aria-label={tip} data-tip={tip}>
              {index === peakIndex && <span className={styles.peak}>{compact.format(count)}</span>}
              <span className={styles.bar} style={{ height: `${(count / peak) * 100}%` }} />
            </div>
          );
        })}
      </div>
      <div className={styles.axis}>
        <span>{axis[0]}</span>
        <span>{axis[1]}</span>
      </div>
      <details className={styles.details}>
        <summary>{t.chart.showTable}</summary>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">{t.chart.range}</th>
              <th scope="col">{t.chart.tracks}</th>
            </tr>
          </thead>
          <tbody>
            {counts.map((count, index) => (
              <tr key={index}>
                <td>{binLabel(index)}</td>
                <td>{full.format(count)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/** A chart card with blank columns, for the catalog page's loading state. */
export function HistogramSkeleton({ title }: { title: string }) {
  const heights = [40, 60, 75, 85, 70, 55, 45, 35, 25, 20];
  return (
    <figure className={styles.figure} aria-hidden="true">
      <figcaption className={styles.title}>{title}</figcaption>
      <div className={styles.plot}>
        {heights.map((height, index) => (
          <div key={index} className={styles.slot}>
            <span className={styles.skeletonColumn} style={{ height: `${height}%` }}>
              <Bone height="100%" />
            </span>
          </div>
        ))}
      </div>
      <Bone width="100%" height="0.8em" />
      <Bone width="7rem" height="0.85em" />
    </figure>
  );
}
