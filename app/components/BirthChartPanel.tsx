// components/BirthChartPanel.tsx
'use client';

import { useState } from 'react';
import { computeMoonInfo, parseBirthDate, ZODIAC_GLYPHS, formatTime, formatDate, type MoonInfo } from '../lib/astro';

type Props = {
  onJumpToDate: (d: Date) => void;
};

export default function BirthChartPanel({ onJumpToDate }: Props) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [result, setResult] = useState<MoonInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const birthDate = parseBirthDate(input);
    if (!birthDate) {
      setError('Enter a valid date between 1900 and today.');
      setResult(null);
      return;
    }

    setResult(computeMoonInfo(birthDate));
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="pointer-events-auto px-4 py-2 rounded-full border border-white/20 hover:border-white/50 hover:text-white text-white/70 text-xs font-mono transition-colors"
      >
        ✧ What was the Moon like when I was born?
      </button>
    );
  }

  return (
    <div className="pointer-events-auto w-full max-w-md mx-auto rounded-2xl border border-white/15 bg-black/70 backdrop-blur-md p-5 text-white font-mono">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm tracking-wide text-white/90">
          Birth Moon
        </h3>
        <button
          onClick={() => {
            setOpen(false);
            setResult(null);
            setError(null);
          }}
          className="text-white/40 hover:text-white/80 text-lg leading-none transition-colors"
          aria-label="Close"
        >
          ×
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2 items-center">
        <input
          type="date"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          min="1900-01-01"
          max={new Date().toISOString().slice(0, 10)}
          className="flex-1 bg-white/5 border border-white/15 rounded-full px-4 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-white/40 transition-colors [color-scheme:dark]"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-sm text-white/90 transition-colors"
        >
          Reveal
        </button>
      </form>

      {error && (
        <p className="text-red-300/80 text-xs mt-3">{error}</p>
      )}

      {result && (
        <div className="mt-5 space-y-2 text-sm">
          <p className="text-white/50 text-xs uppercase tracking-widest">
            {formatDate(result.date)}
          </p>

          <p className="text-2xl font-light tracking-wide">
            {ZODIAC_GLYPHS[result.sign.sign]}{' '}
            <span className="text-white/90">
              Moon in {result.sign.sign}
            </span>
          </p>

          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-white/70 pt-2 text-xs">
            <p>Phase</p>
            <p className="text-white/90">{result.phaseName}</p>

            <p>Illumination</p>
            <p className="text-white/90">
              {(result.illumination * 100).toFixed(1)}%
            </p>

            <p>Degrees in sign</p>
            <p className="text-white/90">
              {result.sign.degreesInSign.toFixed(1)}°
            </p>

            {result.moonrise && (
              <>
                <p>Moonrise</p>
                <p className="text-white/90">{formatTime(result.moonrise)}</p>
              </>
            )}

            {result.moonset && (
              <>
                <p>Moonset</p>
                <p className="text-white/90">{formatTime(result.moonset)}</p>
              </>
            )}
          </div>

          <p className="text-[10px] text-white/35 leading-snug pt-3">
            Note: the Moon changes signs every ~2.5 days, so births near a
            sign boundary may shift depending on the exact time of day.
          </p>

          <button
            onClick={() => onJumpToDate(result.date)}
            className="mt-3 w-full px-4 py-2 rounded-full border border-white/20 hover:border-white/50 hover:text-white text-white/70 text-xs transition-colors"
          >
            ⟶ View this Moon in 3D
          </button>
        </div>
      )}
    </div>
  );
}