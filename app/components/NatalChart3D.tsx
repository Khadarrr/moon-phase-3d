'use client';

import { Line, OrbitControls, Stars } from '@react-three/drei';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  TROPICAL_SIGNS,
  ZODIAC_GLYPHS,
  type NatalChart,
  type NatalPlacement,
} from '../lib/astro';

type Props = {
  chart: NatalChart;
};

type PositionedBody = {
  placement: NatalPlacement;
  position: [number, number, number];
  radius: number;
  color: string;
};

const BODY_COLORS: Record<NatalPlacement['body'], string> = {
  Sun: '#ffd27c',
  Moon: '#d9dfeb',
  Mercury: '#9ab9d6',
  Venus: '#f0b68f',
  Mars: '#e78376',
  Jupiter: '#d9b48c',
  Saturn: '#dbc99e',
  Uranus: '#8ed4d6',
  Neptune: '#8f9ce0',
  Pluto: '#c69bd1',
  'North Node': '#f3a5cb',
  'South Node': '#bd9de9',
};

const BODY_RADII: Record<NatalPlacement['body'], number> = {
  Sun: 0.34,
  Moon: 0.22,
  Mercury: 0.16,
  Venus: 0.21,
  Mars: 0.19,
  Jupiter: 0.29,
  Saturn: 0.27,
  Uranus: 0.23,
  Neptune: 0.23,
  Pluto: 0.18,
  'North Node': 0.13,
  'South Node': 0.13,
};

const ASPECT_COLORS: Record<string, string> = {
  Conjunction: '#f3c982',
  Sextile: '#8fd5c4',
  Square: '#f08c83',
  Trine: '#9dc9ed',
  Opposition: '#c4a4e8',
};

function chartPoint(
  longitude: number,
  radius: number,
  height = 0
): [number, number, number] {
  const radians = THREE.MathUtils.degToRad(longitude);
  return [
    Math.sin(radians) * radius,
    height,
    Math.cos(radians) * radius,
  ];
}

function assignLanes(placements: readonly NatalPlacement[]) {
  const laneLongitudes: number[][] = [];
  const lanes = new Map<string, number>();

  for (const placement of [...placements].sort(
    (a, b) => a.longitude - b.longitude
  )) {
    const lane = laneLongitudes.findIndex((longitudes) =>
      longitudes.every((longitude) => {
        const distance = Math.abs(longitude - placement.longitude);
        return Math.min(distance, 360 - distance) >= 8;
      })
    );
    const laneIndex = lane === -1 ? laneLongitudes.length : lane;
    if (lane === -1) laneLongitudes.push([]);
    laneLongitudes[laneIndex].push(placement.longitude);
    lanes.set(placement.body, laneIndex);
  }

  return lanes;
}

function makePositionedBodies(chart: NatalChart): PositionedBody[] {
  const lanes = assignLanes(chart.placements);
  return chart.placements.map((placement) => {
    const lane = lanes.get(placement.body) ?? 0;
    const radius = placement.kind === 'node' ? 3.45 : 3.15 + lane * 0.1;
    const height =
      placement.kind === 'node'
        ? placement.body === 'North Node'
          ? 0.35
          : -0.35
        : ((lane % 3) - 1) * 0.18;

    return {
      placement,
      position: chartPoint(placement.longitude, radius, height),
      radius: BODY_RADII[placement.body],
      color: BODY_COLORS[placement.body],
    };
  });
}

function MoonSurface() {
  const texture = useLoader(THREE.TextureLoader, '/moon-1024.jpg');
  const colorTexture = useMemo(() => {
    const copy = texture.clone();
    copy.colorSpace = THREE.SRGBColorSpace;
    copy.anisotropy = 4;
    return copy;
  }, [texture]);

  useEffect(() => {
    return () => colorTexture.dispose();
  }, [colorTexture]);

  return (
    <meshStandardMaterial
      map={colorTexture}
      color="#e5e3dc"
      roughness={0.95}
      metalness={0}
    />
  );
}

function LabelSprite({
  position,
  text,
  color,
  width = 1.2,
}: {
  position: [number, number, number];
  text: string;
  color: string;
  width?: number;
}) {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Unable to render chart labels in this browser.');
    }

    context.font = '32px Arial, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.shadowColor = 'rgba(0,0,0,0.9)';
    context.shadowBlur = 8;
    context.fillStyle = color;
    context.fillText(text, canvas.width / 2, canvas.height / 2);

    const labelTexture = new THREE.CanvasTexture(canvas);
    labelTexture.colorSpace = THREE.SRGBColorSpace;
    return labelTexture;
  }, [text, color]);

  useEffect(() => () => texture?.dispose(), [texture]);

  return (
    <sprite position={position} scale={[width, width * 0.19, 1]}>
      <spriteMaterial
        map={texture ?? undefined}
        color={texture ? '#ffffff' : color}
        transparent
        depthWrite={false}
      />
    </sprite>
  );
}

