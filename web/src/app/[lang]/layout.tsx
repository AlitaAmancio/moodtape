import type { Metadata } from 'next';
import { Pixelify_Sans } from 'next/font/google';
import Link from 'next/link';
import { Suspense } from 'react';
import { CassetteIcon } from '@/components/CassetteIcon';
import { LanguageSwitcher, LanguageSwitcherFallback } from '@/components/LanguageSwitcher';
import { getDictionary } from '@/i18n/dictionary';
import { LOCALES } from '@/i18n/locales';
import '../globals.css';
import styles from './layout.module.css';

// Self-hosted by Next.js at build time: no request to Google from the visitor's browser.
const pixel = Pixelify_Sans({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-pixel' });

export async function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.title,
    description: t.meta.description,
    alternates: { languages: Object.fromEntries(LOCALES.map((locale) => [locale, `/${locale}`])) },
  };
}

export default async function RootLayout({ children }: LayoutProps<'/[lang]'>) {
  const t = await getDictionary();
  return (
    <html lang={t.intl} className={pixel.variable}>
      <body>
        <div className={styles.shell}>
          <header className={styles.header}>
            <Link href={`/${t.locale}`} className={styles.logo}>
              <CassetteIcon />
              moodtape
            </Link>
            <nav className={styles.nav}>
              <Link href={`/${t.locale}/catalog`} className={styles.navLink}>
                {t.layout.catalog}
              </Link>
              {/* The switcher reads the current address in the browser: the fallback links to each home page. */}
              <Suspense fallback={<LanguageSwitcherFallback current={t.locale} label={t.layout.languages} />}>
                <LanguageSwitcher current={t.locale} label={t.layout.languages} />
              </Suspense>
            </nav>
          </header>
          <main>{children}</main>
          <footer className={styles.footer}>{t.layout.footer}</footer>
        </div>
      </body>
    </html>
  );
}
