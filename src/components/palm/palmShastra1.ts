// Shared types of the Palm page. The old verdict text (made-up verses, ages, yogas) was removed
// on 18 Dec 2026; every meaning now comes from palmSources.ts with its book.
export type PalmLang = 'or' | 'hi' | 'en';
export type RekhaKey = 'ayu' | 'buddhi' | 'hridaya' | 'bhagya' | 'surya' | 'vivaha' | 'swasthya';
export type ParvatKey = 'guru' | 'shani' | 'surya' | 'budha' | 'mangalPos' | 'mangalNeg' | 'chandra' | 'shukra' | 'ketuRahu';
export type HastaType = 'vayu' | 'agni' | 'jala' | 'prithvi' | 'akasha';
export type AnguliTip = 'pointed' | 'conic' | 'square' | 'spatulate' | 'mixed';

export interface RekhaObs {
  visible: 'clear' | 'faint' | 'broken' | 'absent';
  length: 'long' | 'medium' | 'short';
  depth: 'deep' | 'medium' | 'shallow';
  marks: string[];
  conf: number;
  /** Parts nobody has picked yet; the values above are only stand-ins there. */
  open?: ('visible' | 'length' | 'depth')[];
}

export interface ParvatObs {
  level: 'raised' | 'normal' | 'flat' | 'depressed';
  marks: string[];
}