function ChartBody({
  placement,
  position,
  radius,
  color,
}: PositionedBody) {
  const groupRef = useRef<THREE.Group>(null);
  const { body, sign, isRetrograde } = placement;

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * (body === 'Sun' ? 0.08 : 0.16);
    }
  });

  return (
    <group ref={groupRef} position={position}>
      <mesh>
        <sphereGeometry args={[radius, 32, 32]} />
        {body === 'Moon' ? (
          <Suspense
            fallback={
              <meshStandardMaterial color={color} roughness={0.95} />
            }
          >
            <MoonSurface />
          </Suspense>
        ) : (
          <meshStandardMaterial
            color={color}
            emissive={body === 'Sun' ? '#f2a83c' : color}
            emissiveIntensity={body === 'Sun' ? 1.7 : 0.12}
            roughness={body === 'Sun' ? 0.55 : 0.78}
            metalness={0.04}
          />
        )}
      </mesh>

      {body === 'Saturn' && (
        <mesh rotation={[Math.PI / 2.4, 0.12, 0]}>
          <torusGeometry args={[radius * 1.55, 0.035, 8, 48]} />
          <meshStandardMaterial
            color="#d7c69f"
            emissive="#766449"
            emissiveIntensity={0.18}
            transparent
            opacity={0.85}
          />
        </mesh>
      )}

      {body === 'Sun' && (
        <pointLight color="#ffd18a" intensity={12} distance={5.5} decay={2} />
      )}

      <LabelSprite
        position={[0, radius + 0.22, 0]}
        text={`${body} · ${sign}${isRetrograde ? ' R' : ''}`}
        color={isRetrograde ? '#f3a5cb' : color}
        width={1.05}
      />
    </group>
  );
}

function ChartScene({ chart }: Props) {
  const chartRef = useRef<THREE.Group>(null);
  const bodies = useMemo(() => makePositionedBodies(chart), [chart]);
  const sun = bodies.find(({ placement }) => placement.body === 'Sun');
  const positions = new Map(
    bodies.map(({ placement, position }) => [placement.body, position])
  );

  useFrame(({ clock }) => {
    if (chartRef.current) {
      chartRef.current.rotation.y = Math.sin(clock.elapsedTime * 0.08) * 0.025;
    }
  });

  return (
    <>
      <color attach="background" args={['#050811']} />
      <fog attach="fog" args={['#050811', 12, 23]} />
      <ambientLight intensity={0.7} />
      {sun && (
        <directionalLight
          position={chartPoint(sun.placement.longitude, 8)}
          color="#fff0d3"
          intensity={2.2}
        />
      )}
      <Stars radius={18} depth={22} count={850} factor={2.2} fade speed={0.15} />

      <group ref={chartRef}>
        {[1.45, 2.55, 3.4, 4.3].map((radius, index) => (
          <mesh
            key={radius}
            rotation={[Math.PI / 2, 0, 0]}
            position={[0, index === 3 ? 0 : -0.04, 0]}
          >
            <torusGeometry args={[radius, index === 3 ? 0.014 : 0.008, 6, 144]} />
            <meshBasicMaterial
              color={index === 3 ? '#d9bd82' : '#8292b4'}
              transparent
              opacity={index === 3 ? 0.66 : 0.22}
            />
          </mesh>
        ))}

        {TROPICAL_SIGNS.map((sign, index) => {
          const longitude = index * 30;
          const start = chartPoint(longitude, 2.65);
          const end = chartPoint(longitude, 4.3);
          const label = chartPoint(longitude + 15, 4.56, 0.04);

          return (
            <group key={sign}>
              <Line
                points={[start, end]}
                color="#aebad0"
                lineWidth={0.8}
                transparent
                opacity={0.25}
              />
              <LabelSprite
                position={label}
                text={`${ZODIAC_GLYPHS[sign]} ${sign}`}
                color="#f4e4c4"
                width={1.3}
              />
            </group>
          );
        })}

        {chart.aspects.slice(0, 16).map((aspect) => {
          const start = positions.get(aspect.first);
          const end = positions.get(aspect.second);
          if (!start || !end) return null;

          return (
            <Line
              key={`${aspect.first}-${aspect.second}-${aspect.name}`}
              points={[start, end]}
              color={ASPECT_COLORS[aspect.name]}
              lineWidth={1.2}
              transparent
              opacity={0.52}
            />
          );
        })}

        <mesh>
          <sphereGeometry args={[0.43, 40, 40]} />
          <meshStandardMaterial
            color="#3977aa"
            emissive="#0b2947"
            emissiveIntensity={0.8}
            roughness={0.5}
            metalness={0.15}
          />
        </mesh>
        <mesh scale={1.08}>
          <sphereGeometry args={[0.43, 32, 32]} />
          <meshBasicMaterial
            color="#67b6ee"
            transparent
            opacity={0.08}
            side={THREE.BackSide}
          />
        </mesh>
        <LabelSprite
          position={[0, 0.56, 0]}
          text="Earth · chart center"
          color="#b9ddf5"
          width={1.6}
        />

        {bodies.map((item) => (
          <ChartBody
            key={item.placement.body}
            {...item}
          />
        ))}
      </group>

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        enablePan={false}
        minDistance={6.2}
        maxDistance={13}
        minPolarAngle={0.25}
        maxPolarAngle={Math.PI / 2}
        autoRotate
        autoRotateSpeed={0.2}
      />
    </>
  );
}

export default function NatalChart3D({ chart }: Props) {
  return (
    <section className="overflow-hidden rounded-xl border border-white/10 bg-[#050811]">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-3 pt-3">
        <h4 className="text-[10px] uppercase tracking-[0.2em] text-white/65">
          Your chart in 3D
        </h4>
        <span className="text-[9px] text-white/35">
          Live planetary positions · geocentric
        </span>
      </div>
      <div className="h-[280px] w-full sm:h-[340px] md:h-[420px]">
        <Canvas
          aria-label="Interactive animated 3D natal chart"
          camera={{ position: [0, 5.4, 8.5], fov: 42, near: 0.1, far: 60 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          fallback={
            <div className="grid h-full place-items-center px-6 text-center text-xs text-white/60">
              3D is not available in this browser. Use the chart wheel below.
            </div>
          }
        >
          <ChartScene chart={chart} />
        </Canvas>
      </div>
      <p className="px-3 pb-3 text-center text-[9px] text-white/35">
        Drag to orbit · pinch or scroll to zoom · orbital spacing is illustrative
      </p>
    </section>
  );
}
