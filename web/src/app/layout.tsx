import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';
import styles from './layout.module.css';

export const metadata: Metadata = {
  title: 'moodtape',
  description: 'Find songs that sound like the ones you love.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en">
      <body>
        <div className={styles.shell}>
          <header className={styles.header}>
            <Link href="/" className={styles.logo}>
              moodtape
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
