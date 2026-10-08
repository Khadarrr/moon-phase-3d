// app/page.tsx
import { Suspense } from 'react';
import Moon from '../app/components/Moon';

export default function Home() {
  // Capture "now" once on the server so SSR and hydration agree.
  const serverNow = new Date().toISOString();

  return (
    <main className="bg-black">
      <Suspense fallback={<div className="w-screen h-screen bg-black" />}>
        <Moon serverNow={serverNow} />
      </Suspense>
    </main>
  );
}