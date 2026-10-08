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
    EclipticLongitude,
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
  
  export type MoonSignInfo = {
    longitude: number;      // 0..360, ecliptic longitude
    sign: ZodiacSign;
    signIndex: number;      // 0..12
    degreesInSign: number;  // 0..30 (or up to ~18 for Ophiuchus)
    isOphiuchus: boolean;
  };
  
  export function getMoonSign(date: Date): MoonSignInfo {
    const longitude = EclipticLongitude(Body.Moon, date);
  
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
  
  export function formatTime(d: Date | null): string | null {
    if (!d) return null;
    return d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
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
 * Parse a YYYY-MM-DD string into a Date at noon UTC.
 * Using noon avoids timezone edge cases where the date shifts by
 * a day depending on where the user is.
 */
export function parseBirthDate(input: string): Date | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input)) return null;
    const d = new Date(`${input}T12:00:00Z`);
    if (isNaN(d.getTime())) return null;
    // Sanity range: 1900 to now
    const year = d.getUTCFullYear();
    if (year < 1900 || d.getTime() > Date.now()) return null;
    return d;
  }