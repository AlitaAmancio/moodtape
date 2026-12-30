import { type NextRequest, NextResponse } from 'next/server';
import { DEFAULT_LOCALE, hasLocale, type Locale } from './i18n/locales';

/**
 * The first supported language in the browser's Accept-Language header ("pt-BR,pt;q=0.9,en;q=0.8"),
 * by preference. Region tags count for their language: "es-AR" is Spanish.
 */
function preferredLocale(header: string | null): Locale {
  const languages = (header ?? '')
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().split(';');
      const q = params.find((param) => param.trim().startsWith('q='));
      return { language: tag.split('-')[0].toLowerCase(), quality: q ? Number(q.trim().slice(2)) : 1 };
    })
    .filter(({ quality }) => quality > 0)
    .sort((a, b) => b.quality - a.quality);
  const match = languages.find(({ language }) => hasLocale(language));
  return match ? (match.language as Locale) : DEFAULT_LOCALE;
}

/** Addresses without a language (`/`, or a link shared before the site had languages) go to the visitor's. */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split('/')[1];
  if (hasLocale(first)) {
    return;
  }
  const url = request.nextUrl.clone();
  url.pathname = `/${preferredLocale(request.headers.get('accept-language'))}${pathname === '/' ? '' : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Everything but Next.js internals and files such as /icon.svg.
  matcher: ['/((?!_next|.*\\..*).*)'],
};
