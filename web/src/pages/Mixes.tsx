import { Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MixCard } from '../components/Cards';
import { apiGet } from '../lib/api';
import type { Mix } from '../lib/types';

export function MixesPage() {
  const [mixes, setMixes] = useState<Mix[] | null>(null);

  useEffect(() => {
    apiGet<{ mixes: Mix[] }>('/api/mixes')
      .then((data) => setMixes(data.mixes))
      .catch(() => setMixes([]));
  }, []);

  return (
    <div className="space-y-8 pb-4">
      <header className="px-1">
        <p className="flex items-center gap-1.5 text-[0.55rem] uppercase tracking-[0.3em] text-silver-600">
          <Sparkles size={11} className="text-violet-400" /> Curated worlds
        </p>
        <h1 className="mt-2 font-display text-[1.7rem] font-semibold tracking-tight text-white sm:text-[2.2rem]">
          Prism <span className="chrome-text">mixes</span>
        </h1>
        <p className="mt-2 max-w-xl text-xs leading-relaxed text-silver-500">
          Nine hand-cut worlds across genres — each one a live slice of the open network, refreshed as new sounds land.
        </p>
      </header>

      {!mixes ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="shimmer-bg aspect-square rounded-[1.6rem]" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {mixes.map((mix, index) => (
            <div key={mix.id} className="w-full [&>*]:w-full">
              <MixCard mix={mix} index={index} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
