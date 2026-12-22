// The colours of every theme for its small picture in Settings: a theme that is not on cannot be read
// from the page. The same numbers as index.css (settingsSky.test.tsx compares them).
import type { ThemeId } from '../../core/ui/appearance';

export interface MirrorColours {
  bg: string;
  surface: string;
  surface2: string;
  line: string;
  text: string;
  muted: string;
  accent: string;
}

export const MIRROR_COLOURS: Record<ThemeId, MirrorColours> = {
  'divya-raat': { bg: '11 16 38', surface: '20 27 56', surface2: '28 37 72', line: '38 48 90', text: '243 238 223', muted: '168 175 203', accent: '245 185 66' },
  'mandir-laal': { bg: '42 10 16', surface: '61 17 25', surface2: '78 24 34', line: '100 40 52', text: '251 239 230', muted: '217 175 168', accent: '242 193 78' },
  'tulsi-van': { bg: '10 31 23', surface: '17 46 34', surface2: '24 60 45', line: '36 80 62', text: '238 246 238', muted: '166 199 180', accent: '233 196 106' },
  'neelkanth': { bg: '7 27 51', surface: '13 40 72', surface2: '19 53 94', line: '32 74 122', text: '236 244 252', muted: '160 186 214', accent: '94 200 232' },
  'bhagwa-prabhat': { bg: '255 246 234', surface: '255 255 255', surface2: '255 239 219', line: '236 208 170', text: '58 36 18', muted: '112 82 56', accent: '199 84 10' },
  'gangajal': { bg: '242 247 252', surface: '255 255 255', surface2: '230 240 250', line: '200 218 236', text: '20 38 58', muted: '76 98 122', accent: '24 98 168' },
  'chandan-kesar': { bg: '255 243 227', surface: '253 235 208', surface2: '255 247 235', line: '222 178 122', text: '66 28 6', muted: '104 64 34', accent: '154 66 8' },
  'kamal': { bg: '255 241 245', surface: '255 255 255', surface2: '255 228 237', line: '240 190 208', text: '59 16 32', muted: '120 62 86', accent: '184 24 88' },
  'basanti': { bg: '255 249 222', surface: '255 255 255', surface2: '255 240 180', line: '232 205 120', text: '52 38 4', muted: '100 80 30', accent: '138 92 0' },
};
