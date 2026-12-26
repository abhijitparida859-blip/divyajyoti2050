import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import { toOdiaScript } from '../../localization/odiaTranslit';
import { generateQrMatrix } from '../../core/qr/offlineQrGenerator';
import { brandLogoUrl } from '../common/DivyaJyotiBrandLogo';
import { Download, MessageCircle, Sparkles, X } from 'lucide-react';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { savePosterImage, sharePosterImage } from '../../core/share/mobilePosterShare';
import { MANTRA_LIBRARY } from '../../core/japa/mantra_library';
import { dayLabel } from '../../core/ui/dayLabel';
import { APP_PLAY_STORE_URL } from '../../core/appLinks';

export type ViralJapaTheme = 'rudra_vibhuti' | 'swarna_saffron' | 'vaishnava_tulasi';

interface Props {
  open: boolean;
  onClose: () => void;
  mantraName: string;
  mantraTextOriginal: string;
  devataName: string;
  /** Today's true count of this mantra (the big number on the card). */
  sessionTarget: number;
  todayChants: number;
  totalLifetimeChants: number;
  streakDays: number;
  cityLabel: string;
  tithiLabel: string;
  nakshatraLabel: string;
  dateLabel: string;
}

const PLAY_STORE_URL = APP_PLAY_STORE_URL;

const CARD_THEMES: Record<
  ViralJapaTheme,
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
  rudra_vibhuti: {
    bgTop: '#160904',
    bgMid: '#431a08',
    bgBot: '#0f0603',
    borderOuter: '#fde047',
    borderInner: '#f59e0b',
    accent: '#fde047',
    cardFill: 'rgba(42, 16, 6, 0.88)',
    cardStroke: 'rgba(251, 191, 36, 0.45)',
    swatch: 'from-amber-950 via-amber-700 to-yellow-300',
    label: { or: 'ରୁଦ୍ରାକ୍ଷ ସ୍ୱର୍ଣ୍ଣ', hi: 'रुद्राक्ष स्वर्ण', en: 'Rudra Gold' },
  },
  swarna_saffron: {
    bgTop: '#331104',
    bgMid: '#682107',
    bgBot: '#1c0702',
    borderOuter: '#fed7aa',
    borderInner: '#fb923c',
    accent: '#fde047',
    cardFill: 'rgba(68, 21, 7, 0.88)',
    cardStroke: 'rgba(251, 146, 60, 0.5)',
    swatch: 'from-orange-950 via-orange-600 to-amber-300',
    label: { or: 'କେଶରୀ ଶକ୍ତି', hi: 'केसरिया शक्ति', en: 'Surya Saffron' },
  },
  vaishnava_tulasi: {
    bgTop: '#081c11',
    bgMid: '#123924',
    bgBot: '#05110b',
    borderOuter: '#bef264',
    borderInner: '#34d399',
    accent: '#fde68a',
    cardFill: 'rgba(9, 43, 27, 0.88)',
    cardStroke: 'rgba(132, 204, 22, 0.48)',
    swatch: 'from-emerald-950 via-emerald-700 to-lime-300',
    label: { or: 'ତୁଳସୀ ବୃନ୍ଦାବନ', hi: 'तुलसी वृंदावन', en: 'Tulasi Vrindavan' },
  },
};

