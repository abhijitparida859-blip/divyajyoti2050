// ============================================================================
//  DIVYAJYOTI HD ROYAL POSTER & GREETING CARD RENDERER (1080×1350, ₹0 OFFLINE)
//  • ALWAYS displays Official DivyaJyoti App Logo + Official App Name + QR Code
//    (ZERO stale/hardcoded LIC or third-party sample leaks!)
//  • Supports ALL 10 Occasions (Daily Panchang, Daily Gita Shloka, Birthday,
//    Royal Wedding Invite, Anniversary, Festival, Griha Pravesh, Sanskar,
//    Congratulations, Shraddhanjali) + 4 Royal Themes (including Palace Jharokha)
//  • Auto-synced with Daily Bhagavad Gita Shloka for every calendar date!
// ============================================================================
import { DynamicOdiaDayInfo, formatOdiaNum } from '../panjika/odia_calendar_engine';
import { brandLogoUrl } from '../../components/common/DivyaJyotiBrandLogo';
import { generateQrMatrix } from '../qr/offlineQrGenerator';
import { savePosterImage, sharePosterImage } from '../share/mobilePosterShare';
import {
  LangCode,
  StatusPosterTheme,
  WishOccasionId,
  getOfficialAppBrandName,
  getPreviewStampText,
  getWishOccasionMeta,
} from './royalWishCatalog';
import {
  LUXURY_THEME_PALETTES,
  LuxuryThemePalette,
  drawPalaceJharokhaBackdrop,
} from './royalWishVideoEngine';
import {
  DailyGreetingId,
  getDailyGreetingPreset,
  getScenicFrameById,
  localizeClockForScenic,
} from './scenicFramesCatalog';
import { drawScenicBackdropAndFrame, drawScenicCrestTab, getScenicSillY } from './scenicCanvasPainter';
import { buildPosterContent } from './posterContent';
import { PosterLayoutId, drawClassicBody, drawPosterLayout, isPlusLayout, shrinkFontToFit } from './posterLayouts';
import { APP_PLAY_STORE_URL } from '../appLinks';

const PLAY_STORE_URL = APP_PLAY_STORE_URL;

export type StatusPosterMode = 'panchang' | 'festival_greeting';
export type { StatusPosterTheme, WishOccasionId };

export interface StatusCardInput {
  dayInfo: DynamicOdiaDayInfo;
  cityLabel: string;
  stateLabel: string;
  stateEn?: string;
  language: LangCode;
  isViewingToday?: boolean;
  tithiLabel?: string;
  nakshatraLabel?: string;
  tithiDuration?: string;
  nakshatraDuration?: string;
  // Daily Auto-Synced Bhagavad Gita Shloka
  shlokaSanskrit?: string;
  shlokaMeaning?: string;
  shlokaReference?: string;
  // Occasion & Theme
  occasion?: WishOccasionId;
  /** Legacy compatibility alias ('panchang' | 'festival_greeting') */
  posterMode?: StatusPosterMode;
  posterTheme?: StatusPosterTheme;
  scenicFrameId?: string;
  /** Whole-poster arrangement: classic palace arch (default), mandala, patra, modern or toran. */
  posterLayout?: PosterLayoutId;
  dailyGreeting?: DailyGreetingId;
  // Personalization & Invitation details
  customGreetingTitle?: string;
  customGreetingBlessing?: string;
  recipientName?: string;
  recipientPhotoDataUrl?: string;
  partnerOneName?: string;
  partnerOneParents?: string;
  partnerTwoName?: string;
  partnerTwoParents?: string;
  hashtag?: string;
  weddingFunctions?: string;
  dressCode?: string;
  eventDateStr?: string;
  eventTimeStr?: string;
  eventVenue?: string;
  customSenderName?: string;
  customSenderSubtitle?: string;
  customSenderPhotoDataUrl?: string;
  showPreviewWatermark?: boolean;
  /** 'post' = 1080×1350 (feeds, chats); 'status' = 1080×1920 for WhatsApp Status and stories. */
  posterShape?: PosterShape;
}

