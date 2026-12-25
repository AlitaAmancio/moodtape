import Link from 'next/link';

export default function NotFound() {
  return (
    <div>
      <h1>Song not found</h1>
      <p>This song isn&apos;t in the moodtape catalog.</p>
      <Link href="/">Search for another song</Link>
    </div>
  );
}
