// lib/astro.ts
import {
    Body,
    Illumination,
    Libration,
    MoonPhase,
    SearchRiseSet,
    Observer,
    GeoVector,
    SearchMoonPhase,
    SearchMoonNode,
    NextMoonNode,
    NodeEventKind,
    Ecliptic,
    SunPosition,
  } from 'astronomy-engine';
  
  // -----------------------------------------------------------------------------
  // Zodiac definitions
  // -----------------------------------------------------------------------------
  
  // 13 signs, with Ophiuchus inserted between Scorpio and Sagittarius.
  // Traditional astrology uses 12; astronomy recognises 13.
  export const ZODIAC_SIGNS = [
    'Aries',
    'Taurus',
    'Gemini',
    'Cancer',
    'Leo',
    'Virgo',
    'Libra',
    'Scorpio',
    'Ophiuchus',
    'Sagittarius',
    'Capricorn',
    'Aquarius',
    'Pisces',
  ] as const;
  
  export type ZodiacSign = (typeof ZODIAC_SIGNS)[number];
  
  export const ZODIAC_GLYPHS: Record<ZodiacSign, string> = {
    Aries: '♈',
    Taurus: '♉',
    Gemini: '♊',
    Cancer: '♋',
    Leo: '♌',
    Virgo: '♍',
    Libra: '♎',
    Scorpio: '♏',
    Ophiuchus: '⛎',
    Sagittarius: '♐',
    Capricorn: '♑',
    Aquarius: '♒',
    Pisces: '♓',
  };
  
  // Ecliptic longitude boundaries for each sign (in degrees from 0° Aries).
  // Ophiuchus is deliberately narrower — it's a real constellation spanning
  // roughly Nov 29 to Dec 17 each year, which is about 18° of the ecliptic.
  // The other 12 signs keep their classical 30° arcs where possible.
  type SignBoundary = { sign: ZodiacSign; start: number };
  
  export const ZODIAC_BOUNDARIES: SignBoundary[] = [
    { sign: 'Aries', start: 0 },
    { sign: 'Taurus', start: 30 },
    { sign: 'Gemini', start: 60 },
    { sign: 'Cancer', start: 90 },
    { sign: 'Leo', start: 120 },
    { sign: 'Virgo', start: 150 },
    { sign: 'Libra', start: 180 },
    { sign: 'Scorpio', start: 210 },
    { sign: 'Ophiuchus', start: 248 },       // inserted
    { sign: 'Sagittarius', start: 266 },
    { sign: 'Capricorn', start: 296 },
    { sign: 'Aquarius', start: 326 },
    { sign: 'Pisces', start: 356 },
  ];

  export const TROPICAL_SIGNS = [
    'Aries',
    'Taurus',
    'Gemini',
    'Cancer',
    'Leo',
    'Virgo',
    'Libra',
    'Scorpio',
    'Sagittarius',
    'Capricorn',
    'Aquarius',
    'Pisces',
  ] as const;

  export type TropicalSign = (typeof TROPICAL_SIGNS)[number];

  export type AstrologicalElement = 'Fire' | 'Earth' | 'Air' | 'Water';
  export type AstrologicalModality = 'Cardinal' | 'Fixed' | 'Mutable';

  export const TROPICAL_SIGN_PROFILES: Record<
    TropicalSign,
    {
      element: AstrologicalElement;
      modality: AstrologicalModality;
      themes: string;
    }
  > = {
    Aries: { element: 'Fire', modality: 'Cardinal', themes: 'initiative, courage, and direct action' },
    Taurus: { element: 'Earth', modality: 'Fixed', themes: 'stability, patience, and tangible comfort' },
    Gemini: { element: 'Air', modality: 'Mutable', themes: 'curiosity, communication, and flexibility' },
    Cancer: { element: 'Water', modality: 'Cardinal', themes: 'care, emotional sensitivity, and protection' },
    Leo: { element: 'Fire', modality: 'Fixed', themes: 'creative expression, loyalty, and visibility' },
    Virgo: { element: 'Earth', modality: 'Mutable', themes: 'discernment, service, and practical refinement' },
    Libra: { element: 'Air', modality: 'Cardinal', themes: 'partnership, balance, and diplomacy' },
    Scorpio: { element: 'Water', modality: 'Fixed', themes: 'depth, focus, and transformation' },
    Sagittarius: { element: 'Fire', modality: 'Mutable', themes: 'exploration, meaning, and open horizons' },
    Capricorn: { element: 'Earth', modality: 'Cardinal', themes: 'structure, responsibility, and long-range goals' },
    Aquarius: { element: 'Air', modality: 'Fixed', themes: 'independent thought, community, and innovation' },
    Pisces: { element: 'Water', modality: 'Mutable', themes: 'empathy, imagination, and sensitivity' },
  };

  export function getTropicalSign(longitude: number): {
    sign: TropicalSign;
    signIndex: number;
    degreesInSign: number;
  } {
    const normalizedLongitude = ((longitude % 360) + 360) % 360;
    const signIndex = Math.floor(normalizedLongitude / 30);
    return {
      sign: TROPICAL_SIGNS[signIndex],
      signIndex,
      degreesInSign: normalizedLongitude - signIndex * 30,
    };
  }
  
  export type MoonSignInfo = {
    longitude: number;      // 0..360, ecliptic longitude
    sign: ZodiacSign;
    signIndex: number;      // 0..12
    degreesInSign: number;  // 0..30 (or up to ~18 for Ophiuchus)
    isOphiuchus: boolean;
  };
  
  export function getMoonSign(date: Date): MoonSignInfo {
    const longitude = geocentricEclipticLongitude(Body.Moon, date);
  
    // Walk the boundaries from the last back to the first to find the
    // active sign. Handles the wrap at 360 → 0 correctly.
    for (let i = ZODIAC_BOUNDARIES.length - 1; i >= 0; i--) {
      if (longitude >= ZODIAC_BOUNDARIES[i].start) {
        const sign = ZODIAC_BOUNDARIES[i].sign;
        const signIndex = ZODIAC_SIGNS.indexOf(sign);
        const degreesInSign = longitude - ZODIAC_BOUNDARIES[i].start;
        return {
          longitude,
          sign,
          signIndex,
          degreesInSign,
          isOphiuchus: sign === 'Ophiuchus',
        };
      }
    }
  
    // Fallback (should not happen)
    return {
      longitude,
      sign: 'Aries',
      signIndex: 0,
      degreesInSign: longitude,
      isOphiuchus: false,
    };
  }
  
  // -----------------------------------------------------------------------------
  // Moon info
  // -----------------------------------------------------------------------------
  
  export type MoonInfo = {
    date: Date;
    phaseAngle: number;
    illumination: number;
    phaseName: string;
    libration: { lat: number; lon: number };
    distanceKm: number;
    moonrise: Date | null;
    moonset: Date | null;
    sign: MoonSignInfo;
  };
  
  export type MoonMilestone = {
    date: Date;
    kind: 'new' | 'full';
  };

  export type NatalBody =
    | 'Sun'
    | 'Moon'
    | 'Mercury'
    | 'Venus'
    | 'Mars'
    | 'Jupiter'
    | 'Saturn'
    | 'Uranus'
    | 'Neptune'
    | 'Pluto'
    | 'North Node'
    | 'South Node';

  export type NatalPlanet = Exclude<NatalBody, 'North Node' | 'South Node'>;

  export const PLANET_THEMES: Record<NatalBody, string> = {
    Sun: 'identity and vitality',
    Moon: 'emotional needs and habits',
    Mercury: 'thinking and communication',
    Venus: 'affection and values',
    Mars: 'drive and assertion',
    Jupiter: 'growth and beliefs',
    Saturn: 'responsibility and boundaries',
    Uranus: 'change and independence',
    Neptune: 'imagination and ideals',
    Pluto: 'power and transformation',
    'North Node': 'growth and unfamiliar directions',
    'South Node': 'familiar patterns and release',
  };

  export const PLANET_GLYPHS: Record<NatalBody, string> = {
    Sun: '☉',
    Moon: '☾',
    Mercury: '☿',
    Venus: '♀',
    Mars: '♂',
    Jupiter: '♃',
    Saturn: '♄',
    Uranus: '♅',
    Neptune: '♆',
    Pluto: '♇',
    'North Node': '☊',
    'South Node': '☋',
  };

  export const TRADITIONAL_SIGN_RULERS: Record<TropicalSign, NatalPlanet> = {
    Aries: 'Mars',
    Taurus: 'Venus',
    Gemini: 'Mercury',
    Cancer: 'Moon',
    Leo: 'Sun',
    Virgo: 'Mercury',
    Libra: 'Venus',
    Scorpio: 'Mars',
    Sagittarius: 'Jupiter',
    Capricorn: 'Saturn',
    Aquarius: 'Saturn',
    Pisces: 'Jupiter',
  };

  export type NatalAspectName =
    | 'Conjunction'
    | 'Sextile'
    | 'Square'
    | 'Trine'
    | 'Opposition';

  export const ASPECT_GUIDANCE: Record<NatalAspectName, string> = {
    Conjunction: 'The two planetary themes combine and intensify.',
    Sextile: 'The themes can support each other when actively used.',
    Square: 'The themes may create friction that calls for adjustment.',
    Trine: 'The themes tend to cooperate with relative ease.',
    Opposition: 'The themes may pull in different directions and invite balance.',
  };

  export type NatalPlacement = {
    body: NatalBody;
    kind: 'planet' | 'node';
    glyph: string;
    longitude: number;
    sign: TropicalSign;
    degreesInSign: number;
    isRetrograde: boolean;
  };

  export type NatalAspect = {
    first: NatalBody;
    second: NatalBody;
    name: NatalAspectName;
    glyph: string;
    angle: number;
    orb: number;
  };

  export type NatalChart = {
    placements: NatalPlacement[];
    aspects: NatalAspect[];
  };

  export type NatalDistribution = {
    elements: Record<AstrologicalElement, number>;
    modalities: Record<AstrologicalModality, number>;
  };

  export function summarizeNatalChart(
    placements: readonly NatalPlacement[]
  ): NatalDistribution {
    const distribution: NatalDistribution = {
      elements: { Fire: 0, Earth: 0, Air: 0, Water: 0 },
      modalities: { Cardinal: 0, Fixed: 0, Mutable: 0 },
    };

    for (const placement of placements) {
      if (placement.kind !== 'planet') continue;
      const profile = TROPICAL_SIGN_PROFILES[placement.sign];
      distribution.elements[profile.element] += 1;
      distribution.modalities[profile.modality] += 1;
    }

    return distribution;
  }

  const NATAL_BODIES = [
    { body: Body.Sun, name: 'Sun' },
    { body: Body.Moon, name: 'Moon' },
    { body: Body.Mercury, name: 'Mercury' },
    { body: Body.Venus, name: 'Venus' },
    { body: Body.Mars, name: 'Mars' },
    { body: Body.Jupiter, name: 'Jupiter' },
    { body: Body.Saturn, name: 'Saturn' },
    { body: Body.Uranus, name: 'Uranus' },
    { body: Body.Neptune, name: 'Neptune' },
    { body: Body.Pluto, name: 'Pluto' },
  ] as const;

  const MAJOR_ASPECTS = [
    { name: 'Conjunction', glyph: '☌', angle: 0, maxOrb: 8 },
    { name: 'Sextile', glyph: '⚹', angle: 60, maxOrb: 4 },
    { name: 'Square', glyph: '□', angle: 90, maxOrb: 6 },
    { name: 'Trine', glyph: '△', angle: 120, maxOrb: 6 },
    { name: 'Opposition', glyph: '☍', angle: 180, maxOrb: 8 },
  ] as const;

  function geocentricEclipticLongitude(body: Body, date: Date): number {
    return Ecliptic(GeoVector(body, date, true)).elon;
  }

  function getNatalLongitude(body: Body, date: Date): number {
    return body === Body.Sun
      ? SunPosition(date).elon
      : geocentricEclipticLongitude(body, date);
  }

  function signedLongitudeDelta(from: number, to: number): number {
    return ((to - from + 540) % 360) - 180;
  }

  function getLunarNodePosition(date: Date): {
    longitude: number;
    isRetrograde: boolean;
  } {
    const searchStart = new Date(date.getTime() - 32 * 86_400_000);
    let node = SearchMoonNode(searchStart);
    let previousAscending:
      | { time: number; longitude: number }
      | undefined;
    let nextAscending:
      | { time: number; longitude: number }
      | undefined;

    for (let index = 0; index < 8; index++) {
      if (node.kind === NodeEventKind.Ascending) {
        const eventTime = node.time.date.getTime();
        const longitude = geocentricEclipticLongitude(
          Body.Moon,
          node.time.date
        );
        if (eventTime <= date.getTime()) {
          previousAscending = { time: eventTime, longitude };
        } else {
          nextAscending = { time: eventTime, longitude };
          break;
        }
      }
      node = NextMoonNode(node);
    }

    if (!previousAscending || !nextAscending) {
      throw new Error('Unable to calculate the lunar nodes for this date.');
    }

    const progress =
      (date.getTime() - previousAscending.time) /
      (nextAscending.time - previousAscending.time);
    const motion = signedLongitudeDelta(
      previousAscending.longitude,
      nextAscending.longitude
    );
    return {
      longitude:
        ((previousAscending.longitude + motion * progress) % 360 + 360) % 360,
      isRetrograde: motion < 0,
    };
  }

  export function computeNatalChart(date: Date): NatalChart {
    const placements: NatalPlacement[] = NATAL_BODIES.map(({ body, name }) => {
      const longitude = getNatalLongitude(body, date);
      const previousLongitude = getNatalLongitude(
        body,
        new Date(date.getTime() - 12 * 60 * 60 * 1000)
      );
      const nextLongitude = getNatalLongitude(
        body,
        new Date(date.getTime() + 12 * 60 * 60 * 1000)
      );
      const dailyMotion = signedLongitudeDelta(
        previousLongitude,
        nextLongitude
      );
      const signInfo = getTropicalSign(longitude);
      return {
        body: name,
        kind: 'planet' as const,
        glyph: PLANET_GLYPHS[name],
        longitude: ((longitude % 360) + 360) % 360,
        sign: signInfo.sign,
        degreesInSign: signInfo.degreesInSign,
        isRetrograde: dailyMotion < 0,
      };
    });
    const northNode = getLunarNodePosition(date);
    const southNodeLongitude = (northNode.longitude + 180) % 360;
    const northNodeSign = getTropicalSign(northNode.longitude);
    const southNodeSign = getTropicalSign(southNodeLongitude);
    placements.push(
      {
        body: 'North Node',
        kind: 'node',
        glyph: PLANET_GLYPHS['North Node'],
        longitude: northNode.longitude,
        sign: northNodeSign.sign,
        degreesInSign: northNodeSign.degreesInSign,
        isRetrograde: northNode.isRetrograde,
      },
      {
        body: 'South Node',
        kind: 'node',
        glyph: PLANET_GLYPHS['South Node'],
        longitude: southNodeLongitude,
        sign: southNodeSign.sign,
        degreesInSign: southNodeSign.degreesInSign,
        isRetrograde: northNode.isRetrograde,
      }
    );

    const aspects: NatalAspect[] = [];
    for (let firstIndex = 0; firstIndex < placements.length; firstIndex++) {
      for (
        let secondIndex = firstIndex + 1;
        secondIndex < placements.length;
        secondIndex++
      ) {
        const first = placements[firstIndex];
        const second = placements[secondIndex];
        // The South Node is opposite the North Node, so its aspects duplicate the same axis.
        if (first.body === 'South Node' || second.body === 'South Node') {
          continue;
        }
        const separation = Math.abs(first.longitude - second.longitude);
        const angle = Math.min(separation, 360 - separation);
        const aspect = MAJOR_ASPECTS.find(
          (candidate) =>
            Math.abs(angle - candidate.angle) <= candidate.maxOrb
        );

        if (aspect) {
          aspects.push({
            first: first.body,
            second: second.body,
            name: aspect.name,
            glyph: aspect.glyph,
            angle: aspect.angle,
            orb: Math.abs(angle - aspect.angle),
          });
        }
      }
    }

    aspects.sort((a, b) => a.orb - b.orb);
    return { placements, aspects };
  }
  
  export function getPhaseName(angle: number): string {
    if (angle < 22.5 || angle >= 337.5) return 'New Moon';
    if (angle < 67.5) return 'Waxing Crescent';
    if (angle < 112.5) return 'First Quarter';
    if (angle < 157.5) return 'Waxing Gibbous';
    if (angle < 202.5) return 'Full Moon';
    if (angle < 247.5) return 'Waning Gibbous';
    if (angle < 292.5) return 'Last Quarter';
    return 'Waning Crescent';
  }
  
  export function computeMoonInfo(
    date: Date,
    observer: Observer = new Observer(51.4779, -0.0015, 0)
  ): MoonInfo {
    const phaseAngle = MoonPhase(date);
    const illum = Illumination(Body.Moon, date);
    const lib = Libration(date);
    const vec = GeoVector(Body.Moon, date, false);
    const distanceKm = Math.hypot(vec.x, vec.y, vec.z) * 149_597_870.7;
    const sign = getMoonSign(date);
  
    const rise = SearchRiseSet(Body.Moon, observer, +1, date, 1);
    const set = SearchRiseSet(Body.Moon, observer, -1, date, 1);
  
    return {
      date,
      phaseAngle,
      illumination: illum.phase_fraction,
      phaseName: getPhaseName(phaseAngle),
      libration: { lat: lib.elat, lon: lib.elon },
      distanceKm,
      moonrise: rise?.date ?? null,
      moonset: set?.date ?? null,
      sign,
    };
  }
  
  // -----------------------------------------------------------------------------
  // Formatters (locale-pinned for hydration safety)
  // -----------------------------------------------------------------------------
  
  export function formatTime(
    d: Date | null,
    timeZone?: string
  ): string | null {
    if (!d) return null;
    return d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      ...(timeZone ? { timeZone } : {}),
    });
  }
  
  export function formatDate(d: Date): string {
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
  
  // -----------------------------------------------------------------------------
  // Moon milestones (used by DateScrubber)
  // -----------------------------------------------------------------------------
  
  export function findMoonMilestones(
    start: Date,
    end: Date
  ): MoonMilestone[] {
    const milestones: MoonMilestone[] = [];
  
    for (const [kind, angle] of [
      ['new', 0],
      ['full', 180],
    ] as const) {
      let cursor = new Date(start);
      cursor.setDate(cursor.getDate() - 30);
  
      while (true) {
        const next = SearchMoonPhase(angle, cursor, 40);
        if (!next) break;
        const t = next.date.getTime();
        if (t > end.getTime()) break;
        if (t >= start.getTime()) {
          milestones.push({ date: next.date, kind });
        }
        cursor = new Date(t + 86_400_000);
      }
    }
  
    milestones.sort((a, b) => a.date.getTime() - b.date.getTime());
    return milestones;
  }


/**
 * Parse a local birth date and time. Unknown times default to noon.
 */
export function parseBirthDate(
    input: string,
    time = '12:00'
  ): Date | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input)) return null;
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
    const [year, month, day] = input.split('-').map(Number);
    const [hours, minutes] = time.split(':').map(Number);
    const d = new Date(year, month - 1, day, hours, minutes);
    if (
      isNaN(d.getTime()) ||
      d.getFullYear() !== year ||
      d.getMonth() !== month - 1 ||
      d.getDate() !== day ||
      d.getHours() !== hours ||
      d.getMinutes() !== minutes
    ) return null;
    // Sanity range: 1900 to now
    if (year < 1900 || d.getTime() > Date.now()) return null;
    return d;
  }