export type PosterShape = 'post' | 'status';
export const STATUS_SHAPE_SIZE = { w: 1080, h: 1920 } as const;

export function loadImageSafe(src?: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined' || !src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const paras = (text || '').split('\n').map((p) => p.trim()).filter(Boolean);
  // Smaller letters before a cut word: shrink (to 70 %) until every word fits in maxLines
  const count = () =>
    paras.reduce((n, p) => {
      let lines = 1;
      let cur = '';
      for (const w of p.split(/\s+/).filter(Boolean)) {
        const cand = cur ? `${cur} ${w}` : w;
        if (cur && ctx.measureText(cand).width > maxWidth) {
          lines += 1;
          cur = w;
        } else cur = cand;
      }
      return n + lines;
    }, 0);
  const fm = /(\d+(?:\.\d+)?)px/.exec(ctx.font);
  if (fm) {
    const base = parseFloat(fm[1]);
    let px = base;
    while (px > base * 0.7 && count() > maxLines) {
      px -= 1;
      ctx.font = ctx.font.replace(/(\d+(?:\.\d+)?)px/, `${px}px`);
    }
  }
  const lines: string[] = [];
  for (const para of paras) {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
        if (lines.length >= maxLines - 1) {
          for (let k = i + 1; k < words.length; k++) {
            const nextTry = `${current} ${words[k]}`;
            if (ctx.measureText(nextTry).width <= maxWidth - 24) {
              current = nextTry;
            } else {
              current = `${current}…`;
              break;
            }
          }
          break;
        }
      }
    }
    if (lines.length < maxLines && current) lines.push(current);
    if (lines.length >= maxLines) break;
  }
  return lines.slice(0, maxLines);
}

const CARD_HI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const CARD_MONTHS: Record<LangCode, string[]> = {
  or: ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରିଲ', 'ମେ', 'ଜୁନ୍', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितम्बर', 'अक्टूबर', 'नवम्बर', 'दिसम्बर'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const CARD_WEEKDAYS: Record<LangCode, string[]> = {
  or: ['ରବିବାର', 'ସୋମବାର', 'ମଙ୍ଗଳବାର', 'ବୁଧବାର', 'ଗୁରୁବାର', 'ଶୁକ୍ରବାର', 'ଶନିବାର'],
  hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};

function toCardDigits(val: number | string, lang: LangCode): string {
  const s = String(val);
  if (lang === 'or') return formatOdiaNum(s);
  if (lang === 'hi') return s.replace(/\d/g, (d) => CARD_HI_DIGITS[Number(d)] ?? d);
  return s;
}

function formatCardDateHeader(dayInfo: DynamicOdiaDayInfo, lang: LangCode): string {
  const d = toCardDigits(dayInfo.dayOfMonth, lang);
  const m = CARD_MONTHS[lang][dayInfo.gregorianMonth] || '';
  const y = toCardDigits(dayInfo.gregorianYear, lang);
  const w = CARD_WEEKDAYS[lang][dayInfo.weekdayIdx] || '';
  return `${d} ${m} ${y} (${w})`;
}

function fitSingleCanvasLine(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  const clean = (text || '').trim();
  if (!clean || ctx.measureText(clean).width <= maxWidth) return clean;
  // Smaller letters first (owner: words are never cut); "…" only past 60 %
  if (shrinkFontToFit(ctx, clean, maxWidth)) return clean;
  const glyphs = Array.from(clean);
  let lo = 1;
  let hi = glyphs.length;
  let best = `${glyphs[0]}…`;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    let candidate = glyphs.slice(0, mid).join('').trimEnd();
    const openParens = (candidate.match(/\(/g) || []).length;
    const closeParens = (candidate.match(/\)/g) || []).length;
    candidate = openParens > closeParens ? `${candidate}…)` : `${candidate}…`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      best = candidate;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}

function drawCircleAvatar(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  radius: number,
  strokeColor: string,
  lineWidth = 4
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  const sMin = Math.min(img.width || 1, img.height || 1);
  const sx = ((img.width || sMin) - sMin) / 2;
  const sy = ((img.height || sMin) - sMin) / 2;
  ctx.drawImage(img, sx, sy, sMin, sMin, cx - radius, cy - radius, radius * 2, radius * 2);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 1.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawOfflineQrCode(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number): void {
  try {
    const matrix = generateQrMatrix(text);
    const n = matrix.length;
    if (!n) return;
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(x - 6, y - 6, size + 12, size + 12, 12);
    ctx.fill();
    const cell = size / n;
    ctx.fillStyle = '#050738';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (matrix[r][c]) {
          ctx.fillRect(x + Math.floor(c * cell), y + Math.floor(r * cell), Math.ceil(cell), Math.ceil(cell));
        }
      }
    }
    ctx.restore();
  } catch {
    /* ignore */
  }
}

