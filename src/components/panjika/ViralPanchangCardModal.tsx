// ============================================================================
//  VIRAL MORNING SUPRABHAT & DAILY PANCHANG WHATSAPP POSTER MODAL (₹0 Offline)
//  • Generates crisp 1080x1350 WhatsApp / Status poster on-device via Canvas
//  • Features Today's Tithi, Vaara, Nakshatra, Abhijit Muhurta, Rahu Kaal,
//    Complete Bhagavad Gita Shloka + Offline Play Store QR Code
//  • Zero Odisha leakage for non-Odisha states; pure OR / HI / EN localization
// ============================================================================
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Download, MessageCircle, Sparkles, X } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { generateQrMatrix } from '../../core/qr/offlineQrGenerator';
import { savePosterImage, sharePosterImage } from '../../core/share/mobilePosterShare';
import { brandLogoUrl } from '../common/DivyaJyotiBrandLogo';

import type { DynamicOdiaDayInfo } from '../../core/panjika/odia_calendar_engine';
import { studioStepBack } from '../../core/ui/studioBack';
import { StatusStudio } from '../studio/StatusStudio';
import type { PosterLayoutId } from '../../core/social/posterLayouts';
import { SHUBH_SANDESH_NAME } from '../../core/social/studioName';
import { APP_PLAY_STORE_URL } from '../../core/appLinks';

export type ViralPanchangTheme = 'saffron_gold' | 'cosmic_indigo' | 'tulsi_emerald';

interface Props {
  open: boolean;
  onClose: () => void;
  isOdishaState: boolean;
  isViewingToday?: boolean;
  dayInfo?: DynamicOdiaDayInfo;
  stateName?: string;
  stateEn?: string;
  editionId?: string;
  lat?: number;
  lon?: number;
  cityLabel: string;
  dateLabel: string;
  regionalDateLine: string;
  tithiLabel: string;
  vaaraLabel: string;
  nakshatraLabel: string;
  sunrise: string;
  sunset: string;
  abhijitWindow: string;
  isAbhijitAuspicious?: boolean;
  abhijitLabel?: string;
  rahuKaalWindow: string;
  festivalLabel?: string;
  shlokaSanskrit: string;
  shlokaMeaning: string;
  shlokaRef: string;
  /** Design chosen when the studio opens (the Gita page asks for the verse design). */
  initialLayout?: PosterLayoutId;
}

const PLAY_STORE_URL = APP_PLAY_STORE_URL;

const CARD_THEMES: Record<
  ViralPanchangTheme,
  {
    bgTop: string;
    bgMid: string;
    bgBot: string;
    borderOuter: string;
    borderInner: string;
    accent: string;
    cardFill: string;
    cardStroke: string;
    swatch: string;
    label: { or: string; hi: string; en: string };
  }
> = {
  saffron_gold: {
    bgTop: '#1f0d04',
    bgMid: '#522008',
    bgBot: '#120702',
    borderOuter: '#fde047',
    borderInner: '#f59e0b',
    accent: '#fde047',
    cardFill: 'rgba(44, 16, 6, 0.88)',
    cardStroke: 'rgba(251, 191, 36, 0.48)',
    swatch: 'from-amber-950 via-orange-700 to-yellow-300',
    label: { or: 'ସୁପ୍ରଭାତ ସ୍ୱର୍ଣ୍ଣ', hi: 'सुप्रभात स्वर्ण', en: 'Temple Gold' },
  },
  cosmic_indigo: {
    bgTop: '#060a1e',
    bgMid: '#171c4a',
    bgBot: '#040610',
    borderOuter: '#38bdf8',
    borderInner: '#fde047',
    accent: '#fde047',
    cardFill: 'rgba(13, 21, 52, 0.88)',
    cardStroke: 'rgba(56, 189, 248, 0.45)',
    swatch: 'from-indigo-950 via-blue-800 to-amber-300',
    label: { or: 'ବୈଦିକ ନୀଳ', hi: 'वैदिक नील', en: 'Cosmic Indigo' },
  },
  tulsi_emerald: {
    bgTop: '#041812',
    bgMid: '#0d3c2d',
    bgBot: '#020e0a',
    borderOuter: '#a7f3d0',
    borderInner: '#34d399',
    accent: '#fde68a',
    cardFill: 'rgba(6, 44, 32, 0.88)',
    cardStroke: 'rgba(52, 211, 153, 0.45)',
    swatch: 'from-emerald-950 via-teal-700 to-emerald-300',
    label: { or: 'ତୁଳସୀ ସବୁଜ', hi: 'तुलसी हरित', en: 'Tulsi Emerald' },
  },
};

