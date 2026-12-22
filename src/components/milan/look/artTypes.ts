import type { KootLight } from '../../../core/milan/milanLook';
import type { PartnerChartSummary } from '../../../types/milan';

export type Lang = 'or' | 'hi' | 'en';
export const lang3 = (l: string): Lang => (l === 'or' || l === 'hi' ? l : 'en');
export const say = (l: Lang, or: string, hi: string, en: string): string => (l === 'or' ? or : l === 'hi' ? hi : en);

/** The big picture of a look. Points are null while the couple is not filled in. */
export interface HeroArtProps {
  part: 'hero';
  language: Lang;
  num: (n: number | string) => string;
  lights: KootLight[];
  /** Read by a screen reader in place of the picture. */
  label: string;
  /** Birth states, for the shrines of Deep Setu. */
  groomState?: string;
  brideState?: string;
  /** Kamal Yantra: the koot read below the wheel, or the grahas of both. */
  selected?: number;
  onPick?: (index: number) => void;
  /** Words on the hub of the wheel. */
  hub?: React.ReactNode;
  planets?: { groom: PartnerChartSummary; bride: PartnerChartSummary } | null;
}

/** The small picture of one koot in the list of eight. */
export interface KootArtProps {
  part: 'koot';
  light: KootLight;
  num: (n: number | string) => string;
}

export type LookArtProps = HeroArtProps | KootArtProps;

