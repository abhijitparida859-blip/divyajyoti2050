// Today's good and bad times as a picture to send. Every time comes from the day's own windows.
import React, { useEffect, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { DayPanchangaSummary, DayWindows, LiveAstroChronometry } from '../../core/todo/todoPlanner';
import { generateQrMatrix } from '../../core/qr/offlineQrGenerator';
import { brandLogoUrl } from '../common/DivyaJyotiBrandLogo';
import { Download, Share2 } from 'lucide-react';
import { APP_PLAY_STORE_URL } from '../../core/appLinks';
import { savePosterImage, sharePosterImage } from '../../core/share/mobilePosterShare';
import { goodPart } from '../../core/todo/dayRing';
import { formatMinutesTo12hTime, timeStrToMinutes } from '../../core/todo/todoPlanner';
import { BottomSheet } from '../ui/BottomSheet';
import { plannerSkin, usePlannerLook } from './plannerSkin';

export type ViralMuhurtaTheme = 'surya_saffron' | 'sindoor_royal' | 'neelam_gold';

interface Props {
  open: boolean;
  onClose: () => void;
  windows: DayWindows;
  panchanga: DayPanchangaSummary;
  chronometry: LiveAstroChronometry;
  dateLabel: string;
}

const PLAY_STORE_URL = APP_PLAY_STORE_URL;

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
  const skin = plannerSkin(usePlannerLook());
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [theme, setTheme] = useState<ViralMuhurtaTheme>('neelam_gold');
  const [dataUrl, setDataUrl] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => setSaved(false), [theme, language, open]);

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
        L('॥ ଆଜିର ଶୁଭ ସମୟ ॥', '॥ आज का शुभ समय ॥', '|| Good times of the day ||'),
        W / 2,
        228,
        W - 140,
        30,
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
        `${L('ସୂର୍ଯ୍ୟୋଦୟ:', 'सूर्योदय:', 'Sunrise:')} ${formatTime(windows.sunrise)}   •   ${L('ସୂର୍ଯ୍ୟାସ୍ତ:', 'सूर्यास्त:', 'Sunset:')} ${formatTime(windows.sunset)}   •   ${L('ଯୋଗ:', 'योग:', 'Yoga:')} ${panchanga.yogaLabel[language]}`,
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
        L('ଶୁଭ ମୁହୂର୍ତ୍ତ ଓ ଚୌଘଡ଼ିଆ', 'शुभ मुहूर्त और चौघड़िया', 'Good muhurtas and Choghadiya'),
        W / 2,
        548,
        innerSafeW,
        30,
        900,
        fontSans
      );

      // A good time that Rahu Kaal or Yamagandam covers is left out or cut to its free part
      const cells: Array<{ name: string; from: number; to: number }> = [];
      const addGood = (name: string, from: number, to: number) => {
        const free = goodPart(windows, from, to);
        if (free) cells.push({ name, ...free });
      };
      const span = (w: { start: string; end: string }): [number, number] => [timeStrToMinutes(w.start), timeStrToMinutes(w.end)];
      addGood(L('ବ୍ରହ୍ମ ମୁହୂର୍ତ୍ତ', 'ब्रह्म मुहूर्त', 'Brahma Muhurta'), ...span(windows.brahma));
      if (windows.abhijit.isAuspicious) addGood(L('ଅଭିଜିତ୍', 'अभिजित', 'Abhijit'), ...span(windows.abhijit));
      addGood(L('ବିଜୟ', 'विजय', 'Vijaya'), ...span(windows.vijaya));
      addGood(L('ଗୋଧୂଳି', 'गोधूलि', 'Godhuli'), ...span(windows.godhuli));
      for (const c of chronometry.dayChoghadiya) {
        if (c.kind === 'auspicious' && cells.length < 8) addGood(`${c.name[language]} ${L('ଚୌଘଡ଼ିଆ', 'चौघड़िया', 'Choghadiya')}`, c.startMin, c.endMin);
      }
      const colW = (W - 144) / 2;
      cells.forEach((c, i) => {
        const x = 72 + colW * (i % 2) + colW / 2;
        const y = 602 + Math.floor(i / 2) * 50;
        ctx.fillStyle = i < 4 ? '#ffffff' : '#bff5dc';
        const at = (m: number) => formatTime(formatMinutesTo12hTime(m));
        drawFittedText(`${c.name}: ${at(c.from)} – ${at(c.to)}`, x, y, colW - 40, 25, 700, fontSans);
      });

      // Rahu Kaal + Dishashool Caution Box
      drawBox(72, 816, W - 144, 240, 'rgba(251, 113, 133, 0.65)', 'rgba(76, 12, 28, 0.72)');
      ctx.fillStyle = '#fda4af';
      drawFittedText(
        L('ରାହୁ କାଳ ଓ ଦିଶାଶୂଳ', 'राहु काल और दिशाशूल', 'Rahu Kaal and Dishashool'),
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
        `${L('ଦିଶାଶୂଳ:', 'दिशाशूल:', 'Dishashool:')} ${chronometry.dishashool.avoidDirection[language]} (${L('ଏହି ଦିଗକୁ ଯାତ୍ରା ଟାଳନ୍ତି', 'इस ओर यात्रा टालते हैं', 'travel this way is put off')})`,
        W / 2,
        978,
        innerSafeW,
        23,
        800,
        fontSans
      );

      ctx.fillStyle = '#fecdd3';
      drawFittedText(
        `✦ ${L('ଯିବାକୁ ପଡ଼ିଲେ', 'जाना ज़रूरी हो तो', 'If you must go')}: ${chronometry.dishashool.remedy[language]}`,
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
        L('ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ', 'दिव्यज्योति वैदिक पंचांग', 'DivyaJyoti Vedic Panchang'),
        106,
        1152,
        coBrandMaxW,
        32,
        900,
        fontSerif
      );
      ctx.fillStyle = '#e2e8f0';
      drawFittedText(
        L('ପାଞ୍ଜି • ଚୌଘଡ଼ିଆ • କୁଣ୍ଡଳୀ • ମେଳକ', 'पंचांग • चौघड़िया • कुण्डली • मिलान', 'Panchang • Choghadiya • Kundali • Milan'),
        106,
        1196,
        coBrandMaxW,
        22,
        700,
        fontSans
      );
      ctx.fillStyle = '#6ee7b7';
      drawFittedText(
        L('ଆପ୍ ପାଇଁ QR ସ୍କାନ୍ କରନ୍ତୁ', 'ऐप के लिए QR स्कैन करें', 'Scan the QR for the app'),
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
    // the words and digits follow the language
  }, [open, theme, language, windows, panchanga, chronometry, dateLabel]);

  if (!open || typeof document === 'undefined') return null;

  const fileName = `DivyaJyoti-Shubha-Samay-${panchanga.dateKey}.png`;
  const share = async () => {
    if (!dataUrl || busy) return;
    setBusy(true);
    try {
      await sharePosterImage({
        dataUrl,
        fileName,
        title: L('ଆଜିର ଶୁଭ ସମୟ', 'आज का शुभ समय', 'Good times of the day'),
        caption: `${L('ଆଜିର ଶୁଭ ସମୟ', 'आज का शुभ समय', 'Good times of the day')}, ${formatNumber(dateLabel)}, ${windows.locationName[language]}. ${panchanga.tithiLabel[language]}. ${L('ଦିବ୍ୟଜ୍ୟୋତି', 'दिव्यज्योति', 'DivyaJyoti')}: ${PLAY_STORE_URL}`,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={L('ଆଜିର ଶୁଭ ସମୟ ପଠାନ୍ତୁ', 'आज का शुभ समय भेजें', 'Send today’s good times')}
      closeLabel={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
      testId="planner-share-card"
      backKey="djPlannerShare"
      skin={skin}
      footer={
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" data-testid="planner-share-send" onClick={() => void share()} disabled={!dataUrl || busy} className="dj-pl-gold flex min-h-[3rem] cursor-pointer items-center justify-center gap-2 rounded-2xl text-[0.9375rem] font-bold">
            <Share2 className="h-5 w-5" aria-hidden="true" />
            {L('ପଠାନ୍ତୁ', 'भेजें', 'Send')}
          </button>
          <button type="button" data-testid="planner-share-save" onClick={() => void savePosterImage(dataUrl, fileName).then(() => setSaved(true))} disabled={!dataUrl} className="dj-pl-card flex min-h-[3rem] cursor-pointer items-center justify-center gap-2 text-[0.9375rem] font-semibold text-dj-text">
            <Download className="h-5 w-5" aria-hidden="true" />
            {saved ? L('ସେଭ୍ ହେଲା', 'सेव हो गया', 'Saved') : L('ଫୋନ୍‌ରେ ରଖନ୍ତୁ', 'फ़ोन में रखें', 'Save on phone')}
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap justify-center gap-1.5">
          {(Object.keys(CARD_THEMES) as ViralMuhurtaTheme[]).map(k => (
            <button key={k} type="button" aria-pressed={theme === k} onClick={() => setTheme(k)} className="dj-pl-chip flex items-center gap-1.5">
              <span aria-hidden="true" className={`h-3.5 w-3.5 rounded-full bg-gradient-to-br ${CARD_THEMES[k].swatch}`} />
              {CARD_THEMES[k].label[language]}
            </button>
          ))}
        </div>
        <div className="flex justify-center">
          {dataUrl ? (
            <img
              src={dataUrl}
              alt={L('ଆଜିର ଶୁଭ ସମୟର କାର୍ଡ', 'आज के शुभ समय का कार्ड', 'Card with the good times of today')}
              className="max-h-[54vh] w-auto rounded-2xl border border-dj-line shadow-xl"
            />
          ) : (
            <div className="h-72 w-56 rounded-2xl bg-dj-surface animate-pulse" />
          )}
        </div>

      </div>
    </BottomSheet>
  );
};
