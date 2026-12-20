export interface KootaResult {
  name: 'Varna' | 'Vashya' | 'Tara' | 'Yoni' | 'Graha Maitri' | 'Gana' | 'Bhakoot' | 'Nadi';
  obtainedPoints: number;
  maxPoints: number;
  description: string;
  status: 'excellent' | 'good' | 'average' | 'dosha';
}

export interface MangalDoshaResult {
  hasDosha: boolean;
  intensity: 'None' | 'Low' | 'Medium' | 'High';
  affectedHouses: number[];
  isCancelled: boolean;
  cancellationReason?: string;
}

export interface KundaliMilanResult {
  groomName: string;
  brideName: string;
  totalScore: number; // 0 to 36
  maxScore: 36;
  percentage: number;
  verdict: 'Excellent' | 'Very Good' | 'Average' | 'Not Recommended';
  kootas: KootaResult[];
  groomManglik: MangalDoshaResult;
  brideManglik: MangalDoshaResult;
  remedies: string[];
}

// ==================== ADVANCED MILAN (real-chart based) ====================

export type MatchSeverity = 'auspicious' | 'good' | 'mixed' | 'dosha';

export interface ExtendedKootaDetail {
  key: 'varna' | 'vashya' | 'tara' | 'yoni' | 'grahaMaitri' | 'gana' | 'bhakoot' | 'nadi';
  name: { en: string; hi: string; or: string };
  points: number;
  maxPoints: number;
  status: MatchSeverity;
  headline: { en: string; hi: string; or: string };
  detail: { en: string; hi: string; or: string };
  remedy?: { en: string; hi: string; or: string };
}

export interface RajjuVedhaInfo {
  rajjuGroom: { en: string; hi: string; or: string };
  rajjuBride: { en: string; hi: string; or: string };
  rajjuClash: boolean;
  vedhaClash: boolean;
  note: { en: string; hi: string; or: string };
}

export interface GotraInfo {
  gotraGroom: string;
  gotraBride: string;
  userProvided?: boolean;
  sameGotra: boolean;
  note: { en: string; hi: string; or: string };
}

export interface ShastricExtraCheck {
  auspicious: boolean;
  valueText: string;
  note: { en: string; hi: string; or: string };
}

export interface PartnerChartSummary {
  lagnaSign: string;
  lagnaSignIndex: number;
  lagnaDegree: number;
  moonSign: string;
  moonSignIndex: number;
  moonDegree: number;
  navamshaLagnaSign?: string;
  navamshaLagnaSignIndex?: number;
  navamshaMoonSign?: string;
  navamshaMoonSignIndex?: number;
  ayanamsa: number;
  manglikActive: boolean;
  manglikSeverity: string;
  manglikCancelled: boolean;
  /** Birth time not known: Manglik cannot be read, so it is shown as "not sure". */
  manglikUnsure?: boolean;
  planets: {
    planet: string;
    sign: string;
    signIndex: number;
    longitude: number;
    degreeInSign: number;
    house: number;
    nakshatra: string;
    pada: number;
    navamshaSign?: string;
    navamshaSignIndex?: number;
    isRetrograde?: boolean;
    isCombust?: boolean;
    dignity?: string;
  }[];
}

export interface TaraTimingDetail {
  taraGroomFromBride: string;
  taraBrideFromGroom: string;
  taraGroomI18n?: { en: string; hi: string; or: string };
  taraBrideI18n?: { en: string; hi: string; or: string };
  note: { en: string; hi: string; or: string };
}

export interface DoshaCheck {
  key: 'mangal' | 'nadi' | 'bhakoot' | 'gana' | 'rajju' | 'vedha' | 'gotra';
  label: { en: string; hi: string; or: string };
  active: boolean;
  cancelled: boolean;
  /** Cannot be judged (birth time not known, or the Gotras were not given): neither clear nor active. */
  unsure?: boolean;
  note: { en: string; hi: string; or: string };
  remedy?: { en: string; hi: string; or: string };
}

export interface VivahaMuhurtaDate {
  dateIso: string;
  displayDate: { en: string; hi: string; or: string };
  weekday: { en: string; hi: string; or: string };
  tithi: { en: string; hi: string; or: string };
  nakshatra: string;
  groomTara: { en: string; hi: string; or: string };
  brideTara: { en: string; hi: string; or: string };
  /** The good hours (IST), with the next date named when they pass midnight. */
  time: { en: string; hi: string; or: string };
}

export interface ShastricUpayaItem {
  id: string;
  priority: 'essential' | 'recommended' | 'blessing';
  title: { en: string; hi: string; or: string };
  ritual: { en: string; hi: string; or: string };
  timing: { en: string; hi: string; or: string };
  shastraRef: { en: string; hi: string; or: string };
  benefit: { en: string; hi: string; or: string };
}

export interface ShastricUpayaPlan {
  needsSpecialParihara: boolean;
  headline: { en: string; hi: string; or: string };
  items: ShastricUpayaItem[];
}

export interface MuhurtaGuidance {
  seasonNote: { en: string; hi: string; or: string };
  classicalDates: { en: string; hi: string; or: string };
  upcomingVivahaDates?: VivahaMuhurtaDate[];
  /** City whose Calendar the days are taken from. */
  place?: { en: string; hi: string; or: string };
}

export interface AdvancedMilanResult {
  groomName: string;
  brideName: string;
  /** Set when a birth time is not known: gun is from the noon Moon, Manglik and Lagna are not sure. */
  birthTimeUnknown?: { groom: boolean; bride: boolean };
  groomMoon: { nakshatra: string; nakshatraIndex: number; sign: string; pada: number };
  brideMoon: { nakshatra: string; nakshatraIndex: number; sign: string; pada: number };
  totalScore: number;
  /** The gun without the points given back for a cancelled Bhakoot or Nadi; only set when it differs. */
  plainScore?: number;
  /** Lowest and highest gun of the day when a birth time is not known. */
  gunRange?: { min: number; max: number };
  maxScore: 36;
  percentage: number;
  verdict: 'Excellent' | 'Very Good' | 'Average' | 'Not Recommended';
  kootas: ExtendedKootaDetail[];
  rajjuVedha: RajjuVedhaInfo;
  gotra: GotraInfo & { gotraGroomI18n?: { en: string; hi: string; or: string }; gotraBrideI18n?: { en: string; hi: string; or: string } };
  taraTiming: TaraTimingDetail;
  mahendra?: ShastricExtraCheck;
  streeDeergha?: ShastricExtraCheck;
  groomSummary?: PartnerChartSummary;
  brideSummary?: PartnerChartSummary;
  doshaChecks: DoshaCheck[];
  shastricUpayaPlan?: ShastricUpayaPlan;
  remedies: { en: string; hi: string; or: string }[];
  muhurta: MuhurtaGuidance;
}

