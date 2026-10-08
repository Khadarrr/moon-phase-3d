// components/ZodiacRing.tsx
'use client';

import { ZODIAC_SIGNS, ZODIAC_GLYPHS, ZODIAC_BOUNDARIES } from '../lib/astro';

type Props = {
  signIndex: number;      // 0..12, index into ZODIAC_SIGNS
  longitude: number;      // 0..360, absolute ecliptic longitude
  size?: number;
};

export default function ZodiacRing({
  signIndex,
  longitude,
  size = 200,
}: Props) {
  const radius = size / 2 - 20;
  const cx = size / 2;
  const cy = size / 2;

  // Convert ecliptic longitude (0° at Aries) into an SVG angle.
  // SVG 0° is at 3 o'clock going clockwise, so offset by -90° to put
  // 0° Aries at the top and let the wheel advance clockwise.
  const toRad = (deg: number) => ((deg - 90) * Math.PI) / 180;

  const moonRad = toRad(longitude);
  const moonX = cx + radius * Math.cos(moonRad);
  const moonY = cy + radius * Math.sin(moonRad);

  const activeSign = ZODIAC_SIGNS[signIndex];
  const isOphiuchusActive = activeSign === 'Ophiuchus';

  return (
    <div className="relative">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible"
      >
        {/* Faint outer ring */}
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="1"
        />

        {/* Inner ring */}
        <circle
          cx={cx}
          cy={cy}
          r={radius - 24}
          fill="none"
          stroke="rgba(255,255,255,0.05)"
          strokeWidth="1"
        />

        {/* Active sign wedge */}
        {(() => {
          const boundary = ZODIAC_BOUNDARIES[signIndex];
          const nextBoundary =
            ZODIAC_BOUNDARIES[(signIndex + 1) % ZODIAC_BOUNDARIES.length];
          const startDeg = boundary.start;
          // Handle wrap: if next boundary's start < current, add 360
          let endDeg = nextBoundary.start;
          if (endDeg <= startDeg) endDeg += 360;

          const startRad = toRad(startDeg);
          const endRad = toRad(endDeg);
          const r1 = radius - 24;
          const r2 = radius;

          const x1 = cx + r1 * Math.cos(startRad);
          const y1 = cy + r1 * Math.sin(startRad);
          const x2 = cx + r2 * Math.cos(startRad);
          const y2 = cy + r2 * Math.sin(startRad);
          const x3 = cx + r2 * Math.cos(endRad);
          const y3 = cy + r2 * Math.sin(endRad);
          const x4 = cx + r1 * Math.cos(endRad);
          const y4 = cy + r1 * Math.sin(endRad);

          const largeArc = endDeg - startDeg > 180 ? 1 : 0;

          const d = `M ${x1} ${y1} L ${x2} ${y2} A ${r2} ${r2} 0 ${largeArc} 1 ${x3} ${y3} L ${x4} ${y4} A ${r1} ${r1} 0 ${largeArc} 0 ${x1} ${y1} Z`;

          // Ophiuchus gets a distinct amber/teal treatment.
          const fill = isOphiuchusActive
            ? 'rgba(140, 220, 210, 0.14)'
            : 'rgba(255, 235, 190, 0.10)';
          const stroke = isOphiuchusActive
            ? 'rgba(140, 220, 210, 0.55)'
            : 'rgba(255, 235, 190, 0.40)';

          return (
            <path
              d={d}
              fill={fill}
              stroke={stroke}
              strokeWidth="1"
              strokeDasharray={isOphiuchusActive ? '3 2' : undefined}
            />
          );
        })()}

        {/* Sign dividers + glyphs */}
        {ZODIAC_BOUNDARIES.map((b, i) => {
          const startDeg = b.start;
          const startRad = toRad(startDeg);
          const nextBoundary =
            ZODIAC_BOUNDARIES[(i + 1) % ZODIAC_BOUNDARIES.length];
          let endDeg = nextBoundary.start;
          if (endDeg <= startDeg) endDeg += 360;
          const midDeg = (startDeg + endDeg) / 2;
          const midRad = toRad(midDeg);

          const x1 = cx + (radius - 24) * Math.cos(startRad);
          const y1 = cy + (radius - 24) * Math.sin(startRad);
          const x2 = cx + radius * Math.cos(startRad);
          const y2 = cy + radius * Math.sin(startRad);

          const glyphR = radius - 12;
          const gx = cx + glyphR * Math.cos(midRad);
          const gy = cy + glyphR * Math.sin(midRad);

          const isActive = i === signIndex;
          const isOphiuchus = b.sign === 'Ophiuchus';

          return (
            <g key={b.sign}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="rgba(255,255,255,0.10)"
                strokeWidth="1"
              />
              <text
                x={gx}
                y={gy}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={isActive ? 15 : 12}
                fill={
                  isActive
                    ? isOphiuchus
                      ? 'rgba(140, 220, 210, 1)'
                      : 'rgba(255, 235, 190, 1)'
                    : isOphiuchus
                    ? 'rgba(140, 220, 210, 0.55)'
                    : 'rgba(255,255,255,0.40)'
                }
                style={{
                  fontFamily: 'serif',
                  transition: 'fill 200ms, font-size 200ms',
                }}
              >
                {ZODIAC_GLYPHS[b.sign]}
              </text>
            </g>
          );
        })}

        {/* Moon marker */}
        <circle
          cx={moonX}
          cy={moonY}
          r={5}
          fill={
            isOphiuchusActive
              ? 'rgba(140, 220, 210, 1)'
              : 'rgba(255, 235, 190, 1)'
          }
        />
        <circle
          cx={moonX}
          cy={moonY}
          r={10}
          fill="none"
          stroke={
            isOphiuchusActive
              ? 'rgba(140, 220, 210, 0.35)'
              : 'rgba(255, 235, 190, 0.35)'
          }
          strokeWidth="1"
        />

        {/* Center label */}
        <text
          x={cx}
          y={cy - 6}
          textAnchor="middle"
          fontSize="8"
          fill="rgba(255,255,255,0.30)"
          style={{ fontFamily: 'monospace', letterSpacing: '0.2em' }}
        >
          MOON
        </text>
        <text
          x={cx}
          y={cy + 10}
          textAnchor="middle"
          fontSize="14"
          fill={
            isOphiuchusActive
              ? 'rgba(140, 220, 210, 0.95)'
              : 'rgba(255,255,255,0.85)'
          }
          style={{ fontFamily: 'serif' }}
        >
          {ZODIAC_GLYPHS[activeSign]}
        </text>
      </svg>
    </div>
  );
}