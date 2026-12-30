'use client';

import { useParams } from 'next/navigation';
import { ERROR_MESSAGES } from '@/i18n/error-messages';
import { DEFAULT_LOCALE, hasLocale } from '@/i18n/locales';

export default function Error({ retry }: { error: Error; retry: () => void }) {
  const { lang } = useParams<{ lang: string }>();
  const t = ERROR_MESSAGES[hasLocale(lang) ? lang : DEFAULT_LOCALE];
  return (
    <div>
      <h1>{t.title}</h1>
      <p>{t.text}</p>
      <button type="button" onClick={retry}>
        {t.retry}
      </button>
    </div>
  );
}
