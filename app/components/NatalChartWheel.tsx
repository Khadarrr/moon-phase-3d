import {
  TROPICAL_SIGNS,
  ZODIAC_GLYPHS,
  type NatalChart,
  type NatalAspectName,
} from '../lib/astro';

type Props = {
  chart: NatalChart;
};

const ASPECT_COLORS: Record<NatalAspectName, string> = {
  Conjunction: '#f3c982',
  Sextile: '#8fd5c4',
  Square: '#f08c83',
  Trine: '#9dc9ed',
  Opposition: '#c4a4e8',
};

function point(longitude: number, radius: number) {
  const radians = ((longitude - 90) * Math.PI) / 180;
  return {
    x: 180 + Math.cos(radians) * radius,
    y: 180 + Math.sin(radians) * radius,
  };
}

function circularDistance(first: number, second: number): number {
  const difference = Math.abs(first - second);
  return Math.min(difference, 360 - difference);
}

function assignPlanetLanes(chart: NatalChart) {
  const lanes: number[][] = [];
  const assignments = new Map<string, number>();

  for (const placement of [...chart.placements].sort(
    (a, b) => a.longitude - b.longitude
  )) {
    let laneIndex = lanes.findIndex((lane) =>
      lane.every(
        (longitude) => circularDistance(longitude, placement.longitude) >= 9
      )
    );

    if (laneIndex === -1) {
      laneIndex = lanes.length;
      lanes.push([]);
    }

    lanes[laneIndex].push(placement.longitude);
    assignments.set(placement.body, Math.max(78, 120 - laneIndex * 10));
  }

  return assignments;
}

export default function NatalChartWheel({ chart }: Props) {
  const planetLanes = assignPlanetLanes(chart);
  const visibleAspects = chart.aspects.slice(0, 12);
  const visibleAspectNames = [
    ...new Set(visibleAspects.map((aspect) => aspect.name)),
  ];

  return (
    <figure className="rounded-xl border border-white/10 bg-[#080b12]/80 p-3">
      <figcaption className="mb-2 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-[10px] uppercase tracking-[0.2em] text-white/55">
          Planetary chart wheel
        </span>
        <span className="text-[9px] text-white/35 sm:text-right">
          Ecliptic positions · tropical
        </span>
      </figcaption>

      <svg
        viewBox="0 0 360 360"
        role="img"
        aria-label="Natal chart wheel showing the twelve tropical zodiac signs, planets, lunar nodes, and closest aspects"
        className="mx-auto block h-auto w-full max-w-[340px]"
      >
        <circle
          cx="180"
          cy="180"
          r="156"
          fill="rgba(255,255,255,0.015)"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth="1"
        />

        {TROPICAL_SIGNS.map((sign, index) => {
          const start = index * 30;
          const end = start + 30;
          const outerStart = point(start, 152);
          const outerEnd = point(end, 152);
          const innerStart = point(start, 119);
          const innerEnd = point(end, 119);
          const label = point(start + 15, 135);
          const path = [
            `M ${outerStart.x} ${outerStart.y}`,
            `A 152 152 0 0 1 ${outerEnd.x} ${outerEnd.y}`,
            `L ${innerEnd.x} ${innerEnd.y}`,
            `A 119 119 0 0 0 ${innerStart.x} ${innerStart.y}`,
            'Z',
          ].join(' ');

          return (
            <g key={sign}>
              <path
                d={path}
                fill={
                  index % 2 === 0
                    ? 'rgba(255,235,190,0.035)'
                    : 'rgba(150,180,220,0.035)'
                }
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="0.7"
              />
              <text
                x={label.x}
                y={label.y}
                fill="rgba(247,239,222,0.76)"
                fontSize="12"
                textAnchor="middle"
                dominantBaseline="central"
              >
                {ZODIAC_GLYPHS[sign]}
              </text>
            </g>
          );
        })}

        <circle
          cx="180"
          cy="180"
          r="116"
          fill="none"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="0.8"
        />
        <circle
          cx="180"
          cy="180"
          r="69"
          fill="rgba(4,7,13,0.72)"
          stroke="rgba(255,255,255,0.15)"
          strokeWidth="0.8"
        />

        {visibleAspects.map((aspect) => {
          const first = chart.placements.find(
            (placement) => placement.body === aspect.first
          );
          const second = chart.placements.find(
            (placement) => placement.body === aspect.second
          );
          if (!first || !second) return null;

          const start = point(first.longitude, 65);
          const end = point(second.longitude, 65);
          return (
            <line
              key={`${aspect.first}-${aspect.second}-${aspect.name}`}
              x1={start.x}
              y1={start.y}
              x2={end.x}
              y2={end.y}
              stroke={ASPECT_COLORS[aspect.name]}
              strokeOpacity="0.62"
              strokeWidth="1.25"
            >
              <title>
                {aspect.first} {aspect.name.toLowerCase()} {aspect.second},{' '}
                {aspect.orb.toFixed(1)} degree orb
              </title>
            </line>
          );
        })}

        {chart.placements.map((placement) => {
          const labelRadius = planetLanes.get(placement.body) ?? 110;
          const marker = point(placement.longitude, 112);
          const label = point(placement.longitude, labelRadius);
          const leaderStart = point(placement.longitude, 116);
          const leaderEnd = point(placement.longitude, labelRadius + 5);

          return (
            <g key={placement.body}>
              <line
                x1={leaderStart.x}
                y1={leaderStart.y}
                x2={leaderEnd.x}
                y2={leaderEnd.y}
                stroke="rgba(255,255,255,0.25)"
                strokeWidth="0.7"
              />
              <circle
                cx={marker.x}
                cy={marker.y}
                r="2.4"
                fill={placement.isRetrograde ? '#f3a295' : '#f6e5bb'}
              />
              <text
                x={label.x}
                y={label.y}
                fill={placement.isRetrograde ? '#f3a295' : '#fff8e9'}
                fontSize="12"
                textAnchor="middle"
                dominantBaseline="central"
                style={{ paintOrder: 'stroke', stroke: '#080b12', strokeWidth: 2 }}
              >
                {placement.glyph}
                <title>
                  {placement.body} in {placement.sign}
                  {placement.isRetrograde ? ', retrograde' : ''}
                </title>
              </text>
            </g>
          );
        })}

        <text
          x="180"
          y="174"
          fill="rgba(255,255,255,0.4)"
          fontSize="8"
          textAnchor="middle"
          letterSpacing="1.4"
        >
          NATAL
        </text>
        <text
          x="180"
          y="190"
          fill="rgba(255,255,255,0.23)"
          fontSize="7"
          textAnchor="middle"
          letterSpacing="1"
        >
          ASPECTS
        </text>
      </svg>

      <div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[9px] text-white/45">
        <span>☉ Planet placement</span>
        {visibleAspectNames.map((name) => (
          <span key={name} className="inline-flex items-center gap-1">
            <span
              aria-hidden="true"
              className="inline-block h-px w-3"
              style={{ backgroundColor: ASPECT_COLORS[name] }}
            />
            {name}
          </span>
        ))}
        <span className="text-rose-200/75">R Retrograde</span>
      </div>
    </figure>
  );
}
