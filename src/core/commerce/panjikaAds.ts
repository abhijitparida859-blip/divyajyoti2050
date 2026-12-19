// Where the Panchang page may carry an ad (owner asked for the final list, 19 Dec 2026).
//
// Strip ads: only at the end of something the user has finished reading, one per screen, never next
// to the bottom bar, a button row or a 3D view that is dragged. AdMob counts those as accidental
// clicks (support.google.com/admob/answer/6128877), and Google Play does not allow full-screen ads
// that surprise the user (support.google.com/googleplay/android-developer/answer/12271244).
export const PANJIKA_STRIP_AD_PLACES = ['rashi', 'festivals'] as const;
export type PanjikaStripAdPlace = (typeof PANJIKA_STRIP_AD_PLACES)[number];

// Ads the user chooses ("watch an ad, get this one free"): they open only from their own button.
export const PANJIKA_CHOICE_ADS = ['panchang_book_pdf', 'greeting_photo_or_video', 'print_calendar_trial'] as const;

// Never an ad here: first screen and its pull-up sheet, Rahu Kaal and Muhurat, Choghadiya, Hora,
// Lagna, Panchak / Bhadra, rules, direction, compass, Full Panchang, sky and planets, temple, Gita,
// reading the Panchang book. No full-screen ad on this page at all, and none when the app opens.

/** May the strip ad stand here? On the Panchang page only at the places listed above. */
export const isStripAdPlace = (activeTab: string, place?: string): boolean =>
  activeTab !== 'panjika' || (PANJIKA_STRIP_AD_PLACES as readonly string[]).includes(place ?? '');
