// components/DateScrubber.tsx
'use client';

import { useMemo } from 'react';
import { findMoonMilestones } from '../lib/astro';

type Props = {
  date: Date;
  onChange: (d: Date) => void;
  onGoLive?: () => void;
  liveMode?: boolean;
};

function formatDayName(d: Date): string {
  return d.toLocaleDateString('en-US', { weekday: 'short' });
}

function formatShortDate(d: Date): string {
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export default function DateScrubber({
  date,
  onChange,
  onGoLive,
  liveMode = false,
}: Props) {
  const today = useMemo(() => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return t;
  }, []);

  // Expand the range to include the current date if it's far from today.
  // Minimum ±180 days, capped at ~50 years to keep milestones reasonable.
  const rangeDays = useMemo(() => {
    const diff = Math.abs(date.getTime() - today.getTime());
    const days = Math.ceil(diff / 86_400_000);
    return Math.max(180, Math.min(days + 30, 18250));
  }, [date, today]);

  const rangeStart = useMemo(() => {
    const d = new Date(today);
    d.setDate(d.getDate() - rangeDays);
    return d;
  }, [today, rangeDays]);

  const rangeEnd = useMemo(() => {
    const d = new Date(today);
    d.setDate(d.getDate() + rangeDays);
    return d;
  }, [today, rangeDays]);

  const milestones = useMemo(
    () => findMoonMilestones(rangeStart, rangeEnd),
    [rangeStart, rangeEnd]
  );

  // Only keep the next upcoming new moon and full moon.
  const nextNew = useMemo(
    () => milestones.find((m) => m.kind === 'new' && m.date >= today),
    [milestones, today]
  );
  const nextFull = useMemo(
    () => milestones.find((m) => m.kind === 'full' && m.date >= today),
    [milestones, today]
  );

  // Full moon positions across the slider (for the background gradient).
  const fullMoonPositions = useMemo(
    () =>
      milestones
        .filter((m) => m.kind === 'full')
        .map((m) => positionOf(m.date, rangeStart, rangeEnd)),
    [milestones, rangeStart, rangeEnd]
  );

  const dayOffset = Math.round(
    (date.getTime() - today.getTime()) / 86_400_000
  );

  const handleSlider = (e: React.ChangeEvent<HTMLInputElement>) => {
    const offset = Number(e.target.value);
    const next = new Date(today);
    next.setDate(next.getDate() + offset);
    onChange(next);
  };

  const setNow = () => {
    if (onGoLive) onGoLive();
    else onChange(new Date());
  };

  // Build the label.
  let label: string;
  if (liveMode) {
    label = '● Live';
  } else if (dayOffset === 0) {
    label = `Today · ${formatDayName(date)}, ${formatShortDate(date)}`;
  } else {
    const sign = dayOffset > 0 ? '+' : '';
    const plural = Math.abs(dayOffset) === 1 ? 'day' : 'days';
    label = `${sign}${dayOffset} ${plural} · ${formatDayName(date)}, ${formatShortDate(date)}`;
  }

  const todayPos = positionOf(today, rangeStart, rangeEnd);
  const nextNewPos = nextNew
    ? positionOf(nextNew.date, rangeStart, rangeEnd)
    : null;
  const nextFullPos = nextFull
    ? positionOf(nextFull.date, rangeStart, rangeEnd)
    : null;

  // Resolve horizontal overlap between the two pills.
  const [newLabelPos, fullLabelPos] = useMemo(() => {
    if (nextNewPos === null || nextFullPos === null) {
      return [nextNewPos, nextFullPos] as const;
    }
    if (nextNewPos <= nextFullPos) {
      const [a, b] = separateLabels(nextNewPos, nextFullPos, 22);
      return [a, b] as const;
    } else {
      const [a, b] = separateLabels(nextFullPos, nextNewPos, 22);
      return [b, a] as const;
    }
  }, [nextNewPos, nextFullPos]);

  return (
    <div className="w-full max-w-xl mx-auto px-4">
      {/* Header row */}
      <div className="flex items-center gap-3 text-white/60 text-[11px] font-mono mb-2">
        <span>{formatShortDate(rangeStart)}</span>
        <div className="flex-1" />
        <span
          className={
            liveMode
              ? 'text-emerald-400'
              : 'text-white/90 text-center whitespace-nowrap'
          }
        >
          {label}
        </span>
        <div className="flex-1" />
        <span>{formatShortDate(rangeEnd)}</span>
      </div>

      {/* Slider with a moon-phase gradient background */}
      <div className="relative w-full h-14">
        {/* Gradient track */}
        <div
          className="absolute left-0 right-0 top-3 h-1.5 -translate-y-1/2 rounded-full overflow-hidden"
          style={{
            background: buildPhaseGradient(fullMoonPositions),
          }}
        />

        {/* Range input sits on top */}
        <input
          type="range"
          min={-rangeDays}
          max={rangeDays}
          step={1}
          value={dayOffset}
          onChange={handleSlider}
          className="absolute left-0 right-0 top-0 w-full bg-transparent accent-white/90 cursor-pointer z-20"
        />

        {/* Today marker */}
        <div
          className="absolute w-[2px] h-4 bg-emerald-400/70 rounded-full pointer-events-none z-10"
          style={{
            left: `${todayPos}%`,
            top: '3px',
            transform: 'translateX(-50%) translateY(-50%)',
          }}
        />

        {/* Next new moon pill */}
        {newLabelPos !== null && nextNew && (
          <div
            className="absolute -translate-x-1/2 pointer-events-none flex flex-col items-center transition-[left] duration-200 ease-out"
            style={{ left: `${newLabelPos}%`, top: '20px' }}
          >
            <div className="w-[1px] h-2 bg-slate-400/60" />
            <div className="px-2 py-[2px] rounded-full bg-slate-800/80 border border-slate-500/40 text-[10px] font-mono text-slate-200 whitespace-nowrap">
              New · {formatShortDate(nextNew.date)}
            </div>
          </div>
        )}

        {/* Next full moon pill */}
        {fullLabelPos !== null && nextFull && (
          <div
            className="absolute -translate-x-1/2 pointer-events-none flex flex-col items-center transition-[left] duration-200 ease-out"
            style={{ left: `${fullLabelPos}%`, top: '20px' }}
          >
            <div className="w-[1px] h-2 bg-amber-300/60" />
            <div className="px-2 py-[2px] rounded-full bg-amber-950/60 border border-amber-400/40 text-[10px] font-mono text-amber-100 whitespace-nowrap">
              Full · {formatShortDate(nextFull.date)}
            </div>
          </div>
        )}
      </div>

      {/* Button row */}
      <div className="flex justify-center mt-2">
        <button
          onClick={setNow}
          disabled={liveMode}
          className="px-3 py-1.5 rounded-full border border-white/20 hover:border-white/50 hover:text-white text-white/70 text-xs font-mono transition-colors disabled:opacity-30 disabled:cursor-default disabled:hover:border-white/20 disabled:hover:text-white/70"
        >
          {liveMode ? '● Following current time' : '↺ Back to live'}
        </button>
      </div>
    </div>
  );
}

