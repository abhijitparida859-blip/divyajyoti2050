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

export interface LifeDomainScore {
  key: 'love' | 'marriage' | 'health' | 'wealth' | 'progeny' | 'family' | 'career' | 'spiritual';
  label: { en: string; hi: string; or: string };
  score: number; // 0-100
  note: { en: string; hi: string; or: string };
}

export interface DashaSyncInfo {
  groomDasha: string;
  brideDasha: string;
  friendship: MatchSeverity;
  note: { en: string; hi: string; or: string };
  nextTransitions: { who: 'groom' | 'bride'; date: string; to: string }[];
}

export interface DoshaCheck {
  key: 'mangal' | 'nadi' | 'bhakoot' | 'gana' | 'rajju' | 'vedha' | 'gotra';
  label: { en: string; hi: string; or: string };
  active: boolean;
  cancelled: boolean;
  /** Cannot be judged (birth time not known): neither clear nor active. */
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
  auspiciousScore: number;
  purityTag?: { en: string; hi: string; or: string };
}

export interface NavamshaCompatibility {
  score: number;
  lagnaRelation: { en: string; hi: string; or: string };
  moonRelation: { en: string; hi: string; or: string };
  note: { en: string; hi: string; or: string };
}

export interface KalatraAnalysis {
  score: number;
  groom7thSign: string;
  groom7thLord: string;
  groom7thLordHouse: number;
  groom7thLordDignity: string;
  groomVenusSign: string;
  groomVenusHouse: number;
  groomVenusDignity: string;
  bride7thSign: string;
  bride7thLord: string;
  bride7thLordHouse: number;
  bride7thLordDignity: string;
  brideJupiterSign: string;
  brideJupiterHouse: number;
  brideJupiterDignity: string;
  lordRelation: { en: string; hi: string; or: string };
  note: { en: string; hi: string; or: string };
}

export interface CompatibilityIndexBreakdown {
  gunaPct: number;
  domainAvg: number;
  activeDoshaCount: number;
  doshaPenalty: number;
}

export interface DampatyaPillar {
  key: 'emotional' | 'romance' | 'prosperity' | 'progeny' | 'longevity';
  title: { en: string; hi: string; or: string };
  score: number; // 0-100 computed strictly from real charts & kootas
  rating: MatchSeverity;
  prediction: { en: string; hi: string; or: string };
  astroBasis: { en: string; hi: string; or: string };
}

export interface DampatyaPhase {
  periodLabel: { en: string; hi: string; or: string };
  yearsRange: string;
  groomPlanet: string;
  bridePlanet: string;
  harmony: MatchSeverity;
  outlook: { en: string; hi: string; or: string };
}

export interface DampatyaForecast {
  overallTone: MatchSeverity;
  summary: { en: string; hi: string; or: string };
  pillars: DampatyaPillar[];
  timelinePhases: DampatyaPhase[];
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

export interface LoveCompatibilityCard {
  id: 'spark_chemistry' | 'soulmate_d9_ul' | 'family_approval' | 'conflict_peace' | 'post_wedding_bhagyodaya';
  isFree: boolean;
  score: number;
  badge: { en: string; hi: string; or: string };
  title: { en: string; hi: string; or: string };
  body: { en: string; hi: string; or: string };
  astroBasis: { en: string; hi: string; or: string };
}

export interface LoveMarriageAnalysis {
  soulmateScore: number; // 0-100 holistic Love + D9 + 5th/7th + Jaimini UL/DK score
  premVivahaStrength: number; // 0-100 5th-7th romance-to-marriage conversion yoga
  communicationSync: number; // 0-100 Moon-Mercury conflict resolution harmony
  upapadaDarakarakaSync: {
    groomDK: string;
    brideDK: string;
    groomUL: string;
    brideUL: string;
    score: number;
    note: { en: string; hi: string; or: string };
  };
  verdictBadge: { en: string; hi: string; or: string };
  parentsReassurance: { en: string; hi: string; or: string };
  bestApprovalMonths: { en: string; hi: string; or: string };
  cards: LoveCompatibilityCard[];
}

export interface MuhurtaGuidance {
  seasonNote: { en: string; hi: string; or: string };
  dashaSandhiWarnings: { en: string; hi: string; or: string }[];
  classicalDates: { en: string; hi: string; or: string };
  upcomingVivahaDates?: VivahaMuhurtaDate[];
}

export interface AdvancedMilanResult {
  groomName: string;
  brideName: string;
  /** Set when a birth time is not known: gun is from the noon Moon, Manglik and Lagna are not sure. */
  birthTimeUnknown?: { groom: boolean; bride: boolean };
  groomMoon: { nakshatra: string; nakshatraIndex: number; sign: string; pada: number };
  brideMoon: { nakshatra: string; nakshatraIndex: number; sign: string; pada: number };
  totalScore: number;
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
  navamshaCompatibility?: NavamshaCompatibility;
  kalatraAnalysis?: KalatraAnalysis;
  loveMarriageAnalysis?: LoveMarriageAnalysis;
  lifeDomains: LifeDomainScore[];
  dashaSync?: DashaSyncInfo;
  doshaChecks: DoshaCheck[];
  compatibilityIndex: number; // 0-100 composite
  indexBreakdown?: CompatibilityIndexBreakdown;
  dampatyaForecast?: DampatyaForecast;
  shastricUpayaPlan?: ShastricUpayaPlan;
  remedies: { en: string; hi: string; or: string }[];
  muhurta: MuhurtaGuidance;
}

