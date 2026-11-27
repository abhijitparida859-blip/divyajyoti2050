import type { Mantra } from './mantra_types';
import { STOTRA_SUKTA_BEEJ_VERSES, type MantraVerseBundle } from './mantra_verses_stotra_sukta';
import { DEITY_GRAHA_VERSES } from './mantra_verses_deity_graha';
import { ALL_INDIA_MANTRA_VERSES } from './mantra_verses_all_india';

export type { MantraVerseBundle };

export const MANTRA_VERSES_MAP: Record<string, MantraVerseBundle> = {
  ...STOTRA_SUKTA_BEEJ_VERSES,
  ...DEITY_GRAHA_VERSES,
  ...ALL_INDIA_MANTRA_VERSES,
};

export interface MantraCycleTiming {
  baseSeconds: number;
  scaledScrollSeconds: number;
  bufferSeconds: number;
  totalCycleSeconds: number;
}

/**
 * Estimates natural recitation duration from akshara (syllable) density when an explicit timing is absent.
 */
function estimateSecondsFromText(text: string, minSeconds = 3): number {
  const letters = (text || '').replace(/[\s\n.,।॥ॐ0-9]/g, '').length;
  // ~2.6 Devanagari glyphs/characters per second at calm, clear chanting pace
  return Math.max(minSeconds, Math.round(letters * 0.24));
}

/**
 * Computes exact recitation timing (scaled by user scrollSpeed) plus user completion buffer (+3s / +5s).
 */
export function computeMantraCycleTiming(
  mantra: Mantra,
  mode: 'mula' | 'full',
  scrollSpeed = 1.0,
  bufferSeconds = 3
): MantraCycleTiming {
  const bundle = MANTRA_VERSES_MAP[mantra.id];
  const baseSeconds =
    mode === 'full'
      ? mantra.fullRecitationSeconds ??
        bundle?.fullSeconds ??
        estimateSecondsFromText(
          (mantra.verses || []).map(v => v.sanskrit).join(' ') || mantra.text.original,
          8
        )
      : mantra.mulaRecitationSeconds ??
        bundle?.mulaSeconds ??
        estimateSecondsFromText(mantra.verses?.[0]?.sanskrit || mantra.text.original, 3);

  const clampedSpeed = Math.max(0.5, Math.min(2.0, scrollSpeed || 1.0));
  const scaledScrollSeconds = Math.max(2, Math.round((baseSeconds / clampedSpeed) * 10) / 10);
  const safeBuffer = Math.max(0, Math.min(15, bufferSeconds));
  const totalCycleSeconds = Math.round((scaledScrollSeconds + safeBuffer) * 10) / 10;

  return {
    baseSeconds,
    scaledScrollSeconds,
    bufferSeconds: safeBuffer,
    totalCycleSeconds,
  };
}
