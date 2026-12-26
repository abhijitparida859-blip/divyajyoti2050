// ============================================================================
//  VIDEO SCENES (owner's pick, 21 Dec 2026) — four whole videos with their own story,
//  not only an opening. Each is 10.5 s like the other videos (same export, same music):
//   • deepjyoti — diyas light on the beat in the dark, the temple rises behind,
//                 words come in one by one, the Panchang card, then the app card
//   • pushpdwar — temple doors open on a deep courtyard, petals fall in two depths,
//                 the photo in a garland ring, the wish word by word
//   • patang    — the sky moves down to the sun, kites fly in three depths, the title
//                 beats with the tune
//   • status3   — full-screen Status: dawn → big date and tithi → the Gita in words
//  Painted backgrounds are drawn ONCE into canvases and reused every frame (weak phones
//  stay smooth); nothing that moves has a blur filter under it. Words come only from the
//  engine and the app's own texts, and are never cut (posterLayoutsPlus text helpers).
// ============================================================================
import type { DynamicOdiaDayInfo } from '../panjika/odia_calendar_engine';
import { formatOdiaNum } from '../panjika/odia_calendar_engine';
import { generateQrMatrix } from '../qr/offlineQrGenerator';
import { APP_PLAY_STORE_URL } from '../appLinks';
import { getOriginalTrackDef } from '../audio/originalMusicScore';
import { getOfficialAppBrandName, getWishOccasionMeta, type LangCode, type TrilingualString, type WishOccasionId } from './royalWishCatalog';
import { getDailyGreetingPreset, getScenicFrameById, localizeClockForScenic, type DailyGreetingId } from './scenicFramesCatalog';
import { drawScenicLandscape } from './scenicCanvasPainter';
import { coupleNameHint, defaultBlessingOf, festivalGreetingTitle, isSolemnDay, topLineOf } from './posterContent';
import {
  drawDiya,
  drawFlower,
  drawGarland,
  drawKite,
  drawStars,
  drawSun,
  drawTemple,
  layoutText,
  drawText,
  textHeight,
  type TextOpts,
} from './posterLayoutsPlus';

export type SceneVideoId = 'deepjyoti' | 'pushpdwar' | 'patang' | 'status3';

export const SCENE_VIDEO_STYLES: readonly { id: SceneVideoId; emoji: string; label: TrilingualString }[] = [
  { id: 'deepjyoti', emoji: '🪔', label: { or: 'ଦୀପ ଜ୍ୟୋତି', hi: 'दीप ज्योति', en: 'Lamp light' } },
  { id: 'pushpdwar', emoji: '🌺', label: { or: 'ପୁଷ୍ପ ଦ୍ୱାର', hi: 'पुष्प द्वार', en: 'Flower doors' } },
  { id: 'patang', emoji: '🪁', label: { or: 'ଗୁଡ଼ି ଉତ୍ସବ', hi: 'पतंग उत्सव', en: 'Kite festival' } },
  { id: 'status3', emoji: '📱', label: { or: 'ପୂରା ସ୍କ୍ରିନ୍', hi: 'पूरी स्क्रीन', en: 'Full screen' } },
];

export const isSceneVideoStyle = (id: unknown): id is SceneVideoId => SCENE_VIDEO_STYLES.some((s) => s.id === id);

/** What a scene video needs from the video spec (a subset of RoyalVideoSpec). */
export interface SceneVideoInput {
  dayInfo: DynamicOdiaDayInfo;
  stateEn?: string;
  language: LangCode;
  occasion: WishOccasionId;
  scenicFrameId?: string;
  dailyGreeting?: DailyGreetingId;
  tithiLabel: string;
  nakshatraLabel?: string;
  gitaSanskrit?: string;
  gitaMeaning?: string;
  gitaReference?: string;
  headline?: string;
  blessing?: string;
  /** English name of the festival the video is for. */
  festivalNameEn?: string;
  recipientName?: string;
  partnerOneName?: string;
  partnerTwoName?: string;
  eventTimeStr?: string;
  eventVenue?: string;
  senderName?: string;
  senderSubtitle?: string;
  musicTrackId?: string;
}

export interface SceneVideoImages {
  appLogo: HTMLImageElement | null;
  recipientPhoto: HTMLImageElement | null;
  senderPhoto: HTMLImageElement | null;
}

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const SANS = 'system-ui, "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif';
const SERIF = 'Georgia, "Noto Serif Oriya", "Noto Serif Devanagari", serif';
const DISPLAY = '"Yatra One", "Noto Serif Oriya", "Noto Serif Devanagari", Georgia, serif';

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
const span = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const tr = (lang: LangCode, or: string, hi: string, en: string) => (lang === 'or' ? or : lang === 'hi' ? hi : en);

// ── The words of the video ────────────────────────────────────────────────────

