import clsx from 'clsx';
import { useState } from 'react';
import { accentFrom, initials } from '../lib/format';

interface CoverProps {
  src?: string | null;
  seed: string;
  label?: string;
  className?: string;
  rounded?: string;
  showInitials?: boolean;
  imgClassName?: string;
}

export function Cover({ src, seed, label, className, rounded = 'rounded-2xl', showInitials = true, imgClassName }: CoverProps) {
  const [broken, setBroken] = useState(false);
  const [from, to] = accentFrom(seed || label || 'zudo');
  const hasImage = Boolean(src) && !broken;

  return (
    <div
      className={clsx('relative overflow-hidden', rounded, className)}
      style={{ background: `linear-gradient(140deg, ${from}, ${to})` }}
    >
      {hasImage ? (
        <img
          src={src ?? undefined}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setBroken(true)}
          className={clsx('h-full w-full object-cover', imgClassName)}
        />
      ) : (
        <>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(255,255,255,0.35),transparent_55%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(160deg,transparent_35%,rgba(0,0,0,0.45))]" />
          {showInitials && (
            <span className="absolute inset-0 grid place-items-center font-display text-[1.4em] font-semibold text-white/85">
              {initials(label || 'Zudo')}
            </span>
          )}
        </>
      )}
    </div>
  );
}

export function ArtworkMosaic({ artworks, seed, className }: { artworks: string[]; seed: string; className?: string }) {
  if (!artworks.length) return <Cover seed={seed} label={seed} className={className} />;
  if (artworks.length < 4) return <Cover src={artworks[0]} seed={seed} className={className} />;
  return (
    <div className={clsx('grid grid-cols-2 gap-[2px] overflow-hidden rounded-2xl bg-ink-800', className)}>
      {artworks.slice(0, 4).map((art, index) => (
        <img key={`${art}-${index}`} src={art} alt="" loading="lazy" className="h-full w-full object-cover" />
      ))}
    </div>
  );
}
