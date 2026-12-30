import Link from 'next/link';
import { getDictionary } from '@/i18n/dictionary';

export default async function NotFound() {
  const t = await getDictionary();
  return (
    <div>
      <h1>{t.notFound.title}</h1>
      <p>{t.notFound.text}</p>
      <Link href={`/${t.locale}`}>{t.notFound.link}</Link>
    </div>
  );
}
