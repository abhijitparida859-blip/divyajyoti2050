// ============================================================================
//  DIVYAJYOTI ROYAL WEDDING & SAGAI CARD BOOKLET RENDERER (1080×1350 HD, ₹0)
//  • Generates 4 physical-card quality panels per Couple & Ceremony:
//      1. 'cover'          -> Front Cover (Real Sacred Artwork + Sloka + Monogram)
//      2. 'patrika'        -> Main Formal Invitation ("ॐ श्री प्रजापतये नमः")
//      3. 'programme'      -> Programme (Karyasuchi) + Up to 10+10 Family Names
//                             + Venue + Maps QR
//      4. 'save_date_guna' -> Viral Save-the-Date + 36-Guna Match Card
//  • Zero hardcoded dummy people — omits optional lines cleanly if empty.
//  • Exports single HD PNG, WhatsApp Share, AND 3-Page Printable Booklet PDF!
// ============================================================================
import { brandLogoUrl } from '../../components/common/DivyaJyotiBrandLogo';
import { formatOdiaNum } from '../panjika/odia_calendar_engine';
import { savePdfBlob, savePosterImage, sharePdfBlob, sharePosterImage } from '../share/mobilePosterShare';
import { getOfficialAppBrandName, type LangCode } from './royalWishCatalog';
import {
  drawCircularPhoto,
  drawQrSquare,
  drawRosetteFlower,
  drawSacredEmblemMedallion,
  drawTraditionalCoupleAndMotifs,
  drawWeddingBackdrop,
  roundedPath,
} from './weddingArtPainters';
import {
  getSacredEmblemMeta,
  getWeddingCeremonyMeta,
  getWeddingDesignMeta,
  MAX_FAMILY_MEMBERS_PER_SIDE,
  type WeddingCardPanelId,
  type WeddingFamilyMember,
  type WeddingInviteSpec,
  type WeddingThemePalette,
} from './weddingInviteCatalog';
import { APP_PLAY_STORE_URL } from '../appLinks';

const PLAY_STORE_URL = APP_PLAY_STORE_URL;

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

export function toWeddingDigits(v: string | number, lang: LangCode): string {
  const s = String(v);
  if (lang === 'or') return formatOdiaNum(s);
  if (lang === 'hi') return s.replace(/\d/g, (d) => HI_DIGITS[Number(d)] ?? d);
  return s;
}