function drawPreviewWatermark(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  isLight: boolean,
  lang: LangCode = 'en'
): void {
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-0.42);
  ctx.fillStyle = isLight ? 'rgba(146, 64, 14, 0.20)' : 'rgba(255, 255, 255, 0.16)';
  ctx.font = '900 52px system-ui, "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif';
  ctx.textAlign = 'center';
  const stamp = getPreviewStampText(lang);
  for (let y = -520; y <= 520; y += 220) {
    ctx.fillText(stamp, 0, y);
  }
  ctx.restore();
}

export {
  wrapCanvasLines,
  toCardDigits,
  fitSingleCanvasLine,
  drawCircleAvatar,
  drawOfflineQrCode,
  drawPreviewWatermark,
};

/** Display letters of the second set of layouts; waits a little, never blocks the poster. */
async function ensurePosterFonts(): Promise<void> {
  try {
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    if (!fonts?.load) return;
    await Promise.race([
      Promise.all(['400 40px "Yatra One"', '700 40px "Noto Serif Devanagari"', '700 40px "Noto Serif Oriya"'].map((f) => fonts.load(f))),
      new Promise((r) => setTimeout(r, 1500)),
    ]);
  } catch {
    /* fall back to the stacks' other fonts */
  }
}

async function renderDailyPanchangStatusCanvas(
  input: StatusCardInput,
  size: { w: number; h: number } = { w: 1080, h: 1350 }
): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') return null;
  const W = size.w;
  const H = size.h;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const { stateEn, language } = input;
  const occasion: WishOccasionId =
    input.occasion || (input.posterMode === 'festival_greeting' ? 'festival' : 'panchang');
  const meta = getWishOccasionMeta(occasion);
  const themeKey: StatusPosterTheme = input.posterTheme || meta.defaultTheme || 'palace_jharokha';
  const scenicFrame = getScenicFrameById(input.scenicFrameId);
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
    : (LUXURY_THEME_PALETTES[themeKey] || LUXURY_THEME_PALETTES.palace_jharokha);

  const supportsGreetingPreset =
    Boolean(input.dailyGreeting) &&
    !meta.isInvitation &&
    occasion !== 'birthday' &&
    occasion !== 'anniversary' &&
    occasion !== 'congrats' &&
    occasion !== 'shraddhanjali';
  const greetingPreset = supportsGreetingPreset && input.dailyGreeting ? getDailyGreetingPreset(input.dailyGreeting) : null;

  // ALWAYS Official DivyaJyoti App Logo + App Name (ZERO LIC / external business profile leaks!)
  const officialAppName = getOfficialAppBrandName(language, stateEn);

  const fontSans = 'system-ui, "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif';
  const fontSerif = 'Georgia, "Noto Serif Oriya", "Noto Serif Devanagari", serif';

  const [appLogoImg, recipientPhotoImg, senderPhotoImg] = await Promise.all([
    loadImageSafe(brandLogoUrl),
    loadImageSafe(input.recipientPhotoDataUrl),
    loadImageSafe(input.customSenderPhotoDataUrl),
  ]);

  // Every layout but the classic arch: a different composition with the same words and colours.
  if (input.posterLayout && input.posterLayout !== 'classic') {
    if (isPlusLayout(input.posterLayout)) await ensurePosterFonts();
    drawPosterLayout(ctx, W, H, input.posterLayout, buildPosterContent(input), pal, scenicFrame, {
      logo: appLogoImg,
      recipient: recipientPhotoImg,
      sender: senderPhotoImg,
    });
    if (input.showPreviewWatermark) drawPreviewWatermark(ctx, W, H, pal.isLightPaper, language);
    return canvas;
  }

  // 1. Scenic Artwork Backdrop OR Luxury Palace Backdrop
  const isArchTheme = Boolean(scenicFrame) || themeKey === 'palace_jharokha' || themeKey === 'blush_rose_royal';
  if (scenicFrame) {
    drawScenicBackdropAndFrame(ctx, W, H, scenicFrame, 1.8, false);
  } else if (isArchTheme) {
    drawPalaceJharokhaBackdrop(ctx, W, H, themeKey, 1.2);
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, pal.outerBg[0]);
    bg.addColorStop(0.5, pal.archFill[1]);
    bg.addColorStop(0.85, pal.archFill[2]);
    bg.addColorStop(1, pal.outerBg[2]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W / 2, 200, 12, W / 2, 200, 440);
    glow.addColorStop(0, 'rgba(245, 158, 11, 0.25)');
    glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, 620);

    // Double 24K Gold Royal Frame
    ctx.strokeStyle = pal.goldMain;
    ctx.lineWidth = 5;
    ctx.strokeRect(34, 34, W - 68, H - 68);
    ctx.strokeStyle = pal.goldSoft;
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, W - 96, H - 96);
  }

  // 2. TOP OFFICIAL DIVYAJYOTI APP LOGO + APP NAME + MANTRA CREST
  const crestTopY = isArchTheme ? 132 : 114;
  if (scenicFrame) {
    // The scene shows through the window, so the name and mantra sit on a paper tab.
    ctx.font = `900 32px ${fontSerif}`;
    const nameW = ctx.measureText(fitSingleCanvasLine(ctx, officialAppName, W - 240)).width;
    ctx.font = `bold 21px ${fontSans}`;
    const mantraW = ctx.measureText(
      fitSingleCanvasLine(ctx, greetingPreset ? greetingPreset.mantra[language] : meta.topMantra[language], W - 240)
    ).width;
    drawScenicCrestTab(ctx, scenicFrame.palette, {
      cx: W / 2,
      top: crestTopY + 52,
      sillY: getScenicSillY(H),
      textWidth: Math.max(nameW, mantraW),
      maxWidth: W - 200,
      logo: { y: crestTopY, r: 46 },
    });
  }
  if (appLogoImg) {
    drawCircleAvatar(ctx, appLogoImg, W / 2, crestTopY, 46, pal.goldMain, 4);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = pal.inkAccent;
  ctx.font = `900 32px ${fontSerif}`;
  ctx.fillText(fitSingleCanvasLine(ctx, officialAppName, W - 240), W / 2, crestTopY + 84);

  ctx.fillStyle = pal.inkSecondary;
  ctx.font = `bold 21px ${fontSans}`;
  const activeTopMantra = greetingPreset ? greetingPreset.mantra[language] : meta.topMantra[language];
  ctx.fillText(fitSingleCanvasLine(ctx, activeTopMantra, W - 240), W / 2, crestTopY + 116);

  drawClassicBody(
    ctx,
    W,
    buildPosterContent(input),
    pal,
    { logo: appLogoImg, recipient: recipientPhotoImg, sender: senderPhotoImg },
    { margin: isArchTheme ? 128 : 82, from: crestTopY + 150 }
  );

  // 3. ALWAYS OFFICIAL DIVYAJYOTI BOTTOM FOOTER BANNER WITH OFFLINE PLAY STORE QR (ZERO LIC/EXTERNAL LEAKS!)
  const footerX = isArchTheme ? 114 : 78;
  const footerW = W - footerX * 2;
  ctx.fillStyle = pal.footerBg;
  ctx.beginPath();
  ctx.roundRect(footerX, 1166, footerW, 124, 22);
  ctx.fill();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 2;
  ctx.stroke();

  const qrSize = 94;
  const qrX = footerX + footerW - qrSize - 18;
  const qrY = 1181;
  drawOfflineQrCode(ctx, PLAY_STORE_URL, qrX, qrY, qrSize);

  ctx.textAlign = 'left';
  ctx.fillStyle = pal.footerInk;
  const textMaxW = qrX - footerX - 38;
  ctx.font = `900 30px ${fontSans}`;
  ctx.fillText(
    fitSingleCanvasLine(
      ctx,
      language === 'or'
        ? `${officialAppName} (ମାଗଣା ଆପ୍)`
        : language === 'hi'
        ? `${officialAppName} (निःशुल्क ऐप)`
        : `${officialAppName} (Free App)`,
      textMaxW
    ),
    footerX + 24,
    1218
  );
  ctx.font = `bold 25px ${fontSans}`;
  ctx.fillText(
    fitSingleCanvasLine(
      ctx,
      language === 'or'
        ? 'QR ସ୍କାନ୍ କରି Google Play ରୁ ଡାଉନଲୋଡ଼ କରନ୍ତୁ'
        : language === 'hi'
        ? 'QR स्कैन कर Google Play से डाउनलोड करें'
        : 'Scan QR to download on Google Play',
      textMaxW
    ),
    footerX + 24,
    1256
  );

  if (input.showPreviewWatermark) {
    drawPreviewWatermark(ctx, W, H, pal.isLightPaper, language);
  }

  return canvas;
}

