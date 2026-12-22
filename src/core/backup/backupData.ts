// What a backup holds: only what the user made or chose on this phone (tasks, japa counts,
// saved Kundalis, family dates, settings…), copied as the app saved it. Purchase records, ad
// counters, hints and results the app can work out again are left out, so a restore can never
// unlock anything and never brings back a stale cache. Own audio files (recorded mantras, own
// alarm tones) stay on the phone: they are too large for a quick backup.

export const BACKUP_APP = 'divyajyoti';
export const BACKUP_FORMAT = 1;

export interface BackupGroup {
  id: 'settings' | 'planner' | 'mala' | 'dhyan' | 'kundali' | 'milan' | 'studio' | 'family';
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
      'divyajyoti_book_places_v1',
      'divyajyoti_bell_ringtone_v1',
      'divyajyoti_daily_notif_prefs_v1',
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
    ],
  },
  {
    id: 'mala',
    name: { or: 'ଜପ ମାଳା', hi: 'जप माला', en: 'Japa mala' },
    keys: [
      'divyajyoti_chants',
      'divyajyoti_malas',
      'divyajyoti_mala_skin_v1',
      'divyajyoti_sankalpa_name_v1',
      'divyajyoti_sankalpa_gotra_v1',
      'divyajyoti_anushthana_vows_v1',
      'divyajyoti_custom_guru_mantras_v1',
      'divyajyoti_japa_daily_history_v1',
    ],
  },
  {
    id: 'dhyan',
    name: { or: 'ଧ୍ୟାନ', hi: 'ध्यान', en: 'Meditation' },
    keys: ['dj_sadhana_v1', 'dj_dhyana_own_breath_v1'],
  },
  {
    id: 'kundali',
    name: { or: 'କୁଣ୍ଡଳୀ', hi: 'कुंडली', en: 'Kundali' },
    keys: ['divyajyoti_kundali_last_v1', 'divyajyoti_primary_jataka_profile_v1', 'divyajyoti_kundali_pdf_theme', 'divyajyoti_kundali_look_v1'],
  },
  {
    id: 'milan',
    name: { or: 'ବିବାହ ମିଳନ ଓ ନିମନ୍ତ୍ରଣ', hi: 'विवाह मिलान व निमंत्रण', en: 'Marriage match and invitation' },
    keys: ['divyajyoti_milan_saved_v1', 'divyajyoti_milan_state_v3', 'divyajyoti_vivah_invite_v1', 'divyajyoti_vivah_photo_v1', 'divyajyoti_name_spellings_v1', 'divyajyoti_milan_look_v1'],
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

/** Kept in the purchase store; only this list (saved Kundalis) is the user's own data. */
export const COMMERCE_KEY = 'divyajyoti_commerce_v1';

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
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;

function store(): Store | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function readVault(s: Store): VaultEntry[] {
  try {
    const raw = s.getItem(COMMERCE_KEY);
    const v = raw ? (JSON.parse(raw) as { vault?: unknown }).vault : null;
    return Array.isArray(v) ? v.filter((x): x is VaultEntry => !!x && typeof x === 'object' && typeof (x as VaultEntry).id === 'string') : [];
  } catch {
    return [];
  }
}

/** Everything of the user's own on this phone, ready to save as one file. */
export function buildBackup(now: Date = new Date()): BackupFile {
  const s = store();
  const data: Record<string, string> = {};
  if (s) {
    for (const k of BACKUP_KEYS) {
      const v = s.getItem(k);
      if (typeof v === 'string') data[k] = v;
    }
  }
  return { app: BACKUP_APP, format: BACKUP_FORMAT, createdAt: now.toISOString(), data, vault: s ? readVault(s) : [] };
}

/** Which parts of the app have something in a backup (for the screen). */
export function backupSummary(b: Pick<BackupFile, 'data' | 'vault'>): { groups: BackupGroup['id'][]; vault: number } {
  const groups = BACKUP_GROUPS.filter((g) => g.keys.some((k) => k in b.data) || (g.id === 'kundali' && b.vault.length > 0)).map((g) => g.id);
  return { groups, vault: b.vault.length };
}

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
    if (allowed.has(k) && typeof v === 'string' && v.length < 4_000_000) data[k] = v;
  }
  const vault = Array.isArray(r.vault)
    ? r.vault.filter((x): x is VaultEntry => !!x && typeof x === 'object' && typeof (x as VaultEntry).id === 'string').slice(0, 200)
    : [];
  return { app: BACKUP_APP, format: r.format, createdAt: typeof r.createdAt === 'string' ? r.createdAt : '', data, vault };
}

/**
 * Puts a backup back on this phone. Saved values are replaced by the backup's; saved Kundalis
 * are added to the ones already here (same id: the backup's copy wins). Purchases stay as they are.
 */
export function applyBackup(b: BackupFile): { keys: number; vault: number } {
  const s = store();
  if (!s) return { keys: 0, vault: 0 };
  let keys = 0;
  for (const [k, v] of Object.entries(b.data)) {
    try {
      s.setItem(k, v);
      keys++;
    } catch {
      /* storage full: the rest still goes in */
    }
  }
  let vault = 0;
  if (b.vault.length) {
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