const HI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const MONTHS: Record<LangCode, string[]> = {
  or: ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରିଲ', 'ମେ', 'ଜୁନ୍', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितम्बर', 'अक्टूबर', 'नवम्बर', 'दिसम्बर'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const WEEKDAYS: Record<LangCode, string[]> = {
  or: ['ରବିବାର', 'ସୋମବାର', 'ମଙ୍ଗଳବାର', 'ବୁଧବାର', 'ଗୁରୁବାର', 'ଶୁକ୍ରବାର', 'ଶନିବାର'],
  hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};
function num(v: number | string, lang: LangCode): string {
  const s = String(v);
  if (lang === 'or') return formatOdiaNum(s);
  if (lang === 'hi') return s.replace(/\d/g, (d) => HI_DIGITS[Number(d)] ?? d);
  return s;
}

export interface SceneWords {
  kind: 'panchang' | 'couple' | 'greeting';
  kicker: string;
  title: string;
  name: string;
  body: string;
  bodyRef: string;
  day: string;
  monthYear: string;
  dateLine: string;
  /** Time and place of an invitation (housewarming, naming); empty for every other video. */
  event: string;
  tithi: string;
  rows: { label: string; value: string; bad?: boolean }[];
  sender: string;
  appName: string;
  appSub: string;
}

export function sceneWords(s: SceneVideoInput): SceneWords {
  const lang = s.language;
  const meta = getWishOccasionMeta(s.occasion);
  const preset =
    // Panchang videos keep their own time of day (dawn, kites, lamps), so only a greeting the
    // user picked (Gita words + Good morning etc.) is used, never the clock's guess.
    s.dailyGreeting && s.occasion === 'gita_suvichar'
      ? getDailyGreetingPreset(s.dailyGreeting)
      : null;
  const d = s.dayInfo;
  const wd = WEEKDAYS[lang][((d.weekdayIdx % 7) + 7) % 7] || '';
  const day = num(d.dayOfMonth, lang);
  const monthYear = `${MONTHS[lang][d.gregorianMonth] || ''} ${num(d.gregorianYear, lang)}`;
  const dateLine = `${day} ${monthYear} (${wd})`;
  const kind = s.occasion === 'panchang' ? 'panchang' : s.occasion === 'anniversary' ? 'couple' : 'greeting';
  const fest = s.occasion === 'festival' ? d.festivals?.[0] : undefined;
  const festTitle = fest ? festivalGreetingTitle(lang === 'or' ? fest.nameOr : lang === 'hi' ? fest.nameHi : fest.nameEn, fest.nameEn, lang) : '';
  const festEn = s.festivalNameEn || fest?.nameEn || '';
  const headline = (s.headline || '').trim() || festTitle || (preset ? preset.headline[lang] : meta.defaultHeadline[lang]);
  const blessing = (s.blessing || '').trim() || (preset ? preset.blessing[lang] : defaultBlessingOf(s.occasion, festEn, lang));
  const p1 = (s.partnerOneName || '').trim() || coupleNameHint(s.occasion, 1, lang);
  const p2 = (s.partnerTwoName || '').trim() || coupleNameHint(s.occasion, 2, lang);
  const rise = d.panjika?.sunrise ? (lang === 'en' ? d.panjika.sunrise : localizeClockForScenic(d.panjika.sunrise, lang)) : '';
  const rahu = d.advanceMuhurtas?.rahuKaal?.[lang] || '';
  const rows: SceneWords['rows'] = [];
  if (s.nakshatraLabel) rows.push({ label: tr(lang, 'ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra'), value: s.nakshatraLabel });
  if (rise) rows.push({ label: tr(lang, 'ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise'), value: rise });
  if (rahu) rows.push({ label: tr(lang, 'ରାହୁ କାଳ', 'राहु काल', 'Rahu Kaal'), value: rahu, bad: true });
  const gita = s.gitaMeaning || s.gitaSanskrit || '';
  const sender = (s.senderName || '').trim()
    ? `${s.occasion === 'festival' && isSolemnDay(festEn) ? tr(lang, 'ସାଦର', 'सादर', 'With respect') : s.occasion === 'shraddhanjali' ? tr(lang, 'ଶ୍ରଦ୍ଧାଞ୍ଜଳି', 'श्रद्धावनत', 'In loving memory') : tr(lang, 'ଶୁଭେଚ୍ଛା ସହିତ', 'शुभेच्छु', 'Warm wishes from')}: ${(s.senderName || '').trim()}`
    : '';
  const appName = getOfficialAppBrandName(lang, s.stateEn);
  return {
    kind,
    kicker: preset
      ? preset.shortLabel[lang]
      : s.occasion === 'panchang'
        ? tr(lang, `ଶୁଭ ${wd}`, `शुभ ${wd}`, `Happy ${wd}`)
        : (topLineOf(s.occasion, festEn, lang).split('•')[0] || '').replace(/[॥|]/g, '').trim(),
    title: kind === 'panchang' ? s.tithiLabel : kind === 'couple' ? `${p1} & ${p2}` : headline,
    name: kind === 'greeting' ? (s.recipientName || '').trim() : kind === 'couple' ? headline : '',
    body: kind === 'panchang' ? gita : blessing,
    bodyRef: kind === 'panchang' && gita ? s.gitaReference || '' : '',
    day,
    monthYear,
    dateLine,
    event: meta.needsVenueTime ? [s.eventTimeStr, s.eventVenue].map((x) => (x || '').trim()).filter(Boolean).join('  •  ') : '',
    tithi: s.tithiLabel,
    rows,
    sender,
    appName,
    appSub: tr(lang, 'ମାଗଣା ଆପ୍ · QR ସ୍କାନ୍ କରନ୍ତୁ', 'मुफ़्त ऐप · QR से डाउनलोड करें', 'Free app · scan the QR'),
  };
}

/** Seconds of one beat: the app's own tune's tempo, else 120 beats a minute. */
export function sceneBeatSec(musicTrackId?: string): number {
  const def = getOriginalTrackDef(musicTrackId);
  return def && def.bpm > 0 ? 60 / def.bpm : 0.5;
}
const beatPulse = (t: number, beat: number) => Math.exp(-((t % beat) / beat) * 6);

// ── Text that comes in word by word (whole words: Devanagari / Odia joins stay whole) ──

function wordsIn(ctx: Ctx, text: string, x: number, top: number, o: TextOpts, t0: number, t: number, per = 0.12): number {
  if (!text) return top;
  const { px, lines } = layoutText(ctx, text, o);
  const lh = px * (o.lead ?? 1.3);
  ctx.save();
  ctx.font = `${o.weight || '700'} ${px}px ${o.family}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  let k = 0;
  lines.forEach((ln, li) => {
    const words = ln.split(' ');
    let xx = x - ctx.measureText(ln).width / 2;
    const y = top + lh * li + lh / 2;
    for (const w of words) {
      const p = ease(span(t, t0 + k * per, t0 + k * per + 0.45));
      if (p > 0) {
        ctx.globalAlpha = p;
        if (o.stroke) {
          ctx.lineJoin = 'round';
          ctx.lineWidth = o.stroke[1];
          ctx.strokeStyle = o.stroke[0];
          ctx.strokeText(w, xx, y + (1 - p) * px * 0.6);
        }
        ctx.fillStyle = o.color;
        ctx.fillText(w, xx, y + (1 - p) * px * 0.6);
      }
      xx += ctx.measureText(`${w} `).width;
      k++;
    }
  });
  ctx.restore();
  return top + lh * lines.length;
}

function fadeText(ctx: Ctx, text: string, x: number, top: number, o: TextOpts, alpha: number): number {
  if (!text || alpha <= 0) return top + (text ? layoutText(ctx, text, o).lines.length * layoutText(ctx, text, o).px * (o.lead ?? 1.3) : 0);
  ctx.save();
  ctx.globalAlpha = alpha;
  const y = drawText(ctx, text, x, top, o);
  ctx.restore();
  return y;
}

function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function qr(ctx: Ctx, x: number, y: number, size: number) {
  try {
    const m = generateQrMatrix(APP_PLAY_STORE_URL);
    const n = m.length;
    if (!n) return;
    ctx.fillStyle = '#ffffff';
    rr(ctx, x - 5, y - 5, size + 10, size + 10, 10);
    ctx.fill();
    const cell = size / n;
    ctx.fillStyle = '#050738';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c]) ctx.fillRect(x + Math.floor(c * cell), y + Math.floor(r * cell), Math.ceil(cell), Math.ceil(cell));
  } catch {
    /* the QR is decoration */
  }
}

/** The app card at the end of every video. */
function endCard(ctx: Ctx, W: number, H: number, w: SceneWords, img: SceneVideoImages, p: number) {
  if (p <= 0) return;
  ctx.save();
  ctx.globalAlpha = p;
  const h = 112;
  const y = H - h - 18;
  ctx.fillStyle = 'rgba(12,6,2,0.86)';
  rr(ctx, 30, y, W - 60, h, 24);
  ctx.fill();
  const lr = 34;
  if (img.appLogo) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(30 + 20 + lr, y + h / 2, lr, 0, TAU);
    ctx.clip();
    ctx.drawImage(img.appLogo, 50, y + h / 2 - lr, lr * 2, lr * 2);
    ctx.restore();
  }
  const qs = 84;
  qr(ctx, W - 30 - 14 - qs, y + (h - qs) / 2, qs);
  const tx = img.appLogo ? 50 + lr * 2 + 16 : 56;
  const tw = W - 30 - 14 - qs - 16 - tx;
  const y2 = drawText(ctx, w.appName, tx, y + 14, { size: 28, min: 20, family: SANS, weight: '800', color: '#ffd27a', maxW: tw, maxLines: 2, align: 'left', lead: 1.12 });
  drawText(ctx, w.appSub, tx, Math.min(y2 + 2, y + h - 34), { size: 22, min: 17, family: SANS, weight: '600', color: '#f1e3c4', maxW: tw, maxLines: 1, align: 'left' });
  ctx.restore();
}

/** Where words must end so the app card never covers them. */
const footTop = (H: number) => H - 112 - 18 - 14;

// ── Painted layers, made once ─────────────────────────────────────────────────

interface Layers {
  [k: string]: HTMLCanvasElement;
}
const layerCache = new Map<string, Layers>();

function makeLayer(W: number, H: number, draw: (c: Ctx, w: number, h: number) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (ctx) draw(ctx, W, H);
  return c;
}

/** Frees the painted layers (call when the studio closes). */
export function dropSceneVideoLayers(): void {
  layerCache.clear();
}

function layersFor(id: SceneVideoId, W: number, H: number, frameId: string | undefined): Layers {
  const key = `${id}|${W}x${H}|${frameId || ''}`;
  const hit = layerCache.get(key);
  if (hit) return hit;
  if (layerCache.size >= 3) layerCache.clear();
  const frame = getScenicFrameById(frameId);
  let L: Layers;
  if (id === 'deepjyoti') {
    L = {
      far: makeLayer(W, H, (c) => {
        const g = c.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#07041a');
        g.addColorStop(0.6, '#1f0f3d');
        g.addColorStop(1, '#3a1606');
        c.fillStyle = g;
        c.fillRect(0, 0, W, H);
        drawStars(c, W, H * 0.6, 220, 4);
      }),
      mid: makeLayer(W, H, (c) => {
        drawTemple(c, W * 0.5, H * 0.78, H * 0.44, '#120804');
        drawTemple(c, W * 0.15, H * 0.8, H * 0.23, '#1a0b05');
        drawTemple(c, W * 0.88, H * 0.8, H * 0.2, '#1a0b05');
        c.fillStyle = '#120804';
        c.fillRect(0, H * 0.78, W, H);
      }),
    };
  } else if (id === 'pushpdwar') {
    L = {
      back: makeLayer(W, H, (c) => {
        if (frame) drawScenicLandscape(c, W, Math.round(H * 1.55), frame, 1.8, false);
        else {
          const g = c.createLinearGradient(0, 0, 0, H);
          g.addColorStop(0, '#ff9a5a');
          g.addColorStop(0.5, '#ffd8a8');
          g.addColorStop(1, '#f4b183');
          c.fillStyle = g;
          c.fillRect(0, 0, W, H);
          drawSun(c, W / 2, H * 0.36, 90, true);
        }
        drawTemple(c, W / 2, H * 0.5, H * 0.3, 'rgba(110,40,10,0.92)');
      }),
      front: makeLayer(W, H, (c) => {
        const fg = c.createLinearGradient(0, H * 0.48, 0, H);
        fg.addColorStop(0, '#6b2208');
        fg.addColorStop(1, '#3a1003');
        c.fillStyle = fg;
        c.fillRect(0, H * 0.48, W, H);
        c.fillStyle = '#e8b64a';
        c.fillRect(70, H * 0.48, W - 140, 4);
        drawGarland(c, -20, W + 20, 30, 70, 22, 5);
        for (let k = 0; k < 2; k++) {
          const x = k ? W - 70 : 0;
          const g = c.createLinearGradient(x, 0, x + 70, 0);
          g.addColorStop(0, '#4a1604');
          g.addColorStop(0.5, '#8a3b12');
          g.addColorStop(1, '#4a1604');
          c.fillStyle = g;
          c.fillRect(x, 0, 70, H);
        }
      }),
      door: makeLayer(Math.ceil(W / 2), H, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, '#7a2e0b');
        g.addColorStop(0.5, '#b8530f');
        g.addColorStop(1, '#7a2e0b');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#ffd27a';
        c.lineWidth = 6;
        c.strokeRect(24, 24, w - 48, h - 48);
        c.fillStyle = '#ffd27a';
        for (let i = 0; i < 9; i++)
          for (let j = 0; j < 4; j++) {
            c.beginPath();
            c.arc(60 + j * ((w - 120) / 3), 120 + i * ((h - 240) / 8), 8, 0, TAU);
            c.fill();
          }
      }),
    };
  } else if (id === 'patang') {
    L = {
      sky: makeLayer(W, Math.round(H * 1.6), (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#1c7ed6');
        g.addColorStop(0.45, '#74c0fc');
        g.addColorStop(0.75, '#ffd8a8');
        g.addColorStop(1, '#ff922b');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        drawSun(c, w / 2, h * 0.86, 110, false);
        c.fillStyle = '#e8590c';
        c.beginPath();
        c.moveTo(0, h * 0.93);
        for (let x = 0; x <= w; x += 40) c.lineTo(x, h * 0.93 - 30 - 25 * Math.sin(x * 0.01));
        c.lineTo(w, h);
        c.lineTo(0, h);
        c.fill();
        c.fillStyle = '#9a3412';
        c.fillRect(0, h * 0.95, w, h);
      }),
    };
  } else {
    L = {
      dawn: makeLayer(W, H, (c) => {
        if (frame) drawScenicLandscape(c, W, Math.round(H * 2.2), frame, 1.8, false);
        else {
          const g = c.createLinearGradient(0, 0, 0, H);
          g.addColorStop(0, '#ffb26b');
          g.addColorStop(0.45, '#ffe8cc');
          g.addColorStop(1, '#4aa3b8');
          c.fillStyle = g;
          c.fillRect(0, 0, W, H);
          drawSun(c, W / 2, H * 0.5, 110, true);
          drawTemple(c, W * 0.72, H * 0.62, H * 0.33, 'rgba(92,42,14,0.95)');
        }
      }),
      night: makeLayer(W, H, (c) => {
        const g = c.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#120a2e');
        g.addColorStop(0.6, '#3b1f5c');
        g.addColorStop(1, '#1a0b05');
        c.fillStyle = g;
        c.fillRect(0, 0, W, H);
        drawStars(c, W, H * 0.7, 240, 9);
        drawTemple(c, W * 0.2, H * 0.86, H * 0.33, '#0d0603');
        drawTemple(c, W * 0.84, H * 0.88, H * 0.23, '#0d0603');
        c.fillStyle = '#0d0603';
        c.fillRect(0, H * 0.86, W, H);
      }),
    };
  }
  layerCache.set(key, L);
  return L;
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

function petals(ctx: Ctx, W: number, H: number, t: number, n: number, seed: number, speed: number, size: number, alpha: number) {
  const r = rng(seed);
  ctx.save();
  for (let i = 0; i < n; i++) {
    const x0 = r() * W;
    const ph = r() * 10;
    const sp = speed * (0.7 + r() * 0.6);
    const y = ((r() * H + t * sp) % (H + 80)) - 40;
    const x = x0 + Math.sin(t * 1.3 + ph) * 40;
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(t * 1.5 + ph);
    ctx.fillStyle = i % 3 ? '#ff8fab' : '#ffd43b';
    ctx.beginPath();
    ctx.ellipse(0, 0, size, size * 0.45, 0, 0, TAU);
    ctx.fill();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  ctx.restore();
}

function photoRing(ctx: Ctx, cx: number, cy: number, r: number, img: HTMLImageElement | null) {
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    drawFlower(ctx, cx + Math.cos(a) * (r + 30), cy + Math.sin(a) * (r + 30), 17, 8, i % 2 ? '#ff8fab' : '#ffd43b', i % 2 ? '#f06595' : '#fab005', a);
  }
  ctx.save();
  ctx.strokeStyle = '#e8b64a';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 5, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.clip();
  if (img) {
    const s = Math.min(img.width || 1, img.height || 1);
    ctx.drawImage(img, ((img.width || s) - s) / 2, ((img.height || s) - s) / 2, s, s, cx - r, cy - r, r * 2, r * 2);
  } else {
    // No photo: a drawn lamp and Om, never a made-up face
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, '#fff3d0');
    g.addColorStop(1, '#e2b25a');
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.font = `700 ${Math.round(r * 0.7)}px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7a2e0b';
    ctx.fillText('ॐ', cx, cy - r * 0.1);
    drawDiya(ctx, cx, cy + r * 0.55, r * 0.16, 1, 0);
  }
  ctx.restore();
}

