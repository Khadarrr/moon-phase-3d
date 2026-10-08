// components/Moon.tsx
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import MoonCanvas from './MoonCanvas';
import DateScrubber from './DateScrubber';
import ZodiacRing from './ZodiacRing';
import BirthChartPanel from './BirthChartPanel';
import { useMoonData } from '../lib/useMoonData';
import { formatTime, formatDate, ZODIAC_GLYPHS } from '../lib/astro';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

type Props = {
  serverNow: string;
};

export default function Moon({ serverNow }: Props) {
  const router = useRouter();
  const params = useSearchParams();

  const [liveMode, setLiveMode] = useState(true);
  const [date, setDate] = useState<Date>(() => {
    const d = new Date(serverNow);
    return isNaN(d.getTime()) ? new Date() : d;
  });

  const [autoRotate, setAutoRotate] = useState(true);
  const [controls, setControls] = useState<OrbitControls | null>(null);
  const info = useMoonData(date);

  // On mount, honour ?date= from the URL if present.
  useEffect(() => {
    const raw = params.get('date');
    if (raw) {
      const d = new Date(raw);
      if (!isNaN(d.getTime())) {
        setDate(d);
        setLiveMode(false);
        return;
      }
    }
    setDate(new Date());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tick forward in real time while in live mode.
  useEffect(() => {
    if (!liveMode) return;
    const id = setInterval(() => setDate(new Date()), 30_000);
    return () => clearInterval(id);
  }, [liveMode]);

  // Sync date to URL.
  useEffect(() => {
    const next = new URLSearchParams(params.toString());
    if (liveMode) {
      next.delete('date');
    } else {
      next.set('date', date.toISOString());
    }
    const qs = next.toString();
    router.replace(qs ? `?${qs}` : '?', { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, liveMode]);

  const handleScrub = useCallback((d: Date) => {
    setLiveMode(false);
    setDate(d);
  }, []);

  const goLive = useCallback(() => {
    setLiveMode(true);
    setDate(new Date());
  }, []);

  const jumpToDate = useCallback((d: Date) => {
    setLiveMode(false);
    setDate(d);
  }, []);

  const resetView = useCallback(() => {
    if (!controls) return;
    controls.object.position.set(0, 0, 3.2);
    controls.target.set(0, 0, 0);
    controls.update();
  }, [controls]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'r' || e.key === 'R') resetView();
      if (e.key === ' ') {
        e.preventDefault();
        setAutoRotate((v) => !v);
      }
      if (e.key === 'l' || e.key === 'L') goLive();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [resetView, goLive]);

  const copyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
    }
  };

  const isOphiuchus = info.sign.isOphiuchus;
  const signAccent = isOphiuchus
    ? 'text-cyan-200/95'
    : 'text-amber-100/90';

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden">
      <MoonCanvas
        moonInfo={info}
        autoRotate={autoRotate}
        onControlsReady={setControls}
      />

      {/* Info overlay — top left */}
      <div className="absolute top-8 left-8 text-white font-mono pointer-events-none select-none max-w-xs">
        <h2 className="text-3xl font-light tracking-wide mb-3">
          {info.phaseName}
        </h2>
        <div className="space-y-1 text-sm text-white/70">
          <p>Illumination: {(info.illumination * 100).toFixed(1)}%</p>
          <p>Phase angle: {info.phaseAngle.toFixed(1)}°</p>
          <p>Date: {formatDate(info.date)}</p>
          {info.moonrise && <p>Moonrise: {formatTime(info.moonrise)}</p>}
          {info.moonset && <p>Moonset: {formatTime(info.moonset)}</p>}
          <p className="text-white/50 pt-2">
            Distance: {Math.round(info.distanceKm).toLocaleString('en-US')} km
          </p>

          {/* Zodiac sign line */}
          <div className={`pt-3 ${signAccent}`}>
            <p className="text-sm">
              {ZODIAC_GLYPHS[info.sign.sign]} Moon in {info.sign.sign}
              <span className="text-white/40 text-xs ml-2">
                {info.sign.degreesInSign.toFixed(1)}°
              </span>
            </p>
            {isOphiuchus && (
              <p className="text-[10px] text-cyan-200/50 mt-1 leading-snug">
                Ophiuchus is astronomically part of the zodiac but
                excluded from traditional astrology.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Zodiac ring — top right */}
      <div className="absolute top-8 right-8 pointer-events-none select-none opacity-90">
        <ZodiacRing
          signIndex={info.sign.signIndex}
          longitude={info.sign.longitude}
          size={200}
        />
      </div>

      {/* Bottom controls */}
      <div className="absolute bottom-0 left-0 right-0 pb-8 flex flex-col items-center gap-5">
        {/* Birth chart panel */}
        <BirthChartPanel onJumpToDate={jumpToDate} />

        <div className="flex items-center gap-4 text-white/70 font-mono text-xs select-none">
          <button
            onClick={() => setAutoRotate((v) => !v)}
            className="pointer-events-auto px-3 py-1.5 rounded-full border border-white/20 hover:border-white/50 hover:text-white transition-colors"
          >
            {autoRotate ? '⏸ Pause rotation' : '▶ Auto-rotate'}
          </button>
          <button
            onClick={resetView}
            className="pointer-events-auto px-3 py-1.5 rounded-full border border-white/20 hover:border-white/50 hover:text-white transition-colors"
          >
            ⟲ Reset view
          </button>
          <button
            onClick={copyLink}
            className="pointer-events-auto px-3 py-1.5 rounded-full border border-white/20 hover:border-white/50 hover:text-white transition-colors"
          >
            ⧉ Copy link
          </button>
        </div>

        <DateScrubber
          date={date}
          onChange={handleScrub}
          onGoLive={goLive}
          liveMode={liveMode}
        />

        <p className="text-white/40 font-mono text-xs">
          Drag to rotate · Scroll to zoom · Right-drag to pan · L for live
        </p>
      </div>
    </div>
  );
}