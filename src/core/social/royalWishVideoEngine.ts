// ============================================================================
//  DIVYAJYOTI ROYAL PALACE 9:16 CINEMATIC VIDEO & LUXURY CANVAS ENGINE (₹0)
//  • Inspired by luxury Rajasthani Jharokha Palace & Wax-Seal Envelope Reels
//  • 3-Scene Seamless 10.5s 9:16 Vertical Animation (720×1280 @ 30fps):
//      Act 1 (0.0–3.0s): Cream & Gold Wax-Seal Envelope Unfolds with App Crest
//      Act 2 (3.0–6.8s): Palace Jharokha Spotlight — Couple Monogram & Parents
//                        OR Recipient Photo + Daily Bhagavad Gita Shloka
//      Act 3 (6.8–10.5s): Iconic Split Calendar Badge (Month | Day | Weekday)
//                         + Muhurta Time + Venue + Sender Card + App QR Footer
//  • 100% Client-Side HTML5 Canvas + MediaRecorder + Optional WebAudio Tanpura Chime
//  • ZERO External API Costs • ZERO Hardcoded 3rd-Party Branding!
// ============================================================================
import { DynamicOdiaDayInfo, formatCityWithState, formatOdiaNum } from '../panjika/odia_calendar_engine';
import { brandLogoUrl } from '../../components/common/DivyaJyotiBrandLogo';
import { generateQrMatrix } from '../qr/offlineQrGenerator';
import { saveVideoBlob, shareVideoBlob } from '../share/mobilePosterShare';
import { encodeCanvasToMp4, hasWebCodecs, RECORDER_MIMES } from '../share/mp4Encode';
import { createRichMusicExportTrack, renderRichMusicBuffer } from './royalMusicStudio';
import {
  LangCode,
  StatusPosterTheme,
  WishOccasionId,
  getOfficialAppBrandName,
  getPreviewStampText,
  getWishOccasionMeta,
} from './royalWishCatalog';
import {
  DailyGreetingId,
  buildSmartDailyCalendarLine,
  getDailyGreetingPreset,
  getScenicFrameById,
} from './scenicFramesCatalog';
import { drawScenicBackdropAndFrame, drawScenicCrestTab, getScenicSillY } from './scenicCanvasPainter';
import {
  VideoStyleId,
  drawVideoStyleBackFx,
  drawVideoStyleBurst,
  drawVideoStyleFrontFx,
  drawVideoStyleIntro,
} from './videoStyles';
import { APP_PLAY_STORE_URL } from '../appLinks';

import { drawSceneVideoFrame, isSceneVideoStyle } from './videoScenes';

const PLAY_STORE_URL = APP_PLAY_STORE_URL;

export interface RoyalVideoSpec {
  dayInfo: DynamicOdiaDayInfo;
  cityLabel: string;
  stateLabel: string;
  stateEn?: string;
  language: LangCode;
  occasion: WishOccasionId;
  theme: StatusPosterTheme;
  scenicFrameId?: string;
  /** Opening and ambient motion (videoStyles.ts); the wax-seal envelope when not set. */
  videoStyle?: VideoStyleId;
  dailyGreeting?: DailyGreetingId;
  tithiLabel: string;
  nakshatraLabel?: string;
  // Daily Bhagavad Gita Shloka (auto-synced with selected date!)
  gitaSanskrit?: string;
  gitaMeaning?: string;
  gitaReference?: string;
  // Personalization & Invitation Fields
  headline?: string;
  blessing?: string;
  recipientName?: string; // Birthday / Congrats / Sanskar / Shraddhanjali person
  recipientPhotoDataUrl?: string;
  partnerOneName?: string; // Wedding Groom / Partner 1
  partnerOneParents?: string; // S/o ...
  partnerTwoName?: string; // Wedding Bride / Partner 2
  partnerTwoParents?: string; // D/o ...
  hashtag?: string; // e.g. #TalesOfRajPriya
  weddingFunctions?: string; // e.g. Haldi • Mehendi • Baraat & Pheras • Reception
  dressCode?: string; // e.g. Festive Red & Gold
  eventDateStr?: string; // YYYY-MM-DD (defaults to selectedDayInfo.dateStr)
  eventTimeStr?: string; // e.g. 07:30 PM (Shubha Lagna)
  eventVenue?: string; // e.g. Royal Palace, Jaipur
  senderName?: string;
  senderSubtitle?: string;
  senderPhotoDataUrl?: string;
  showPreviewWatermark?: boolean;
  includeMusic?: boolean;
  musicTrackId?: string;
  customAudioUrl?: string;
}

