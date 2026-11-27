import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import { DayPanchangaSummary, DayWindows, LiveAstroChronometry } from '../../core/todo/todoPlanner';
import { generateQrMatrix } from '../../core/qr/offlineQrGenerator';
import { brandLogoUrl } from '../common/DivyaJyotiBrandLogo';
import { Download, MessageCircle, Sparkles, X } from 'lucide-react';

export type ViralMuhurtaTheme = 'surya_saffron' | 'sindoor_royal' | 'neelam_gold';

interface Props {
  open: boolean;
  onClose: () => void;
  windows: DayWindows;
  panchanga: DayPanchangaSummary;
  chronometry: LiveAstroChronometry;
  dateLabel: string;
}

const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=in.kaliapanjika.pro';

const CARD_THEMES: Record<
  ViralMuhurtaTheme,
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
  surya_saffron: {
    bgTop: '#361304',
    bgMid: '#6b2407',
    bgBot: '#1e0902',
    borderOuter: '#fde047',
    borderInner: '#fb923c',
    accent: '#fde047',
    cardFill: 'rgba(67, 20, 7, 0.88)',
    cardStroke: 'rgba(251, 191, 36, 0.48)',
    swatch: 'from-amber-800 via-orange-600 to-yellow-300',
    label: { or: 'ସୂର୍ଯ୍ୟ କେଶରୀ', hi: 'सूर्य केसरिया', en: 'Surya Saffron' },
  },
  sindoor_royal: {
    bgTop: '#2b050d',
    bgMid: '#560b1c',
    bgBot: '#190308',
    borderOuter: '#fcd34d',
    borderInner: '#f43f5e',
    accent: '#fde047',
    cardFill: 'rgba(60, 8, 20, 0.88)',
    cardStroke: 'rgba(252, 211, 77, 0.45)',
    swatch: 'from-rose-950 via-red-700 to-amber-300',
    label: { or: 'ସିନ୍ଦୂର ସ୍ୱର୍ଣ୍ଣ', hi: 'सिंदूर स्वर्ण', en: 'Sindoor Gold' },
  },
  neelam_gold: {
    bgTop: '#060b26',
    bgMid: '#121d4d',
    bgBot: '#040717',
    borderOuter: '#fde047',
    borderInner: '#38bdf8',
    accent: '#fde047',
    cardFill: 'rgba(15, 23, 58, 0.88)',
    cardStroke: 'rgba(56, 189, 248, 0.45)',
    swatch: 'from-indigo-950 via-blue-800 to-amber-300',
    label: { or: 'ରାଜକୀୟ ନୀଳମ', hi: 'राजसी नीलम', en: 'Royal Neelam' },
  },
};