/**
 * The poster in the shape asked for. The Status shape keeps the poster whole (nothing is cut or
 * redrawn) and fills the taller page with a blurred, darkened copy of the same poster behind it,
 * the day's blessing (or, for other posters, their date) above it and a thin gold rule below, so a phone shows it full screen.
 */
async function renderShapedCanvas(input: StatusCardInput): Promise<HTMLCanvasElement | null> {
  // The full-screen layout is drawn tall itself, not put on a blurred copy
  if (input.posterShape === 'status' && input.posterLayout === 'fullstatus') return renderDailyPanchangStatusCanvas(input, STATUS_SHAPE_SIZE);
  const card = await renderDailyPanchangStatusCanvas(input);
  if (!card || input.posterShape !== 'status') return card;
  const { w: W, h: H } = STATUS_SHAPE_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return card;
  // Background: the poster itself, stretched to cover, blurred where the browser can, then darkened
  const cover = Math.max(W / card.width, H / card.height) * 1.08;
  const bw = card.width * cover;
  const bh = card.height * cover;
  ctx.save();
  if ('filter' in ctx) ctx.filter = 'blur(36px) saturate(1.15)';
  ctx.drawImage(card, (W - bw) / 2, (H - bh) / 2, bw, bh);
  ctx.restore();
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, 'rgba(8,6,20,0.72)');
  shade.addColorStop(0.5, 'rgba(8,6,20,0.45)');
  shade.addColorStop(1, 'rgba(8,6,20,0.78)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);
  // The poster, whole, in the middle with a soft shadow
  const top = Math.round((H - card.height) / 2);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 48;
  ctx.shadowOffsetY = 14;
  ctx.drawImage(card, 0, top);
  ctx.restore();
  // Date line above and a gold rule below
  const fontSans = 'system-ui, "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9b0';
  // A day's poster opens with the day's blessing ("Shubh Budhwar"); any other poster with its date
  const daily = !input.occasion || input.occasion === 'panchang' || input.occasion === 'gita_suvichar';
  const wd = ((input.dayInfo.weekdayIdx % 7) + 7) % 7;
  const blessing =
    input.language === 'or'
      ? `ଶୁଭ ${['ରବିବାର', 'ସୋମବାର', 'ମଙ୍ଗଳବାର', 'ବୁଧବାର', 'ଗୁରୁବାର', 'ଶୁକ୍ରବାର', 'ଶନିବାର'][wd]}`
      : input.language === 'hi'
      ? `शुभ ${['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'][wd]}`
      : `Shubh ${['Ravivar', 'Somvar', 'Mangalvar', 'Budhvar', 'Guruvar', 'Shukravar', 'Shanivar'][wd]}`;
  ctx.font = `700 ${daily ? 56 : 44}px ${fontSans}`;
  ctx.fillText(fitSingleCanvasLine(ctx, daily ? blessing : formatCardDateHeader(input.dayInfo, input.language), W - 120), W / 2, top / 2 + 6);
  const rule = ctx.createLinearGradient(W * 0.2, 0, W * 0.8, 0);
  rule.addColorStop(0, 'rgba(217,154,28,0)');
  rule.addColorStop(0.5, 'rgba(217,154,28,0.95)');
  rule.addColorStop(1, 'rgba(217,154,28,0)');
  ctx.fillStyle = rule;
  ctx.fillRect(W * 0.2, top + card.height + (H - top - card.height) / 2, W * 0.6, 3);
  return canvas;
}