// ── The four videos ───────────────────────────────────────────────────────────

function deepjyoti(ctx: Ctx, W: number, H: number, t: number, w: SceneWords, img: SceneVideoImages, L: Layers, beat: number) {
  const rise = ease(span(t, 1.6, 3.4));
  ctx.drawImage(L.far, 0, -40 * rise);
  ctx.globalAlpha = 0.3 + 0.7 * rise;
  ctx.drawImage(L.mid, 0, 220 * (1 - rise));
  ctx.globalAlpha = 1;
  for (let i = 0; i < 7; i++) {
    const lit = t > 0.3 + i * beat * 0.5 ? 1 : 0;
    drawDiya(ctx, 80 + i * ((W - 160) / 6), H * 0.86, 30, lit * (0.85 + 0.15 * beatPulse(t, beat)), Math.sin(t * 5 + i) * 1.5);
  }
  const cx = W / 2;
  const inner = W - 110;
  wordsIn(ctx, w.kicker, cx, 120, { size: 76, min: 44, family: DISPLAY, weight: '400', color: '#ffe08a', maxW: inner, maxLines: 1 }, 2.2, t, 0.25);
  const cp = ease(span(t, 3.4, 4.3));
  const cardY = 230;
  const oDate: TextOpts = { size: 36, min: 24, family: SERIF, weight: '700', color: '#ffffff', maxW: inner - 60, maxLines: 1 };
  const oTitle: TextOpts = { size: 56, min: 34, family: SERIF, weight: '800', color: '#ffd43b', maxW: inner - 60, maxLines: 2, lead: 1.15 };
  const oRow = (bad?: boolean): TextOpts => ({ size: 32, min: 22, family: SANS, weight: '600', color: bad ? '#ffa8a8' : '#ffffff', maxW: inner - 60, maxLines: 1 });
  const oName: TextOpts = { size: 42, min: 28, family: SERIF, weight: '700', color: '#ffffff', maxW: inner - 60, maxLines: 2 };
  const oBody: TextOpts = { size: 29, min: 21, family: SERIF, weight: '600', color: '#fff3e0', maxW: inner - 80, maxLines: 4, lead: 1.35 };
  const oEvent: TextOpts = { size: 34, min: 24, family: SANS, weight: '700', color: '#ffe08a', maxW: inner - 60, maxLines: 3, lead: 1.25 };
  const mid =
    w.kind === 'panchang' ? w.rows.reduce((a, r) => a + 8 + textHeight(ctx, `${r.label} ${r.value}`, oRow(r.bad)), 0) : w.name ? 6 + textHeight(ctx, w.name, oName) : 0;
  const cardH = 30 + textHeight(ctx, w.dateLine, oDate) + 6 + textHeight(ctx, w.title, oTitle) + mid + (w.body ? 18 + textHeight(ctx, w.body, oBody) : 0) + (w.event ? 16 + textHeight(ctx, w.event, oEvent) : 0) + 34;
  if (cp > 0) {
    ctx.save();
    ctx.globalAlpha = cp;
    ctx.fillStyle = 'rgba(20,10,4,0.8)';
    rr(ctx, 40, cardY + 60 * (1 - cp), W - 80, cardH, 30);
    ctx.fill();
    ctx.strokeStyle = '#e8b64a';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
  let y = fadeText(ctx, w.dateLine, cx, cardY + 30, oDate, span(t, 3.8, 4.4));
  y = fadeText(ctx, w.title, cx, y + 6, oTitle, span(t, 4.0, 4.6));
  if (w.kind === 'panchang') {
    w.rows.forEach((r, i) => {
      y = wordsIn(ctx, `${r.label} ${r.value}`, cx, y + 8, oRow(r.bad), 4.4 + i * 0.45, t, 0.08);
    });
  } else if (w.name) {
    y = wordsIn(ctx, w.name, cx, y + 6, oName, 4.4, t, 0.15);
  }
  y = wordsIn(ctx, w.body, cx, y + 18, oBody, 5.6, t, 0.07);
  if (w.event) fadeText(ctx, w.event, cx, y + 16, oEvent, span(t, 5.0, 5.6));
  wordsIn(ctx, w.sender, cx, Math.min(cardY + cardH + 24, footTop(H) - 90), { size: 36, min: 24, family: SERIF, weight: '700', color: '#ffe08a', maxW: inner, maxLines: 2 }, 7.2, t, 0.15);
  endCard(ctx, W, H, w, img, ease(span(t, 8.6, 9.3)));
  ctx.fillStyle = `rgba(0,0,0,${1 - ease(span(t, 0, 0.5))})`;
  ctx.fillRect(0, 0, W, H);
}

function pushpdwar(ctx: Ctx, W: number, H: number, t: number, w: SceneWords, img: SceneVideoImages, L: Layers) {
  const z = 1 + 0.06 * ease(span(t, 0.8, 10.5));
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -H / 2);
  ctx.drawImage(L.back, 0, 0);
  ctx.restore();
  petals(ctx, W, H, t, 26, 3, 90, 9, 0.55);
  ctx.drawImage(L.front, 0, 0);
  const cx = W / 2;
  const inner = W - 120;
  const ph = ease(span(t, 2.0, 3.0));
  if (ph > 0) {
    ctx.save();
    ctx.globalAlpha = ph;
    const s = 0.6 + 0.4 * ph;
    ctx.translate(cx, H * 0.25);
    ctx.scale(s, s);
    photoRing(ctx, 0, 0, 130, img.recipientPhoto || img.senderPhoto);
    ctx.restore();
  }
  // Words between the threshold and the app card (sizes chosen so the longest names fit)
  let y = wordsIn(ctx, w.kind === 'panchang' ? w.kicker : w.title, cx, H * 0.48 + 22, { size: 46, min: 30, family: DISPLAY, weight: '400', color: '#ffe08a', maxW: inner, maxLines: 2, lead: 1.15 }, 3.0, t, 0.2);
  y = wordsIn(ctx, w.kind === 'panchang' ? w.title : w.name, cx, y + 4, { size: 42, min: 28, family: SERIF, weight: '700', color: '#ffffff', maxW: inner, maxLines: 2 }, 3.9, t, 0.18);
  y = wordsIn(ctx, w.body, cx, y + 10, { size: 27, min: 21, family: SANS, weight: '500', color: '#ffe3ec', maxW: inner - 20, maxLines: 3, lead: 1.35 }, 4.6, t, 0.06);
  y = wordsIn(ctx, w.dateLine, cx, y + 8, { size: 26, min: 20, family: SANS, weight: '600', color: '#f6d9a8', maxW: inner, maxLines: 1 }, w.event ? 5.2 : 6.4, t, 0.1);
  if (w.event) y = fadeText(ctx, w.event, cx, y + 8, { size: 34, min: 24, family: SANS, weight: '700', color: '#ffffff', maxW: inner, maxLines: 3, lead: 1.25 }, span(t, 5.6, 6.2));
  wordsIn(ctx, w.sender, cx, Math.min(y + 8, footTop(H) - 80), { size: 30, min: 21, family: SANS, weight: '700', color: '#ffd27a', maxW: inner, maxLines: 2 }, 7.0, t, 0.12);
  petals(ctx, W, H, t, 14, 8, 220, 18, 0.9);
  const open = ease(span(t, 0.4, 2.0));
  const dw = W / 2;
  ctx.drawImage(L.door, -dw * open, 0);
  ctx.drawImage(L.door, dw + dw * open, 0);
  endCard(ctx, W, H, w, img, ease(span(t, 8.6, 9.3)));
}

