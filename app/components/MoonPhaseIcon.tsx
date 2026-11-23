type Props = {
  phaseAngle: number;
  illumination: number;
  label: string;
};

export default function MoonPhaseIcon({
  phaseAngle,
  illumination,
  label,
}: Props) {
  const radius = 15;
  const terminatorRadius =
    radius * Math.abs(Math.cos((phaseAngle * Math.PI) / 180));
  const innerArcSweep = illumination > 0.5 ? 1 : 0;
  const waxing = phaseAngle < 180;
  const path = [
    `M 18 3`,
    `A ${radius} ${radius} 0 0 1 18 33`,
    `A ${terminatorRadius} ${radius} 0 0 ${innerArcSweep} 18 3`,
    'Z',
  ].join(' ');

  return (
    <svg
      viewBox="0 0 36 36"
      role="img"
      aria-label={`${label}, ${(illumination * 100).toFixed(1)}% illuminated`}
      className="h-10 w-10 shrink-0"
    >
      <circle cx="18" cy="18" r="15" fill="#141a28" />
      <path
        d={path}
        fill="#f3ead4"
        transform={waxing ? undefined : 'translate(36 0) scale(-1 1)'}
      />
      <circle
        cx="18"
        cy="18"
        r="15"
        fill="none"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="0.8"
      />
      <title>{label}</title>
    </svg>
  );
}