export async function renderStatusCardPreviewDataUrl(input: StatusCardInput): Promise<string | null> {
  const canvas = await renderShapedCanvas(input);
  if (!canvas) return null;
  return canvas.toDataURL('image/jpeg', 0.84);
}

/** Small picture of the poster for the design chooser. */
export async function renderStatusCardThumb(input: StatusCardInput, width = 240): Promise<string | null> {
  const canvas = await renderDailyPanchangStatusCanvas(input);
  if (!canvas) return null;
  const small = document.createElement('canvas');
  small.width = width;
  small.height = Math.round((width * canvas.height) / canvas.width);
  const ctx = small.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, 0, 0, small.width, small.height);
  return small.toDataURL('image/jpeg', 0.82);
}

export async function renderDailyPanchangStatusBlob(input: StatusCardInput): Promise<Blob | null> {
  const canvas = await renderShapedCanvas(input);
  if (!canvas) return null;
  return new Promise((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/png', 0.95);
  });
}

export async function downloadStatusCard(input: StatusCardInput): Promise<'downloaded' | 'unsupported'> {
  const canvas = await renderShapedCanvas(input);
  if (!canvas) return 'unsupported';
  const occ = input.occasion || 'panchang';
  const fileName = `DivyaJyoti-${occ}-${input.dayInfo.dateStr}${input.posterShape === 'status' ? '-status' : ''}.png`;
  const dataUrl = canvas.toDataURL('image/png', 0.95);
  await savePosterImage(dataUrl, fileName);
  return 'downloaded';
}

