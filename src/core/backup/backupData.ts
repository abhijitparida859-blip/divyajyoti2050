// What a backup holds: only what the user made or chose on this phone (tasks, japa counts,
// saved Kundalis, family dates, settings…), copied as the app saved it. Purchase records, ad
// counters, hints and results the app can work out again are left out, so a restore can never
// unlock anything and never brings back a stale cache. Own audio files (recorded mantras, own
// alarm tones) stay on the phone: they are too large for a quick backup.

import { BIG_KEYS, COMMERCE_PICTURES_KEY, VAULT_KEY, bigStore, bigStoreReady, isBigList, joinLists, loadBigList, saveBigList } from '../storage/bigStore';
import { COMMERCE_KEY, ownProfileOf, parsePictures, splitCommerce, withOwnProfile, withPictures, type OwnProfile } from '../commerce/commerceParts';

export const BACKUP_APP = 'divyajyoti';
export const BACKUP_FORMAT = 1;

export interface BackupGroup {
  id: 'settings' | 'planner' | 'mala' | 'dhyan' | 'kundali' | 'milan' | 'palm' | 'studio' | 'family';
  name: { or: string; hi: string; en: string };
  keys: readonly string[];
}

/** Every saved key that is the user's own, grouped for the screen. */
export const BACKUP_GROUPS: readonly BackupGroup[] = [
  {
    id: 'settings',
    name: { or: 'ସେଟିଂସ ଓ ସହର', hi: 'सेटिंग्स व शहर', en: 'Settings and city' },
    keys: [
      'divyajyoti_lang',
      'divyajyoti_appearance_v1',
      'divyajyoti_active_city_v1',
      'divyajyoti_selected_panjika_v1',
      'divyajyoti_user_location',
      'divyajyoti_custom_locations_v1',
      'divyajyoti_user_rashi_idx_v1',
      'divyajyoti_setup_done_v1',
      'divyajyoti_app_tour_done_v1',
      'divyajyoti_page_turn_v1',
      'divyajyoti_zoom_lens_v1',
      'dj_book_page_sound_v1',
      'dj_book_page_paper_v1',
      'divyajyoti_book_places_v1',
      'dj_book_choice_v1',
      'divyajyoti_bell_ringtone_v1',
      'divyajyoti_daily_notif_prefs_v1',
      'divyajyoti_crash_reports_v1',
      'divyajyoti_location_is_guess_v1',
      'divyajyoti_seva_view_v1',
      'divyajyoti_home_widget_v1',
    ],
  },
  {
    id: 'planner',
    name: { or: 'ପ୍ଲାନର', hi: 'प्लानर', en: 'Planner' },
    keys: [
      'divyajyoti_vedic_tasks',
      'divyajyoti_daily_sankalpa_v1',
      'divyajyoti_focus_seconds_v1',
      'divyajyoti_ringtone_volume_v1',
      'divyajyoti_ringtone_fadein_v1',
      'vedic_watch_active_logo_v2',
      'vedic_watch_sweep_mode',
      'divyajyoti_planner_look_v1',
    ],
  },
  {
    id: 'mala',
    name: { or: 'ଜପ ମାଳା', hi: 'जप माला', en: 'Japa mala' },
    keys: [
      'divyajyoti_chants',
      'divyajyoti_malas',
      'divyajyoti_mala_skin_v1',
      'divyajyoti_mala_look_v1',
      'divyajyoti_sankalpa_name_v1',
      'divyajyoti_sankalpa_gotra_v1',
      'divyajyoti_anushthana_vows_v1',
      'divyajyoti_custom_guru_mantras_v1',
      'divyajyoti_japa_daily_history_v1',
      'divyajyoti_japa_today_by_mantra_v1',
      'divyajyoti_mala_sounds_v1',
      'divyajyoti_mala_music_prefs_v1',
      'divyajyoti_mala_unfinished_v1',
    ],
  },
  {
    id: 'dhyan',
    name: { or: 'ଧ୍ୟାନ', hi: 'ध्यान', en: 'Meditation' },
    keys: ['dj_sadhana_v1', 'dj_dhyana_own_breath_v1', 'divyajyoti_dhyan_look_v1', 'dj_dhyana_prefs_v1'],
  },
  {
    id: 'kundali',
    name: { or: 'କୁଣ୍ଡଳୀ', hi: 'कुंडली', en: 'Kundali' },
    keys: ['divyajyoti_kundali_last_v1', 'divyajyoti_primary_jataka_profile_v1', 'divyajyoti_kundali_pdf_theme', 'divyajyoti_kundali_look_v1'],
  },
  {
    id: 'milan',
    name: { or: 'ବିବାହ ମେଳକ ଓ ନିମନ୍ତ୍ରଣ', hi: 'विवाह मिलान व निमंत्रण', en: 'Marriage match and invitation' },
    keys: ['divyajyoti_milan_saved_v1', 'divyajyoti_milan_state_v3', 'divyajyoti_vivah_invite_v1', 'divyajyoti_vivah_photo_v1', 'divyajyoti_name_spellings_v1', 'divyajyoti_milan_look_v1'],
  },
  {
    id: 'palm',
    name: { or: 'ହସ୍ତରେଖା', hi: 'हस्तरेखा', en: 'Palm readings' },
    keys: ['divyajyoti_palm_readings_v2', 'divyajyoti_palm_hand_v1', 'divyajyoti_palm_sound_v1', 'divyajyoti_palm_autoshot_v1', 'divyajyoti_palm_look_v1'],
  },
  {
    id: 'studio',
    name: { or: 'ଶୁଭ ବାର୍ତ୍ତା ଓ ପ୍ରିଣ୍ଟ', hi: 'शुभ संदेश व प्रिंट', en: 'Greetings and print' },
    keys: ['divyajyoti_poster_profile_v1', 'divyajyoti_poster_shape_v1', 'divyajyoti_print_shops_v1', 'divyajyoti_print_studio_v1'],
  },
  {
    id: 'family',
    name: { or: 'ପରିବାର ତିଥି ଓ ବ୍ରତ', hi: 'परिवार की तिथि व व्रत', en: 'Family dates and vrats' },
    keys: [
      'divyajyoti_tithi_yaad_v1',
      'divyajyoti_tithi_yaad_imported_v1',
      'divyajyoti_family_tithi_sheet_v1',
      'divyajyoti_vrat_kept_v1',
      'divyajyoti_daily_reminder_v1',
    ],
  },
];

