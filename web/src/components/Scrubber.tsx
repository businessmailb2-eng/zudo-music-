import clsx from 'clsx';
import { useEffect, useState } from 'react';
import { formatTime } from '../lib/format';

interface ScrubberProps {
  value: number;
  max: number;
  onChange: (value: number) => void;
  className?: string;
  showTimes?: boolean;
  label?: string;
}

export function Scrubber({ value, max, onChange, className, showTimes = false, label = 'Seek' }: ScrubberProps) {
  const [dragging, setDragging] = useState(false);
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    if (!dragging) setDraft(value);
  }, [value, dragging]);

  const safeMax = Math.max(max || 0, 1);
  const shown = dragging ? draft : value;
  const progress = Math.min(100, Math.max(0, (shown / safeMax) * 100));

  return (
    <div className={clsx('flex w-full items-center gap-2.5', className)}>
      {showTimes && <span className="w-10 shrink-0 text-right text-[0.66rem] tabular-nums text-silver-500">{formatTime(shown)}</span>}
      <input
        type="range"
        aria-label={label}
        min={0}
        max={safeMax}
        step={0.5}
        value={shown}
        onPointerDown={() => setDragging(true)}
        onPointerUp={() => setDragging(false)}
        onBlur={() => setDragging(false)}
        onChange={(event) => {
          const next = Number(event.target.value);
          setDraft(next);
          onChange(next);
        }}
        style={{ ['--range-progress' as string]: `${progress}%` }}
        className="zudo-range flex-1"
      />
      {showTimes && <span className="w-10 shrink-0 text-[0.66rem] tabular-nums text-silver-500">{formatTime(max)}</span>}
    </div>
  );
}
