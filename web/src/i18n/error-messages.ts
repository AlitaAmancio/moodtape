import type { Locale } from './locales';

/** The error page is a Client Component: it gets only these lines, not the whole dictionaries. */
export const ERROR_MESSAGES: Record<Locale, { title: string; text: string; retry: string }> = {
  en: {
    title: 'Something went wrong',
    text: 'The music catalog couldn’t be reached. Try again in a moment.',
    retry: 'Try again',
  },
  pt: {
    title: 'Algo deu errado',
    text: 'Não foi possível acessar o catálogo de músicas. Tente de novo em instantes.',
    retry: 'Tentar de novo',
  },
  es: {
    title: 'Algo salió mal',
    text: 'No se pudo acceder al catálogo de canciones. Inténtalo de nuevo en un momento.',
    retry: 'Intentar de nuevo',
  },
};
