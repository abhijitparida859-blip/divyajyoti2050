// Every place that may carry an ad strip (owner's plan list, docs/plans-list.md, 23 Dec 2026).
//
// Strip ads: only at the end of something the user has finished reading, never next to the bottom bar,
// a button row or a 3D view that is dragged. AdMob counts those as accidental clicks
// (support.google.com/admob/answer/6128877), and Google Play does not allow full-screen ads that
// surprise the user (support.google.com/googleplay/android-developer/answer/12271244).
export const AD_PLACES = {
  panjika: ['rashi', 'festivals'],
  calendar: ['good-days', 'family'],
  jataka: ['home', 'varsh'],
  milan: ['result'],
  todo: ['page', 'progress'],
  mala: ['history'],
  meditation: ['history'],
  palm: ['page'],
} as const satisfies Record<string, readonly string[]>;

export type AdPage = keyof typeof AD_PLACES;
export type AdPlace = (typeof AD_PLACES)[AdPage][number];

// Never an ad: the first screen, any form, an alarm, a running japa or meditation, remedies and doshas, 3D views,
// making or sending a card, a PDF, the compass, Services and Settings. No full-screen ad when the app opens;
// the only one of the app comes when a second couple is started on the Marriage Match page.

/** May a strip stand here? */
export const isAdPlace = (page: string, place?: string): boolean =>
  (AD_PLACES as Record<string, readonly string[]>)[page]?.includes(place ?? '') ?? false;