const HI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const MONTHS_BY_LANG: Record<LangCode, string[]> = {
  or: ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରିଲ', 'ମେ', 'ଜୁନ୍', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितम्बर', 'अक्टूबर', 'नवम्बर', 'दिसम्बर'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const WEEKDAYS_BY_LANG: Record<LangCode, string[]> = {
  or: ['ରବିବାର', 'ସୋମବାର', 'ମଙ୍ଗଳବାର', 'ବୁଧବାର', 'ଗୁରୁବାର', 'ଶୁକ୍ରବାର', 'ଶନିବାର'],
  hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};

function locNum(v: number | string, lang: LangCode): string {
  const s = String(v);
  if (lang === 'or') return formatOdiaNum(s);
  if (lang === 'hi') return s.replace(/\d/g, (d) => HI_DIGITS[Number(d)] ?? d);
  return s;
}

export interface LoadedRoyalImages {
  appLogo: HTMLImageElement | null;
  recipientPhoto: HTMLImageElement | null;
  senderPhoto: HTMLImageElement | null;
}

function loadImgSafe(src?: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined' || !src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function preloadRoyalVideoImages(spec: RoyalVideoSpec): Promise<LoadedRoyalImages> {
  const [appLogo, recipientPhoto, senderPhoto] = await Promise.all([
    loadImgSafe(brandLogoUrl),
    loadImgSafe(spec.recipientPhotoDataUrl),
    loadImgSafe(spec.senderPhotoDataUrl),
  ]);
  return { appLogo, recipientPhoto, senderPhoto };
}

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function easeOutCubic(t: number): number {
  const u = 1 - clamp01(t);
  return 1 - u * u * u;
}

function easeInOutQuad(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function fitLine(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  const clean = (text || '').trim();
  if (!clean || ctx.measureText(clean).width <= maxW) return clean;
  const glyphs = Array.from(clean);
  let lo = 1;
  let hi = glyphs.length;
  let best = `${glyphs[0]}…`;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const cand = `${glyphs.slice(0, mid).join('').trimEnd()}…`;
    if (ctx.measureText(cand).width <= maxW) {
      best = cand;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number): string[] {
  const rawParas = (text || '').split('\n').map((p) => p.trim()).filter(Boolean);
  const lines: string[] = [];
  for (const para of rawParas) {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    let curr = words[0];
    for (let i = 1; i < words.length; i++) {
      const cand = `${curr} ${words[i]}`;
      if (ctx.measureText(cand).width <= maxW) {
        curr = cand;
      } else {
        lines.push(curr);
        curr = words[i];
        if (lines.length >= maxLines - 1) {
          for (let k = i + 1; k < words.length; k++) {
            const nxt = `${curr} ${words[k]}`;
            if (ctx.measureText(nxt).width <= maxW - 18) curr = nxt;
            else {
              curr = `${curr}…`;
              break;
            }
          }
          break;
        }
      }
    }
    if (lines.length < maxLines && curr) lines.push(curr);
    if (lines.length >= maxLines) break;
  }
  return lines.slice(0, maxLines);
}

function drawCircleImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  r: number,
  borderCol = '#f59e0b',
  borderW = 4
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  const sMin = Math.min(img.width || 1, img.height || 1);
  const sx = ((img.width || sMin) - sMin) / 2;
  const sy = ((img.height || sMin) - sMin) / 2;
  ctx.drawImage(img, sx, sy, sMin, sMin, cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = borderW;
  ctx.beginPath();
  ctx.arc(cx, cy, r + borderW * 0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawQrBox(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number) {
  try {
    const m = generateQrMatrix(text);
    const n = m.length;
    if (!n) return;
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(x - 4, y - 4, size + 8, size + 8, 8);
    ctx.fill();
    const cell = size / n;
    ctx.fillStyle = '#1e1b4b';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (m[r][c]) {
          ctx.fillRect(x + Math.floor(c * cell), y + Math.floor(r * cell), Math.ceil(cell), Math.ceil(cell));
        }
      }
    }
    ctx.restore();
  } catch {
    /* ignore */
  }
}

export interface LuxuryThemePalette {
  isLightPaper: boolean;
  outerBg: [string, string, string];
  archFill: [string, string, string];
  goldMain: string;
  goldSoft: string;
  inkPrimary: string;
  inkSecondary: string;
  inkAccent: string;
  cardFill: string;
  footerBg: string;
  footerInk: string;
  floralPrimary: string;
  floralSecondary: string;
}

export const LUXURY_THEME_PALETTES: Record<StatusPosterTheme, LuxuryThemePalette> = {
  palace_jharokha: {
    isLightPaper: true,
    outerBg: ['#4a2518', '#2d140c', '#1a0c08'],
    archFill: ['#fffaf0', '#fdf2dc', '#f6dfc5'],
    goldMain: '#c9922c',
    goldSoft: 'rgba(201, 146, 44, 0.45)',
    inkPrimary: '#3e1f14',
    inkSecondary: '#6b3a24',
    inkAccent: '#9a5b13',
    cardFill: 'rgba(255, 250, 240, 0.78)',
    footerBg: '#3e1f14',
    footerInk: '#fef3c7',
    floralPrimary: '#e17083',
    floralSecondary: '#fff4e6',
  },
  blush_rose_royal: {
    isLightPaper: true,
    outerBg: ['#500724', '#831843', '#3b071e'],
    archFill: ['#fff5f7', '#fce7f3', '#fad2e1'],
    goldMain: '#d49a42',
    goldSoft: 'rgba(212, 154, 66, 0.45)',
    inkPrimary: '#4c0519',
    inkSecondary: '#881337',
    inkAccent: '#b45309',
    cardFill: 'rgba(255, 247, 250, 0.84)',
    footerBg: '#4c0519',
    footerInk: '#ffe4e6',
    floralPrimary: '#f472b6',
    floralSecondary: '#ffe4e6',
  },
  cosmic_gold: {
    isLightPaper: false,
    outerBg: ['#050738', '#140c34', '#060824'],
    archFill: ['#0b103f', '#171042', '#260b24'],
    goldMain: '#f59e0b',
    goldSoft: 'rgba(253, 230, 138, 0.42)',
    inkPrimary: '#fef3c7',
    inkSecondary: '#cbd5e1',
    inkAccent: '#fbbf24',
    cardFill: 'rgba(15, 23, 42, 0.72)',
    footerBg: '#f59e0b',
    footerInk: '#050738',
    floralPrimary: '#fbbf24',
    floralSecondary: '#fde68a',
  },
  sindoor_royal: {
    isLightPaper: false,
    outerBg: ['#3b0608', '#6b1014', '#280406'],
    archFill: ['#590d11', '#7f1d1d', '#450a0a'],
    goldMain: '#fbbf24',
    goldSoft: 'rgba(254, 240, 138, 0.48)',
    inkPrimary: '#fffbeb',
    inkSecondary: '#fde68a',
    inkAccent: '#fcd34d',
    cardFill: 'rgba(69, 10, 10, 0.65)',
    footerBg: '#fbbf24',
    footerInk: '#450a0a',
    floralPrimary: '#fda4af',
    floralSecondary: '#fef08a',
  },
  temple_emerald: {
    isLightPaper: false,
    outerBg: ['#02241c', '#064e3b', '#041f1a'],
    archFill: ['#053b2e', '#0a4d3c', '#0b2940'],
    goldMain: '#fbbf24',
    goldSoft: 'rgba(167, 243, 208, 0.45)',
    inkPrimary: '#ecfdf5',
    inkSecondary: '#a7f3d0',
    inkAccent: '#fcd34d',
    cardFill: 'rgba(2, 44, 34, 0.72)',
    footerBg: '#f59e0b',
    footerInk: '#022c22',
    floralPrimary: '#fbbf24',
    floralSecondary: '#a7f3d0',
  },
};

/**
 * Draws the Luxury Scalloped Rajasthani Palace Jharokha Archway, Hanging Brass Lanterns,
 * Crystal Chandelier, Mogra/Rose Floral Garlands, Sunset Lake Pavilion Reflection & Shimmer Particles.
 * Used identically for both Static HD Posters & 9:16 Cinematic Videos!
 */
export function drawPalaceJharokhaBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  theme: StatusPosterTheme,
  timeSec: number
): void {
  const pal = LUXURY_THEME_PALETTES[theme] || LUXURY_THEME_PALETTES.palace_jharokha;
  const flicker = 0.88 + 0.12 * Math.sin(timeSec * 5.2);

  // 1. Rich Outer Architectural Marble / Royal Wall
  const outerGrad = ctx.createLinearGradient(0, 0, 0, H);
  outerGrad.addColorStop(0, pal.outerBg[0]);
  outerGrad.addColorStop(0.5, pal.outerBg[1]);
  outerGrad.addColorStop(1, pal.outerBg[2]);
  ctx.fillStyle = outerGrad;
  ctx.fillRect(0, 0, W, H);

  // Carved Side Pillars
  const pillarW = Math.round(W * 0.088);
  const pillarGradL = ctx.createLinearGradient(0, 0, pillarW, 0);
  pillarGradL.addColorStop(0, pal.isLightPaper ? '#c69d6b' : 'rgba(251,191,36,0.22)');
  pillarGradL.addColorStop(0.55, pal.isLightPaper ? '#ecd8b8' : 'rgba(255,255,255,0.08)');
  pillarGradL.addColorStop(1, pal.isLightPaper ? '#8a5d32' : 'rgba(0,0,0,0.35)');
  ctx.fillStyle = pillarGradL;
  ctx.fillRect(0, 0, pillarW, H);
  ctx.fillRect(W - pillarW, 0, pillarW, H);

  // 2. Scalloped Jharokha Palace Arch Path
  const archL = pillarW + 10;
  const archR = W - pillarW - 10;
  const archTop = Math.round(H * 0.045);
  const archSpringY = Math.round(H * 0.21);
  const archBottom = H - Math.round(H * 0.032);
  const cx = W / 2;

  const traceJharokhaPath = (inset = 0) => {
    const l = archL + inset;
    const r = archR - inset;
    const top = archTop + inset;
    const spring = archSpringY + inset * 0.5;
    const bot = archBottom - inset;
    ctx.beginPath();
    ctx.moveTo(l, bot);
    ctx.lineTo(l, spring);
    // Left scalloped cusps rising to pointed palace crown
    const steps = 5;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const x0 = l + (cx - l) * t0;
      const y0 = spring - (spring - top) * Math.sin(t0 * Math.PI * 0.5);
      const x1 = l + (cx - l) * t1;
      const y1 = spring - (spring - top) * Math.sin(t1 * Math.PI * 0.5);
      const mx = (x0 + x1) / 2 - 4;
      const my = (y0 + y1) / 2 - 14;
      ctx.quadraticCurveTo(mx, my, x1, y1);
    }
    // Right scalloped cusps descending
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const x0 = cx + (r - cx) * t0;
      const y0 = top + (spring - top) * (1 - Math.cos(t0 * Math.PI * 0.5));
      const x1 = cx + (r - cx) * t1;
      const y1 = top + (spring - top) * (1 - Math.cos(t1 * Math.PI * 0.5));
      const mx = (x0 + x1) / 2 + 4;
      const my = (y0 + y1) / 2 - 14;
      ctx.quadraticCurveTo(mx, my, x1, y1);
    }
    ctx.lineTo(r, bot);
    ctx.closePath();
  };

  // Fill Jharokha Inner Scenic Canvas
  ctx.save();
  traceJharokhaPath(0);
  ctx.clip();

  const innerGrad = ctx.createLinearGradient(0, archTop, 0, archBottom);
  innerGrad.addColorStop(0, pal.archFill[0]);
  innerGrad.addColorStop(0.58, pal.archFill[1]);
  innerGrad.addColorStop(0.82, pal.isLightPaper ? '#f8cbb8' : pal.archFill[2]);
  innerGrad.addColorStop(1, pal.isLightPaper ? '#b8836e' : pal.outerBg[2]);
  ctx.fillStyle = innerGrad;
  ctx.fillRect(archL, archTop, archR - archL, archBottom - archTop);

  // Subtle Udaipur Sunset Lake & Temple Pavilion Silhouette near lower quarter (just like the reference reel!)
  const horizonY = Math.round(H * 0.775);
  const sunGlow = ctx.createRadialGradient(cx, horizonY - 12, 8, cx, horizonY - 12, W * 0.42);
  sunGlow.addColorStop(0, pal.isLightPaper ? 'rgba(255, 224, 150, 0.72)' : 'rgba(251, 191, 36, 0.22)');
  sunGlow.addColorStop(0.5, pal.isLightPaper ? 'rgba(244, 162, 134, 0.28)' : 'rgba(245, 158, 11, 0.08)');
  sunGlow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(archL, horizonY - 220, archR - archL, 340);

  // Distant Palace / Temple Dome Silhouette
  ctx.fillStyle = pal.isLightPaper ? 'rgba(135, 86, 68, 0.24)' : 'rgba(251, 191, 36, 0.10)';
  ctx.beginPath();
  ctx.moveTo(archL, horizonY);
  ctx.lineTo(cx - 120, horizonY);
  ctx.lineTo(cx - 105, horizonY - 26);
  ctx.lineTo(cx - 75, horizonY - 26);
  ctx.lineTo(cx - 60, horizonY - 52);
  ctx.quadraticCurveTo(cx - 35, horizonY - 76, cx - 18, horizonY - 52);
  ctx.lineTo(cx - 14, horizonY - 82);
  ctx.quadraticCurveTo(cx, horizonY - 110, cx + 14, horizonY - 82);
  ctx.lineTo(cx + 18, horizonY - 52);
  ctx.quadraticCurveTo(cx + 35, horizonY - 76, cx + 60, horizonY - 52);
  ctx.lineTo(cx + 75, horizonY - 26);
  ctx.lineTo(cx + 105, horizonY - 26);
  ctx.lineTo(cx + 120, horizonY);
  ctx.lineTo(archR, horizonY);
  ctx.lineTo(archR, horizonY + 120);
  ctx.lineTo(archL, horizonY + 120);
  ctx.closePath();
  ctx.fill();

  // Shimmering Water Ripples + Floating Golden Water Diyas
  for (let i = 0; i < 8; i++) {
    const ry = horizonY + 10 + i * 11;
    const rw = (W * 0.26) * (1 - i * 0.08) + Math.sin(timeSec * 3 + i) * 14;
    ctx.fillStyle = pal.isLightPaper
      ? `rgba(255, 240, 200, ${0.32 - i * 0.03})`
      : `rgba(251, 191, 36, ${0.18 - i * 0.015})`;
    ctx.fillRect(cx - rw / 2, ry, rw, 2.5);
  }
  ctx.restore();

  // 3. Double 24K Gold Beveled Jharokha Outline
  ctx.save();
  traceJharokhaPath(0);
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 4.5;
  ctx.stroke();
  traceJharokhaPath(10);
  ctx.strokeStyle = pal.goldSoft;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();

  // 4. Hanging Crystal Chandelier Glow at Crown + 4 Flickering Brass Lanterns
  const chanY = archTop + 30;
  const chanGlow = ctx.createRadialGradient(cx, chanY + 12, 2, cx, chanY + 12, 85 * flicker);
  chanGlow.addColorStop(0, 'rgba(255, 244, 196, 0.78)');
  chanGlow.addColorStop(0.45, 'rgba(251, 191, 36, 0.25)');
  chanGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = chanGlow;
  ctx.beginPath();
  ctx.arc(cx, chanY + 12, 85, 0, Math.PI * 2);
  ctx.fill();

  // Hanging Brass Lanterns left & right
  const lanterns = [
    { x: archL + 42, y: archSpringY + 26, len: 52 },
    { x: archL + 92, y: archSpringY - 12, len: 36 },
    { x: archR - 92, y: archSpringY - 12, len: 36 },
    { x: archR - 42, y: archSpringY + 26, len: 52 },
  ];
  for (let i = 0; i < lanterns.length; i++) {
    const l = lanterns[i];
    const sway = Math.sin(timeSec * 1.9 + i * 1.3) * 3;
    const lx = l.x + sway;
    const ly = l.y;
    ctx.strokeStyle = pal.goldMain;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(l.x, ly - l.len);
    ctx.lineTo(lx, ly);
    ctx.stroke();

    const lf = 0.84 + 0.16 * Math.sin(timeSec * 6.5 + i * 2.1);
    const lg = ctx.createRadialGradient(lx, ly + 10, 2, lx, ly + 10, 36 * lf);
    lg.addColorStop(0, 'rgba(255, 247, 194, 0.92)');
    lg.addColorStop(0.5, 'rgba(245, 158, 11, 0.35)');
    lg.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly + 10, 36, 0, Math.PI * 2);
    ctx.fill();

    // Brass lantern body
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.moveTo(lx, ly - 2);
    ctx.lineTo(lx + 9, ly + 7);
    ctx.lineTo(lx + 6, ly + 22);
    ctx.lineTo(lx - 6, ly + 22);
    ctx.lineTo(lx - 9, ly + 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(lx, ly + 12, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Mogra (Jasmine) & Blush Rose Floral Garlands along Pillars
  const drawFlowerCluster = (fx: number, fy: number, r: number) => {
    ctx.fillStyle = pal.floralPrimary;
    for (let k = 0; k < 5; k++) {
      const a = (k * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * r * 0.55, fy + Math.sin(a) * r * 0.55, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(fx, fy, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
  };

  for (let row = 0; row < 11; row++) {
    const gy = archSpringY + row * Math.round(H * 0.055);
    if (gy > H - 150) break;
    // White mogra beads + alternating roses on left & right columns
    ctx.fillStyle = pal.floralSecondary;
    ctx.beginPath();
    ctx.arc(archL - 4, gy, 5.5, 0, Math.PI * 2);
    ctx.arc(archR + 4, gy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    if (row % 2 === 0) {
      drawFlowerCluster(archL - 5, gy + 10, 8.5);
      drawFlowerCluster(archR + 5, gy + 10, 8.5);
    }
  }

  // 6. Floating Golden Shimmer Sparkles + Falling Soft Rose Petals (viral wedding-card touch!)
  ctx.save();
  for (let i = 0; i < 24; i++) {
    const seed = (i * 97 + 13) % 100;
    const px = archL + 24 + ((seed / 100) * (archR - archL - 48));
    const speed = 26 + (i % 5) * 10;
    const py = archBottom - ((i * 53 + timeSec * speed) % (archBottom - archTop - 40));
    const alpha = 0.25 + 0.5 * Math.abs(Math.sin(timeSec * 2.4 + i));
    const rad = 1.6 + (i % 3) * 1.1;
    ctx.fillStyle = `rgba(254, 240, 138, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  // Falling Rose / Marigold Petals drifting diagonally
  for (let p = 0; p < 14; p++) {
    const pxBase = archL + 28 + (((p * 73 + 19) % 100) / 100) * (archR - archL - 56);
    const swayX = Math.sin(timeSec * 1.6 + p * 0.9) * 18;
    const fallY = archTop + 36 + ((p * 89 + timeSec * (34 + (p % 4) * 9)) % (archBottom - archTop - 70));
    ctx.save();
    ctx.translate(pxBase + swayX, fallY);
    ctx.rotate(timeSec * 1.1 + p);
    ctx.fillStyle = theme === 'blush_rose_royal' ? 'rgba(244, 114, 182, 0.45)' : 'rgba(225, 112, 131, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Draws Act 1 (0.0s – 3.0s): Scalloped Royal Cream & Gold Envelope with Embossed Wax Seal
 * bearing DivyaJyoti Official App Logo, opening gracefully into the Palace Archway!
 */
function drawEnvelopeReveal(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  tAct1: number, // 0..1
  images: LoadedRoyalImages,
  appName: string,
  mantra: string,
  fontSerif: string,
  fontSans: string
): void {
  const openProg = easeInOutQuad((tAct1 - 0.34) / 0.66); // holds closed 0..0.34 then opens smoothly!
  const fadeOut = 1 - clamp01((tAct1 - 0.78) / 0.22);
  if (fadeOut <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = fadeOut;

  const shiftUp = openProg * (H * 0.56);
  const shiftDown = openProg * (H * 0.56);
  const cx = W / 2;
  const cy = H / 2;

  // Lower Envelope Pocket (slides downward as envelope opens)
  ctx.save();
  ctx.translate(0, shiftDown);
  const envGrad = ctx.createLinearGradient(0, cy - 80, 0, H);
  envGrad.addColorStop(0, '#f5efe1');
  envGrad.addColorStop(0.5, '#e8dec8');
  envGrad.addColorStop(1, '#d5c6a5');
  ctx.fillStyle = envGrad;
  ctx.beginPath();
  ctx.moveTo(0, cy - 40);
  ctx.lineTo(cx, cy + 70);
  ctx.lineTo(W, cy - 40);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c9922c';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Official App Title Embossed on Envelope Bottom
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5c3317';
  ctx.font = `900 28px ${fontSerif}`;
  ctx.fillText(fitLine(ctx, appName, W - 90), cx, H - 120);
  ctx.fillStyle = '#8c5a2b';
  ctx.font = `bold 18px ${fontSans}`;
  ctx.fillText(fitLine(ctx, mantra, W - 90), cx, H - 82);
  ctx.restore();

  // Upper Envelope Scalloped Flap (lifts upward as envelope opens)
  ctx.save();
  ctx.translate(0, -shiftUp);
  const flapGrad = ctx.createLinearGradient(0, 0, 0, cy + 80);
  flapGrad.addColorStop(0, '#dce3d5'); // sage-ivory luxury touch from reference reel!
  flapGrad.addColorStop(0.6, '#f6efe0');
  flapGrad.addColorStop(1, '#e7d9bc');
  ctx.fillStyle = flapGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W, cy - 28);
  ctx.quadraticCurveTo(cx + 140, cy + 28, cx, cy + 72);
  ctx.quadraticCurveTo(cx - 140, cy + 28, 0, cy - 28);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c9922c';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Silk Blush-Gold Tassel hanging below Wax Seal
  const sealY = cy + 48;
  ctx.strokeStyle = '#d48292';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, sealY + 56);
  ctx.lineTo(cx, sealY + 132);
  ctx.stroke();
  for (let i = -3; i <= 3; i++) {
    ctx.strokeStyle = i % 2 === 0 ? '#e598a6' : '#c9922c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, sealY + 112);
    ctx.lineTo(cx + i * 5.5, sealY + 152);
    ctx.stroke();
  }
  // Pearl bead above tassel
  ctx.fillStyle = '#fff9eb';
  ctx.beginPath();
  ctx.arc(cx, sealY + 106, 9, 0, Math.PI * 2);
  ctx.fill();

  // Sage & Gold Embossed Circular Wax Seal with Official DivyaJyoti Logo!
  ctx.fillStyle = '#6f856b';
  ctx.beginPath();
  ctx.arc(cx, sealY, 64, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e5b85b';
  ctx.lineWidth = 5;
  ctx.stroke();

  if (images.appLogo) {
    drawCircleImage(ctx, images.appLogo, cx, sealY, 48, '#fde68a', 3);
  }
  ctx.restore();

  ctx.restore();
}

/**
 * Draws Official DivyaJyoti Top Logo + App Name Crest inside Jharokha Arch
 */
function drawOfficialTopCrest(
  ctx: CanvasRenderingContext2D,
  W: number,
  topY: number,
  pal: LuxuryThemePalette,
  images: LoadedRoyalImages,
  appName: string,
  mantra: string,
  fontSerif: string,
  fontSans: string
): number {
  const cx = W / 2;
  if (images.appLogo) {
    drawCircleImage(ctx, images.appLogo, cx, topY + 38, 36, pal.goldMain, 3.5);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.inkAccent;
  ctx.font = `900 24px ${fontSerif}`;
  ctx.fillText(fitLine(ctx, appName, W - 180), cx, topY + 104);

  ctx.fillStyle = pal.inkSecondary;
  ctx.font = `bold 16.5px ${fontSans}`;
  ctx.fillText(fitLine(ctx, mantra, W - 170), cx, topY + 132);
  return topY + 150;
}

/**
 * Draws Official DivyaJyoti Bottom Footer Banner with Play Store QR (Zero LIC/External Leak!)
 */
function drawOfficialQrFooter(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  pal: LuxuryThemePalette,
  lang: LangCode,
  appName: string,
  fontSans: string
): void {
  const boxX = Math.round(W * 0.11);
  const boxW = W - boxX * 2;
  const boxH = 92;
  const boxY = H - boxH - 42;

  ctx.save();
  ctx.fillStyle = pal.footerBg;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 16);
  ctx.fill();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 2;
  ctx.stroke();

  const qrSize = 68;
  const qrX = boxX + boxW - qrSize - 14;
  const qrY = boxY + 12;
  drawQrBox(ctx, PLAY_STORE_URL, qrX, qrY, qrSize);

  const textW = qrX - boxX - 28;
  ctx.textAlign = 'left';
  ctx.fillStyle = pal.footerInk;
  ctx.font = `900 19px ${fontSans}`;
  ctx.fillText(fitLine(ctx, `📲 ${appName}`, textW), boxX + 16, boxY + 39);

  ctx.font = `bold 14.5px ${fontSans}`;
  const sub =
    lang === 'or'
      ? 'QR ସ୍କାନ୍ କରି Google Play ରୁ ମାଗଣା ଡାଉନଲୋଡ଼ କରନ୍ତୁ'
      : lang === 'hi'
      ? 'QR स्कैन कर Google Play से निःशुल्क डाउनलोड करें'
      : 'Scan QR for Free App on Google Play • 1900–2150';
  ctx.fillText(fitLine(ctx, sub, textW), boxX + 16, boxY + 67);
  ctx.restore();
}

function drawPreviewProtectionWatermark(ctx: CanvasRenderingContext2D, W: number, H: number, lang: LangCode): void {
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-0.45);
  ctx.fillStyle = 'rgba(180, 83, 9, 0.22)';
  ctx.font = '900 40px system-ui, "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif';
  ctx.textAlign = 'center';
  const stamp = getPreviewStampText(lang);
  for (let y = -440; y <= 440; y += 170) {
    ctx.fillText(stamp, 0, y);
  }
  ctx.restore();
}

export const ROYAL_VIDEO_DURATION_SEC = 10.5;

/**
 * Renders any exact timestamp (0 .. 10.5s) of the 3-Act Luxury 9:16 Royal Greeting/Invitation Video!
 * Runs smoothly at 30–60fps for live interactive preview AND offscreen MediaRecorder export.
 */
export function renderRoyalVideoFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  timeSec: number,
  spec: RoyalVideoSpec,
  images: LoadedRoyalImages
): void {
  const t = ((timeSec % ROYAL_VIDEO_DURATION_SEC) + ROYAL_VIDEO_DURATION_SEC) % ROYAL_VIDEO_DURATION_SEC;
  if (isSceneVideoStyle(spec.videoStyle)) {
    // The four whole-story videos (videoScenes.ts): their own scenes, same length and export
    drawSceneVideoFrame(ctx, W, H, t, spec.videoStyle, spec, images);
    if (spec.showPreviewWatermark) drawPreviewProtectionWatermark(ctx, W, H, spec.language);
    return;
  }
  const scenicFrame = getScenicFrameById(spec.scenicFrameId);
  const pal: LuxuryThemePalette = scenicFrame
    ? {
        isLightPaper: scenicFrame.palette.isLightPaper,
        outerBg: [scenicFrame.palette.skyTop, scenicFrame.palette.skyMid, scenicFrame.palette.skyBot],
        archFill: [scenicFrame.palette.cardFill, scenicFrame.palette.cardFill, scenicFrame.palette.cardFill],
        goldMain: scenicFrame.palette.goldMain,
        goldSoft: scenicFrame.palette.goldSoft,
        inkPrimary: scenicFrame.palette.inkPrimary,
        inkSecondary: scenicFrame.palette.inkSecondary,
        inkAccent: scenicFrame.palette.inkAccent,
        cardFill: scenicFrame.palette.cardFill,
        footerBg: scenicFrame.palette.footerBg,
        footerInk: scenicFrame.palette.footerInk,
        floralPrimary: scenicFrame.palette.flowerPrimary,
        floralSecondary: scenicFrame.palette.flowerSecondary,
      }
    : (LUXURY_THEME_PALETTES[spec.theme] || LUXURY_THEME_PALETTES.palace_jharokha);
  const meta = getWishOccasionMeta(spec.occasion);
  const lang = spec.language;
  const supportsGreetingPreset =
    Boolean(spec.dailyGreeting) &&
    !meta.isInvitation &&
    spec.occasion !== 'birthday' &&
    spec.occasion !== 'anniversary' &&
    spec.occasion !== 'congrats' &&
    spec.occasion !== 'shraddhanjali';
  const greetingPreset =
    supportsGreetingPreset && spec.dailyGreeting ? getDailyGreetingPreset(spec.dailyGreeting) : null;
  const activeMantra = greetingPreset ? greetingPreset.mantra[lang] : meta.topMantra[lang];
  const appName = getOfficialAppBrandName(lang, spec.stateEn);
  const fontSans = 'system-ui, "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif';
  const fontSerif = 'Georgia, "Noto Serif Oriya", "Noto Serif Devanagari", serif';
  const cx = W / 2;

  // 1. Scenic Animated Nature/Temple Backdrop OR Palace Jharokha Backdrop (with subtle cinematic parallax zoom)
  ctx.save();
  const zoom = 1 + 0.028 * Math.sin((t / ROYAL_VIDEO_DURATION_SEC) * Math.PI);
  ctx.translate(cx, H / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-cx, -H / 2);
  if (scenicFrame) {
    drawScenicBackdropAndFrame(ctx, W, H, scenicFrame, t, true);
  } else {
    drawPalaceJharokhaBackdrop(ctx, W, H, spec.theme, t);
  }
  ctx.restore();
  const style: VideoStyleId = spec.videoStyle || 'envelope';
  drawVideoStyleBackFx(ctx, W, H, t, style, pal);

  if (scenicFrame) {
    // The scene shows through the window, so the name and mantra sit on a paper tab
    // that meets the (gently zooming) sill of the frame.
    const crestY = Math.round(H * 0.088);
    ctx.font = `900 24px ${fontSerif}`;
    const nameW = ctx.measureText(fitLine(ctx, appName, W - 180)).width;
    ctx.font = `bold 16.5px ${fontSans}`;
    const mantraW = ctx.measureText(fitLine(ctx, activeMantra, W - 170)).width;
    drawScenicCrestTab(ctx, scenicFrame.palette, {
      cx,
      top: crestY + 72,
      sillY: H / 2 + (getScenicSillY(H) - H / 2) * zoom,
      textWidth: Math.max(nameW, mantraW),
      maxWidth: W - 120,
      logo: { y: crestY + 38, r: 36 },
    });
  }

  // Always show Official Top Crest + Bottom App QR Footer inside the card
  const contentTop = drawOfficialTopCrest(
    ctx,
    W,
    Math.round(H * 0.088),
    pal,
    images,
    appName,
    activeMantra,
    fontSerif,
    fontSans
  );

  // Determine Active Scene (Act 2: 2.2s–6.7s, Act 3: 6.4s–10.5s with smooth crossfade!)
  const act2Alpha =
    t < 2.0 ? 0 : t < 2.8 ? easeOutCubic((t - 2.0) / 0.8) : t < 6.2 ? 1 : t < 6.8 ? 1 - easeOutCubic((t - 6.2) / 0.6) : 0;
  const act3Alpha =
    t < 6.3 ? 0 : t < 7.0 ? easeOutCubic((t - 6.3) / 0.7) : t < 10.1 ? 1 : 1 - clamp01((t - 10.1) / 0.4);

  const headline =
    (spec.headline || '').trim() ||
    (greetingPreset ? greetingPreset.headline[lang] : meta.defaultHeadline[lang]);
  const blessing =
    (spec.blessing || '').trim() ||
    (greetingPreset ? greetingPreset.blessing[lang] : meta.defaultBlessing[lang]);
  const p1 = (spec.partnerOneName || '').trim() || (lang === 'or' ? 'ବରଙ୍କ ନାମ' : lang === 'hi' ? 'वर का नाम' : "Groom's name");
  const p2 = (spec.partnerTwoName || '').trim() || (lang === 'or' ? 'କନ୍ୟାଙ୍କ ନାମ' : lang === 'hi' ? 'वधू का नाम' : "Bride's name");

  // ── ACT 2: GRAND SPOTLIGHT (Monogram & Couple OR Portrait Photo + Headline + Gita Shloka) ──
  if (act2Alpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = act2Alpha;
    const rise = (1 - act2Alpha) * 26;
    ctx.translate(0, rise);
    ctx.textAlign = 'center';

    if (spec.occasion === 'wedding_invite' || spec.occasion === 'anniversary') {
      // Intertwined Calligraphic Monogram Badge (direct tribute to reference video!)
      const m1 = Array.from(p1)[0] || 'S';
      const m2 = Array.from(p2)[0] || 'A';
      const monoY = contentTop + 54;

      if (images.recipientPhoto) {
        drawCircleImage(ctx, images.recipientPhoto, cx, monoY + 32, 74, pal.goldMain, 4);
      } else {
        ctx.strokeStyle = pal.goldMain;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, monoY + 26, 66, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = pal.inkAccent;
        ctx.font = `italic 900 54px ${fontSerif}`;
        ctx.fillText(`${m1} & ${m2}`, cx, monoY + 45);
      }

      const introY = monoY + 140;
      ctx.fillStyle = pal.inkSecondary;
      ctx.font = `bold 17px ${fontSans}`;
      ctx.fillText(
        spec.occasion === 'wedding_invite'
          ? lang === 'or'
            ? 'ଆପଣଙ୍କ ସପରିବାର ଉପସ୍ଥିତି ସବିନୟ କାମନା କରୁଛୁ'
            : lang === 'hi'
            ? 'सपरिवार पधारकर शुभाशीर्वाद प्रदान करें'
            : 'WE REQUEST THE HONOUR OF YOUR PRESENCE AT THE'
          : lang === 'or'
          ? 'ଅନନ୍ତ ପ୍ରେମ ଓ ସୌଭାଗ୍ୟର ଶୁଭ ବାର୍ଷିକୀ'
          : lang === 'hi'
          ? 'प्रेम एवं सौभाग्य की पावन वर्षगाँठ'
          : 'CELEBRATING ETERNAL LOVE & TOGETHERNESS',
        cx,
        introY
      );

      ctx.fillStyle = pal.inkAccent;
      ctx.font = `italic 900 40px ${fontSerif}`;
      ctx.fillText(fitLine(ctx, headline, W - 180), cx, introY + 54);

      // Partner 1 + Parents
      ctx.fillStyle = pal.inkPrimary;
      ctx.font = `italic 900 46px ${fontSerif}`;
      ctx.fillText(fitLine(ctx, p1, W - 180), cx, introY + 132);
      if (spec.partnerOneParents?.trim()) {
        ctx.fillStyle = pal.inkSecondary;
        ctx.font = `600 17px ${fontSans}`;
        ctx.fillText(fitLine(ctx, `(${spec.partnerOneParents.trim()})`, W - 190), cx, introY + 162);
      }

      // Decorative &
      ctx.fillStyle = pal.goldMain;
      ctx.font = `italic 900 34px ${fontSerif}`;
      ctx.fillText('&', cx, introY + 210);

      // Partner 2 + Parents
      ctx.fillStyle = pal.inkPrimary;
      ctx.font = `italic 900 46px ${fontSerif}`;
      ctx.fillText(fitLine(ctx, p2, W - 180), cx, introY + 266);
      if (spec.partnerTwoParents?.trim()) {
        ctx.fillStyle = pal.inkSecondary;
        ctx.font = `600 17px ${fontSans}`;
        ctx.fillText(fitLine(ctx, `(${spec.partnerTwoParents.trim()})`, W - 190), cx, introY + 296);
      }

      // Wedding Hashtag or Blessing
      const tag = (spec.hashtag || '').trim();
      if (tag) {
        ctx.fillStyle = pal.inkAccent;
        ctx.font = `900 22px ${fontSerif}`;
        ctx.fillText(fitLine(ctx, tag.startsWith('#') ? tag : `#${tag}`, W - 200), cx, introY + 350);
      } else {
        ctx.fillStyle = pal.inkSecondary;
        ctx.font = `italic 20px ${fontSerif}`;
        wrapLines(ctx, `“${blessing}”`, W - 210, 3).forEach((ln, idx) => {
          ctx.fillText(ln, cx, introY + 344 + idx * 30);
        });
      }
    } else {
      // Portrait / Occasion Headline + Daily Bhagavad Gita Shloka / Blessing
      let cursorY = contentTop + 26;
      const spotPhoto = images.recipientPhoto || images.senderPhoto;
      if (spotPhoto) {
        drawCircleImage(ctx, spotPhoto, cx, cursorY + 78, 78, pal.goldMain, 5);
        cursorY += 184;
      } else {
        cursorY += 20;
      }

      // Big Calligraphic Headline
      ctx.fillStyle = pal.inkAccent;
      ctx.font = `900 36px ${fontSerif}`;
      const hLines = wrapLines(ctx, headline, W - 170, 2);
      hLines.forEach((ln, idx) => {
        ctx.fillText(ln, cx, cursorY + idx * 46);
      });
      cursorY += hLines.length * 46 + 10;

      // Recipient Name Highlight (for Birthday / Congrats / Sanskar / Shraddhanjali)
      if (spec.recipientName?.trim()) {
        ctx.fillStyle = pal.inkPrimary;
        ctx.font = `italic 900 42px ${fontSerif}`;
        ctx.fillText(fitLine(ctx, spec.recipientName.trim(), W - 180), cx, cursorY + 26);
        cursorY += 62;
      }

      // Auto-Synced Daily Bhagavad Gita Shloka Box (if Gita mode OR Gita present)
      const showGita = Boolean(spec.gitaSanskrit && (spec.occasion === 'gita_suvichar' || spec.occasion === 'panchang' || meta.includeDailyGitaDefault));
      if (showGita && spec.gitaSanskrit) {
        const boxX = Math.round(W * 0.13);
        const boxW = W - boxX * 2;
        const boxH = spec.gitaMeaning ? 236 : 148;
        ctx.fillStyle = pal.cardFill;
        ctx.strokeStyle = pal.goldMain;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(boxX, cursorY + 8, boxW, boxH, 20);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = pal.inkAccent;
        ctx.font = `900 17px ${fontSans}`;
        ctx.fillText(
          fitLine(ctx, `📖 ${spec.gitaReference || (lang === 'or' ? 'ଶ୍ରୀମଦ୍ଭଗବଦ୍ଗୀତା' : lang === 'hi' ? 'श्रीमद्भगवद्गीता' : 'Bhagavad Gita')}`, boxW - 36),
          cx,
          cursorY + 38
        );

        ctx.fillStyle = pal.inkPrimary;
        ctx.font = `bold 21px ${fontSerif}`;
        const saLines = wrapLines(ctx, spec.gitaSanskrit, boxW - 44, 3);
        saLines.forEach((ln, idx) => {
          ctx.fillText(ln, cx, cursorY + 72 + idx * 30);
        });

        if (spec.gitaMeaning) {
          ctx.fillStyle = pal.inkSecondary;
          ctx.font = `italic 17.5px ${fontSerif}`;
          const mLines = wrapLines(ctx, `“${spec.gitaMeaning}”`, boxW - 44, 3);
          mLines.forEach((ln, idx) => {
            ctx.fillText(ln, cx, cursorY + 164 + idx * 25);
          });
        }
      } else {
        // Blessing Card
        const boxX = Math.round(W * 0.13);
        const boxW = W - boxX * 2;
        ctx.fillStyle = pal.cardFill;
        ctx.strokeStyle = pal.goldMain;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(boxX, cursorY + 14, boxW, 180, 20);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = pal.inkPrimary;
        ctx.font = `italic 600 23px ${fontSerif}`;
        wrapLines(ctx, `“${blessing}”`, boxW - 50, 4).forEach((ln, idx) => {
          ctx.fillText(ln, cx, cursorY + 62 + idx * 34);
        });
      }
    }
    ctx.restore();
  }

  // ── ACT 3: ICONIC SPLIT CALENDAR BADGE (Month | BIG DAY | Weekday) + VENUE + REGARDS ──
  if (act3Alpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = act3Alpha;
    const rise = (1 - act3Alpha) * 24;
    ctx.translate(0, rise);
    ctx.textAlign = 'center';

    // Resolve target event date (custom eventDateStr or selectedDayInfo)
    let yr = spec.dayInfo.gregorianYear;
    let m0 = spec.dayInfo.gregorianMonth;
    let dayNum = spec.dayInfo.dayOfMonth;
    let wdIdx = spec.dayInfo.weekdayIdx;
    if (meta.needsVenueTime && spec.eventDateStr && /^\d{4}-\d{2}-\d{2}$/.test(spec.eventDateStr)) {
      const [y, m, d] = spec.eventDateStr.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      if (!Number.isNaN(dt.getTime())) {
        yr = y;
        m0 = m - 1;
        dayNum = d;
        wdIdx = dt.getDay();
      }
    }

    const badgeTop = contentTop + 56;
    // Year
    ctx.fillStyle = pal.inkSecondary;
    ctx.font = `bold 30px ${fontSerif}`;
    ctx.fillText(locNum(yr, lang), cx, badgeTop);

    // Split Row: Month | BIG DAY NUMBER | Weekday (exact signature layout from the YouTube Short!)
    const rowY = badgeTop + 86;
    ctx.strokeStyle = pal.goldMain;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 215, rowY - 48);
    ctx.lineTo(cx - 76, rowY - 48);
    ctx.moveTo(cx - 215, rowY + 14);
    ctx.lineTo(cx - 76, rowY + 14);
    ctx.moveTo(cx + 76, rowY - 48);
    ctx.lineTo(cx + 215, rowY - 48);
    ctx.moveTo(cx + 76, rowY + 14);
    ctx.lineTo(cx + 215, rowY + 14);
    ctx.stroke();

    ctx.fillStyle = pal.inkPrimary;
    ctx.font = `bold 26px ${fontSerif}`;
    ctx.fillText(fitLine(ctx, MONTHS_BY_LANG[lang][m0] || '', 136), cx - 145, rowY - 8);
    ctx.fillText(fitLine(ctx, WEEKDAYS_BY_LANG[lang][wdIdx] || '', 136), cx + 145, rowY - 8);

    ctx.fillStyle = pal.inkAccent;
    ctx.font = `900 72px ${fontSerif}`;
    ctx.fillText(locNum(dayNum, lang), cx, rowY + 6);

    // Vedic Tithi + Nakshatra (or User-Entered Ceremony Time for Invitations ONLY)
    const cleanTimeStr = meta.needsVenueTime ? (spec.eventTimeStr || '').trim() : '';
    const cleanNakLabel = (spec.nakshatraLabel || '').trim();
    const timeLine = cleanTimeStr
      ? `⏰ ${cleanTimeStr}  •  🌙 ${spec.tithiLabel}`
      : cleanNakLabel
      ? `🌙 ${spec.tithiLabel}  •  ⭐ ${cleanNakLabel}`
      : `🌙 ${spec.tithiLabel}`;
    ctx.fillStyle = pal.inkSecondary;
    ctx.font = `bold 21px ${fontSans}`;
    ctx.fillText(fitLine(ctx, timeLine, W - 180), cx, rowY + 66);

    let yCursor = rowY + 126;
    if (!meta.needsVenueTime && (greetingPreset || spec.occasion === 'gita_suvichar' || spec.occasion === 'panchang')) {
      const smartLine = buildSmartDailyCalendarLine(
        spec.dayInfo,
        lang,
        greetingPreset ? greetingPreset.id : 'morning',
        spec.tithiLabel,
        cleanNakLabel
      );
      ctx.fillStyle = pal.inkAccent;
      ctx.font = `bold 17.5px ${fontSans}`;
      ctx.fillText(fitLine(ctx, smartLine, W - 170), cx, rowY + 98);
      yCursor += 18;
    }

    // Venue & Optional Festivities / Dress Code Block (when Invitation / Venue provided)
    const venueTxt = meta.needsVenueTime ? (spec.eventVenue || '').trim() : '';
    const funcTxt = meta.needsVenueTime ? (spec.weddingFunctions || '').trim() : '';
    const dressTxt = meta.needsVenueTime ? (spec.dressCode || '').trim() : '';
    if (venueTxt || meta.needsVenueTime || funcTxt || dressTxt) {
      if (funcTxt) {
        ctx.fillStyle = pal.cardFill;
        ctx.strokeStyle = pal.goldMain;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(cx - 210, yCursor - 28, 420, 40, 20);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = pal.inkPrimary;
        ctx.font = `bold 17px ${fontSans}`;
        ctx.fillText(fitLine(ctx, `✨ ${funcTxt}`, 392), cx, yCursor - 3);
        yCursor += 34;
      }
      ctx.fillStyle = pal.inkAccent;
      ctx.font = `italic 900 32px ${fontSerif}`;
      ctx.fillText(
        lang === 'or' ? 'ସ୍ଥାନ' : lang === 'hi' ? 'स्थल' : 'Venue',
        cx,
        yCursor
      );
      ctx.fillStyle = pal.inkPrimary;
      ctx.font = `bold 23px ${fontSans}`;
      const locFallback = formatCityWithState(spec.cityLabel, spec.stateLabel);
      const venueLines = wrapLines(ctx, venueTxt || locFallback, W - 190, 2);
      venueLines.forEach((ln, idx) => {
        ctx.fillText(ln, cx, yCursor + 36 + idx * 30);
      });
      const afterVenueY = yCursor + 36 + Math.max(1, venueLines.length) * 30;
      if (dressTxt) {
        ctx.fillStyle = pal.inkAccent;
        ctx.font = `bold 17.5px ${fontSans}`;
        ctx.fillText(fitLine(ctx, `👗 ${dressTxt}`, W - 210), cx, afterVenueY + 8);
        yCursor = afterVenueY + 40;
      } else {
        yCursor = afterVenueY + 26;
      }
    } else if (spec.gitaMeaning) {
      // Show Daily Gita wisdom snippet on Act 3 for non-venue cards
      ctx.fillStyle = pal.inkSecondary;
      ctx.font = `italic 22px ${fontSerif}`;
      wrapLines(ctx, `“${spec.gitaMeaning}”`, W - 190, 3).forEach((ln, idx) => {
        ctx.fillText(ln, cx, yCursor + idx * 32);
      });
      yCursor += 140;
    }

    // Sender / Family Regards Card with Sender Photo (cleanly above Footer QR at y=1146!)
    const cardX = Math.round(W * 0.125);
    const cardW = W - cardX * 2;
    const cardH = 180;
    yCursor = Math.min(yCursor, H - 344);
    ctx.fillStyle = pal.cardFill;
    ctx.strokeStyle = pal.goldMain;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cardX, yCursor, cardW, cardH, 22);
    ctx.fill();
    ctx.stroke();

    const senderTitle =
      (spec.senderName || '').trim() ||
      (lang === 'or' ? 'ଆପଣଙ୍କ ଶୁଭେଚ୍ଛୁ ପରିବାର' : lang === 'hi' ? 'आपका शुभेच्छु परिवार' : 'Warm Regards & Family');
    const locTxt = formatCityWithState(spec.cityLabel, spec.stateLabel);
    const senderSub = (spec.senderSubtitle || '').trim() || `📍 ${locTxt}`;

    if (images.senderPhoto) {
      drawCircleImage(ctx, images.senderPhoto, cardX + 76, yCursor + cardH / 2, 56, pal.goldMain, 3.5);
      ctx.textAlign = 'left';
      const tx = cardX + 152;
      const tmw = cardW - 170;
      ctx.fillStyle = pal.inkAccent;
      ctx.font = `italic bold 20px ${fontSerif}`;
      ctx.fillText(
        lang === 'or' ? '✨ ଶୁଭେଚ୍ଛା ସହିତ:' : lang === 'hi' ? '✨ शुभेच्छु / निवेदक:' : '✨ Warm Regards:',
        tx,
        yCursor + 48
      );
      ctx.fillStyle = pal.inkPrimary;
      ctx.font = `900 28px ${fontSerif}`;
      ctx.fillText(fitLine(ctx, senderTitle, tmw), tx, yCursor + 92);
      ctx.fillStyle = pal.inkSecondary;
      ctx.font = `bold 19px ${fontSans}`;
      ctx.fillText(fitLine(ctx, senderSub, tmw), tx, yCursor + 128);
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = pal.inkAccent;
      ctx.font = `italic bold 22px ${fontSerif}`;
      ctx.fillText(
        lang === 'or' ? '✨ ଶୁଭେଚ୍ଛା ସହିତ:' : lang === 'hi' ? '✨ शुभेच्छु / निवेदक:' : '✨ Warm Regards:',
        cx,
        yCursor + 46
      );
      ctx.fillStyle = pal.inkPrimary;
      ctx.font = `900 30px ${fontSerif}`;
      ctx.fillText(fitLine(ctx, senderTitle, cardW - 44), cx, yCursor + 92);
      ctx.fillStyle = pal.inkSecondary;
      ctx.font = `bold 20px ${fontSans}`;
      ctx.fillText(fitLine(ctx, senderSub, cardW - 44), cx, yCursor + 130);
    }
    ctx.restore();
  }

  // Official App QR Footer (visible during Act 2 & Act 3)
  if (t >= 2.2) {
    ctx.save();
    ctx.globalAlpha = clamp01((t - 2.2) / 0.6);
    drawOfficialQrFooter(ctx, W, H, pal, lang, appName, fontSans);
    ctx.restore();
  }

  drawVideoStyleFrontFx(ctx, W, H, t, style, pal);

  // ── ACT 1 OVERLAY: the opening (0.0s – 3.0s): wax-seal envelope, or the chosen style ──
  if (t < 3.0) {
    if (style === 'envelope') {
      drawEnvelopeReveal(ctx, W, H, t / 3.0, images, appName, activeMantra, fontSerif, fontSans);
    } else {
      drawVideoStyleIntro(ctx, W, H, t, style, pal, { logo: images.appLogo, appName, mantra: activeMantra, fontSerif, fontSans });
    }
  }
  drawVideoStyleBurst(ctx, W, H, t, style, pal);

  // Confetti / Flower Burst just as Envelope Unfurls into Scene 2 (2.2s – 3.5s)
  if (style === 'envelope' && t >= 2.15 && t <= 3.6) {
    const burst = clamp01((t - 2.15) / 1.45);
    ctx.save();
    for (let k = 0; k < 20; k++) {
      const angle = (k * Math.PI * 2) / 20;
      const dist = 40 + burst * (180 + (k % 3) * 70);
      const bx = cx + Math.cos(angle) * dist;
      const by = H * 0.44 + Math.sin(angle) * dist * 0.72 + burst * burst * 90;
      ctx.globalAlpha = 1 - burst;
      ctx.fillStyle = k % 3 === 0 ? '#fbbf24' : k % 3 === 1 ? '#f472b6' : '#fef08a';
      ctx.beginPath();
      ctx.ellipse(bx, by, 7, 4, angle + burst * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Protective Unpaid Preview Watermark (never present on unlocked exports!)
  if (spec.showPreviewWatermark) {
    drawPreviewProtectionWatermark(ctx, W, H, spec.language);
  }
}

export function isRoyalVideoRecordingSupported(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const rec = (window as unknown as { MediaRecorder?: typeof MediaRecorder }).MediaRecorder;
  const testCanvas = document.createElement('canvas') as HTMLCanvasElement & { captureStream?: (fps?: number) => MediaStream };
  return Boolean(rec && typeof testCanvas.captureStream === 'function');
}

/**
 * Records a clean 10.5s 720×1280 9:16 Luxury Animated Invitation / Greeting Video completely offline!
 */
export async function exportRoyalGreetingVideoBlob(
  spec: RoyalVideoSpec,
  onProgress?: (pct: number) => void,
  signal?: AbortSignal
): Promise<{ blob: Blob; ext: 'mp4' | 'webm' } | null> {
  if (!isRoyalVideoRecordingSupported() || signal?.aborted) return null;

  const W = 720;
  const H = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const images = await preloadRoyalVideoImages({ ...spec, showPreviewWatermark: false });
  if (signal?.aborted) return null;

  // First choice: a real H.264 + AAC MP4 made frame by frame (WhatsApp sends it whole).
  if (hasWebCodecs()) {
    const audio =
      spec.includeMusic !== false
        ? await renderRichMusicBuffer(spec.musicTrackId, ROYAL_VIDEO_DURATION_SEC, spec.customAudioUrl)
        : null;
    if (signal?.aborted) return null;
    const cleanSpec = { ...spec, showPreviewWatermark: false };
    const blob = await encodeCanvasToMp4({
      width: W,
      height: H,
      durationSec: ROYAL_VIDEO_DURATION_SEC,
      videoBitrate: 3_200_000,
      draw: (c, t) => renderRoyalVideoFrame(c, W, H, t, cleanSpec, images),
      audio,
      onProgress,
      isCancelled: () => Boolean(signal?.aborted),
    });
    if (signal?.aborted) return null;
    if (blob) return { blob, ext: 'mp4' };
  }

  const captureCanvas = canvas as HTMLCanvasElement & { captureStream: (fps?: number) => MediaStream };
  const stream = captureCanvas.captureStream(30);

  let audioCleanup: (() => void) | null = null;
  const releaseMediaResources = () => {
    if (audioCleanup) {
      try {
        audioCleanup();
      } catch {
        /* ignore */
      }
      audioCleanup = null;
    }
    stream.getTracks().forEach((tr) => {
      try {
        tr.stop();
      } catch {
        /* ignore */
      }
    });
  };

  if (spec.includeMusic !== false) {
    const music = await createRichMusicExportTrack(spec.musicTrackId, ROYAL_VIDEO_DURATION_SEC, spec.customAudioUrl);
    if (signal?.aborted) {
      music.stop?.();
      releaseMediaResources();
      return null;
    }
    if (music.track) {
      stream.addTrack(music.track);
      audioCleanup = music.stop;
    }
  }

  let chosenMime =
    RECORDER_MIMES.find((m) => typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(m)) ||
    'video/webm';

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, {
      mimeType: chosenMime,
      videoBitsPerSecond: 3_200_000,
    });
  } catch {
    try {
      recorder = new MediaRecorder(stream);
      chosenMime = recorder.mimeType || 'video/webm';
    } catch {
      releaseMediaResources();
      return null;
    }
  }
  const ext: 'mp4' | 'webm' = chosenMime.includes('mp4') ? 'mp4' : 'webm';

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  return new Promise((resolve) => {
    let settled = false;
    let rafId = 0;
    let bgIntervalId: ReturnType<typeof setInterval> | null = null;
    let hardStopTimerId: ReturnType<typeof setTimeout> | null = null;
    const startMs = performance.now();
    const totalMs = ROYAL_VIDEO_DURATION_SEC * 1000;

    const cleanupTimers = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (bgIntervalId !== null) {
        clearInterval(bgIntervalId);
        bgIntervalId = null;
      }
      if (hardStopTimerId !== null) {
        clearTimeout(hardStopTimerId);
        hardStopTimerId = null;
      }
      signal?.removeEventListener('abort', handleAbort);
    };

    const finish = (out: { blob: Blob; ext: 'mp4' | 'webm' } | null) => {
      if (settled) return;
      settled = true;
      cleanupTimers();
      releaseMediaResources();
      resolve(out);
    };

    const stopRecording = () => {
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          finish(null);
        }
      }
    };

    const handleAbort = () => {
      stopRecording();
      finish(null);
    };

    if (signal) {
      if (signal.aborted) {
        handleAbort();
        return;
      }
      signal.addEventListener('abort', handleAbort, { once: true });
    }

    recorder.onstop = () => {
      if (signal?.aborted) {
        finish(null);
        return;
      }
      onProgress?.(100);
      const blob = new Blob(chunks, { type: (recorder.mimeType || chosenMime).split(';')[0] });
      finish(blob.size > 0 ? { blob, ext } : null);
    };

    recorder.onerror = () => {
      finish(null);
    };

    const stepFrame = () => {
      if (settled) return;
      const elapsedMs = performance.now() - startMs;
      const elapsedSec = Math.min(ROYAL_VIDEO_DURATION_SEC, elapsedMs / 1000);
      renderRoyalVideoFrame(ctx, W, H, elapsedSec, { ...spec, showPreviewWatermark: false }, images);
      onProgress?.(Math.min(99, Math.round((elapsedMs / totalMs) * 100)));
      if (elapsedMs >= totalMs) {
        stopRecording();
      }
    };

    const tick = () => {
      if (settled) return;
      stepFrame();
      if (performance.now() - startMs < totalMs && !settled) {
        rafId = requestAnimationFrame(tick);
      }
    };

    // Background-tab / screen-dim watchdog ensures rendering & stop() never hang when rAF pauses
    bgIntervalId = setInterval(() => {
      if (settled) return;
      if (typeof document !== 'undefined' && document.hidden) {
        stepFrame();
      } else if (performance.now() - startMs >= totalMs) {
        stopRecording();
      }
    }, 150);

    hardStopTimerId = setTimeout(() => {
      stopRecording();
    }, totalMs + 800);

    renderRoyalVideoFrame(ctx, W, H, 0, { ...spec, showPreviewWatermark: false }, images);
    try {
      recorder.start(250);
    } catch {
      finish(null);
      return;
    }
    rafId = requestAnimationFrame(tick);
  });
}