export const ViralMuhurtaCardModal: React.FC<Props> = ({
  open,
  onClose,
  windows,
  panchanga,
  chronometry,
  dateLabel,
}) => {
  const { language, formatTime, formatNumber } = useI18n();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [theme, setTheme] = useState<ViralMuhurtaTheme>('surya_saffron');
  const [dataUrl, setDataUrl] = useState<string>('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    let cancelled = false;

    const renderCard = async () => {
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

      // Decorative double royal frame
      ctx.strokeStyle = pal.borderOuter;
      ctx.lineWidth = 6;
      ctx.strokeRect(28, 28, W - 56, H - 56);
      ctx.strokeStyle = pal.borderInner;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(42, 42, W - 84, H - 84);

      const fontSans = 'system-ui, "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif';
      const fontSerif = 'Georgia, "Noto Serif Oriya", "Noto Serif Devanagari", serif';

      // Auto-fit single-line text cleanly within box safe width so long localized strings never clip
      const drawFittedText = (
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

      // Load official logo if available
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>(resolve => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
        img.src = brandLogoUrl;
      });

      if (img.complete && img.naturalWidth > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(W / 2, 132, 54, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(img, W / 2 - 54, 78, 108, 108);
        ctx.restore();

        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(W / 2, 132, 56, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Header invocation & title
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      drawFittedText(
        L('॥ ଶୁଭ ସୁପ୍ରଭାତ • ଆଜିର ଶୁଭ ସମୟ ଓ ପଞ୍ଚାଙ୍ଗ ॥', '॥ शुभ सुप्रभात • आज का शुभ मुहूर्त व पंचांग ॥', '|| AUSPICIOUS DAILY MUHURTA & PANCHANG ||'),
        W / 2,
        228,
        W - 140,
        24,
        700,
        fontSans
      );

      const cityTxt = windows.locationName[language] || windows.locationName.en;
      ctx.fillStyle = '#ffffff';
      drawFittedText(`${formatNumber(dateLabel)} • ${cityTxt}`, W / 2, 286, W - 140, 44, 900, fontSerif);

      // Panchanga pill row (Tithi • Nakshatra • Yoga)
      const drawBox = (x: number, y: number, w: number, h: number, stroke = pal.cardStroke, fill = pal.cardFill) => {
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

      const innerSafeW = W - 188;

      drawBox(72, 322, W - 144, 152);
      ctx.fillStyle = pal.accent;
      drawFittedText(
        `${L('ତିଥି:', 'तिथि:', 'Tithi:')} ${panchanga.tithiLabel[language]}   •   ${L('ନକ୍ଷତ୍ର:', 'नक्षत्र:', 'Nakshatra:')} ${panchanga.nakshatraLabel[language]}`,
        W / 2,
        378,
        innerSafeW,
        25,
        800,
        fontSans
      );
      ctx.fillStyle = '#e2e8f0';
      drawFittedText(
        `☀️ ${L('ସୂର୍ଯ୍ୟୋଦୟ:', 'सूर्योदय:', 'Sunrise:')} ${formatTime(windows.sunrise)}   •   🌇 ${L('ସୂର୍ଯ୍ୟାସ୍ତ:', 'सूर्यास्त:', 'Sunset:')} ${formatTime(windows.sunset)}   •   ${L('ଯୋଗ:', 'योग:', 'Yoga:')} ${panchanga.yogaLabel[language]}`,
        W / 2,
        432,
        innerSafeW,
        24,
        700,
        fontSans
      );

      // Auspicious Golden Slots Box
      drawBox(72, 500, W - 144, 290, 'rgba(52, 211, 153, 0.65)', 'rgba(6, 55, 42, 0.72)');
      ctx.fillStyle = '#6ee7b7';
      drawFittedText(
        L('✨ ଆଜିର ସର୍ବଶ୍ରେଷ୍ଠ ଶୁଭ ମୁହୂର୍ତ୍ତ ଓ ଚୌଘଡ଼ିଆ', '✨ आज के सर्वश्रेष्ठ शुभ मुहूर्त व चौघड़िया', '✨ TODAY’S GOLDEN AUSPICIOUS WINDOWS'),
        W / 2,
        548,
        innerSafeW,
        30,
        900,
        fontSans
      );

      const shubhaList = chronometry.dayChoghadiya
        .filter(c => c.kind === 'auspicious')
        .slice(0, 4)
        .map(c => `${c.name[language]} (${formatTime(c.startTime)}–${formatTime(c.endTime)})`);
      const chogRow1 = shubhaList.slice(0, 2).join('   •   ');
      const chogRow2 = shubhaList.slice(2, 4).join('   •   ');

      ctx.fillStyle = '#ffffff';
      drawFittedText(
        `${L('ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ:', 'अभिजित मुहूर्त:', 'Abhijit Muhurta:')} ${
          windows.abhijit.isAuspicious
            ? `${formatTime(windows.abhijit.start)} – ${formatTime(windows.abhijit.end)}`
            : L('ବୁଧବାର ବର୍ଜିତ', 'बुधवार वर्जित', 'Avoided Today')
        }   |   ${L('ବିଜୟ:', 'विजय:', 'Vijaya:')} ${formatTime(windows.vijaya.start)} – ${formatTime(windows.vijaya.end)}`,
        W / 2,
        604,
        innerSafeW,
        25,
        800,
        fontSans
      );

      ctx.fillStyle = '#fde68a';
      drawFittedText(
        `${L('ବ୍ରହ୍ମ ମୁହୂର୍ତ୍ତ:', 'ब्रह्म मुहूर्त:', 'Brahma Muhurta:')} ${formatTime(windows.brahma.start)} – ${formatTime(windows.brahma.end)}`,
        W / 2,
        654,
        innerSafeW,
        23,
        700,
        fontSans
      );

      if (chogRow1) {
        ctx.fillStyle = '#a7f3d0';
        drawFittedText(chogRow1, W / 2, 710, innerSafeW, 22, 700, fontSans);
      }
      if (chogRow2) {
        ctx.fillStyle = '#a7f3d0';
        drawFittedText(chogRow2, W / 2, 752, innerSafeW, 22, 700, fontSans);
      }

      // Rahu Kaal + Dishashool Caution Box
      drawBox(72, 816, W - 144, 240, 'rgba(251, 113, 133, 0.65)', 'rgba(76, 12, 28, 0.72)');
      ctx.fillStyle = '#fda4af';
      drawFittedText(
        L('⚠️ ଆଜିର ରାହୁ କାଳ ଓ ଦିଶାଶୂଳ ସତର୍କତା', '⚠️ आज का राहु काल एवं दिशाशूल सावधानी', '⚠️ RAHU KAAL & TRAVEL DISHASHOOL'),
        W / 2,
        866,
        innerSafeW,
        28,
        900,
        fontSans
      );

      ctx.fillStyle = '#ffffff';
      drawFittedText(
        `${L('ରାହୁ କାଳ:', 'राहु काल:', 'Rahu Kaal:')} ${formatTime(windows.rahu.start)} – ${formatTime(windows.rahu.end)}   •   ${L('ଯମଗଣ୍ଡ:', 'यमगण्ड:', 'Yamaganda:')} ${formatTime(windows.yamaganda.start)} – ${formatTime(windows.yamaganda.end)}`,
        W / 2,
        924,
        innerSafeW,
        25,
        800,
        fontSans
      );

      ctx.fillStyle = '#fde68a';
      drawFittedText(
        `🧭 ${L('ଦିଶାଶୂଳ:', 'दिशाशूल:', 'Dishashool:')} ${chronometry.dishashool.avoidDirection[language]} (${chronometry.dishashool.safeDirections[language]})`,
        W / 2,
        978,
        innerSafeW,
        23,
        800,
        fontSans
      );

      ctx.fillStyle = '#fecdd3';
      drawFittedText(
        `✦ ${chronometry.dishashool.remedy[language]}`,
        W / 2,
        1024,
        innerSafeW,
        20,
        600,
        fontSans
      );

      // Bottom Co-Brand + Scannable Play Store QR Bar
      drawBox(72, 1086, W - 144, 196);
      const coBrandMaxW = 700;
      ctx.textAlign = 'left';
      ctx.fillStyle = pal.accent;
      drawFittedText(
        L('ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ ଓ କୁଣ୍ଡଳୀ', 'दिव्यज्योति वैदिक पंचांग व कुण्डली', 'DivyaJyoti Vedic Panchang & Kundali'),
        106,
        1152,
        coBrandMaxW,
        32,
        900,
        fontSerif
      );
      ctx.fillStyle = '#e2e8f0';
      drawFittedText(
        L('୩୬ ରାଜ୍ୟ • ଦୈନିକ ଚୌଘଡ଼ିଆ • କୁଣ୍ଡଳୀ • ଯୋଟକ ମେଳକ (୧୯୦୦–୨୧୫୦)', '३६ राज्य • दैनिक चौघड़िया • कुण्डली • मिलान (१९००–२१५०)', '36 States • Live Choghadiya • Kundali • Milan (1900–2150)'),
        106,
        1196,
        coBrandMaxW,
        22,
        700,
        fontSans
      );
      ctx.fillStyle = '#6ee7b7';
      drawFittedText(
        L('📲 ମାଗଣା ଆପ୍ ପାଇଁ ଡାହାଣ QR ସ୍କାନ୍ କରନ୍ତୁ →', '📲 निःशुल्क ऐप हेतु दाईं ओर QR स्कैन करें →', '📲 Scan QR on right to get the FREE App →'),
        106,
        1240,
        coBrandMaxW,
        21,
        800,
        fontSans
      );

      // Crisp QR Matrix
      const qr = generateQrMatrix(PLAY_STORE_URL);
      const qrN = qr.length || 1;
      const qrBoxSize = 148;
      const qx = W - 72 - qrBoxSize - 26;
      const qy = 1110;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(qx, qy, qrBoxSize, qrBoxSize, 14);
      ctx.fill();
      const pad = 10;
      const cell = (qrBoxSize - pad * 2) / qrN;
      ctx.fillStyle = '#090d16';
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

    void renderCard();
    return () => {
      cancelled = true;
    };
  }, [open, theme, language, windows, panchanga, chronometry, dateLabel, formatTime, formatNumber]);

  if (!open || typeof document === 'undefined') return null;

  const downloadPng = () => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `DivyaJyoti-Shubha-Samay-${panchanga.dateKey}.png`;
    a.click();
  };

  const shareWhatsApp = async () => {
    if (!dataUrl || busy) return;
    setBusy(true);
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `DivyaJyoti-Shubha-Samay-${panchanga.dateKey}.png`, {
        type: 'image/png',
      });
      const caption = L(
        `🌅 ଆଜିର ଶୁଭ ସମୟ, ଚୌଘଡ଼ିଆ ଓ ଦିଶାଶୂଳ (${panchanga.tithiLabel.or}) — ଦିବ୍ୟଜ୍ୟୋତି ଆପ୍: ${PLAY_STORE_URL}`,
        `🌅 आज का शुभ मुहूर्त, चौघड़िया व दिशाशूल (${panchanga.tithiLabel.hi}) — दिव्यज्योति ऐप: ${PLAY_STORE_URL}`,
        `🌅 Today's Auspicious Muhurta, Choghadiya & Dishashool (${panchanga.tithiLabel.en}) — DivyaJyoti App: ${PLAY_STORE_URL}`
      );
      const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
      if (typeof navigator.share === 'function' && nav.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'DivyaJyoti Shubha Muhurta', text: caption });
        return;
      }
      downloadPng();
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(caption)}`, '_blank', 'noopener,noreferrer');
    } catch {
      downloadPng();
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[10020] flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="w-full max-w-lg rounded-3xl border border-amber-400/40 bg-gradient-to-b from-[#121830] via-[#090d1f] to-[#050814] p-4 sm:p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <h3 className="text-sm sm:text-base font-black text-amber-100 truncate">
              {L(
                'WhatsApp ଆଜିର ଶୁଭ ସମୟ ଓ ଦିଶାଶୂଳ କାର୍ଡ',
                'WhatsApp आज का शुभ समय व दिशाशूल कार्ड',
                'WhatsApp Daily Shubha Muhurta Status Card'
              )}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/5 hover:bg-rose-500/20 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-center gap-2">
          {(Object.keys(CARD_THEMES) as ViralMuhurtaTheme[]).map(k => {
            const item = CARD_THEMES[k];
            return (
              <button
                key={k}
                type="button"
                onClick={() => setTheme(k)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer transition ${
                  theme === k
                    ? 'border-amber-300 bg-amber-400/20 text-amber-100'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                <span className={`w-3 h-3 rounded-full bg-gradient-to-br ${item.swatch}`} />
                <span>{item.label[language]}</span>
              </button>
            );
          })}
        </div>

        <div className="flex justify-center">
          {dataUrl ? (
            <img
              src={dataUrl}
              alt="Daily Shubha Muhurta Card"
              className="max-h-[54vh] w-auto rounded-2xl border border-amber-400/35 shadow-xl"
            />
          ) : (
            <div className="h-72 w-56 rounded-2xl bg-slate-900/80 animate-pulse" />
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => void shareWhatsApp()}
            disabled={!dataUrl || busy}
            className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-lg cursor-pointer hover:brightness-110"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{L('WhatsApp ସେୟାର', 'WhatsApp शेयर करें', 'Share on WhatsApp')}</span>
          </button>
          <button
            type="button"
            onClick={downloadPng}
            disabled={!dataUrl}
            className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-lg cursor-pointer hover:brightness-110"
          >
            <Download className="w-4 h-4" />
            <span>{L('HD PNG ଡାଉନଲୋଡ୍', 'HD PNG डाउनलोड', 'Download HD PNG')}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
