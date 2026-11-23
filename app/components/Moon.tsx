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

  const initialDateParam = params.get('date');
  const initialDate = (() => {
    if (!initialDateParam) return new Date(serverNow);
    const d = new Date(initialDateParam);
    return isNaN(d.getTime()) ? new Date(serverNow) : d;
  })();
  const hasValidInitialDate =
    Boolean(initialDateParam) && !isNaN(new Date(initialDateParam ?? '').getTime());

  const [liveMode, setLiveMode] = useState(!hasValidInitialDate);
  const [date, setDate] = useState<Date>(() => {
    return initialDate;
  });

  const [autoRotate, setAutoRotate] = useState(true);
  const [controls, setControls] = useState<OrbitControls | null>(null);
  const [textureReady, setTextureReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const [birthChartOpen, setBirthChartOpen] = useState(false);
  const info = useMoonData(date);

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

  const copyLink = useCallback(async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }, []);

  const isOphiuchus = info.sign.isOphiuchus;
  const signAccent = isOphiuchus
    ? 'text-cyan-200/95'
    : 'text-amber-100/90';

  return (
    <div className="app-shell relative w-full h-[100dvh] bg-black overflow-hidden">
      <MoonCanvas
        moonInfo={info}
        autoRotate={autoRotate}
        pauseAnimation={birthChartOpen}
        onControlsReady={setControls}
        onTextureReady={() => setTextureReady(true)}
      />
      {!textureReady && (
        <div className="loading-screen absolute inset-0 z-40 grid place-items-center bg-[#02040a]">
          <div className="flex items-center gap-3 text-xs font-mono tracking-[0.24em] text-white/60">
            <span className="loading-moon" />
            CHARTING LUNAR DATA
          </div>
        </div>
      )}

      {/* Info overlay — top left */}
      <div className="lunar-info absolute top-5 left-5 md:top-8 md:left-8 z-10 text-white font-mono pointer-events-none select-none max-w-[min(20rem,calc(100%-2.5rem))]">
        <p className="mb-2 text-[9px] uppercase tracking-[0.34em] text-white/35">Current lunar state</p>
        <h1 className="text-2xl md:text-3xl font-light tracking-wide mb-3">
          {info.phaseName}
        </h1>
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
      <div className="zodiac-widget absolute top-5 right-5 md:top-8 md:right-8 z-10 pointer-events-none select-none">
        <ZodiacRing
          signIndex={info.sign.signIndex}
          longitude={info.sign.longitude}
          size={200}
        />
      </div>

      {/* Bottom controls */}
      <div className="control-dock absolute bottom-0 left-0 right-0 z-20 pb-4 md:pb-7 flex flex-col items-center gap-3 md:gap-4">
        {/* Birth chart panel */}
        <BirthChartPanel
          onJumpToDate={jumpToDate}
          onOpenChange={setBirthChartOpen}
        />

        <div className="action-row flex items-center gap-2 md:gap-4 text-white/70 font-mono text-[10px] md:text-xs select-none">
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
            {copied ? '✓ Link copied' : '⧉ Copy link'}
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