function patang(ctx: Ctx, W: number, H: number, t: number, w: SceneWords, img: SceneVideoImages, L: Layers, beat: number) {
  const pan = ease(span(t, 0, 3.5));
  ctx.drawImage(L.sky, 0, -(L.sky.height - H) * pan);
  const sets: [number, number, number, number][] = [
    [0.4, 18, 22, 11],
    [0.8, 40, 14, 12],
    [1.6, 80, 7, 13],
  ];
  const cols = ['#e03131', '#1971c2', '#2f9e44', '#ae3ec9', '#f76707'];
  for (const [sp, sz, n, seed] of sets) {
    const r = rng(seed);
    for (let i = 0; i < n / 2; i++) {
      const bx = r() * W;
      let by = r() * H * 0.6 + 60;
      if (sz > 30 && by < 470) by += 330;
      const x = ((bx + t * 30 * sp) % (W + 100)) - 50;
      const y = by + Math.sin(t * sp * 2 + i) * 20;
      drawKite(ctx, x, y, sz, Math.sin(t + i) * 0.3, cols[i % 5], '#ffd43b', sz > 30, t * 4);
    }
  }
  const cx = W / 2;
  const inner = W - 120;
  const pp = ease(span(t, 3.0, 3.6));
  if (pp > 0) {
    ctx.save();
    ctx.globalAlpha = 0.72 * pp;
    ctx.fillStyle = '#7a1e06';
    rr(ctx, 40, 116, W - 80, 324, 36);
    ctx.fill();
    ctx.restore();
  }
  const tp = ease(span(t, 3.2, 4.0));
  if (tp > 0) {
    const s = (1 + 0.05 * beatPulse(t, beat)) * tp;
    ctx.save();
    ctx.translate(cx, 250);
    ctx.scale(s, s);
    const top = w.kind === 'greeting' ? w.title : w.kind === 'couple' ? w.title : w.kicker;
    drawText(ctx, top, 0, -80, { size: 84, min: 44, family: DISPLAY, weight: '400', color: '#ffffff', maxW: inner - 40, maxLines: 2, lead: 1.1, stroke: ['#9a3412', 8] });
    ctx.restore();
  }
  wordsIn(ctx, w.kind === 'panchang' ? w.title : w.name, cx, 360, { size: 44, min: 28, family: SERIF, weight: '700', color: '#fff3bf', maxW: inner - 40, maxLines: 1 }, 4.0, t, 0.2);
  const oD: TextOpts = { size: 32, min: 22, family: SANS, weight: '600', color: '#ffffff', maxW: inner - 40, maxLines: 1 };
  const oB: TextOpts = { size: 27, min: 21, family: SANS, weight: '500', color: '#ffe8cc', maxW: inner - 60, maxLines: 4, lead: 1.35 };
  const oS: TextOpts = { size: 32, min: 22, family: SERIF, weight: '700', color: '#ffe08a', maxW: inner - 40, maxLines: 2 };
  const oE: TextOpts = { size: 34, min: 24, family: SANS, weight: '700', color: '#ffe08a', maxW: inner - 40, maxLines: 3, lead: 1.25 };
  const ph = 26 + textHeight(ctx, w.dateLine, oD) + (w.event ? 6 + textHeight(ctx, w.event, oE) : 0) + (w.body ? 8 + textHeight(ctx, w.body, oB) : 0) + (w.sender ? 8 + textHeight(ctx, w.sender, oS) : 0) + 26;
  const pTop = footTop(H) - ph - 8;
  const bp = ease(span(t, 4.8, 5.6));
  if (bp > 0) {
    ctx.save();
    ctx.globalAlpha = bp;
    ctx.fillStyle = 'rgba(80,20,0,0.62)';
    rr(ctx, 40, pTop, W - 80, ph, 30);
    ctx.fill();
    ctx.restore();
  }
  let y = wordsIn(ctx, w.dateLine, cx, pTop + 26, oD, 5.0, t, 0.12);
  if (w.event) y = fadeText(ctx, w.event, cx, y + 6, oE, span(t, 5.2, 5.8));
  y = wordsIn(ctx, w.body, cx, y + 8, oB, 5.5, t, 0.06);
  wordsIn(ctx, w.sender, cx, y + 8, oS, 7.0, t, 0.15);
  endCard(ctx, W, H, w, img, ease(span(t, 8.6, 9.3)));
}