export function parseWeddingDateParts(dateIso: string, lang: LangCode) {
  const m = (dateIso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const dt = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date();
  const day = dt.getDate();
  const monIdx = dt.getMonth();
  const year = dt.getFullYear();
  const wdIdx = dt.getDay();
  return {
    dayStr: toWeddingDigits(day, lang),
    monthStr: MONTHS[lang][monIdx] || MONTHS.en[monIdx],
    yearStr: toWeddingDigits(year, lang),
    weekdayStr: WEEKDAYS[lang][wdIdx] || WEEKDAYS.en[wdIdx],
    fullFormatted: `${toWeddingDigits(day, lang)} ${MONTHS[lang][monIdx]} ${toWeddingDigits(year, lang)} (${WEEKDAYS[lang][wdIdx]})`,
    shortNumeric: `${toWeddingDigits(String(day).padStart(2, '0'), lang)}.${toWeddingDigits(String(monIdx + 1).padStart(2, '0'), lang)}.${toWeddingDigits(year, lang)}`,
  };
}

export function buildVenueMapsUrl(venueName: string, venueAddress: string): string {
  const q = [venueName, venueAddress].filter(Boolean).join(', ').trim() || 'India';
  return `https://maps.google.com/?q=${encodeURIComponent(q)}`;
}

export function formatFamilyListSummary(members: WeddingFamilyMember[]): string {
  return (members || [])
    .slice(0, MAX_FAMILY_MEMBERS_PER_SIDE)
    .map((m) => {
      const name = (m.name || '').trim();
      const rel = (m.relation || '').trim();
      if (!name) return '';
      return rel ? `${name} (${rel})` : name;
    })
    .filter(Boolean)
    .join(' • ');
}

function fitTextLine(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  const clean = (text || '').trim();
  if (!clean || ctx.measureText(clean).width <= maxW) return clean;
  const glyphs = Array.from(clean);
  let lo = 1;
  let hi = glyphs.length;
  let best = `${glyphs[0] || ''}…`;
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

function wrapCardLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number): string[] {
  const paras = (text || '').split('\n').map((s) => s.trim()).filter(Boolean);
  const lines: string[] = [];
  for (const p of paras) {
    const words = p.split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    let curr = words[0];
    for (let i = 1; i < words.length; i++) {
      const next = `${curr} ${words[i]}`;
      if (ctx.measureText(next).width <= maxW) {
        curr = next;
      } else {
        lines.push(curr);
        curr = words[i];
        if (lines.length >= maxLines - 1) {
          for (let k = i + 1; k < words.length; k++) {
            const c2 = `${curr} ${words[k]}`;
            if (ctx.measureText(c2).width <= maxW - 18) curr = c2;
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

export interface LoadedWeddingAssets {
  appLogo: HTMLImageElement | null;
  groomPhoto: HTMLImageElement | null;
  bridePhoto: HTMLImageElement | null;
  emblemImg: HTMLImageElement | null;
}

export async function preloadWeddingAssets(spec: WeddingInviteSpec): Promise<LoadedWeddingAssets> {
  const emblemMeta = getSacredEmblemMeta(spec.sacredEmblem || 'ganesha');
  const [appLogo, groomPhoto, bridePhoto, emblemImg] = await Promise.all([
    loadImgSafe(brandLogoUrl),
    loadImgSafe(spec.groomPhotoDataUrl),
    loadImgSafe(spec.bridePhotoDataUrl),
    loadImgSafe(emblemMeta.texturePath),
  ]);
  return { appLogo, groomPhoto, bridePhoto, emblemImg };
}

function drawCoupleHeaderOrPhotos(
  ctx: CanvasRenderingContext2D,
  W: number,
  centerY: number,
  spec: WeddingInviteSpec,
  pal: WeddingThemePalette,
  assets: LoadedWeddingAssets,
  fontSerif: string,
  fontSans: string
): number {
  const cx = W / 2;
  ctx.save();
  ctx.textAlign = 'center';

  if (assets.groomPhoto || assets.bridePhoto) {
    const r = 54;
    const gap = 82;
    if (assets.groomPhoto) {
      drawCircularPhoto(ctx, assets.groomPhoto, cx - gap, centerY, r, pal.goldMain, 5);
    } else {
      ctx.fillStyle = pal.cardFill;
      ctx.beginPath();
      ctx.arc(cx - gap, centerY, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.goldMain;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = pal.inkTitle;
      ctx.font = `900 32px ${fontSerif}`;
      ctx.fillText(spec.groomName.charAt(0).toUpperCase() || 'G', cx - gap, centerY + 10);
    }
    if (assets.bridePhoto) {
      drawCircularPhoto(ctx, assets.bridePhoto, cx + gap, centerY, r, pal.goldMain, 5);
    } else {
      ctx.fillStyle = pal.cardFill;
      ctx.beginPath();
      ctx.arc(cx + gap, centerY, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.goldMain;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = pal.inkTitle;
      ctx.font = `900 32px ${fontSerif}`;
      ctx.fillText(spec.brideName.charAt(0).toUpperCase() || 'B', cx + gap, centerY + 10);
    }
    ctx.font = `700 28px ${fontSans}`;
    ctx.fillText('💞', cx, centerY + 9);
    ctx.restore();
    return centerY + 94;
  }

  const gInit = (spec.groomName || 'G').trim().charAt(0).toUpperCase();
  const bInit = (spec.brideName || 'B').trim().charAt(0).toUpperCase();
  ctx.fillStyle = pal.cardFill;
  ctx.beginPath();
  ctx.arc(cx, centerY, 50, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = pal.inkTitle;
  ctx.font = `900 32px ${fontSerif}`;
  ctx.fillText(`${gInit} ❤️ ${bInit}`, cx, centerY + 11);
  ctx.restore();
  return centerY + 84;
}

function drawFooterStrip(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  spec: WeddingInviteSpec,
  pal: WeddingThemePalette,
  assets: LoadedWeddingAssets,
  fontSans: string
): void {
  const barY = H - 156;
  ctx.save();
  ctx.fillStyle = pal.footerBg;
  roundedPath(ctx, 72, barY, W - 144, 102, 20);
  ctx.fill();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 2;
  ctx.stroke();

  const mapsUrl = buildVenueMapsUrl(spec.venueName, spec.venueAddress);
  const qrSize = 78;

  if (spec.includeMapsQr) {
    drawQrSquare(ctx, mapsUrl, 90, barY + 12, qrSize, '#0f172a');
  } else if (assets.appLogo) {
    drawCircularPhoto(ctx, assets.appLogo, 129, barY + 51, 36, pal.goldBright, 3);
  }

  drawQrSquare(ctx, PLAY_STORE_URL, W - 90 - qrSize, barY + 12, qrSize, '#1e1b4b');

  const appName = getOfficialAppBrandName(spec.language, spec.stateEn);
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.footerInk;
  ctx.font = `800 20px ${fontSans}`;
  const centerTop = spec.includeMapsQr
    ? spec.language === 'or'
      ? '📍 ବାମ QR: ମଣ୍ଡପ ରାସ୍ତା  •  ଡାହାଣ QR: ଦିବ୍ୟଜ୍ୟୋତି ଆପ୍'
      : spec.language === 'hi'
      ? '📍 बायाँ QR: वेन्यू मैप  •  दायाँ QR: दिव्यज्योति ऐप'
      : '📍 Left QR: Mandap Map  •  Right QR: DivyaJyoti App'
    : appName;
  ctx.fillText(fitTextLine(ctx, centerTop, W - 380), W / 2, barY + 40);

  ctx.globalAlpha = 0.88;
  ctx.font = `700 17px ${fontSans}`;
  const subLine = [appName, spec.hashtag].filter((s) => (s || '').trim()).join(' • ');
  ctx.fillText(fitTextLine(ctx, subLine, W - 380), W / 2, barY + 74);
  ctx.restore();
}

function drawPreviewProtection(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-0.34);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.font = "900 44px 'Outfit', sans-serif";
  for (let y = -420; y <= 420; y += 210) {
    ctx.fillText('DIVYAJYOTI STUDIO PREVIEW', 0, y);
  }
  ctx.restore();
}

function drawCoverPanel(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  spec: WeddingInviteSpec,
  pal: WeddingThemePalette,
  assets: LoadedWeddingAssets,
  fontSerif: string,
  fontSans: string
): void {
  const ceremony = getWeddingCeremonyMeta(spec.ceremonyId);
  const lang = spec.language;
  const dateP = parseWeddingDateParts(spec.weddingDateStr, lang);
  const gInit = (spec.groomName || 'G').trim().charAt(0).toUpperCase();
  const bInit = (spec.brideName || 'B').trim().charAt(0).toUpperCase();

  // Photorealistic Sacred Emblem Medallion / Crest (Ganesha / Vishnu-Laxmi / Kalasha / Peacock / Doves / Baraat)
  drawSacredEmblemMedallion(
    ctx,
    W / 2,
    228,
    84,
    spec.sacredEmblem || pal.defaultEmblem,
    assets.emblemImg,
    pal,
    `${gInit} ❤️ ${bInit}`,
    fontSerif
  );

  // Sacred Sanskrit Sloka
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.inkAccent;
  ctx.font = `700 22px ${fontSans}`;
  const slokaLines = wrapCardLines(ctx, ceremony.sacredSlokaSanskrit, W - 220, 2);
  slokaLines.forEach((ln, idx) => {
    ctx.fillText(ln, W / 2, 360 + idx * 30);
  });

  // Top Ceremony Ribbon Pill
  roundedPath(ctx, W / 2 - 270, 422, 540, 56, 28);
  ctx.fillStyle = pal.cardFill;
  ctx.fill();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = pal.inkTitle;
  ctx.font = `900 24px ${fontSans}`;
  ctx.fillText(fitTextLine(ctx, `${ceremony.emoji} ${ceremony.label[lang]}`, 500), W / 2, 459);

  // Couple Photo Cameos / Monogram + Bold Names
  const afterPhotosY = drawCoupleHeaderOrPhotos(ctx, W, 564, spec, pal, assets, fontSerif, fontSans);

  const gLabel = spec.groomNickName ? `${spec.groomName} (${spec.groomNickName})` : spec.groomName;
  const bLabel = spec.brideNickName ? `${spec.brideName} (${spec.brideNickName})` : spec.brideName;

  ctx.fillStyle = pal.inkTitle;
  ctx.font = `900 44px ${fontSerif}`;
  ctx.fillText(fitTextLine(ctx, gLabel, W - 200), W / 2, afterPhotosY + 34);

  ctx.fillStyle = pal.inkAccent;
  ctx.font = `800 24px ${fontSerif}`;
  ctx.fillText(lang === 'or' ? 'ଶୁଭ ପରିଣୟ' : lang === 'hi' ? 'संग' : 'Weds', W / 2, afterPhotosY + 72);

  ctx.fillStyle = pal.inkTitle;
  ctx.font = `900 44px ${fontSerif}`;
  ctx.fillText(fitTextLine(ctx, bLabel, W - 200), W / 2, afterPhotosY + 120);

  // Split Royal Date Strip (Day | Month Year | Weekday)
  const boxY = afterPhotosY + 150;
  roundedPath(ctx, 130, boxY, W - 260, 128, 22);
  ctx.fillStyle = pal.cardFill;
  ctx.fill();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = pal.inkAccent;
  ctx.font = `800 22px ${fontSans}`;
  ctx.fillText(dateP.monthStr.toUpperCase(), W * 0.28, boxY + 54);
  ctx.fillText(dateP.weekdayStr.toUpperCase(), W * 0.72, boxY + 54);
  ctx.font = `700 20px ${fontSans}`;
  ctx.fillText(dateP.yearStr, W * 0.28, boxY + 90);
  ctx.fillText(toWeddingDigits(spec.muhurtaTimeStr, lang), W * 0.72, boxY + 90);

  ctx.fillStyle = pal.inkTitle;
  ctx.font = `900 66px ${fontSerif}`;
  ctx.fillText(dateP.dayStr, W / 2, boxY + 86);

  ctx.strokeStyle = pal.goldSoft;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W * 0.41, boxY + 20);
  ctx.lineTo(W * 0.41, boxY + 108);
  ctx.moveTo(W * 0.59, boxY + 20);
  ctx.lineTo(W * 0.59, boxY + 108);
  ctx.stroke();

  // Traditional Couple + Emblem Motif Artwork
  const motifY = Math.min(H - 205, boxY + 220);
  drawTraditionalCoupleAndMotifs(ctx, W, motifY, spec.themeId, pal, fontSans, spec.sacredEmblem);
}

function drawPatrikaPanel(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  spec: WeddingInviteSpec,
  pal: WeddingThemePalette,
  assets: LoadedWeddingAssets,
  fontSerif: string,
  fontSans: string
): void {
  const ceremony = getWeddingCeremonyMeta(spec.ceremonyId);
  const lang = spec.language;
  const dateP = parseWeddingDateParts(spec.weddingDateStr, lang);
  const gInit = (spec.groomName || 'G').trim().charAt(0).toUpperCase();
  const bInit = (spec.brideName || 'B').trim().charAt(0).toUpperCase();

  drawSacredEmblemMedallion(
    ctx,
    W / 2,
    164,
    54,
    spec.sacredEmblem || pal.defaultEmblem,
    assets.emblemImg,
    pal,
    `${gInit} ❤️ ${bInit}`,
    fontSerif
  );

  ctx.textAlign = 'center';
  ctx.fillStyle = pal.inkAccent;
  ctx.font = `800 21px ${fontSans}`;
  ctx.fillText(fitTextLine(ctx, ceremony.topBlessing[lang], W - 180), W / 2, 254);

  // Formal Invitation Frame
  roundedPath(ctx, 88, 280, W - 176, H - 466, 24);
  ctx.fillStyle = pal.cardFill;
  ctx.fill();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const gFull = spec.groomNickName ? `${spec.groomName} (${spec.groomNickName})` : spec.groomName;
  const bFull = spec.brideNickName ? `${spec.brideName} (${spec.brideNickName})` : spec.brideName;

  ctx.fillStyle = pal.inkBody;
  ctx.font = `700 22px ${fontSans}`;
  const salutation =
    lang === 'or'
      ? 'ମହାଶୟ / ମହାଶୟା, ସବିନୟ ନିବେଦନ ଏହିକି ଯେ —'
      : lang === 'hi'
      ? 'मान्यवर / स्नेही स्वजन, सविनय निवेदन है कि —'
      : 'Dear Family & Friends, We solicit your gracious presence on';
  ctx.fillText(fitTextLine(ctx, salutation, W - 230), W / 2, 328);

  ctx.fillStyle = pal.inkAccent;
  ctx.font = `800 24px ${fontSerif}`;
  ctx.fillText(fitTextLine(ctx, ceremony.inviteVerb[lang], W - 230), W / 2, 366);

  // Groom Block
  ctx.fillStyle = pal.inkAccent;
  ctx.font = `700 19px ${fontSans}`;
  ctx.fillText(lang === 'or' ? 'ଆୟୁଷ୍ମାନ୍ (ବର)' : lang === 'hi' ? 'आयुष्मान (वर)' : 'Chi. / Ayushman (Groom)', W / 2, 418);
  ctx.fillStyle = pal.inkTitle;
  ctx.font = `900 40px ${fontSerif}`;
  ctx.fillText(fitTextLine(ctx, gFull, W - 220), W / 2, 464);

  const gSubLine = [spec.groomParents, spec.groomCity].map((s) => (s || '').trim()).filter(Boolean).join(' • ');
  if (gSubLine) {
    ctx.fillStyle = pal.inkBody;
    ctx.font = `600 20px ${fontSans}`;
    ctx.fillText(fitTextLine(ctx, gSubLine, W - 220), W / 2, 498);
  }

  // Decorative Divider
  drawRosetteFlower(ctx, W / 2, 542, 18, pal.floralA, pal.goldBright, 8);
  ctx.fillStyle = pal.inkAccent;
  ctx.font = `800 21px ${fontSerif}`;
  ctx.fillText(lang === 'or' ? 'ସହିତ (ଶୁଭ ପରିଣୟ)' : lang === 'hi' ? 'संग (शुभ परिणय)' : 'WITH', W / 2, 582);

  // Bride Block
  ctx.fillStyle = pal.inkAccent;
  ctx.font = `700 19px ${fontSans}`;
  ctx.fillText(lang === 'or' ? 'ଆୟୁଷ୍ମତୀ (କନ୍ୟା)' : lang === 'hi' ? 'आयुष्मती (वधू)' : 'Sau. / Ayushmati (Bride)', W / 2, 626);
  ctx.fillStyle = pal.inkTitle;
  ctx.font = `900 40px ${fontSerif}`;
  ctx.fillText(fitTextLine(ctx, bFull, W - 220), W / 2, 672);

  const bSubLine = [spec.brideParents, spec.brideCity].map((s) => (s || '').trim()).filter(Boolean).join(' • ');
  if (bSubLine) {
    ctx.fillStyle = pal.inkBody;
    ctx.font = `600 20px ${fontSans}`;
    ctx.fillText(fitTextLine(ctx, bSubLine, W - 220), W / 2, 706);
  }

  // Date, Timing & Dress Code Box
  roundedPath(ctx, 130, 738, W - 260, 136, 18);
  ctx.fillStyle = pal.isLight ? 'rgba(255,255,255,0.72)' : 'rgba(0,0,0,0.28)';
  ctx.fill();
  ctx.strokeStyle = pal.goldSoft;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = pal.inkTitle;
  ctx.font = `900 25px ${fontSans}`;
  ctx.fillText(fitTextLine(ctx, `📅 ${dateP.fullFormatted} • ${toWeddingDigits(spec.muhurtaTimeStr, lang)}`, W - 300), W / 2, 782);

  if (spec.venueName.trim()) {
    ctx.fillStyle = pal.inkBody;
    ctx.font = `700 20px ${fontSans}`;
    ctx.fillText(fitTextLine(ctx, `🏛️ ${spec.venueName}`, W - 300), W / 2, 820);
  }
  if (spec.dressCode.trim()) {
    ctx.fillStyle = pal.inkAccent;
    ctx.font = `700 18px ${fontSans}`;
    ctx.fillText(fitTextLine(ctx, `✨ ${spec.dressCode}`, W - 300), W / 2, 854);
  }

  // Closing Blessing
  const closingText =
    lang === 'or'
      ? 'ଏଣୁ ଆପଣ ସପରିବାର ପଧାରି ନବଦମ୍ପତିଙ୍କୁ ଶୁଭାଶୀର୍ବାଦ ପ୍ରଦାନ କରିବାକୁ ସବିନୟ ଅନୁରୋଧ।'
      : lang === 'hi'
      ? 'अतः आप सपरिवार पधारकर नवदंपति को अपना स्नेह एवं शुभाशीर्वाद प्रदान करने की कृपा करें।'
      : 'Kindly grace this auspicious occasion with your family & bless the newly weds.';
  const closingLines = wrapCardLines(ctx, closingText, W - 240, 2);
  ctx.fillStyle = pal.inkBody;
  ctx.font = `600 19px ${fontSans}`;
  closingLines.forEach((ln, idx) => {
    ctx.fillText(ln, W / 2, 914 + idx * 28);
  });

  // Compact Family Blessings Line when user adds Groom/Bride Family Members
  const groomFamStr = formatFamilyListSummary(spec.groomFamilyMembers || []);
  const brideFamStr = formatFamilyListSummary(spec.brideFamilyMembers || []);
  let cursorY = 984;
  if (groomFamStr || brideFamStr) {
    const famLabel =
      lang === 'or' ? '🙏 ସ୍ନେହୀ ପରିବାର:' : lang === 'hi' ? '🙏 स्नेही परिवारजन:' : '🙏 Warm Family Inviters:';
    ctx.fillStyle = pal.inkAccent;
    ctx.font = `800 17px ${fontSans}`;
    ctx.fillText(famLabel, W / 2, cursorY);
    cursorY += 24;
    ctx.fillStyle = pal.inkBody;
    ctx.font = `600 16px ${fontSans}`;
    const combinedFam = [groomFamStr, brideFamStr].filter(Boolean).join('  |  ');
    const famLines = wrapCardLines(ctx, combinedFam, W - 230, 2);
    famLines.forEach((ln) => {
      ctx.fillText(ln, W / 2, cursorY);
      cursorY += 22;
    });
  }

  if (spec.awaitingPresenceBy.trim()) {
    ctx.fillStyle = pal.inkTitle;
    ctx.font = `900 22px ${fontSans}`;
    ctx.fillText(fitTextLine(ctx, spec.awaitingPresenceBy, W - 240), W / 2, Math.max(cursorY + 12, 1060));
  }

  if (spec.rsvpPhone.trim()) {
    ctx.fillStyle = pal.inkAccent;
    ctx.font = `800 20px ${fontSans}`;
    ctx.fillText(`📞 RSVP: ${toWeddingDigits(spec.rsvpPhone, lang)}`, W / 2, 1106);
  }

  if (assets.groomPhoto && assets.bridePhoto) {
    drawCircularPhoto(ctx, assets.groomPhoto, 148, 1084, 34, pal.goldMain, 3);
    drawCircularPhoto(ctx, assets.bridePhoto, W - 148, 1084, 34, pal.goldMain, 3);
  }
}

function drawProgrammePanel(
  ctx: CanvasRenderingContext2D,
  W: number,
  _H: number,
  spec: WeddingInviteSpec,
  pal: WeddingThemePalette,
  fontSerif: string,
  fontSans: string
): void {
  const lang = spec.language;
  ctx.textAlign = 'center';

  ctx.fillStyle = pal.inkAccent;
  ctx.font = `800 19px ${fontSans}`;
  ctx.fillText('॥ मङ्गलं भगवान् विष्णुः मङ्गलं गरुडध्वजः । मङ्गलं पुण्डरीकाक्षः मङ्गलायतनो हरिः ॥', W / 2, 152);

  ctx.fillStyle = pal.inkTitle;
  ctx.font = `900 34px ${fontSerif}`;
  ctx.fillText(
    lang === 'or' ? '✨ ଶୁଭ କାର୍ଯ୍ୟସୂଚୀ (Programme)' : lang === 'hi' ? '✨ मांगलिक कार्यक्रम (Programme)' : '✨ Wedding Functions Programme',
    W / 2,
    200
  );

  // Compact Programme Rows Card so up to 6 ceremonies + 10+10 Family Names + Venue fit comfortably
  const activeProgs = spec.programmes.filter((p) => p.enabled).slice(0, 6);
  const groomMembers = (spec.groomFamilyMembers || []).filter((m) => m.name.trim()).slice(0, MAX_FAMILY_MEMBERS_PER_SIDE);
  const brideMembers = (spec.brideFamilyMembers || []).filter((m) => m.name.trim()).slice(0, MAX_FAMILY_MEMBERS_PER_SIDE);
  const hasFamilySection = groomMembers.length > 0 || brideMembers.length > 0;

  const listTop = 222;
  const rowH = hasFamilySection ? 56 : 70;
  const listH = Math.max(150, activeProgs.length * rowH + 26);

  roundedPath(ctx, 84, listTop, W - 168, listH, 22);
  ctx.fillStyle = pal.cardFill;
  ctx.fill();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  activeProgs.forEach((prog, idx) => {
    const ry = listTop + 20 + idx * rowH;
    const dp = parseWeddingDateParts(prog.dateStr, lang);
    if (idx > 0) {
      ctx.strokeStyle = pal.goldSoft;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(116, ry - 6);
      ctx.lineTo(W - 116, ry - 6);
      ctx.stroke();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = pal.inkTitle;
    ctx.font = `800 ${hasFamilySection ? 20 : 22}px ${fontSans}`;
    ctx.fillText(fitTextLine(ctx, prog.title[lang], W - 470), 114, ry + 20);

    ctx.textAlign = 'right';
    ctx.fillStyle = pal.inkAccent;
    ctx.font = `800 ${hasFamilySection ? 18 : 20}px ${fontSans}`;
    ctx.fillText(fitTextLine(ctx, `${dp.shortNumeric} • ${toWeddingDigits(prog.timeStr, lang)}`, 320), W - 114, ry + 20);

    ctx.fillStyle = pal.inkBody;
    ctx.font = `600 15px ${fontSans}`;
    ctx.fillText(dp.weekdayStr, W - 114, ry + (hasFamilySection ? 40 : 45));
  });

  let cursorY = listTop + listH;

  // Traditional Couple Artwork Strip (kept crisp and balanced)
  const artY = cursorY + (hasFamilySection ? 72 : 96);
  drawTraditionalCoupleAndMotifs(ctx, W, artY, spec.themeId, pal, fontSans, spec.sacredEmblem);
  cursorY = artY + 26;

  // Up to 10 Groom + 10 Bride Family Members Split Showcase (when entered)
  if (hasFamilySection) {
    const famH = 186;
    roundedPath(ctx, 84, cursorY, W - 168, famH, 20);
    ctx.fillStyle = pal.cardFill;
    ctx.fill();
    ctx.strokeStyle = pal.goldMain;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Vertical Center Divider
    ctx.strokeStyle = pal.goldSoft;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(W / 2, cursorY + 14);
    ctx.lineTo(W / 2, cursorY + famH - 14);
    ctx.stroke();

    const gHeader =
      lang === 'or'
        ? `👨‍👩‍👦 ବର ପକ୍ଷ (${toWeddingDigits(groomMembers.length, lang)}/${toWeddingDigits(10, lang)})`
        : lang === 'hi'
        ? `👨‍👩‍👦 वर पक्ष (${toWeddingDigits(groomMembers.length, lang)}/${toWeddingDigits(10, lang)})`
        : `👨‍👩‍👦 Groom Family (${groomMembers.length}/10)`;
    const bHeader =
      lang === 'or'
        ? `👨‍👩‍👧 କନ୍ୟା ପକ୍ଷ (${toWeddingDigits(brideMembers.length, lang)}/${toWeddingDigits(10, lang)})`
        : lang === 'hi'
        ? `👨‍👩‍👧 वधू पक्ष (${toWeddingDigits(brideMembers.length, lang)}/${toWeddingDigits(10, lang)})`
        : `👨‍👩‍👧 Bride Family (${brideMembers.length}/10)`;

    const renderFamCol = (xCenter: number, title: string, list: WeddingFamilyMember[]) => {
      ctx.textAlign = 'center';
      ctx.fillStyle = pal.inkAccent;
      ctx.font = `900 18px ${fontSans}`;
      ctx.fillText(title, xCenter, cursorY + 30);

      const summary = formatFamilyListSummary(list) || '—';
      ctx.fillStyle = pal.inkBody;
      ctx.font = `700 15px ${fontSans}`;
      const lines = wrapCardLines(ctx, summary, (W - 220) / 2 - 22, 5);
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, xCenter, cursorY + 58 + idx * 24);
      });
    };

    renderFamCol(W * 0.29, gHeader, groomMembers);
    renderFamCol(W * 0.71, bHeader, brideMembers);

    cursorY += famH + 14;
  }

  // Venue + Contact + Best Compliments Card (cleanly bounded above footer)
  const venueH = Math.max(150, Math.min(230, 1170 - cursorY));
  roundedPath(ctx, 84, cursorY, W - 168, venueH, 22);
  ctx.fillStyle = pal.cardFill;
  ctx.fill();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = pal.inkAccent;
  ctx.font = `900 20px ${fontSans}`;
  ctx.fillText(
    lang === 'or' ? '🏛️ ଶୁଭ ବିବାହ ସ୍ଥାନ (Venue)' : lang === 'hi' ? '🏛️ शुभ विवाह स्थल (Venue)' : '🏛️ Venue & Mandap',
    W / 2,
    cursorY + 34
  );

  ctx.fillStyle = pal.inkTitle;
  ctx.font = `800 24px ${fontSans}`;
  ctx.fillText(fitTextLine(ctx, spec.venueName, W - 220), W / 2, cursorY + 68);

  const addrPhone = [spec.venueAddress, spec.rsvpPhone ? `📞 ${toWeddingDigits(spec.rsvpPhone, lang)}` : '']
    .map((s) => (s || '').trim())
    .filter(Boolean)
    .join(' • ');
  if (addrPhone) {
    ctx.fillStyle = pal.inkBody;
    ctx.font = `600 19px ${fontSans}`;
    ctx.fillText(fitTextLine(ctx, addrPhone, W - 220), W / 2, cursorY + 100);
  }

  if (spec.complimentsFrom.trim() && venueH >= 176) {
    ctx.strokeStyle = pal.goldSoft;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(140, cursorY + 116);
    ctx.lineTo(W - 140, cursorY + 116);
    ctx.stroke();

    ctx.fillStyle = pal.inkAccent;
    ctx.font = `800 18px ${fontSans}`;
    ctx.fillText(
      lang === 'or' ? '🙏 ଶୁଭେଚ୍ଛାସହ (With Best Compliments):' : lang === 'hi' ? '🙏 स्नेही एवं दर्शनाभिलाषी:' : '🙏 With Best Compliments from:',
      W / 2,
      cursorY + 144
    );

    ctx.fillStyle = pal.inkBody;
    ctx.font = `700 18px ${fontSans}`;
    const compLines = wrapCardLines(ctx, spec.complimentsFrom, W - 220, 2);
    compLines.forEach((ln, idx) => {
      ctx.fillText(ln, W / 2, cursorY + 172 + idx * 24);
    });
  }
}

function drawSaveDateGunaPanel(
  ctx: CanvasRenderingContext2D,
  W: number,
  _H: number,
  spec: WeddingInviteSpec,
  pal: WeddingThemePalette,
  assets: LoadedWeddingAssets,
  fontSerif: string,
  fontSans: string
): void {
  const lang = spec.language;
  const dateP = parseWeddingDateParts(spec.weddingDateStr, lang);

  ctx.textAlign = 'center';
  ctx.fillStyle = pal.inkAccent;
  ctx.font = `800 24px ${fontSans}`;
  ctx.fillText(
    lang === 'or'
      ? '✨ ଶୁଭ ବିବାହ • ତାରିଖ ସୁରକ୍ଷିତ ରଖନ୍ତୁ ✨'
      : lang === 'hi'
      ? '✨ शुभ लग्न घोषणा • सेव द डेट ✨'
      : '✨ SAVE THE DATE • VEDIC UNION ✨',
    W / 2,
    158
  );

  const afterPhotosY = drawCoupleHeaderOrPhotos(ctx, W, 260, spec, pal, assets, fontSerif, fontSans);
  ctx.fillStyle = pal.inkTitle;
  ctx.font = `900 44px ${fontSerif}`;
  ctx.fillText(fitTextLine(ctx, `${spec.groomName} ❤️ ${spec.brideName}`, W - 180), W / 2, afterPhotosY + 34);

  ctx.fillStyle = pal.inkAccent;
  ctx.font = `800 24px ${fontSans}`;
  ctx.fillText(spec.hashtag, W / 2, afterPhotosY + 72);

  // Split Date Hero Card
  const dy = afterPhotosY + 104;
  roundedPath(ctx, 110, dy, W - 220, 174, 24);
  ctx.fillStyle = pal.cardFill;
  ctx.fill();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = pal.inkTitle;
  ctx.font = `900 74px ${fontSerif}`;
  ctx.fillText(dateP.dayStr, W / 2, dy + 88);
  ctx.fillStyle = pal.inkAccent;
  ctx.font = `800 26px ${fontSans}`;
  ctx.fillText(`${dateP.monthStr} ${dateP.yearStr} • ${dateP.weekdayStr}`, W / 2, dy + 130);
  ctx.fillStyle = pal.inkBody;
  ctx.font = `700 20px ${fontSans}`;
  ctx.fillText(fitTextLine(ctx, `🏛️ ${spec.venueName} • ${toWeddingDigits(spec.muhurtaTimeStr, lang)}`, W - 260), W / 2, dy + 162);

  // Kundali Milan Cosmic Seal Box
  const my = dy + 200;
  roundedPath(ctx, 110, my, W - 220, 210, 24);
  ctx.fillStyle = pal.cardFill;
  ctx.fill();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.fillStyle = pal.inkAccent;
  ctx.font = `900 24px ${fontSans}`;
  ctx.fillText(
    lang === 'or'
      ? '☾ ଦିବ୍ୟଜ୍ୟୋତି ୩୬-ଗୁଣ ବୈଦିକ ଯୋଟକ ମେଳକ ☽'
      : lang === 'hi'
      ? '☾ दिव्यज्योति ३६-गुण वैदिक कुण्डली मिलान ☽'
      : '☾ DIVYAJYOTI VEDIC KUNDALI MILAN SCORE ☽',
    W / 2,
    my + 44
  );

  ctx.fillStyle = pal.inkTitle;
  ctx.font = `900 50px ${fontSerif}`;
  ctx.fillText(
    `${toWeddingDigits(spec.totalGunaScore, lang)}/${toWeddingDigits(36, lang)} ${lang === 'or' ? 'ଗୁଣ' : lang === 'hi' ? 'गुण' : 'Guna'}  •  ${toWeddingDigits(spec.holisticPct, lang)}%`,
    W / 2,
    my + 114
  );

  ctx.fillStyle = pal.inkBody;
  ctx.font = `700 21px ${fontSans}`;
  ctx.fillText(
    fitTextLine(ctx, `${spec.groomRashiNakshatra}  ✦  ${spec.brideRashiNakshatra}`, W - 260),
    W / 2,
    my + 162
  );
  ctx.fillStyle = pal.inkAccent;
  ctx.font = `700 18px ${fontSans}`;
  ctx.fillText(fitTextLine(ctx, `✨ ${spec.dressCode}`, W - 260), W / 2, my + 194);
}

/**
 * Renders any of the 4 physical-card style wedding panels at 1080×1350 HD on canvas.
 */
export async function renderWeddingCardPanelCanvas(
  spec: WeddingInviteSpec,
  panel: WeddingCardPanelId,
  canvasEl?: HTMLCanvasElement | null
): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') return null;
  const W = 1080;
  const H = 1350;
  const canvas = canvasEl || document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const pal = getWeddingDesignMeta(spec.themeId);
  const fontSerif = "'Cormorant Garamond', 'Playfair Display', 'Noto Serif', serif";
  const fontSans = "'Outfit', 'Noto Sans Oriya', 'Noto Sans Devanagari', sans-serif";

  const assets = await preloadWeddingAssets(spec);

  drawWeddingBackdrop(ctx, W, H, pal, spec.language, fontSans, 1.2);

  if (panel === 'cover') {
    drawCoverPanel(ctx, W, H, spec, pal, assets, fontSerif, fontSans);
  } else if (panel === 'patrika') {
    drawPatrikaPanel(ctx, W, H, spec, pal, assets, fontSerif, fontSans);
  } else if (panel === 'programme') {
    drawProgrammePanel(ctx, W, H, spec, pal, fontSerif, fontSans);
  } else {
    drawSaveDateGunaPanel(ctx, W, H, spec, pal, assets, fontSerif, fontSans);
  }

  drawFooterStrip(ctx, W, H, spec, pal, assets, fontSans);

  if (spec.showPreviewWatermark) {
    drawPreviewProtection(ctx, W, H);
  }

  return canvas;
}

export async function exportSingleWeddingCardPng(
  spec: WeddingInviteSpec,
  panel: WeddingCardPanelId,
  action: 'download' | 'share'
): Promise<'shared' | 'downloaded' | 'failed'> {
  const cleanSpec: WeddingInviteSpec = { ...spec, showPreviewWatermark: false };
  const canvas = await renderWeddingCardPanelCanvas(cleanSpec, panel);
  if (!canvas) return 'failed';

  const dataUrl = canvas.toDataURL('image/png', 0.96);
  const fn = `DivyaJyoti-${spec.ceremonyId}-${panel}-${spec.weddingDateStr}.png`;
  const appName = getOfficialAppBrandName(spec.language, spec.stateEn);
  const caption =
    spec.language === 'or'
      ? `💍 ${spec.groomName} ❤️ ${spec.brideName} — ଶୁଭ ବିବାହ / ନିର୍ବନ୍ଧ ନିମନ୍ତ୍ରଣ କାର୍ଡ (${spec.weddingDateStr})\n${PLAY_STORE_URL}`
      : spec.language === 'hi'
      ? `💍 ${spec.groomName} ❤️ ${spec.brideName} — शाही विवाह / सगाई निमंत्रण पत्र (${spec.weddingDateStr})\n${PLAY_STORE_URL}`
      : `💍 ${spec.groomName} ❤️ ${spec.brideName} — Royal Wedding & Sagai Invitation (${spec.weddingDateStr})\n${PLAY_STORE_URL}`;

  if (action === 'share') {
    const res = await sharePosterImage({ dataUrl, fileName: fn, title: appName, caption });
    return res === 'native_android' || res === 'web_share' ? 'shared' : 'downloaded';
  }
  await savePosterImage(dataUrl, fn);
  return 'downloaded';
}

/**
 * Generates an All-3-Panels Printable Royal Wedding Card Booklet A4 PDF
 * (Front Cover + Main Invitation Patrika + Programme, Family Showcase, Venue & Maps QR).
 */
export async function exportWeddingBookletPdf(
  spec: WeddingInviteSpec,
  action: 'download' | 'share'
): Promise<'shared' | 'downloaded' | 'failed'> {
  try {
    const { jsPDF } = await import('jspdf');
    const cleanSpec: WeddingInviteSpec = { ...spec, showPreviewWatermark: false };
    const panels: WeddingCardPanelId[] = ['cover', 'patrika', 'programme'];

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    for (let i = 0; i < panels.length; i++) {
      if (i > 0) pdf.addPage('a4', 'portrait');
      const canvas = await renderWeddingCardPanelCanvas(cleanSpec, panels[i]);
      if (!canvas) continue;
      const imgData = canvas.toDataURL('image/jpeg', 0.94);
      pdf.addImage(imgData, 'JPEG', 0, 17, 210, 262.5, undefined, 'FAST');
    }

    const blob = pdf.output('blob');
    const fn = `DivyaJyoti-Wedding-Patrika-${spec.groomName.replace(/\s+/g, '_')}-${spec.brideName.replace(/\s+/g, '_')}.pdf`;
    const caption = `${spec.groomName} ❤️ ${spec.brideName} — Royal Wedding Invitation Booklet\n${PLAY_STORE_URL}`;

    if (action === 'share') {
      const res = await sharePdfBlob({ blob, fileName: fn, title: fn, caption });
      return res === 'native_android' || res === 'web_share' ? 'shared' : 'downloaded';
    }
    await savePdfBlob(blob, fn);
    return 'downloaded';
  } catch {
    return 'failed';
  }
}