export async function shareOrDownloadStatusCard(input: StatusCardInput): Promise<'shared' | 'downloaded' | 'cancelled' | 'unsupported'> {
  const canvas = await renderShapedCanvas(input);
  if (!canvas) return 'unsupported';
  const occ = input.occasion || 'panchang';
  const fileName = `DivyaJyoti-${occ}-${input.dayInfo.dateStr}${input.posterShape === 'status' ? '-status' : ''}.png`;
  const dataUrl = canvas.toDataURL('image/png', 0.95);
  const humanDate = formatCardDateHeader(input.dayInfo, input.language);
  const appName = getOfficialAppBrandName(input.language, input.stateEn);
  const caption =
    input.language === 'hi'
      ? `🙏 ${appName} (${humanDate}) — शुभकामना एवं पंचांग:\n${PLAY_STORE_URL}`
      : input.language === 'or'
      ? `🙏 ${appName} (${humanDate}) — ଶୁଭେଚ୍ଛା ଓ ପଞ୍ଚାଙ୍ଗ:\n${PLAY_STORE_URL}`
      : `🙏 ${appName} (${humanDate}) — Sacred Greeting & Panchang:\n${PLAY_STORE_URL}`;

  const result = await sharePosterImage({
    dataUrl,
    fileName,
    title: `${appName} (${humanDate})`,
    caption,
  });

  if (result === 'cancelled') return 'cancelled';
  return result === 'native_android' || result === 'web_share' ? 'shared' : 'downloaded';
}
