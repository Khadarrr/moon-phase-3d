// components/BirthChartPanel.tsx
'use client';

import { useState } from 'react';
import {
  computeMoonInfo,
  computeNatalChart,
  parseBirthDate,
  summarizeNatalChart,
  TROPICAL_SIGN_PROFILES,
  TRADITIONAL_SIGN_RULERS,
  PLANET_GLYPHS,
  PLANET_THEMES,
  ASPECT_GUIDANCE,
  ZODIAC_GLYPHS,
  formatTime,
  formatDate,
  type AstrologicalElement,
  type AstrologicalModality,
  type MoonInfo,
  type NatalChart,
} from '../lib/astro';
import MoonPhaseIcon from './MoonPhaseIcon';
import NatalChart3D from './NatalChart3D';
import NatalChartWheel from './NatalChartWheel';

const ELEMENT_STYLES: Record<
  AstrologicalElement,
  { note: string; color: string }
> = {
  Fire: { note: 'initiative & expression', color: 'bg-amber-200/80' },
  Earth: { note: 'practicality & grounding', color: 'bg-emerald-200/80' },
  Air: { note: 'ideas & connection', color: 'bg-sky-200/80' },
  Water: { note: 'feeling & intuition', color: 'bg-indigo-200/80' },
};

const MODALITY_NOTES: Record<AstrologicalModality, string> = {
  Cardinal: 'starting and initiating',
  Fixed: 'sustaining and stabilizing',
  Mutable: 'adapting and transitioning',
};

type Props = {
  onJumpToDate: (d: Date) => void;
  onOpenChange?: (open: boolean) => void;
};

