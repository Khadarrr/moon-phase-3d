// lib/useMoonData.ts
'use client';

import { useMemo } from 'react';
import { computeMoonInfo, type MoonInfo } from './astro';

export function useMoonData(date: Date): MoonInfo {
  return useMemo(() => computeMoonInfo(date), [date.getTime()]);
}