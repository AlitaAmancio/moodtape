import type { Metadata } from 'next';
import { Pixelify_Sans } from 'next/font/google';
import Link from 'next/link';
import { CassetteIcon } from '@/components/CassetteIcon';
import './globals.css';
import styles from './layout.module.css';

// Self-hosted by Next.js at build time: no request to Google from the visitor's browser.
const pixel = Pixelify_Sans({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-pixel' });

export const metadata: Metadata = {
  title: 'moodtape',
  description: 'Find songs for the mood you are in.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={pixel.variable}>
      <body>
        <div className={styles.shell}>
          <header className={styles.header}>
            <Link href="/" className={styles.logo}>
              <CassetteIcon />
              moodtape
            </Link>
            <Link href="/catalog" className={styles.nav}>
              Catalog
            </Link>
          </header>
          <main>{children}</main>
          <footer className={styles.footer}>
            Audio features from a public Kaggle dataset of Spotify tracks. Playback by Spotify.
          </footer>
        </div>
      </body>
    </html>
  );
}
