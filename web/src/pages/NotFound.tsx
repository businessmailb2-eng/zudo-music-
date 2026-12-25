import { Link } from 'react-router-dom';
import { BrandMark } from '../components/Brand';

export function NotFoundPage() {
  return (
    <div className="glass mt-6 rounded-[2rem] px-6 py-16 text-center">
      <BrandMark size={48} className="mx-auto" />
      <p className="mt-5 text-[0.55rem] uppercase tracking-[0.3em] text-silver-600">404 · signal lost</p>
      <h1 className="mt-2 font-display text-2xl font-semibold text-white">This frequency does not exist</h1>
      <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-silver-500">
        The page you tuned into has drifted off the network. Head back home and keep the sound going.
      </p>
      <Link to="/" className="mt-6 inline-flex rounded-full bg-white px-5 py-2.5 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-ink-950">
        Back to ZUDO
      </Link>
    </div>
  );
}