export const ViralJapaCardModal: React.FC<Props> = ({
  open,
  onClose,
  mantraName,
  mantraTextOriginal,
  devataName,
  sessionTarget,
  todayChants,
  totalLifetimeChants,
  streakDays,
  cityLabel,
  tithiLabel,
  nakshatraLabel,
  dateLabel,
}) => {
  const { language, formatNumber } = useI18n();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [theme, setTheme] = useState<ViralJapaTheme>('rudra_vibhuti');
  const [dataUrl, setDataUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ good: boolean; text: string } | null>(null);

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

      ctx.strokeStyle = pal.borderOuter;
      ctx.lineWidth = 6;
      ctx.strokeRect(28, 28, W - 56, H - 56);
      ctx.strokeStyle = pal.borderInner;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(42, 42, W - 84, H - 84);

      const fontSans = 'system-ui, "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif';
      const fontSerif = 'Georgia, "Noto Serif Oriya", "Noto Serif Devanagari", serif';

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
        ctx.arc(W / 2, 130, 54, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(img, W / 2 - 54, 76, 108, 108);
        ctx.restore();
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(W / 2, 130, 56, 0, Math.PI * 2);
        ctx.stroke();
      }

      const safeInnerW = W - 180;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      drawFittedText(
        L('॥ ଶୁଭ ନିତ୍ୟ ସାଧନା • ମନ୍ତ୍ର ଜପ ॥', '॥ शुभ नित्य साधना • मंत्र जप ॥', '|| SACRED DAILY SADHANA • MANTRA JAPA ||'),
        W / 2,
        226,
        safeInnerW,
        24,
        700,
        fontSans
      );

      ctx.fillStyle = '#ffffff';
      drawFittedText(mantraName, W / 2, 286, safeInnerW, 44, 900, fontSerif);

      ctx.fillStyle = '#fed7aa';
      drawFittedText(
        `${devataName} • ${formatNumber(dayLabel(dateLabel, language))} • ${cityLabel}`,
        W / 2,
        336,
        safeInnerW,
        22,
        700,
        fontSans
      );

      // Metric highlight box
      drawBox(72, 372, W - 144, 210);
      ctx.fillStyle = pal.accent;
      drawFittedText(
        `📿 ${formatNumber(sessionTarget)} ${L('ଥର ମନ୍ତ୍ର ଜପ ହେଲା', 'बार मंत्र जप हुआ', 'chants of this mantra today')}`,
        W / 2,
        444,
        safeInnerW,
        38,
        900,
        fontSerif
      );
      ctx.fillStyle = '#e2e8f0';
      drawFittedText(
        `${L('ଆଜିର ଜପ:', 'आज का जप:', "Today's Chants:")} ${formatNumber(todayChants)}   •   ${L('ମୋଟ ଜପ:', 'कुल जीवन जप:', 'Lifetime Japa:')} ${formatNumber(totalLifetimeChants)}   •   🔥 ${formatNumber(streakDays)} ${L('ଦିନ ଧାରା', 'दिन स्ट्रीक', 'Day Streak')}`,
        W / 2,
        510,
        safeInnerW,
        24,
        800,
        fontSans
      );
      ctx.fillStyle = '#a7f3d0';
      drawFittedText(
        `${tithiLabel}   •   ${nakshatraLabel}`,
        W / 2,
        554,
        safeInnerW,
        21,
        700,
        fontSans
      );

      // Sacred Mantra Line Box
      drawBox(72, 610, W - 144, 430, pal.cardStroke, 'rgba(10, 14, 28, 0.72)');
      ctx.fillStyle = '#fcd34d';
      drawFittedText(
        L('✨ ଆଜିର ପାଠ କରାଯାଇଥିବା ପବିତ୍ର ମନ୍ତ୍ର', '✨ आज जपा गया पावन मंत्र', '✨ SACRED MANTRA CHANTED TODAY'),
        W / 2,
        668,
        safeInnerW,
        25,
        800,
        fontSans
      );

      const firstLine = toOdiaScript((mantraTextOriginal || '').split('\n')[0] || '', language);
      const secondLine = toOdiaScript((mantraTextOriginal || '').split('\n')[1] || '', language);
      ctx.fillStyle = '#ffffff';
      drawFittedText(firstLine, W / 2, secondLine ? 768 : 804, safeInnerW, 34, 800, fontSerif);
      if (secondLine) {
        drawFittedText(secondLine, W / 2, 828, safeInnerW, 34, 800, fontSerif);
      }

      ctx.fillStyle = '#bae6fd';
      drawFittedText(
        L('“ମନ୍ତ୍ରାଧୀନଂ ତୁ ଦୈବତମ୍” — ଶାନ୍ତି, ଶକ୍ତି ଓ ସଦ୍‌ବୁଦ୍ଧି ସର୍ବତ୍ର ପ୍ରସାରିତ ହେଉ।', '“मन्त्राधीनं तु दैवतम्” — सर्वत्र शांति, सद्बुद्धि एवं कृपा बनी रहे।', 'May peace, protection, and auspicious wisdom radiate through every home.'),
        W / 2,
        930,
        safeInnerW,
        22,
        600,
        fontSans
      );

      // Co-Brand + QR Bar
      drawBox(72, 1080, W - 144, 200);
      const coBrandMaxW = 700;
      ctx.textAlign = 'left';
      ctx.fillStyle = pal.accent;
      drawFittedText(
        L('ଦିବ୍ୟଜ୍ୟୋତି ୧୦୮ ଜପ ମାଳା ଓ ପଞ୍ଚାଙ୍ଗ', 'दिव्यज्योति १०८ जप माला व पंचांग', 'DivyaJyoti 108 Japa Mala & Panchang'),
        106,
        1148,
        coBrandMaxW,
        32,
        900,
        fontSerif
      );
      ctx.fillStyle = '#e2e8f0';
      drawFittedText(
        L(`${formatNumber(MANTRA_LIBRARY.length)} ମନ୍ତ୍ର ଓ ସ୍ତୋତ୍ର • ନିଜେ ସ୍କ୍ରୋଲ୍ ପାଠ • ନବଗ୍ରହ ଅନୁଷ୍ଠାନ`, `${formatNumber(MANTRA_LIBRARY.length)} मंत्र व स्तोत्र • अपने-आप स्क्रॉल पाठ • नवग्रह अनुष्ठान`, `${MANTRA_LIBRARY.length} mantras and hymns • Self-scrolling text • Navagraha vows`),
        106,
        1194,
        coBrandMaxW,
        22,
        700,
        fontSans
      );
      ctx.fillStyle = '#6ee7b7';
      drawFittedText(
        L('📲 ମାଗଣା ଆପ୍ ପାଇଁ ଡାହାଣ QR ସ୍କାନ୍ କରନ୍ତୁ →', '📲 निःशुल्क ऐप हेतु दाईं ओर QR स्कैन करें →', '📲 Scan QR on right for the FREE App →'),
        106,
        1238,
        coBrandMaxW,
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
      ctx.fillStyle = '#090d16';
      for (let r = 0; r < qrN; r++) {
        for (let c = 0; c < qrN; c++) {
          if (qr[r][c]) {
            ctx.fillRect(qx + pad + c * cell, qy + pad + r * cell, Math.ceil(cell), Math.ceil(cell));
          }
        }
      }

      if (!cancelled) setDataUrl(canvas.toDataURL('image/png'));
    };

    void renderCard();
    return () => {
      cancelled = true;
    };
  }, [open, theme, mantraName, mantraTextOriginal, devataName, sessionTarget, todayChants, totalLifetimeChants, streakDays, cityLabel, tithiLabel, nakshatraLabel, dateLabel, language]);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) setNote(null);
  }, [open]);

  useBackToClose(open, 'mala-japa-card', onClose);

  if (!open || typeof document === 'undefined') return null;

  // A card only for japa that was really counted (same rule as the certificate).
  const nothingYet = sessionTarget <= 0;

  const fileName = `DivyaJyoti_108_Japa_${dateLabel}.png`;
  const cannot = () => setNote({ good: false, text: L('ହୋଇପାରିଲା ନାହିଁ। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।', 'नहीं हो सका। फिर से कोशिश करें।', 'That did not work. Please try again.') });

  // Through the app's own bridge: a plain browser download does nothing inside the Android app
  const handleDownload = async () => {
    if (!dataUrl || nothingYet) return;
    setBusy(true);
    try {
      const how = await savePosterImage(dataUrl, fileName);
      setNote({
        good: true,
        text: how === 'native_android' ? L('ଛବି ଗ୍ୟାଲେରିରେ ସେଭ୍ ହେଲା।', 'फोटो गैलरी में सेव हो गई।', 'Picture saved to your gallery.') : L('ଛବି ସେଭ୍ ହେଲା।', 'फोटो सेव हो गई।', 'Picture saved.'),
      });
    } catch {
      cannot();
    } finally {
      setBusy(false);
    }
  };

  const handleWhatsAppShare = async () => {
    if (!dataUrl || nothingYet) return;
    setNote(null);
    setBusy(true);
    try {
      const caption = `${L(`🙏 ଆଜି ମୋର ${formatNumber(sessionTarget)} ଥର ଜପ:`, `🙏 आज मेरा ${formatNumber(sessionTarget)} बार जप:`, `🙏 My japa today, ${formatNumber(sessionTarget)} times:`)} *${mantraName}* (${formatNumber(todayChants)} • 🔥 ${formatNumber(streakDays)}${L(' ଦିନ', ' दिन', 'd')}) — ${cityLabel}\n📲 DivyaJyoti App: ${PLAY_STORE_URL}`;
      await sharePosterImage({ dataUrl, fileName, title: mantraName, caption });
    } catch {
      cannot();
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      style={{ zIndex: 10040 }}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[10040] bg-black/75 flex flex-col items-center justify-end sm:justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-lg rounded-3xl border border-dj-line bg-dj-surface text-dj-text p-4 sm:p-5 shadow-2xl space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-dj-accent" />
            <h3 className="text-sm sm:text-base font-black text-dj-text">
              {L('ଆଜିର ଜପ କାର୍ଡ', 'आज का जप कार्ड', "Today's japa card")}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-11 w-11 place-items-center rounded-xl border border-dj-line bg-dj-surface-2 text-dj-text cursor-pointer"
            aria-label={L('ବନ୍ଦ', 'बंद', 'Close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(CARD_THEMES) as ViralJapaTheme[]).map(tk => (
            <button
              key={tk}
              type="button"
              onClick={() => setTheme(tk)}
              className={`inline-flex items-center gap-1.5 min-h-[2.75rem] px-3 py-1 rounded-full border text-[0.6875rem] font-bold cursor-pointer ${
                theme === tk
                  ? 'border-dj-accent bg-dj-accent/15 text-dj-text'
                  : 'border-dj-line bg-dj-surface-2 text-dj-muted'
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full bg-gradient-to-br ${CARD_THEMES[tk].swatch}`} />
              <span>{CARD_THEMES[tk].label[language]}</span>
            </button>
          ))}
        </div>

        <div className="rounded-2xl overflow-hidden dj-stage border border-dj-line max-h-[55vh] flex items-center justify-center">
          {dataUrl && (
            <img
              src={dataUrl}
              alt={mantraName}
              className="max-h-[54vh] w-auto object-contain rounded-xl"
            />
          )}
        </div>

        {nothingYet && (
          <p data-testid="japa-card-nothing-yet" className="rounded-xl border border-dj-line bg-dj-surface-2 p-2.5 text-xs leading-snug text-dj-muted">
            {L(
              'ଆଜି ଏହି ମନ୍ତ୍ରର କୌଣସି ଜପ ଗଣା ହୋଇନାହିଁ। ମାଳାରେ ଜପ କରନ୍ତୁ, ତାପରେ କାର୍ଡ ପଠାଇ ହେବ।',
              'आज इस मंत्र का कोई जप नहीं गिना गया। माला पर जप करें, फिर कार्ड भेज सकेंगे।',
              'No japa of this mantra counted today. Chant on the mala first, then the card can be sent.'
            )}
          </p>
        )}
        {note && (
          <p role="status" className={`text-xs font-semibold ${note.good ? 'text-dj-good' : 'text-dj-bad'}`}>{note.text}</p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={busy || !dataUrl || nothingYet}
            onClick={() => void handleWhatsAppShare()}
            className="flex items-center justify-center gap-1.5 min-h-[2.75rem] py-2.5 px-3 rounded-xl bg-dj-good text-dj-on-accent font-black text-xs cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{L('ପଠାନ୍ତୁ', 'भेजें', 'Send')}</span>
          </button>
          <button
            type="button"
            disabled={busy || !dataUrl || nothingYet}
            onClick={() => void handleDownload()}
            className="flex items-center justify-center gap-1.5 min-h-[2.75rem] py-2.5 px-3 rounded-xl bg-dj-accent text-dj-on-accent font-black text-xs cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{L('ଛବି ସେଭ୍', 'फोटो सेव करें', 'Save picture')}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
