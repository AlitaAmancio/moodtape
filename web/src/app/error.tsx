'use client';

export default function Error({ retry }: { error: Error; retry: () => void }) {
  return (
    <div>
      <h1>Something went wrong</h1>
      <p>The music catalog couldn&apos;t be reached. Try again in a moment.</p>
      <button type="button" onClick={retry}>
        Try again
      </button>
    </div>
  );
}
