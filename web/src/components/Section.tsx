import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import clsx from 'clsx';
import { IconButton } from './Controls';

interface SectionProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  scroll?: boolean;
}

export function Section({ title, subtitle, action, children, className, scroll = true }: SectionProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);

  const scrollBy = (direction: 1 | -1) => {
    trackRef.current?.scrollBy({ left: direction * Math.min(trackRef.current.clientWidth * 0.8, 640), behavior: 'smooth' });
  };

  return (
    <section className={clsx('relative', className)}>
      <header className="mb-4 flex items-end justify-between gap-4 px-1">
        <div>
          <h2 className="font-display text-[1.15rem] font-semibold tracking-tight text-silver-100 sm:text-[1.35rem]">{title}</h2>
          {subtitle && <p className="mt-1 text-[0.72rem] text-silver-500 sm:text-xs">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-1.5">
          {action}
          {scroll && (
            <div className="hidden items-center gap-1 md:flex">
              <IconButton label="Scroll left" size="sm" onClick={() => scrollBy(-1)}>
                <ChevronLeft size={16} />
              </IconButton>
              <IconButton label="Scroll right" size="sm" onClick={() => scrollBy(1)}>
                <ChevronRight size={16} />
              </IconButton>
            </div>
          )}
        </div>
      </header>
      <div
        ref={trackRef}
        className={scroll ? 'hide-scrollbar flex gap-3.5 overflow-x-auto pb-2 sm:gap-4' : ''}
      >
        {children}
      </div>
    </section>
  );
}