export const BACKUP_KEYS: readonly string[] = BACKUP_GROUPS.flatMap((g) => g.keys);

/** The purchase record; an older version kept the saved Kundalis inside it. */
export { COMMERCE_KEY };

/** One saved Kundali of the vault, as the purchase store keeps it. */
export interface VaultEntry {
  id: string;
  [k: string]: unknown;
}

export interface BackupFile {
  app: typeof BACKUP_APP;
  format: number;
  /** ISO time the backup was made. */
  createdAt: string;
  /** Raw saved values, exactly as on the phone. */
  data: Record<string, string>;
  /** Saved Kundalis (the vault). */
  vault: VaultEntry[];
  /** Name and photo, Acharya Studio, shop details: typed by the user, nothing about purchases. */
  profile?: OwnProfile;
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function store(): Store | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Big values live in the big store (photos as records of their own); a backup holds them whole. */
function readValue(s: Store, k: string): string | null {
  if (!bigStoreReady()) return s.getItem(k);
  if (isBigList(k)) {
    const list = loadBigList(k);
    return list.length ? JSON.stringify(list) : null;
  }
  return bigStore.getItem(k) ?? s.getItem(k);
}

function writeValue(s: Store, k: string, v: string): void {
  if (isBigList(k)) {
    const list = JSON.parse(v) as unknown;
    // Saved couples, readings and shops of this phone stay; the backup's are added to them.
    if (Array.isArray(list)) saveBigList(k, joinLists(list as { id: string }[], loadBigList(k)));
  } else if (BIG_KEYS.includes(k)) bigStore.setItem(k, v);
  else s.setItem(k, v);
}

function readVault(s: Store): VaultEntry[] {
  if (bigStoreReady()) return loadBigList<VaultEntry>(VAULT_KEY);
  try {
    const raw = s.getItem(COMMERCE_KEY);
    const v = raw ? (JSON.parse(raw) as { vault?: unknown }).vault : null;
    return Array.isArray(v) ? v.filter((x): x is VaultEntry => !!x && typeof x === 'object' && typeof (x as VaultEntry).id === 'string') : [];
  } catch {
    return [];
  }
}

function readProfile(s: Store): OwnProfile {
  try {
    const state = JSON.parse(s.getItem(COMMERCE_KEY) || '{}') as Record<string, unknown>;
    return ownProfileOf(bigStoreReady() ? withPictures(state, parsePictures(bigStore.getItem(COMMERCE_PICTURES_KEY))) : state);
  } catch {
    return {};
  }
}

/** Everything of the user's own on this phone, ready to save as one file. */
export function buildBackup(now: Date = new Date()): BackupFile {
  const s = store();
  const data: Record<string, string> = {};
  if (s) {
    for (const k of BACKUP_KEYS) {
      const v = readValue(s, k);
      if (typeof v === 'string') data[k] = v;
    }
  }
  return { app: BACKUP_APP, format: BACKUP_FORMAT, createdAt: now.toISOString(), data, vault: s ? readVault(s) : [], profile: s ? readProfile(s) : {} };
}

/** Values the user made, not settings the app saves by itself. */
const MADE_KEYS = [
  'divyajyoti_vedic_tasks', 'divyajyoti_malas', 'divyajyoti_anushthana_vows_v1', 'divyajyoti_custom_guru_mantras_v1',
  'divyajyoti_japa_daily_history_v1', 'dj_sadhana_v1', 'divyajyoti_kundali_last_v1', 'divyajyoti_milan_saved_v1',
  'divyajyoti_vivah_invite_v1', 'divyajyoti_poster_profile_v1', 'divyajyoti_print_shops_v1', 'divyajyoti_tithi_yaad_v1',
  'divyajyoti_vrat_kept_v1', 'divyajyoti_palm_readings_v2',
];
const NOTHING = ['[]', '{}', '0', 'null'];
/** Nothing in it that would be missed: a new or just emptied phone. */
export function isEmptyBackup(b: BackupFile): boolean {
  if (b.vault.length) return false;
  return !MADE_KEYS.some((k) => b.data[k] && !NOTHING.includes(b.data[k]));
}

/** The same question for this phone, without building the whole file. */
export function anythingKeptHere(): boolean {
  const s = store();
  if (!s) return false;
  if (readVault(s).length) return true;
  return MADE_KEYS.some((k) => {
    if (bigStoreReady() && isBigList(k)) return loadBigList(k).length > 0;
    const v = (bigStoreReady() ? bigStore.getItem(k) : null) ?? s.getItem(k);
    return !!v && !NOTHING.includes(v);
  });
}

/** How many things a loss of the phone would take along. */
export interface Counts {
  kundali: number;
  couples: number;
  palm: number;
  family: number;
  tasks: number;
}
const listLength = (raw: string | null | undefined): number => {
  try {
    const v = JSON.parse(raw || '[]') as unknown;
    return Array.isArray(v) ? v.length : 0;
  } catch {
    return 0;
  }
};
export function countsOf(b: Pick<BackupFile, 'data' | 'vault'>): Counts {
  return {
    kundali: b.vault.length,
    couples: listLength(b.data.divyajyoti_milan_saved_v1),
    palm: listLength(b.data.divyajyoti_palm_readings_v2),
    family: listLength(b.data.divyajyoti_tithi_yaad_v1),
    tasks: listLength(b.data.divyajyoti_vedic_tasks),
  };
}
/** The same for this phone, without building the whole file. */
export function countsHere(): Counts {
  const s = store();
  if (!s) return { kundali: 0, couples: 0, palm: 0, family: 0, tasks: 0 };
  return {
    kundali: readVault(s).length,
    couples: loadBigList('divyajyoti_milan_saved_v1').length,
    palm: loadBigList('divyajyoti_palm_readings_v2').length,
    family: listLength(s.getItem('divyajyoti_tithi_yaad_v1')),
    tasks: listLength(s.getItem('divyajyoti_vedic_tasks')),
  };
}

/** Only a choice of look, sound or time, or the name alone: that is a setting, no Kundali and no family date. */
const CHOICE = /_look_v1$|_pdf_theme$|_skin_v1$|_sounds?_v1$|_autoshot_v1$|_shape_v1$|_prefs_v1$|_reminder_v1$|_imported_v1$|_ringtone_|^vedic_watch_|^divyajyoti_primary_jataka_profile_v1$/;

/** Which parts of the app have something in a backup (for the screen). */
export function backupSummary(b: Pick<BackupFile, 'data' | 'vault' | 'profile'>): { groups: BackupGroup['id'][]; vault: number } {
  const brand = b.profile?.acharyaBranding;
  const has = (g: BackupGroup): boolean => {
    if (g.id === 'settings') return BACKUP_KEYS.some((k) => k in b.data && (g.keys.includes(k) || CHOICE.test(k)));
    if (g.id === 'kundali' && b.vault.length > 0) return true;
    if (g.id === 'studio' && (brand?.studioName || brand?.astrologerName)) return true;
    return g.keys.some((k) => k in b.data && !CHOICE.test(k) && !NOTHING.includes(b.data[k]));
  };
  const groups = BACKUP_GROUPS.filter(has).map((g) => g.id);
  return { groups, vault: b.vault.length };
}

/** Longer than anything the app saves (20 shops with all their pictures are about 10 million). */
const MAX_VALUE = 60_000_000;

/** Checks a file read back from Drive. Returns null when it is not a DivyaJyoti backup. */
export function parseBackup(text: string): BackupFile | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<BackupFile>;
  if (r.app !== BACKUP_APP || typeof r.format !== 'number' || r.format > BACKUP_FORMAT) return null;
  if (!r.data || typeof r.data !== 'object') return null;
  const allowed = new Set(BACKUP_KEYS);
  const data: Record<string, string> = {};
  for (const [k, v] of Object.entries(r.data)) {
    // Only keys this app knows as the user's own; anything else in the file is ignored.
    if (allowed.has(k) && typeof v === 'string' && v.length < MAX_VALUE) data[k] = v;
  }
  const vault = Array.isArray(r.vault)
    ? r.vault.filter((x): x is VaultEntry => !!x && typeof x === 'object' && typeof (x as VaultEntry).id === 'string')
    : [];
  return { app: BACKUP_APP, format: r.format, createdAt: typeof r.createdAt === 'string' ? r.createdAt : '', data, vault, profile: ownProfileOf(r.profile) };
}