// ---- helpers ----

function positionOf(d: Date, start: Date, end: Date): number {
  const total = end.getTime() - start.getTime();
  const offset = d.getTime() - start.getTime();
  return Math.max(0, Math.min(100, (offset / total) * 100));
}

/**
 * Push two labels apart horizontally if they'd overlap.
 */
function separateLabels(
  posA: number,
  posB: number,
  minGap: number
): [number, number] {
  const gap = posB - posA;
  if (gap >= minGap) return [posA, posB];

  const deficit = minGap - gap;
  let a = posA - deficit / 2;
  let b = posB + deficit / 2;

  if (a < 0) {
    b += -a;
    a = 0;
  }
  if (b > 100) {
    a -= b - 100;
    b = 100;
  }
  a = Math.max(0, a);
  b = Math.min(100, b);

  return [a, b];
}

/**
 * Build a CSS linear-gradient string where each full moon adds a
 * bright stop and each new moon is implicitly dark in between.
 */
function buildPhaseGradient(fullMoonPositions: number[]): string {
  const stops: string[] = [];
  const base = 'rgba(120, 130, 160, 0.35)';
  const lit = 'rgba(255, 235, 190, 0.75)';

  stops.push(`${base} 0%`);

  for (const pos of fullMoonPositions) {
    const lo = Math.max(0, pos - 4);
    const hi = Math.min(100, pos + 4);
    stops.push(`${base} ${lo}%`);
    stops.push(`${lit} ${pos}%`);
    stops.push(`${base} ${hi}%`);
  }

  stops.push(`${base} 100%`);

  return `linear-gradient(to right, ${stops.join(', ')})`;
}