export async function downloadOrShareRoyalVideo(
  spec: RoyalVideoSpec,
  action: 'download' | 'share',
  onProgress?: (pct: number) => void,
  signal?: AbortSignal
): Promise<'shared' | 'downloaded' | 'cancelled' | 'unsupported'> {
  const res = await exportRoyalGreetingVideoBlob(spec, onProgress, signal);
  if (signal?.aborted) return 'cancelled';
  if (!res) return 'unsupported';
  const fileName = `DivyaJyoti-${spec.occasion}-${spec.dayInfo.dateStr}.${res.ext}`;
  const appName = getOfficialAppBrandName(spec.language, spec.stateEn);
  const caption =
    spec.language === 'hi'
      ? `✨ ${appName} — शाही 9:16 शुभकामना वीडियो:\n${PLAY_STORE_URL}`
      : spec.language === 'or'
      ? `✨ ${appName} — 9:16 ଶୁଭେଚ୍ଛା ଭିଡିଓ:\n${PLAY_STORE_URL}`
      : `✨ ${appName} — Royal 9:16 Video Greeting:\n${PLAY_STORE_URL}`;

  if (action === 'download') {
    await saveVideoBlob(res.blob, fileName);
    return 'downloaded';
  }
  const shareRes = await shareVideoBlob({
    blob: res.blob,
    fileName,
    title: appName,
    caption,
  });
  if (shareRes === 'cancelled') return 'cancelled';
  return shareRes === 'native_android' || shareRes === 'web_share' ? 'shared' : 'downloaded';
}