/**
 * Puts a backup back on this phone. Saved values are replaced by the backup's; saved Kundalis,
 * couples, palm readings and shops are added to the ones already here (same id: the backup's copy wins). Purchases stay as they are.
 * Wait for saveAll() (core/storage/bigStore.ts) before the app is loaded again.
 */
export function applyBackup(b: BackupFile): { keys: number; vault: number } {
  const s = store();
  if (!s) return { keys: 0, vault: 0 };
  let keys = 0;
  for (const [k, v] of Object.entries(b.data)) {
    try {
      writeValue(s, k, v);
      keys++;
    } catch {
      /* storage full: the rest still goes in */
    }
  }
  // A place the user picked comes back as picked, a stand-in as a stand-in.
  if (b.data.divyajyoti_active_city_v1 && !b.data.divyajyoti_location_is_guess_v1) s.removeItem('divyajyoti_location_is_guess_v1');
  if (b.profile && Object.keys(b.profile).length) {
    try {
      const state = withOwnProfile(JSON.parse(s.getItem(COMMERCE_KEY) || '{}') as Record<string, unknown>, b.profile);
      if (bigStoreReady()) {
        const { slim, pictures } = splitCommerce(state);
        bigStore.setItem(COMMERCE_PICTURES_KEY, JSON.stringify({ ...parsePictures(bigStore.getItem(COMMERCE_PICTURES_KEY)), ...pictures }));
        // splitCommerce leaves the Kundalis out; a record that still holds them stays whole.
        s.setItem(COMMERCE_KEY, JSON.stringify(Array.isArray(state.vault) && state.vault.length ? state : slim));
      } else s.setItem(COMMERCE_KEY, JSON.stringify(state));
    } catch {
      /* the other data still goes in */
    }
  }
  let vault = 0;
  if (b.vault.length && bigStoreReady()) {
    saveBigList(VAULT_KEY, joinLists(b.vault, loadBigList<VaultEntry>(VAULT_KEY)));
    vault = b.vault.length;
  } else if (b.vault.length) {
    try {
      const raw = s.getItem(COMMERCE_KEY);
      const state = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
      const here = Array.isArray(state.vault) ? (state.vault as VaultEntry[]) : [];
      const merged = [...b.vault, ...here.filter((v) => !b.vault.some((x) => x.id === v.id))];
      s.setItem(COMMERCE_KEY, JSON.stringify({ ...state, vault: merged }));
      vault = b.vault.length;
    } catch {
      /* the other data is already back */
    }
  }
  return { keys, vault };
}
