// Two small things the top bar and the first launch share with Settings. They stand here so that
// the whole Settings page does not come into the first file of the app.
import type { OdishaCityLocation } from '../../core/panjika/odia_calendar_engine';
import type { Language } from '../../localization/i18n';

export const LANGUAGE_OPTIONS: { id: Language; native: string }[] = [
  { id: 'hi', native: 'हिन्दी' },
  { id: 'or', native: 'ଓଡ଼ିଆ' },
  { id: 'en', native: 'English' },
];

export function cityLabel(loc: OdishaCityLocation | null, language: Language): string {
  if (!loc) return '';
  return language === 'or' ? loc.nameOr || loc.nameEn : language === 'hi' ? loc.nameHi || loc.nameEn : loc.nameEn;
}