export const ViralPanchangCardModal: React.FC<Props> = ({
  open,
  onClose,
  isOdishaState,
  isViewingToday = true,
  dayInfo,
  stateName,
  stateEn,
  editionId,
  lat,
  lon,
  cityLabel,
  dateLabel,
  regionalDateLine,
  tithiLabel,
  vaaraLabel,
  nakshatraLabel,
  sunrise,
  sunset,
  abhijitWindow,
  isAbhijitAuspicious = true,
  abhijitLabel,
  rahuKaalWindow,
  festivalLabel,
  shlokaSanskrit,
  shlokaMeaning,
  shlokaRef,
  initialLayout,
}) => {
  const { language, formatNumber } = useI18n();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [theme, setTheme] = useState<ViralPanchangTheme>('saffron_gold');
  const [dataUrl, setDataUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setStatusMsg(null);
  }, [open, theme, dateLabel, language]);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    closeBtnRef.current?.focus?.();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !studioStepBack()) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || dayInfo || typeof document === 'undefined') return;
    let cancelled = false;

    const renderPoster = async () => {
      const W = 1080;
      const H = 1350;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const pal = CARD_THEMES[theme];
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, pal.bgTop);
      bg.addColorStop(0.5, pal.bgMid);
      bg.addColorStop(1, pal.bgBot);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = pal.borderOuter;
      ctx.lineWidth = 6;
      ctx.strokeRect(28, 28, W - 56, H - 56);
      ctx.strokeStyle = pal.borderInner;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(42, 42, W - 84, H - 84);

      const fontSans = 'system-ui, "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif';
      const fontSerif = 'Georgia, "Noto Serif Oriya", "Noto Serif Devanagari", serif';

      const drawFitted = (
        text: string,
        x: number,
        y: number,
        maxWidth: number,
        basePx: number,
        weight: number | string,
        family: string
      ) => {
        let px = basePx;
        ctx.font = `${weight} ${px}px ${family}`;
        while (px > 14 && ctx.measureText(text).width > maxWidth) {
          px -= 1;
          ctx.font = `${weight} ${px}px ${family}`;
        }
        ctx.fillText(text, x, y, maxWidth);
      };

      const drawBox = (
        x: number,
        y: number,
        w: number,
        h: number,
        stroke = pal.cardStroke,
        fill = pal.cardFill
      ) => {
        ctx.save();
        ctx.fillStyle = fill;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 24);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };

      // Top Sacred Logo
      const logo = new Image();
      logo.crossOrigin = 'anonymous';
      await new Promise<void>((resolve) => {
        logo.onload = () => resolve();
        logo.onerror = () => resolve();
        logo.src = brandLogoUrl;
      });
      if (logo.complete && logo.naturalWidth > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(W / 2, 118, 48, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(logo, W / 2 - 48, 70, 96, 96);
        ctx.restore();
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(W / 2, 118, 50, 0, Math.PI * 2);
        ctx.stroke();
      }

      const safeW = W - 160;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      drawFitted(
        isViewingToday
          ? L('🙏 ସୁପ୍ରଭାତ • ଆଜିର ଶୁଭ ବୈଦିକ ପଞ୍ଚାଙ୍ଗ 🙏', '🙏 सुप्रभात • आज का शुभ वैदिक पंचांग 🙏', "🙏 SUPRABHAT • TODAY'S SACRED VEDIC PANCHANG 🙏")
          : L('🙏 ଶୁଭ ବୈଦିକ ପଞ୍ଚାଙ୍ଗ ଓ ଗୀତା ସୁବିଚାର 🙏', '🙏 शुभ वैदिक पंचांग व गीता सुविचार 🙏', '🙏 SACRED VEDIC PANCHANG & GITA WISDOM 🙏'),
        W / 2,
        210,
        safeW,
        26,
        800,
        fontSans
      );

      ctx.fillStyle = '#ffffff';
      drawFitted(tithiLabel, W / 2, 282, safeW, 48, 900, fontSerif);

      ctx.fillStyle = '#bae6fd';
      drawFitted(
        `${vaaraLabel} • ${nakshatraLabel} • ${formatNumber(dateLabel)}`,
        W / 2,
        332,
        safeW,
        23,
        700,
        fontSans
      );

      ctx.fillStyle = '#fcd34d';
      drawFitted(
        `📍 ${cityLabel}  |  ${regionalDateLine}`,
        W / 2,
        374,
        safeW,
        21,
        700,
        fontSans
      );

      // Middle Panchanga Timings Card
      drawBox(72, 408, W - 144, 240);
      ctx.textAlign = 'center';
      if (festivalLabel) {
        ctx.fillStyle = '#fde047';
        drawFitted(`✨ ${festivalLabel}`, W / 2, 460, safeW - 40, 27, 900, fontSerif);
      } else {
        ctx.fillStyle = '#fde047';
        drawFitted(
          isViewingToday
            ? L('ଆଜିର ଶୁଭ ଓ ସତର୍କତା ସମୟ', 'आज का शुभ व सावधानी समय', "TODAY'S AUSPICIOUS & CAUTION TIMINGS")
            : L('ଶୁଭ ଓ ସତର୍କତା ସମୟ', 'शुभ व सावधानी समय', 'AUSPICIOUS & CAUTION TIMINGS'),
          W / 2,
          460,
          safeW - 40,
          25,
          800,
          fontSans
        );
      }

      // 2x2 Timing Cells
      const cellW = (W - 216) / 2;
      const cellY1 = 486;
      const cellY2 = 566;
      drawBox(96, cellY1, cellW, 66, 'rgba(52,211,153,0.45)', 'rgba(6,44,32,0.75)');
      drawBox(120 + cellW, cellY1, cellW, 66, 'rgba(251,113,133,0.45)', 'rgba(69,10,25,0.72)');
      drawBox(96, cellY2, cellW, 66, 'rgba(251,191,36,0.35)', 'rgba(15,23,42,0.72)');
      drawBox(120 + cellW, cellY2, cellW, 66, 'rgba(129,140,248,0.35)', 'rgba(15,23,42,0.72)');

      ctx.fillStyle = '#6ee7b7';
      const resolvedShubhLabel =
        abhijitLabel ||
        (isAbhijitAuspicious ? L('ଅଭିଜିତ୍', 'अभिजित्', 'Abhijit') : L('ବିଜୟ ମୁହୂର୍ତ୍ତ', 'विजय मुहूर्त', 'Vijaya'));
      drawFitted(
        `✨ ${resolvedShubhLabel}: ${abhijitWindow}`,
        96 + cellW / 2,
        cellY1 + 42,
        cellW - 24,
        21,
        800,
        fontSans
      );
      ctx.fillStyle = '#fda4af';
      drawFitted(
        `⚠️ ${L('ରାହୁ କାଳ', 'राहु काल', 'Rahu Kaal')}: ${rahuKaalWindow}`,
        120 + cellW + cellW / 2,
        cellY1 + 42,
        cellW - 24,
        21,
        800,
        fontSans
      );
      ctx.fillStyle = '#fde68a';
      drawFitted(
        `🌅 ${L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise')}: ${sunrise}`,
        96 + cellW / 2,
        cellY2 + 42,
        cellW - 24,
        21,
        700,
        fontSans
      );
      ctx.fillStyle = '#c7d2fe';
      drawFitted(
        `🌇 ${L('ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्यास्त', 'Sunset')}: ${sunset}`,
        120 + cellW + cellW / 2,
        cellY2 + 42,
        cellW - 24,
        21,
        700,
        fontSans
      );

      // Bhagavad Gita Shloka Card
      drawBox(72, 676, W - 144, 372, pal.cardStroke, 'rgba(8, 12, 26, 0.78)');
      ctx.fillStyle = '#fcd34d';
      drawFitted(
        `📖 ${
          isViewingToday
            ? L('ଆଜିର ଭଗବଦ୍ ଗୀତା ଶ୍ଳୋକ', 'आज का भगवद् गीता श्लोक', "TODAY'S BHAGAVAD GITA SHLOKA")
            : L('ଭଗବଦ୍ ଗୀତା ଶ୍ଳୋକ', 'भगवद् गीता श्लोक', 'BHAGAVAD GITA SHLOKA')
        } • ${shlokaRef}`,
        W / 2,
        734,
        safeW - 30,
        24,
        800,
        fontSans
      );

      const verseLines = shlokaSanskrit.split('\n').filter(Boolean);
      ctx.fillStyle = '#fffbeb';
      drawFitted(verseLines[0] || shlokaSanskrit, W / 2, 804, safeW - 40, 30, 800, fontSerif);
      if (verseLines[1]) {
        drawFitted(verseLines[1], W / 2, 854, safeW - 40, 30, 800, fontSerif);
      }

      // Meaning wrapped cleanly up to 3 balanced lines so long translations stay crisp
      const cleanMeaning = shlokaMeaning.replace(/\s+/g, ' ').trim();
      const words = cleanMeaning.split(' ').filter(Boolean);
      const meaningLines: string[] = [];
      let curLine = '';
      for (const w of words) {
        const next = curLine ? `${curLine} ${w}` : w;
        if (next.length > 56 && meaningLines.length < 2) {
          meaningLines.push(curLine);
          curLine = w;
        } else {
          curLine = next;
        }
      }
      if (curLine) meaningLines.push(curLine);
      ctx.fillStyle = '#cbd5e1';
      meaningLines.forEach((ln, idx) => {
        const prefix = idx === 0 ? '“' : '';
        const suffix = idx === meaningLines.length - 1 ? '”' : '';
        drawFitted(`${prefix}${ln}${suffix}`, W / 2, 922 + idx * 38, safeW - 48, 22, 600, fontSans);
      });

      // Footer Branding + Offline QR Seal (Zero Odisha leak for non-Odisha states!)
      drawBox(72, 1080, W - 144, 200);
      const brandTitle = L('ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ', 'दिव्यज्योति वैदिक पंचांग', 'DivyaJyoti Vedic Panchang');
      const coW = 700;
      ctx.textAlign = 'left';
      ctx.fillStyle = pal.accent;
      drawFitted(brandTitle, 106, 1146, coW, 33, 900, fontSerif);
      ctx.fillStyle = '#e2e8f0';
      drawFitted(
        L(
          'ଦୈନିକ ପଞ୍ଚାଙ୍ଗ • ଜନ୍ମ କୁଣ୍ଡଳୀ • 3D ହସ୍ତରେଖା • ୧୦୮ ଜପ ମାଳା',
          'दैनिक पंचांग • जन्म कुंडली • 3D हस्तरेखा • १०८ जप माला',
          'Daily Panchang • Kundali • 3D Palm Scan • 108 Mala'
        ),
        106,
        1194,
        coW,
        22,
        700,
        fontSans
      );
      ctx.fillStyle = '#6ee7b7';
      drawFitted(
        L('ମାଗଣା ଆପ୍ ଡାଉନଲୋଡ୍ ପାଇଁ QR ସ୍କାନ୍ କରନ୍ତୁ ->', 'निःशुल्क ऐप डाउनलोड हेतु QR स्कैन करें ->', 'Scan QR on right for FREE App ->'),
        106,
        1238,
        coW,
        21,
        800,
        fontSans
      );

      const qr = generateQrMatrix(PLAY_STORE_URL);
      const qrN = qr.length || 1;
      const qrBoxSize = 148;
      const qx = W - 72 - qrBoxSize - 26;
      const qy = 1106;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(qx, qy, qrBoxSize, qrBoxSize, 14);
      ctx.fill();
      const pad = 10;
      const cell = (qrBoxSize - pad * 2) / qrN;
      ctx.fillStyle = '#0f172a';
      for (let r = 0; r < qrN; r++) {
        for (let c = 0; c < qrN; c++) {
          if (qr[r][c]) {
            ctx.fillRect(qx + pad + c * cell, qy + pad + r * cell, Math.ceil(cell), Math.ceil(cell));
          }
        }
      }

      if (!cancelled) {
        setDataUrl(canvas.toDataURL('image/png'));
      }
    };

    void renderPoster();
    return () => {
      cancelled = true;
    };
  }, [
    open,
    dayInfo,
    theme,
    language,
    isOdishaState,
    isViewingToday,
    cityLabel,
    dateLabel,
    regionalDateLine,
    tithiLabel,
    vaaraLabel,
    nakshatraLabel,
    sunrise,
    sunset,
    abhijitWindow,
    isAbhijitAuspicious,
    abhijitLabel,
    rahuKaalWindow,
    festivalLabel,
    shlokaSanskrit,
    shlokaMeaning,
    shlokaRef,
    formatNumber,
  ]);

  if (!open || typeof document === 'undefined') return null;

  if (dayInfo) {
    const studioTitle = SHUBH_SANDESH_NAME[language];
    return createPortal(
      <div
        role="dialog"
        aria-modal="true"
        aria-label={studioTitle}
        data-testid="viral-panchang-card-modal"
        className="dj-page fixed inset-0 z-[10035] flex flex-col bg-dj-bg text-dj-text print:hidden"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="relative mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col">
          <div data-testid="viral-studio-modal-header" className="shrink-0 flex items-center gap-1 border-b border-dj-line px-2 py-1.5">
            <button
              ref={closeBtnRef}
              type="button"
              data-testid="viral-studio-modal-close-btn"
              onClick={() => {
                if (!studioStepBack()) onClose();
              }}
              aria-label={L('ପଛକୁ ଯାଆନ୍ତୁ', 'वापस जाएँ', 'Go back')}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-dj-surface-2 cursor-pointer active:scale-95"
            >
              <ArrowLeft className="h-6 w-6" aria-hidden="true" />
            </button>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-lg font-semibold leading-tight">{studioTitle}</h3>
              <div className="truncate text-xs text-dj-muted">
                {L('ଫଟୋ ଓ ଭିଡିଓ ତିଆରି କରି ପଠାନ୍ତୁ', 'फ़ोटो और वीडियो बनाकर भेजें', 'Make a photo or video and send it')}
              </div>
            </div>
          </div>

          <div data-testid="viral-studio-modal-body" className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-4 pt-3">
            <StatusStudio
              selectedDayInfo={dayInfo}
              cityLabel={cityLabel}
              stateLabel={stateName || ''}
              stateEn={stateEn || (isOdishaState ? 'Odisha' : 'All India')}
              editionId={editionId || dayInfo.edition?.id || (isOdishaState ? 'srimandir' : 'drik_all_india')}
              lat={lat ?? 20.5937}
              lon={lon ?? 78.9629}
              initialOccasion="panchang"
              gitaOverride={
                shlokaSanskrit
                  ? { sanskrit: shlokaSanskrit, meaning: shlokaMeaning, reference: shlokaRef }
                  : undefined
              }
              formattedDateLabel={dateLabel}
              host="sheet"
              initialLayout={initialLayout}
            />
          </div>
        </div>
      </div>,
      document.body
    );
  }

  const handleDownload = async () => {
    if (!dataUrl || busy) return;
    setBusy(true);
    try {
      await savePosterImage(dataUrl, `DivyaJyoti_Panchang_${dateLabel}.png`);
      setStatusMsg(
        L(
          '✓ HD ପଞ୍ଚାଙ୍ଗ ପୋଷ୍ଟର ସେଭ୍ ହେଲା!',
          '✓ HD पंचांग पोस्टर सेव हो गया!',
          '✓ HD Panchang Poster Saved!'
        )
      );
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    if (!dataUrl || busy) return;
    setBusy(true);
    try {
      const shareText = L(
        `🙏 ଶୁଭ ବୈଦିକ ପଞ୍ଚାଙ୍ଗ (${tithiLabel}, ${vaaraLabel}) ଓ ଗୀତା ଶ୍ଳୋକ — ମାଗଣା ଆପ୍: ${PLAY_STORE_URL}`,
        `🙏 शुभ वैदिक पंचांग (${tithiLabel}, ${vaaraLabel}) व गीता श्लोक — निःशुल्क ऐप: ${PLAY_STORE_URL}`,
        `🙏 Sacred Vedic Panchang (${tithiLabel}, ${vaaraLabel}) & Gita Shloka — Free App: ${PLAY_STORE_URL}`
      );
      const mode = await sharePosterImage({
        dataUrl,
        fileName: `DivyaJyoti_Panchang_${dateLabel}.png`,
        title: L('ଶୁଭ ବୈଦିକ ପଞ୍ଚାଙ୍ଗ', 'शुभ वैदिक पंचांग', 'Sacred Vedic Panchang'),
        caption: shareText,
      });
      setStatusMsg(
        mode === 'downloaded'
          ? L(
              '✓ ପୋଷ୍ଟର ଡାଉନଲୋଡ୍ ହେଲା! WhatsApp ରେ ଫଟୋ ଆଟାଚ୍ କରି ପଠାନ୍ତୁ।',
              '✓ पोस्टर डाउनलोड हुआ! WhatsApp में इमेज अटैच कर भेजें।',
              '✓ Poster saved! Attach the PNG in WhatsApp chat or Status.'
            )
          : L(
              '✓ ଶେୟାର ଶୀଟ୍ ଖୋଲାଗଲା!',
              '✓ शेयर विकल्प खुल गया!',
              '✓ Share sheet opened!'
            )
      );
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={L('ବୈଦିକ ପଞ୍ଚାଙ୍ଗ ପୋଷ୍ଟର ଷ୍ଟୁଡିଓ', 'वैदिक पंचांग पोस्टर स्टूडियो', 'Vedic Panchang Poster Studio')}
      data-testid="viral-panchang-card-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-4"
    >
      <div className="relative w-full max-w-lg rounded-3xl border border-amber-400/45 bg-[#090e22] shadow-2xl max-h-[92vh] flex flex-col overflow-hidden">
        <div
          data-testid="viral-studio-modal-header"
          className="shrink-0 flex items-center justify-between gap-2 border-b border-white/10 bg-[#090e22] px-4 py-3 sm:px-5"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="h-5 w-5 text-amber-300 shrink-0" />
            <h3 className="font-serif text-base sm:text-lg font-black text-amber-100 truncate">
              {L('ବୈଦିକ ପଞ୍ଚାଙ୍ଗ ପୋଷ୍ଟର ଷ୍ଟୁଡିଓ', 'वैदिक पंचांग पोस्टर स्टूडियो', 'Vedic Panchang Poster Studio')}
            </h3>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            data-testid="viral-studio-modal-close-btn"
            onClick={onClose}
            aria-label={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
            className="rounded-xl border border-white/15 bg-white/5 hover:bg-white/15 p-1.5 text-slate-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div
          data-testid="viral-studio-modal-body"
          className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-4 sm:p-5 space-y-4"
        >

        {/* 3 Theme Selector Buttons */}
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(CARD_THEMES) as ViralPanchangTheme[]).map((k) => {
            const tInfo = CARD_THEMES[k];
            const active = theme === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setTheme(k)}
                className={`rounded-xl border px-2.5 py-2 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  active
                    ? 'border-amber-300 bg-amber-500/20 text-amber-100'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25'
                }`}
              >
                <span className={`h-3 w-3 rounded-full bg-gradient-to-br ${tInfo.swatch}`} />
                <span className="truncate">{tInfo.label[language]}</span>
              </button>
            );
          })}
        </div>

        {/* Live 1080x1350 Poster Preview */}
        <div className="rounded-2xl border border-amber-400/30 bg-black/50 p-2 flex items-center justify-center">
          {dataUrl ? (
            <img
              src={dataUrl}
              alt={L('ଦୈନିକ ପଞ୍ଚାଙ୍ଗ ପୋଷ୍ଟର', 'दैनिक पंचांग पोस्टर', 'Daily Panchang poster')}
              className="max-h-[420px] w-auto rounded-xl shadow-lg"
            />
          ) : (
            <div className="h-[360px] flex items-center justify-center text-xs text-amber-200">
              {L('ପୋଷ୍ଟର ପ୍ରସ୍ତୁତ ହେଉଛି...', 'पोस्टर तैयार हो रहा है...', 'Rendering Sacred Poster...')}
            </div>
          )}
        </div>

        {statusMsg && (
          <div className="rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-3 py-2 text-center text-xs font-bold text-emerald-200">
            {statusMsg}
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={!dataUrl || busy}
            onClick={handleShare}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-4 py-2.5 text-xs font-black text-slate-950 shadow-lg hover:brightness-105 cursor-pointer disabled:opacity-50"
          >
            <MessageCircle className="h-4 w-4" />
            <span>{L('WhatsApp ରେ ଶେୟାର କରନ୍ତୁ', 'WhatsApp पर शेयर करें', 'Share on WhatsApp')}</span>
          </button>

          <button
            type="button"
            disabled={!dataUrl || busy}
            onClick={handleDownload}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 px-4 py-2.5 text-xs font-black text-amber-200 cursor-pointer disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span>{L('HD ଫଟୋ ସେଭ୍ କରନ୍ତୁ', 'HD इमेज सेव करें', 'Save HD Poster')}</span>
          </button>
        </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ViralPanchangCardModal;
