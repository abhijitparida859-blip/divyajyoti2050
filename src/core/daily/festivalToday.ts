// ============================================================================
//  FESTIVAL DAY — "what to do today": the festivals of today at the saved place with the
//  engine's own note, the Puja guide's steps when the app has a puja kit for that festival,
//  and for an Ekadashi the Parana time of tomorrow. Nothing here is new ritual text: steps and
//  notes are the ones the app already shows elsewhere (FESTIVAL_PUJA_SAMAGRI_KITS, festival notes).
// ============================================================================
import type { DynamicOdiaDayInfo } from '../panjika/odia_calendar_engine';
import { FESTIVAL_PUJA_SAMAGRI_KITS, type PujaSamagriKit } from '../panjika/tithiAnniversaryEngine';
import { paranaOfDay, type EkadashiParana } from '../panjika/ekadashiParana';

type Tri = { or: string; hi: string; en: string };

export interface FestivalToday {
  id: string;
  name: Tri;
  note: Tri;
  /** The Puja guide's kit for this festival, when the app has one. */
  kit?: PujaSamagriKit;
  isHoliday: boolean;
}

export interface FestivalDayPlan {
  festivals: FestivalToday[];
  /** Ekadashi of today: when to break the fast tomorrow. */
  parana: EkadashiParana | null;
}

/** Festival id → the Puja guide kit made for it. */
const KIT_FOR: [RegExp, string][] = [
  [/^(ganesh_chaturthi|ganesh_puja|ganesha?_?chaturthi|vinayaka_chaturthi)$/, 'ganesh_chaturthi'],
  [/^(deepavali|diwali|lakshmi_diwali|kojagiri_lakshmi_puja|lakshmi_puja)$/, 'lakshmi_diwali'],
  [/^(sharadiya_navratri|chaitra_navratri|durga_navaratri|durga_ashtami|durga_puja)$/, 'durga_navaratri'],
  [/^(shivaratri|shiva_ratri|maha_shivaratri|mahashivaratri|shivaratri_rudra)$/, 'shivaratri_rudra'],
  [/^(satyanarayana_puja|satyanarayan_puja)$/, 'satyanarayana_puja'],
];

export function pujaKitFor(festivalId: string): PujaSamagriKit | undefined {
  const hit = KIT_FOR.find(([re]) => re.test(festivalId));
  return hit ? FESTIVAL_PUJA_SAMAGRI_KITS.find((k) => k.id === hit[1]) : undefined;
}

/** Plan of a day; empty festivals and no Parana mean an ordinary day. */
export function festivalDayPlan(day: DynamicOdiaDayInfo, lat: number, lon: number): FestivalDayPlan {
  const festivals: FestivalToday[] = day.festivals.map((f) => ({
    id: f.id,
    name: { or: f.nameOr, hi: f.nameHi || f.nameEn, en: f.nameEn },
    note: { or: f.descriptionOr, hi: f.descriptionHi || f.descriptionEn, en: f.descriptionEn },
    kit: pujaKitFor(f.id),
    isHoliday: Boolean(f.isGovernmentHoliday),
  }));
  if (day.isEkadashi && day.ekadashiName && !festivals.some((f) => f.name.en === day.ekadashiName?.en)) {
    festivals.unshift({
      id: 'ekadashi',
      name: day.ekadashiName,
      note: {
        or: 'ଭଗବାନ ବିଷ୍ଣୁଙ୍କ ଉପବାସ।',
        hi: 'भगवान विष्णु का उपवास।',
        en: 'Fast for Lord Vishnu.',
      },
      isHoliday: false,
    });
  }
  return { festivals, parana: paranaOfDay(day, lat, lon) };
}