export default function BirthChartPanel({
  onJumpToDate,
  onOpenChange,
}: Props) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [birthTime, setBirthTime] = useState('');
  const [result, setResult] = useState<MoonInfo | null>(null);
  const [natalChart, setNatalChart] = useState<NatalChart | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const birthDate = parseBirthDate(input, birthTime || '12:00');
    if (!birthDate) {
      setError('Enter a valid date between 1900 and today.');
      setResult(null);
      setNatalChart(null);
      return;
    }

    setResult(computeMoonInfo(birthDate));
    setNatalChart(computeNatalChart(birthDate));
  };

  const natalMoon = natalChart?.placements.find(
    (placement) => placement.body === 'Moon'
  );
  const natalSun = natalChart?.placements.find(
    (placement) => placement.body === 'Sun'
  );
  const chartDistribution = natalChart
    ? summarizeNatalChart(natalChart.placements)
    : null;
  const retrogradeBodies =
    natalChart?.placements.filter((placement) => placement.isRetrograde) ?? [];

  if (!open) {
    return (
      <button
        onClick={() => {
          setOpen(true);
          onOpenChange?.(true);
        }}
        className="pointer-events-auto px-4 py-2 rounded-full border border-white/20 hover:border-white/50 hover:text-white text-white/70 text-xs font-mono transition-colors"
      >
        ✧ Explore a birth chart
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="birth-chart-title"
      className="fixed inset-0 z-[60] grid place-items-center bg-[#02040a]/85 p-3 backdrop-blur-md md:p-6"
    >
      <div className="pointer-events-auto max-h-[94dvh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/15 bg-black/90 p-4 font-mono text-white shadow-2xl md:p-6">
        <div className="sticky top-0 z-10 -mx-4 -mt-4 mb-4 flex items-center justify-between bg-black/95 px-4 py-3 backdrop-blur-md md:-mx-6 md:-mt-6 md:px-6 md:py-4">
          <h3
            id="birth-chart-title"
            className="text-sm tracking-wide text-white/90"
          >
            Birth Chart
          </h3>
          <button
            onClick={() => {
              setOpen(false);
              onOpenChange?.(false);
              setResult(null);
              setNatalChart(null);
              setError(null);
            }}
            className="text-white/40 transition-colors hover:text-white/80"
            aria-label="Close birth chart"
          >
            ×
          </button>
        </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1 text-[10px] text-white/50">
            <span className="block">Birth date</span>
            <input
              type="date"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              min="1900-01-01"
              max={new Date().toISOString().slice(0, 10)}
              required
              className="w-full bg-white/5 border border-white/15 rounded-full px-3 py-2 text-sm text-white focus:outline-none focus:border-white/40 transition-colors [color-scheme:dark]"
            />
          </label>
          <label className="space-y-1 text-[10px] text-white/50">
            <span className="block">Birth time · optional</span>
            <input
              type="time"
              value={birthTime}
              onChange={(e) => setBirthTime(e.target.value)}
              className="w-full bg-white/5 border border-white/15 rounded-full px-3 py-2 text-sm text-white focus:outline-none focus:border-white/40 transition-colors [color-scheme:dark]"
            />
          </label>
        </div>
        <button
          type="submit"
          className="w-full px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-sm text-white/90 transition-colors"
        >
          Reveal birth chart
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

          {natalSun && natalMoon && (
            <section className="grid grid-cols-1 gap-2 pt-2 sm:grid-cols-2">
              {[
                { placement: natalSun, title: 'Sun · identity & vitality' },
                { placement: natalMoon, title: 'Moon · needs & instincts' },
              ].map(({ placement, title }) => (
                <div
                  key={placement.body}
                  className="rounded-xl border border-amber-100/15 bg-amber-100/[0.035] p-3"
                >
                  <p className="text-[9px] uppercase tracking-[0.18em] text-white/40">
                    {title}
                  </p>
                  <p className="mt-1 text-lg font-light text-white/90">
                    {ZODIAC_GLYPHS[placement.sign]} {placement.sign}
                    <span className="ml-2 text-xs text-white/40">
                      {placement.degreesInSign.toFixed(1)}°
                    </span>
                  </p>
                  <p className="text-[10px] leading-relaxed text-white/45">
                    {TROPICAL_SIGN_PROFILES[placement.sign].themes}.
                  </p>
                </div>
              ))}
            </section>
          )}

          {natalChart && <NatalChart3D chart={natalChart} />}

          {natalChart && <NatalChartWheel chart={natalChart} />}

          {natalChart && (
            <div className="pt-3">
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/45">
                Planets & lunar nodes · tropical zodiac
              </p>
              <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {natalChart.placements.map((placement) => (
                  <div
                    key={placement.body}
                    className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="text-white/55">
                        {placement.glyph} {placement.body}
                      </span>
                      <span className="flex items-center gap-1.5 whitespace-nowrap text-white/90">
                        {ZODIAC_GLYPHS[placement.sign]} {placement.sign}{' '}
                        {placement.degreesInSign.toFixed(1)}°
                        {placement.isRetrograde && (
                          <span
                            className="rounded border border-rose-200/20 px-1 text-[8px] text-rose-200/80"
                            aria-label="Retrograde"
                            title="Retrograde motion"
                          >
                            R
                          </span>
                        )}
                      </span>
                    </div>
                    <p className="mt-1 text-[9px] leading-relaxed text-white/40">
                      {PLANET_THEMES[placement.body]} expressed through{' '}
                      {placement.sign.toLowerCase()} themes of{' '}
                      {TROPICAL_SIGN_PROFILES[placement.sign].themes}.
                    </p>
                    <p className="mt-1 text-[9px] text-white/35">
                      Traditional ruler: {PLANET_GLYPHS[TRADITIONAL_SIGN_RULERS[placement.sign]]}{' '}
                      {TRADITIONAL_SIGN_RULERS[placement.sign]}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {natalChart && chartDistribution && (
            <section className="mt-4 rounded-xl border border-white/10 bg-white/[0.025] p-3">
              <div className="flex items-baseline justify-between gap-3">
                <h4 className="text-[10px] uppercase tracking-[0.2em] text-white/55">
                  Chart pattern
                </h4>
                <span className="text-[9px] text-white/30">
                  10 planets, equal weight
                </span>
              </div>
              <p className="mt-1 text-[9px] text-white/40">
                Retrograde at this time:{' '}
                {retrogradeBodies.length > 0
                  ? retrogradeBodies.map((placement) => placement.body).join(', ')
                  : 'none'}
              </p>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-[9px] uppercase tracking-widest text-white/35">
                    Elements
                  </p>
                  {(
                    ['Fire', 'Earth', 'Air', 'Water'] as const
                  ).map((element) => {
                    const count = chartDistribution.elements[element];
                    return (
                      <div key={element} className="mb-2 last:mb-0">
                        <div className="flex justify-between text-[9px]">
                          <span className="text-white/65">
                            {element}
                            <span className="ml-1 text-white/35">
                              {ELEMENT_STYLES[element].note}
                            </span>
                          </span>
                          <span className="text-white/45">{count}/10</span>
                        </div>
                        <div
                          className="mt-1 h-1 overflow-hidden rounded-full bg-white/10"
                          role="img"
                          aria-label={`${element}: ${count} of 10 placements`}
                        >
                          <div
                            className={`h-full rounded-full ${ELEMENT_STYLES[element].color}`}
                            style={{ width: `${count * 10}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div>
                  <p className="mb-2 text-[9px] uppercase tracking-widest text-white/35">
                    Modalities
                  </p>
                  {(
                    ['Cardinal', 'Fixed', 'Mutable'] as const
                  ).map((modality) => {
                    const count = chartDistribution.modalities[modality];
                    return (
                      <div key={modality} className="mb-2 last:mb-0">
                        <div className="flex justify-between text-[9px]">
                          <span className="text-white/65">
                            {modality}
                            <span className="ml-1 text-white/35">
                              {MODALITY_NOTES[modality]}
                            </span>
                          </span>
                          <span className="text-white/45">{count}/10</span>
                        </div>
                        <div
                          className="mt-1 h-1 overflow-hidden rounded-full bg-white/10"
                          role="img"
                          aria-label={`${modality}: ${count} of 10 placements`}
                        >
                          <div
                            className="h-full rounded-full bg-violet-200/75"
                            style={{ width: `${count * 10}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          <section className="rounded-xl border border-white/10 bg-white/[0.025] p-3">
            <div className="flex items-center gap-3">
              <MoonPhaseIcon
                phaseAngle={result.phaseAngle}
                illumination={result.illumination}
                label={result.phaseName}
              />
              <div className="min-w-0 flex-1">
                <p className="text-[9px] uppercase tracking-[0.18em] text-white/40">
                  Birth Moon
                </p>
                <p className="text-sm text-white/85">{result.phaseName}</p>
                <div
                  className="mt-2 h-1 overflow-hidden rounded-full bg-white/10"
                  role="img"
                  aria-label={`${(result.illumination * 100).toFixed(1)}% illuminated`}
                >
                  <div
                    className="h-full rounded-full bg-amber-100/80"
                    style={{ width: `${result.illumination * 100}%` }}
                  />
                </div>
              </div>
              <p className="text-right text-[10px] text-white/45">
                {(result.illumination * 100).toFixed(1)}%
                <span className="block text-[8px] uppercase tracking-wider">
                  illuminated
                </span>
              </p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-2 text-[10px] text-white/50">
              <p>
                Moon sign:{' '}
                <span className="text-white/80">
                  {natalMoon?.sign ?? result.sign.sign}
                </span>
                <span className="ml-1 text-white/35">
                  {(natalMoon?.degreesInSign ?? result.sign.degreesInSign).toFixed(1)}°
                </span>
              </p>
              <p>
                Phase angle:{' '}
                <span className="text-white/80">
                  {result.phaseAngle.toFixed(1)}°
                </span>
              </p>
              {result.moonrise && (
                <p>
                  Moonrise · London{' '}
                  <span className="text-white/80">
                    {formatTime(result.moonrise, 'Europe/London')}
                  </span>
                </p>
              )}
              {result.moonset && (
                <p>
                  Moonset · London{' '}
                  <span className="text-white/80">
                    {formatTime(result.moonset, 'Europe/London')}
                  </span>
                </p>
              )}
            </div>
          </section>

          {natalChart && (
            <div className="pt-3">
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/45">
                Major aspects · closest first
              </p>
              {natalChart.aspects.length > 0 ? (
                <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {natalChart.aspects.slice(0, 10).map((aspect) => (
                    <li
                      key={`${aspect.first}-${aspect.second}-${aspect.name}`}
                      className="rounded-lg border border-white/10 px-2.5 py-2 text-[10px]"
                    >
                      <div className="flex items-center justify-between gap-2 text-white/75">
                        <span>
                          <span className="text-amber-100/80">
                            {aspect.glyph}
                          </span>{' '}
                          {aspect.first} {aspect.name.toLowerCase()}{' '}
                          {aspect.second}
                        </span>
                        <span className="whitespace-nowrap text-white/35">
                          {aspect.orb.toFixed(1)}° orb
                        </span>
                      </div>
                      <p className="mt-1 text-[9px] leading-relaxed text-white/40">
                        {ASPECT_GUIDANCE[aspect.name]}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-[10px] text-white/45">
                  No major aspects within the selected orbs.
                </p>
              )}
            </div>
          )}

          <p className="text-[10px] text-white/35 leading-snug pt-3">
            Calculated on this device with Astronomy Engine; birth details are
            not sent to an API. Time uses your local timezone; unknown time
            defaults to noon. Rising signs and houses are not included; they
            require an exact birth time and birthplace. These astrology
            interpretations are traditional symbolic descriptions, not
            scientific or medical guidance.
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
    </div>
  );
}