function status3(ctx: Ctx, W: number, H: number, t: number, w: SceneWords, img: SceneVideoImages, L: Layers, beat: number) {
  const a = 1 - ease(span(t, 2.6, 3.4));
  const z1 = 1 + 0.05 * span(t, 0, 3.4);
  ctx.drawImage(L.night, 0, 0);
  const cx = W / 2;
  const inner = W - 110;
  if (a > 0) {
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(W / 2, H / 2);
    ctx.scale(z1, z1);
    ctx.translate(-W / 2, -H / 2);
    ctx.drawImage(L.dawn, 0, 0);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = a;
    wordsIn(ctx, w.kicker, cx, 150, { size: 96, min: 50, family: DISPLAY, weight: '400', color: '#ffffff', maxW: inner, maxLines: 2, stroke: ['rgba(120,40,5,0.9)', 10] }, 0.4, t, 0.2);
    ctx.restore();
  }
  const b = ease(span(t, 3.0, 3.8)) * (1 - ease(span(t, 6.0, 6.6)));
  if (b > 0) {
    ctx.save();
    ctx.globalAlpha = b;
    let y = 240;
    if (w.kind === 'panchang') {
      const s = (0.85 + 0.15 * b) * (1 + 0.035 * beatPulse(t, beat));
      ctx.save();
      ctx.translate(cx, y + 110);
      ctx.scale(s, s);
      drawText(ctx, w.day, 0, -120, { size: 220, min: 120, family: SERIF, weight: '800', color: '#ffffff', maxW: inner, maxLines: 1, lead: 1.05 });
      ctx.restore();
      y += 250;
      y = drawText(ctx, w.monthYear, cx, y, { size: 46, min: 30, family: SERIF, weight: '700', color: '#ffe3c2', maxW: inner, maxLines: 1 });
      y = drawText(ctx, w.title, cx, y + 10, { size: 70, min: 40, family: SERIF, weight: '800', color: '#ffd43b', maxW: inner, maxLines: 2, lead: 1.12 });
      for (const r of w.rows) y = drawText(ctx, `${r.label} ${r.value}`, cx, y + 6, { size: 36, min: 24, family: SANS, weight: '600', color: r.bad ? '#ffa8a8' : '#ffffff', maxW: inner, maxLines: 1 });
    } else {
      y = drawText(ctx, w.title, cx, y + 40, { size: 84, min: 44, family: DISPLAY, weight: '400', color: '#ffffff', maxW: inner, maxLines: 3, lead: 1.15 });
      y = drawText(ctx, w.name, cx, y + 10, { size: 54, min: 32, family: SERIF, weight: '700', color: '#ffd43b', maxW: inner, maxLines: 2 });
      y = drawText(ctx, w.dateLine, cx, y + 16, { size: 36, min: 24, family: SANS, weight: '600', color: '#ffe3c2', maxW: inner, maxLines: 1 });
      if (w.event) drawText(ctx, w.event, cx, y + 14, { size: 38, min: 26, family: SANS, weight: '700', color: '#ffd27a', maxW: inner, maxLines: 3, lead: 1.25 });
    }
    ctx.restore();
  }
  const c3 = ease(span(t, 6.3, 7.0));
  if (c3 > 0) {
    ctx.save();
    ctx.globalAlpha = c3;
    for (let i = 0; i < 7; i++) drawDiya(ctx, 70 + i * ((W - 140) / 6), H * 0.84, 24, 0.9 + 0.1 * Math.sin(t * 7 + i), Math.sin(t * 5 + i) * 1.5);
    ctx.restore();
  }
  let y = wordsIn(ctx, w.body, cx, H * 0.2, { size: 40, min: 26, family: SERIF, weight: '600', color: '#fff3e0', maxW: inner - 20, maxLines: 6, lead: 1.4 }, 6.6, t, 0.08);
  if (w.bodyRef) y = fadeText(ctx, w.bodyRef, cx, y + 16, { size: 32, min: 24, family: SANS, weight: '700', color: '#ffd27a', maxW: inner, maxLines: 1 }, span(t, 7.8, 8.2));
  // The time and place stay to be read to the end of the video
  if (w.event) y = fadeText(ctx, w.event, cx, y + 20, { size: 36, min: 24, family: SANS, weight: '700', color: '#ffd27a', maxW: inner, maxLines: 3, lead: 1.25 }, span(t, 7.2, 7.8));
  wordsIn(ctx, w.sender, cx, y + 28, { size: 38, min: 24, family: SERIF, weight: '700', color: '#ffe08a', maxW: inner, maxLines: 2 }, 8.0, t, 0.12);
  endCard(ctx, W, H, w, img, ease(span(t, 8.6, 9.3)));
}

/** Draws one frame (t in seconds, 0..10.5) of a scene video. */
export function drawSceneVideoFrame(ctx: Ctx, W: number, H: number, t: number, id: SceneVideoId, input: SceneVideoInput, images: SceneVideoImages): void {
  const w = sceneWords(input);
  const L = layersFor(id, W, H, input.scenicFrameId);
  const beat = sceneBeatSec(input.musicTrackId);
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  if (id === 'deepjyoti') deepjyoti(ctx, W, H, t, w, images, L, beat);
  else if (id === 'pushpdwar') pushpdwar(ctx, W, H, t, w, images, L);
  else if (id === 'patang') patang(ctx, W, H, t, w, images, L, beat);
  else status3(ctx, W, H, t, w, images, L, beat);
  ctx.restore();
}
