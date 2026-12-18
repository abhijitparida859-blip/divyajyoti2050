// ============================================================================
//  DIVYAJYOTI ROYAL WEDDING-CARD STYLE PATRIKA RENDERER (1240×1754 A4 HD, ₹0)
//  • Transforms plain Family Janmatithi / Pitru Shraddha lists AND Puja
//    Samagri & Sankalpa sheets into ornate Indian Wedding-Card Scrolls:
//    Rajasthani Palace Jharokha Arches, Brass Lanterns, Floral Garlands,
//    Double 24K Gold Filigree, Official DivyaJyoti Logo, Daily Gita Blessing
//    & Verified Google Play QR Seal!
//  • Exports crisp A4 Portrait PDF (via jsPDF) AND WhatsApp HD PNG Card!
// ============================================================================
import { brandLogoUrl } from '../../components/common/DivyaJyotiBrandLogo';
import {
  LangCode,
  StatusPosterTheme,
  getOfficialAppBrandName,
} from './royalWishCatalog';
import {
  LUXURY_THEME_PALETTES,
  drawPalaceJharokhaBackdrop,
} from './royalWishVideoEngine';
import {
  drawCircleAvatar,
  drawOfflineQrCode,
  drawPreviewWatermark,
  fitSingleCanvasLine,
  loadImageSafe,
  toCardDigits,
  wrapCanvasLines,
} from './statusCardRenderer';
import { savePdfBlob, savePosterImage, sharePdfBlob, sharePosterImage } from '../share/mobilePosterShare';
import { APP_PLAY_STORE_URL } from '../appLinks';

const PLAY_STORE_URL = APP_PLAY_STORE_URL;

export interface FamilyPatrikaRow {
  id: string;
  name: string;
  mode: 'janmatithi' | 'vivah' | 'shraddha';
  sourceDateStr: string;
  matchedDateStr: string;
  lunarMonthLabel: string;
  tithiLabel: string;
  observanceWindow: string;
}

export interface FamilyPatrikaInput {
  targetYear: number;
  language: LangCode;
  cityLabel: string;
  stateLabel: string;
  stateEn?: string;
  theme?: StatusPosterTheme;
  familyHeading?: string;
  gitaBlessing?: string;
  rows: FamilyPatrikaRow[];
  showPreviewWatermark?: boolean;
}

export interface PujaPatrikaInput {
  language: LangCode;
  cityLabel: string;
  stateLabel: string;
  stateEn?: string;
  theme?: StatusPosterTheme;
  kitId: string;
  kitTitle: string;
  tithiHint: string;
  dateHeader: string;
  devoteeName?: string;
  devoteeGotra?: string;
  sankalpaMantra: string;
  items: Array<{ label: string; checked: boolean }>;
  vidhiSteps: string[];
  showPreviewWatermark?: boolean;
}

export const PATRIKA_THEMES: ReadonlyArray<{
  id: StatusPosterTheme;
  dot: string;
  label: { or: string; hi: string; en: string };
}> = [
  { id: 'palace_jharokha', dot: '#f5deb3', label: { or: 'ସ୍ୱର୍ଣ୍ଣ ରାଜମହଲ', hi: 'स्वर्ण राजमहल', en: 'Ivory Palace' } },
  { id: 'blush_rose_royal', dot: '#fbcfe8', label: { or: 'ଗୋଲାପୀ ମହଲ', hi: 'गुलाबी महल', en: 'Blush Rose' } },
  { id: 'sindoor_royal', dot: '#dc2626', label: { or: 'ଶୁଭ ସିନ୍ଦୂର', hi: 'शाही सिंदूर', en: 'Royal Sindoor' } },
  { id: 'temple_emerald', dot: '#10b981', label: { or: 'ମନ୍ଦିର ମରକତ', hi: 'मंदिर मरकत', en: 'Temple Green' } },
  { id: 'cosmic_gold', dot: '#fbbf24', label: { or: 'ଦିବ୍ୟ ସ୍ୱର୍ଣ୍ଣ', hi: 'दिव्य स्वर्ण', en: 'Cosmic Gold' } },
];

function drawNonArchCeremonialBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  theme: StatusPosterTheme
): void {
  const pal = LUXURY_THEME_PALETTES[theme] || LUXURY_THEME_PALETTES.sindoor_royal;
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, pal.outerBg[0]);
  bg.addColorStop(0.45, pal.archFill[1]);
  bg.addColorStop(0.85, pal.archFill[2]);
  bg.addColorStop(1, pal.outerBg[2]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle Royal Aura Glow
  const glow = ctx.createRadialGradient(W / 2, 230, 14, W / 2, 230, 560);
  glow.addColorStop(0, 'rgba(251, 191, 36, 0.25)');
  glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, 820);

  // Wedding-Card Ornate Double Gold Border & Corner Lotus Flourishes
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 5;
  ctx.strokeRect(34, 34, W - 68, H - 68);
  ctx.strokeStyle = pal.goldSoft;
  ctx.lineWidth = 2;
  ctx.strokeRect(52, 52, W - 104, H - 104);

  // Inner Mandap Scalloped Top Curve
  ctx.save();
  ctx.strokeStyle = pal.goldSoft;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(74, 152);
  ctx.quadraticCurveTo(W / 2, 46, W - 74, 152);
  ctx.stroke();
  ctx.restore();

  // Four Ornate Gold Corner Squares
  const corners = [
    [34, 34],
    [W - 70, 34],
    [34, H - 70],
    [W - 70, H - 70],
  ];
  for (const [cx, cy] of corners) {
    ctx.strokeStyle = pal.goldMain;
    ctx.lineWidth = 3;
    ctx.strokeRect(cx, cy, 36, 36);
    ctx.fillStyle = pal.goldSoft;
    ctx.beginPath();
    ctx.arc(cx + 18, cy + 18, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

async function drawPatrikaHeaderAndFooter(options: {
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  theme: StatusPosterTheme;
  language: LangCode;
  stateEn?: string;
  cityLabel: string;
  stateLabel: string;
  titleLine: string;
  subtitleLine: string;
  footerSubline: string;
}): Promise<{
  contentX: number;
  contentW: number;
  bodyTopY: number;
  bodyBottomY: number;
  fontSans: string;
  fontSerif: string;
}> {
  const { ctx, W, H, theme, language, stateEn, cityLabel, stateLabel, titleLine, subtitleLine, footerSubline } = options;
  const pal = LUXURY_THEME_PALETTES[theme] || LUXURY_THEME_PALETTES.palace_jharokha;
  const isArch = theme === 'palace_jharokha' || theme === 'blush_rose_royal';

  if (isArch) {
    drawPalaceJharokhaBackdrop(ctx, W, H, theme, 1.35);
  } else {
    drawNonArchCeremonialBackdrop(ctx, W, H, theme);
  }

  const fontSans = 'system-ui, "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif';
  const fontSerif = 'Georgia, "Noto Serif Oriya", "Noto Serif Devanagari", serif';

  const logoImg = await loadImageSafe(brandLogoUrl);
  const logoY = isArch ? 168 : 132;
  if (logoImg) {
    drawCircleAvatar(ctx, logoImg, W / 2, logoY, 42, pal.goldMain, 4);
  }

  const contentX = isArch ? 136 : 86;
  const contentW = W - contentX * 2;

  ctx.textAlign = 'center';
  ctx.fillStyle = pal.inkAccent;
  ctx.font = `900 26px ${fontSerif}`;
  ctx.fillText(
    language === 'or' ? '॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ ॥' : language === 'hi' ? '॥ श्री गणेशाय नमः ॥' : '|| OM SRI GANESHAYA NAMAH ||',
    W / 2,
    logoY + 74
  );

  // Main Ornate Royal Card Title (bounded safely inside scalloped Jharokha arch cusps)
  const titleMaxW = isArch ? Math.round(W * 0.50) : contentW - 36;
  ctx.fillStyle = pal.inkPrimary;
  ctx.font = `900 32px ${fontSerif}`;
  const titleLines = wrapCanvasLines(ctx, titleLine, titleMaxW, 2);
  if (titleLines.length === 0) titleLines.push(titleLine);
  titleLines.forEach((ln, idx) => {
    ctx.fillText(fitSingleCanvasLine(ctx, ln, titleMaxW), W / 2, logoY + 114 + idx * 38);
  });

  // Ornamental Divider with Crisp Vector Golden Lotus Crest (no tofu glyph box!)
  const divY = logoY + (titleLines.length > 1 ? 174 : 138);
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 220, divY);
  ctx.lineTo(W / 2 - 28, divY);
  ctx.moveTo(W / 2 + 28, divY);
  ctx.lineTo(W / 2 + 220, divY);
  ctx.stroke();

  // Vector 5-petal golden lotus diamond emblem
  ctx.save();
  ctx.translate(W / 2, divY);
  ctx.fillStyle = pal.goldMain;
  for (const ang of [-0.55, 0, 0.55]) {
    ctx.save();
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.ellipse(0, -4, 4.2, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 4, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Location & Seal Subtitle (deduplicate state if already part of cityLabel)
  const cleanLoc =
    stateLabel && !cityLabel.toLowerCase().includes(stateLabel.toLowerCase())
      ? `${cityLabel}, ${stateLabel}`
      : cityLabel;
  ctx.fillStyle = pal.inkSecondary;
  ctx.font = `bold 22px ${fontSans}`;
  ctx.fillText(
    fitSingleCanvasLine(ctx, `${subtitleLine} • 📍 ${cleanLoc}`, contentW - 24),
    W / 2,
    divY + 34
  );

  // Official Footer Banner with Offline QR Seal
  const footerX = isArch ? 124 : 84;
  const footerW = W - footerX * 2;
  const footerH = 128;
  const footerY = H - (isArch ? 202 : 186);

  ctx.fillStyle = pal.footerBg;
  ctx.beginPath();
  ctx.roundRect(footerX, footerY, footerW, footerH, 22);
  ctx.fill();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  const qrSize = 96;
  const qrX = footerX + footerW - qrSize - 18;
  const qrY = footerY + 16;
  drawOfflineQrCode(ctx, PLAY_STORE_URL, qrX, qrY, qrSize);

  const officialAppName = getOfficialAppBrandName(language, stateEn);
  const fTextW = qrX - footerX - 38;
  ctx.textAlign = 'left';
  ctx.fillStyle = pal.footerInk;
  ctx.font = `900 24px ${fontSans}`;
  ctx.fillText(
    fitSingleCanvasLine(ctx, `🪔 ${officialAppName}`, fTextW),
    footerX + 24,
    footerY + 52
  );
  ctx.font = `bold 19px ${fontSans}`;
  ctx.fillText(
    fitSingleCanvasLine(ctx, footerSubline, fTextW),
    footerX + 24,
    footerY + 90
  );

  return {
    contentX,
    contentW,
    bodyTopY: divY + 62,
    bodyBottomY: footerY - 22,
    fontSans,
    fontSerif,
  };
}

/**
 * Renders the Family Annual Janmatithi & Pitru Shraddha Royal Patrika (1240×1754 px A4 Portrait)
 */
export async function renderFamilyPatrikaCanvas(input: FamilyPatrikaInput): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') return null;
  const W = 1240;
  const H = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const { language, theme = 'palace_jharokha', targetYear, rows } = input;
  const pal = LUXURY_THEME_PALETTES[theme] || LUXURY_THEME_PALETTES.palace_jharokha;
  const yrDisp = toCardDigits(targetYear, language);

  const defaultHeading =
    language === 'or'
      ? `ପରିବାର ବୈଦିକ ତିଥି ଓ ଶ୍ରାଦ୍ଧ ପତ୍ରିକା (${yrDisp})`
      : language === 'hi'
      ? `पारिवारिक वैदिक जन्मतिथि व श्राद्ध पत्रिका (${yrDisp})`
      : `Family Vedic Tithi & Shraddha Patrika (${yrDisp})`;

  const subtitleLine =
    language === 'or'
      ? `ବର୍ଷ ${yrDisp} ଶୁଭ ପଞ୍ଚାଙ୍ଗ ସୂଚୀ`
      : language === 'hi'
      ? `वर्ष ${yrDisp} शाही पंचांग पत्रिका`
      : `Sacred Annual Patrika • ${yrDisp}`;

  const footerSubline =
    language === 'or'
      ? `ଲାହିଡ଼ୀ ଅୟନାଂଶ ଗଣନା (${yrDisp}) • Google Play ରୁ ସ୍କାନ୍ କରନ୍ତୁ`
      : language === 'hi'
      ? `लाहिड़ी अयनांश गणना (${yrDisp}) • QR स्कैन कर डाउनलोड करें`
      : `Lahiri Ayanamsa Calculation (${yrDisp}) • Scan QR for Free App`;

  const layout = await drawPatrikaHeaderAndFooter({
    ctx,
    W,
    H,
    theme,
    language,
    stateEn: input.stateEn,
    cityLabel: input.cityLabel,
    stateLabel: input.stateLabel,
    titleLine: input.familyHeading?.trim() || defaultHeading,
    subtitleLine,
    footerSubline,
  });

  const { contentX, contentW, bodyBottomY, fontSans, fontSerif } = layout;
  let cursorY = layout.bodyTopY;

  // Optional Daily Gita Blessing Pill
  if (input.gitaBlessing) {
    ctx.fillStyle = pal.isLightPaper ? 'rgba(255, 250, 235, 0.90)' : 'rgba(251, 191, 36, 0.12)';
    ctx.strokeStyle = pal.goldSoft;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(contentX, cursorY, contentW, 56, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = pal.inkAccent;
    ctx.font = `bold 20px ${fontSerif}`;
    ctx.fillText(fitSingleCanvasLine(ctx, `📜 ${input.gitaBlessing}`, contentW - 36), W / 2, cursorY + 35);
    cursorY += 72;
  }

  const visibleRows = rows.slice(0, 10);
  const availH = bodyBottomY - cursorY;

  if (visibleRows.length === 0) {
    ctx.fillStyle = pal.cardFill;
    ctx.strokeStyle = pal.goldSoft;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(contentX, cursorY + 40, contentW, 180, 20);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.inkSecondary;
    ctx.font = `bold 26px ${fontSans}`;
    ctx.fillText(
      language === 'or'
        ? 'ଉପରେ ପରିବାର ସଦସ୍ୟ ଯୋଡ଼ି ପରିବାର ପତ୍ରିକା ପ୍ରସ୍ତୁତ କରନ୍ତୁ।'
        : language === 'hi'
        ? 'ऊपर परिवार के सदस्य जोड़ें — यहाँ आपकी शाही पत्रिका दिखेगी।'
        : 'Add family members above to craft your Royal Family Patrika.',
      W / 2,
      cursorY + 138
    );
  } else {
    // Use 2 columns if more than 5 rows so up to 10 cards fit luxuriously without overflow!
    const useTwoCols = visibleRows.length > 5;
    const cols = useTwoCols ? 2 : 1;
    const gap = 14;
    const cardW = useTwoCols ? Math.floor((contentW - gap) / 2) : contentW;
    const numVisualRows = Math.ceil(visibleRows.length / cols);
    const maxCardH = Math.min(useTwoCols ? 196 : 168, Math.floor((availH - gap * (numVisualRows - 1)) / numVisualRows));
    const cardH = Math.max(108, maxCardH);

    for (let idx = 0; idx < visibleRows.length; idx++) {
      const row = visibleRows[idx];
      const rIdx = useTwoCols ? Math.floor(idx / 2) : idx;
      const cIdx = useTwoCols ? idx % 2 : 0;
      const cx = contentX + cIdx * (cardW + gap);
      const cy = cursorY + rIdx * (cardH + gap);

      const isBirth = row.mode === 'janmatithi';
      ctx.fillStyle = pal.cardFill;
      ctx.strokeStyle = pal.goldMain;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx, cy, cardW, cardH, 16);
      ctx.fill();
      ctx.stroke();

      // Inner left accent bar
      const isWedding = row.mode === 'vivah';
      ctx.fillStyle = isWedding
        ? (pal.isLightPaper ? '#be185d' : '#f472b6')
        : isBirth ? (pal.isLightPaper ? '#047857' : '#34d399') : (pal.isLightPaper ? '#b45309' : '#fbbf24');
      ctx.beginPath();
      ctx.roundRect(cx + 10, cy + 12, 6, cardH - 24, 3);
      ctx.fill();

      const tx = cx + 28;
      const maxTw = cardW - 42;
      const modeBadge = isWedding
        ? language === 'or' ? '💍 ବିବାହ ତିଥି' : language === 'hi' ? '💍 विवाह तिथि' : '💍 Wedding Tithi'
        : isBirth
        ? language === 'or' ? '🎂 ବୈଦିକ ଜନ୍ମତିଥି' : language === 'hi' ? '🎂 वैदिक जन्मतिथि' : '🎂 Vedic Birthday'
        : language === 'or' ? '🙏 ପିତୃ ଶ୍ରାଦ୍ଧ' : language === 'hi' ? '🙏 पितृ श्राद्ध' : '🙏 Pitru Shraddha';

      ctx.textAlign = 'left';
      ctx.fillStyle = pal.inkAccent;
      ctx.font = `900 ${useTwoCols ? 17 : 19}px ${fontSans}`;
      ctx.fillText(
        fitSingleCanvasLine(ctx, `${modeBadge}  •  (${toCardDigits(row.sourceDateStr, language)})`, maxTw),
        tx,
        cy + 28
      );

      ctx.fillStyle = pal.inkPrimary;
      ctx.font = `900 ${useTwoCols ? 24 : 28}px ${fontSerif}`;
      ctx.fillText(
        fitSingleCanvasLine(ctx, row.name, maxTw),
        tx,
        cy + (cardH > 130 ? 60 : 54)
      );

      ctx.fillStyle = isBirth || isWedding ? (pal.isLightPaper ? '#065f46' : '#a7f3d0') : pal.inkPrimary;
      ctx.font = `bold ${useTwoCols ? 19 : 22}px ${fontSans}`;
      ctx.fillText(
        fitSingleCanvasLine(
          ctx,
          `🗓️ ${toCardDigits(row.matchedDateStr, language)} • ${row.lunarMonthLabel} (${row.tithiLabel})`,
          maxTw
        ),
        tx,
        cy + (cardH > 130 ? 92 : 80)
      );

      if (cardH >= 116) {
        ctx.fillStyle = pal.inkSecondary;
        ctx.font = `bold ${useTwoCols ? 16 : 18}px ${fontSans}`;
        ctx.fillText(
          fitSingleCanvasLine(ctx, `⏰ ${row.observanceWindow}`, maxTw),
          tx,
          cy + (cardH > 130 ? 122 : 104)
        );
      }
    }
  }

  if (input.showPreviewWatermark) {
    drawPreviewWatermark(ctx, W, H, pal.isLightPaper, input.language);
  }

  return canvas;
}

export async function renderFamilyPatrikaDataUrl(input: FamilyPatrikaInput): Promise<string | null> {
  const canvas = await renderFamilyPatrikaCanvas(input);
  if (!canvas) return null;
  return canvas.toDataURL('image/jpeg', 0.86);
}

export async function exportFamilyPatrikaImage(
  input: FamilyPatrikaInput,
  channel: 'download' | 'share'
): Promise<'shared' | 'downloaded' | 'cancelled' | 'unsupported'> {
  const canvas = await renderFamilyPatrikaCanvas({ ...input, showPreviewWatermark: false });
  if (!canvas) return 'unsupported';
  const fileName = `DivyaJyoti-Family-Patrika-${input.targetYear}.png`;
  const dataUrl = canvas.toDataURL('image/png', 0.96);
  if (channel === 'share') {
    const caption =
      input.language === 'hi'
        ? `🙏 हमारे परिवार की वर्ष ${toCardDigits(input.targetYear, 'hi')} शाही वैदिक जन्मतिथि व श्राद्ध पत्रिका:\n${PLAY_STORE_URL}`
        : input.language === 'or'
        ? `🙏 ଆମ ପରିବାରର ${toCardDigits(input.targetYear, 'or')} ବୈଦିକ ତିଥି ଓ ଶ୍ରାଦ୍ଧ ପତ୍ରିକା:\n${PLAY_STORE_URL}`
        : `🙏 Our Family Sacred Vedic Tithi & Shraddha Patrika (${input.targetYear}):\n${PLAY_STORE_URL}`;
    const res = await sharePosterImage({ dataUrl, fileName, title: fileName, caption });
    if (res === 'cancelled') return 'cancelled';
    return res === 'native_android' || res === 'web_share' ? 'shared' : 'downloaded';
  }
  await savePosterImage(dataUrl, fileName);
  return 'downloaded';
}

export async function exportFamilyPatrikaPdf(
  input: FamilyPatrikaInput,
  channel: 'download' | 'share'
): Promise<'shared' | 'downloaded' | 'cancelled' | 'unsupported'> {
  const canvas = await renderFamilyPatrikaCanvas({ ...input, showPreviewWatermark: false });
  if (!canvas) return 'unsupported';
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const imgData = canvas.toDataURL('image/jpeg', 0.94);
  doc.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
  const blob = doc.output('blob');
  const fileName = `DivyaJyoti-Family-Patrika-${input.targetYear}.pdf`;
  if (channel === 'share') {
    const res = await sharePdfBlob({
      blob,
      fileName,
      title: `Family Vedic Patrika ${input.targetYear}`,
      caption:
        input.language === 'hi'
          ? `🙏 हमारे परिवार की शाही जन्मतिथि एवं पितृ श्राद्ध पत्रिका (${toCardDigits(input.targetYear, 'hi')})`
          : input.language === 'or'
          ? `🙏 ଆମ ପରିବାରର ବୈଦିକ ତିଥି ଓ ଶ୍ରାଦ୍ଧ ପତ୍ରିକା (${toCardDigits(input.targetYear, 'or')})`
          : `🙏 Our Family Sacred Vedic Tithi Patrika (${input.targetYear})`,
    });
    if (res === 'cancelled') return 'cancelled';
    return res === 'native_android' || res === 'web_share' ? 'shared' : 'downloaded';
  }
  await savePdfBlob(blob, fileName);
  return 'downloaded';
}

/**
 * Renders the Royal Wedding-Card Style Puja Samagri & Sankalpa Patrika (1240×1754 px A4 Portrait)
 */
export async function renderPujaPatrikaCanvas(input: PujaPatrikaInput): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') return null;
  const W = 1240;
  const H = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const { language, theme = 'palace_jharokha' } = input;
  const pal = LUXURY_THEME_PALETTES[theme] || LUXURY_THEME_PALETTES.palace_jharokha;

  const layout = await drawPatrikaHeaderAndFooter({
    ctx,
    W,
    H,
    theme,
    language,
    stateEn: input.stateEn,
    cityLabel: input.cityLabel,
    stateLabel: input.stateLabel,
    titleLine: input.kitTitle,
    subtitleLine: `${input.tithiHint} • ${input.dateHeader}`,
    footerSubline:
      language === 'or'
        ? 'ପବିତ୍ର ପୂଜା ସାମଗ୍ରୀ ଓ ବ୍ୟକ୍ତିଗତ ସଂକଳ୍ପ ପତ୍ର • Google Play'
        : language === 'hi'
        ? 'शाही पूजा विधि, सामग्री व यजमान संकल्प पत्रिका • Google Play'
        : 'Royal Puja Samagri Checklist & Sankalpa Patrika • Google Play',
  });

  const { contentX, contentW, bodyBottomY, fontSans, fontSerif } = layout;
  let y = layout.bodyTopY;

  // 1. Royal Sankalpa Mantra Card
  const sankalpaLines = wrapCanvasLines(ctx, input.sankalpaMantra, contentW - 56, 5);
  const sankalpaBoxH = 68 + sankalpaLines.length * 32;
  ctx.fillStyle = pal.cardFill;
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(contentX, y, contentW, sankalpaBoxH, 18);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = pal.inkAccent;
  ctx.font = `900 21px ${fontSans}`;
  ctx.fillText(
    language === 'or'
      ? `🕉️ ଯଜମାନ ସଂକଳ୍ପ (${input.devoteeName || 'ସପରିବାର'})`
      : language === 'hi'
      ? `🕉️ यजमान संकल्प मंत्र (${input.devoteeName || 'सपरिवार'})`
      : `🕉️ Yajamana Sankalpa (${input.devoteeName || 'With Family'})`,
    W / 2,
    y + 34
  );

  ctx.fillStyle = pal.inkPrimary;
  ctx.font = `bold 23px ${fontSerif}`;
  sankalpaLines.forEach((ln, idx) => {
    ctx.fillText(ln, W / 2, y + 72 + idx * 32);
  });

  y += sankalpaBoxH + 22;

  // 2. Ceremonial Puja Samagri Checklist Section
  const headingItems =
    language === 'or' ? '🪔 ପୂଜା ସାମଗ୍ରୀ ତାଲିକା' : language === 'hi' ? '🪔 संपूर्ण पूजा सामग्री सूची' : '🪔 Sacred Puja Samagri Checklist';
  ctx.textAlign = 'left';
  ctx.fillStyle = pal.inkAccent;
  ctx.font = `900 24px ${fontSans}`;
  ctx.fillText(headingItems, contentX + 6, y + 14);
  y += 30;

  const itemBoxH = Math.min(430, bodyBottomY - y - 180);
  const itemsToDraw = input.items.slice(0, 6);
  const rowH = Math.max(58, Math.floor(itemBoxH / Math.max(1, itemsToDraw.length)));

  for (let i = 0; i < itemsToDraw.length; i++) {
    const it = itemsToDraw[i];
    const ry = y + i * (rowH + 8);
    if (ry + rowH > bodyBottomY - 140) break;

    ctx.fillStyle = pal.cardFill;
    ctx.strokeStyle = it.checked ? (pal.isLightPaper ? '#047857' : '#34d399') : pal.goldSoft;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(contentX, ry, contentW, rowH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = it.checked ? (pal.isLightPaper ? '#047857' : '#34d399') : pal.inkAccent;
    ctx.font = `900 22px ${fontSans}`;
    ctx.fillText(it.checked ? '☑' : '☐', contentX + 20, ry + Math.round(rowH * 0.62));

    ctx.fillStyle = pal.inkPrimary;
    ctx.font = `bold 22px ${fontSans}`;
    ctx.fillText(fitSingleCanvasLine(ctx, it.label, contentW - 84), contentX + 58, ry + Math.round(rowH * 0.62));
  }

  y += itemsToDraw.length * (rowH + 8) + 18;

  // 3. Sacred Vidhi Steps Box
  if (y + 110 <= bodyBottomY && input.vidhiSteps.length > 0) {
    const vidhiH = bodyBottomY - y;
    ctx.fillStyle = pal.isLightPaper ? 'rgba(255, 248, 225, 0.88)' : 'rgba(15, 23, 42, 0.72)';
    ctx.strokeStyle = pal.goldMain;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(contentX, y, contentW, vidhiH, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.inkAccent;
    ctx.font = `900 21px ${fontSans}`;
    ctx.fillText(
      language === 'or' ? '✨ ସଂକ୍ଷିପ୍ତ ପୂଜା ବିଧି:' : language === 'hi' ? '✨ संक्षिप्त पूजा विधि:' : '✨ Step-by-Step Puja Vidhi:',
      contentX + 22,
      y + 34
    );

    const stepCombined = input.vidhiSteps.map((s, idx) => `${toCardDigits(idx + 1, language)}. ${s}`).join('  ');
    const stepLines = wrapCanvasLines(ctx, stepCombined, contentW - 44, Math.max(2, Math.floor((vidhiH - 54) / 28)));
    ctx.fillStyle = pal.inkPrimary;
    ctx.font = `bold 19px ${fontSans}`;
    stepLines.forEach((ln, idx) => {
      ctx.fillText(ln, contentX + 22, y + 66 + idx * 28);
    });
  }

  if (input.showPreviewWatermark) {
    drawPreviewWatermark(ctx, W, H, pal.isLightPaper, input.language);
  }

  return canvas;
}

export async function renderPujaPatrikaDataUrl(input: PujaPatrikaInput): Promise<string | null> {
  const canvas = await renderPujaPatrikaCanvas(input);
  if (!canvas) return null;
  return canvas.toDataURL('image/jpeg', 0.85);
}

export async function exportPujaPatrikaImage(
  input: PujaPatrikaInput,
  channel: 'download' | 'share'
): Promise<'shared' | 'downloaded' | 'cancelled' | 'unsupported'> {
  const canvas = await renderPujaPatrikaCanvas({ ...input, showPreviewWatermark: false });
  if (!canvas) return 'unsupported';
  const fileName = `DivyaJyoti-Puja-Card-${input.kitId}.png`;
  const dataUrl = canvas.toDataURL('image/png', 0.96);
  if (channel === 'share') {
    const caption = `🪔 ${input.kitTitle} — ${input.dateHeader}\n${PLAY_STORE_URL}`;
    const res = await sharePosterImage({ dataUrl, fileName, title: input.kitTitle, caption });
    if (res === 'cancelled') return 'cancelled';
    return res === 'native_android' || res === 'web_share' ? 'shared' : 'downloaded';
  }
  await savePosterImage(dataUrl, fileName);
  return 'downloaded';
}

export async function exportPujaPatrikaPdf(input: PujaPatrikaInput): Promise<'downloaded' | 'unsupported'> {
  const canvas = await renderPujaPatrikaCanvas({ ...input, showPreviewWatermark: false });
  if (!canvas) return 'unsupported';
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  doc.addImage(canvas.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
  await savePdfBlob(doc.output('blob'), `DivyaJyoti-Puja-Patrika-${input.kitId}.pdf`);
  return 'downloaded';
}
