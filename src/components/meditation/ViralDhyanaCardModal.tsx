import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import { generateQrMatrix } from '../../core/qr/offlineQrGenerator';
import { brandLogoUrl } from '../common/DivyaJyotiBrandLogo';
import { Download, MessageCircle, Sparkles, X } from 'lucide-react';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { savePosterImage, sharePosterImage } from '../../core/share/mobilePosterShare';
import { dayLabel } from '../../core/ui/dayLabel';
import { APP_PLAY_STORE_URL } from '../../core/appLinks';

export type ViralDhyanaTheme = 'cosmic_indigo' | 'kashi_saffron' | 'tapovan_emerald';

interface Props {
  open: boolean;
  onClose: () => void;
  practiceTitle: string;
  soundLabel: string;
  /** Today's real minutes of finished practice (0 = nothing yet: the card cannot be sent). */
  sessionMinutes: number;
  totalMinutes: number;
  streakDays: number;
  sankalpaDays: number;
  cityLabel: string;
  tithiLabel: string;
  nakshatraLabel: string;
  dateLabel: string;
}

const PLAY_STORE_URL = APP_PLAY_STORE_URL;

const CARD_THEMES: Record<
  ViralDhyanaTheme,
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
  cosmic_indigo: {
    bgTop: '#070b1e',
    bgMid: '#181a4a',
    bgBot: '#040610',
    borderOuter: '#fde047',
    borderInner: '#38bdf8',
    accent: '#fde047',
    cardFill: 'rgba(15, 23, 54, 0.88)',
    cardStroke: 'rgba(56, 189, 248, 0.45)',
    swatch: 'from-indigo-950 via-blue-900 to-amber-300',
    label: { or: 'କସ୍ମିକ୍ ନୀଳ', hi: 'कॉस्मिक नील', en: 'Cosmic Indigo' },
  },
  kashi_saffron: {
    bgTop: '#2a0f04',
    bgMid: '#5c2008',
    bgBot: '#160602',
    borderOuter: '#fed7aa',
    borderInner: '#f59e0b',
    accent: '#fde047',
    cardFill: 'rgba(56, 18, 6, 0.88)',
    cardStroke: 'rgba(245, 158, 11, 0.5)',
    swatch: 'from-orange-950 via-amber-700 to-yellow-300',
    label: { or: 'କାଶୀ ପ୍ରଭାତ', hi: 'काशी प्रभात', en: 'Kashi Dawn' },
  },
  tapovan_emerald: {
    bgTop: '#061a14',
    bgMid: '#0e3a2b',
    bgBot: '#03100b',
    borderOuter: '#a7f3d0',
    borderInner: '#10b981',
    accent: '#fde68a',
    cardFill: 'rgba(6, 44, 32, 0.88)',
    cardStroke: 'rgba(52, 211, 153, 0.45)',
    swatch: 'from-emerald-950 via-teal-700 to-emerald-300',
    label: { or: 'ତପୋବନ ହରିତ', hi: 'तपोवन हरित', en: 'Tapovan Forest' },
  },
};

export const ViralDhyanaCardModal: React.FC<Props> = ({
  open,
  onClose,
  practiceTitle,
  soundLabel,
  sessionMinutes,
  totalMinutes,
  streakDays,
  sankalpaDays,
  cityLabel,
  tithiLabel,
  nakshatraLabel,
  dateLabel,
}) => {
  const { language, formatNumber } = useI18n();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [theme, setTheme] = useState<ViralDhyanaTheme>('cosmic_indigo');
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

      const safeW = W - 180;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      drawFitted(
        L('ଓଁ ଶାନ୍ତି • ଆଜିର ଧ୍ୟାନ ଓ ପ୍ରାଣାୟାମ ସାଧନା', 'ॐ शांति • आज की ध्यान व प्राणायाम साधना', 'SACRED DHYANA & PRANAYAMA SADHANA'),
        W / 2,
        226,
        safeW,
        24,
        700,
        fontSans
      );

      ctx.fillStyle = '#ffffff';
      drawFitted(practiceTitle, W / 2, 290, safeW, 44, 900, fontSerif);

      ctx.fillStyle = '#bae6fd';
      drawFitted(`${cityLabel} • ${formatNumber(dayLabel(dateLabel, language))}`, W / 2, 340, safeW, 23, 700, fontSans);

      drawBox(72, 382, W - 144, 240);
      ctx.fillStyle = pal.accent;
      drawFitted(
        `🧘 ${formatNumber(sessionMinutes)} ${L('ମିନିଟ୍ ଧ୍ୟାନ ସାଧନା ସମ୍ପୂର୍ଣ୍ଣ!', 'मिनट ध्यान साधना पूर्ण!', 'Minutes Dhyana Completed!')}`,
        W / 2,
        462,
        safeW,
        39,
        900,
        fontSerif
      );
      ctx.fillStyle = '#e2e8f0';
      drawFitted(
        `${L('ମୋଟ ଧ୍ୟାନ:', 'कुल ध्यान:', 'Total Minutes:')} ${formatNumber(totalMinutes)}   •   🔥 ${formatNumber(streakDays)}/${formatNumber(sankalpaDays)} ${L('ଦିନ ସଂକଳ୍ପ', 'दिन संकल्प', 'Day Goal')}`,
        W / 2,
        526,
        safeW,
        25,
        800,
        fontSans
      );
      ctx.fillStyle = '#a7f3d0';
      drawFitted(`${tithiLabel}   •   ${nakshatraLabel}`, W / 2, 578, safeW, 22, 700, fontSans);

      drawBox(72, 650, W - 144, 390, pal.cardStroke, 'rgba(8, 12, 26, 0.72)');
      ctx.fillStyle = '#fcd34d';
      drawFitted(
        L('🎧 ଆଜିର ଧ୍ୱନି', '🎧 आज की ध्वनि', '🎧 SOUND OF THE SESSION'),
        W / 2,
        718,
        safeW,
        25,
        800,
        fontSans
      );
      ctx.fillStyle = '#ffffff';
      drawFitted(soundLabel, W / 2, 796, safeW, 38, 800, fontSerif);
      ctx.fillStyle = '#cbd5e1';
      drawFitted(
        L(
          'ଶାନ୍ତ ଶ୍ୱାସ, ସ୍ଥିର ମନ ଏବଂ ଆନ୍ତରିକ ପ୍ରଶାନ୍ତିର ଆଶୀର୍ବାଦ ସବୁ ଘରେ ବ୍ୟାପ୍ତ ହେଉ।',
          'शांत श्वास, स्थिर चित्त और आंतरिक शांति का प्रकाश प्रत्येक घर में फैले।',
          'May steady breath, calm clarity, and inner peace illuminate every home.'
        ),
        W / 2,
        910,
        safeW,
        22,
        600,
        fontSans
      );

      drawBox(72, 1080, W - 144, 200);
      const coW = 700;
      ctx.textAlign = 'left';
      ctx.fillStyle = pal.accent;
      drawFitted(
        L('ଦିବ୍ୟଜ୍ୟୋତି ଧ୍ୟାନ ଷ୍ଟୁଡିଓ ଓ ପଞ୍ଚାଙ୍ଗ', 'दिव्यज्योति ध्यान स्टूडियो व पंचांग', 'DivyaJyoti Dhyana Studio & Panchang'),
        106,
        1148,
        coW,
        32,
        900,
        fontSerif
      );
      ctx.fillStyle = '#e2e8f0';
      drawFitted(
        L('୧୦ ପ୍ରାଣାୟାମ • ଗଙ୍ଗା-ବର୍ଷା ନାଦ • ନବଗ୍ରହ ଧ୍ୟାନ • କୁଣ୍ଡଳୀ', '१० प्राणायाम • गंगा-वर्षा ध्वनि • नवग्रह मंत्र • कुण्डली', '10 Pranayamas • Rain & river sounds • Graha mantras'),
        106,
        1194,
        coW,
        22,
        700,
        fontSans
      );
      ctx.fillStyle = '#6ee7b7';
      drawFitted(
        L('ମାଗଣା ଆପ୍ ପାଇଁ QR ସ୍କାନ୍ କରନ୍ତୁ ->', 'निःशुल्क ऐप हेतु QR स्कैन करें ->', 'Scan QR on right for the FREE App ->'),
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
  }, [open, theme, practiceTitle, soundLabel, sessionMinutes, totalMinutes, streakDays, sankalpaDays, cityLabel, tithiLabel, nakshatraLabel, dateLabel, language]);

  useEffect(() => {
    if (open) setNote(null);
  }, [open]);

  useBackToClose(open, 'dhyana-share-card', onClose);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  // A card only for practice that was really finished today (same rule as the certificate).
  const nothingYet = sessionMinutes <= 0;

  const fileName = `DivyaJyoti_Dhyana_Card_${dateLabel}.png`;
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
      const caption = `${L('🧘 ଆଜିର ଧ୍ୟାନ ସାଧନା ସମ୍ପୂର୍ଣ୍ଣ ହେଲା:', '🧘 आज की ध्यान साधना पूर्ण हुई:', '🧘 Completed Today’s Sacred Dhyana:')} *${practiceTitle}* (${formatNumber(sessionMinutes)} ${L('ମିନିଟ୍', 'मिनट', 'min')} • 🔥 ${formatNumber(streakDays)} ${L('ଦିନ', 'दिन', 'd')}) — ${cityLabel}\n📲 DivyaJyoti App: ${PLAY_STORE_URL}`;
      await sharePosterImage({ dataUrl, fileName, title: practiceTitle, caption });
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
      <div data-testid="dhyana-card-sheet" className="w-full max-w-lg rounded-3xl border border-dj-line bg-dj-surface text-dj-text p-4 sm:p-5 shadow-2xl space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-dj-accent" />
            <h3 className="text-sm sm:text-base font-black text-dj-text">
              {L('ଧ୍ୟାନ ଶେୟାର୍ କାର୍ଡ', 'ध्यान शेयर कार्ड', 'Meditation share card')}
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
          {(Object.keys(CARD_THEMES) as ViralDhyanaTheme[]).map(tk => (
            <button
              key={tk}
              type="button"
              onClick={() => setTheme(tk)}
              className={`inline-flex items-center gap-1.5 min-h-[2.75rem] px-3 py-1 rounded-full border text-xs font-bold cursor-pointer ${
                theme === tk ? 'border-dj-accent bg-dj-accent/15 text-dj-text' : 'border-dj-line bg-dj-surface-2 text-dj-muted'
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full bg-gradient-to-br ${CARD_THEMES[tk].swatch}`} />
              <span>{CARD_THEMES[tk].label[language]}</span>
            </button>
          ))}
        </div>

        <div className="rounded-2xl overflow-hidden dj-stage border border-dj-line max-h-[55vh] min-h-[12rem] flex items-center justify-center">
          {dataUrl ? (
            <img src={dataUrl} alt={practiceTitle} className="max-h-[54vh] w-auto object-contain rounded-xl" />
          ) : (
            <span className="text-xs text-dj-muted">{L('କାର୍ଡ ତିଆରି ହେଉଛି…', 'कार्ड बन रहा है…', 'Making the card…')}</span>
          )}
        </div>

        {nothingYet && (
          <p data-testid="dhyana-card-nothing-yet" className="rounded-xl border border-dj-line bg-dj-surface-2 p-2.5 text-xs leading-snug text-dj-muted">
            {L(
              'ଆଜି ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଅଭ୍ୟାସ ବା ଟାଇମର୍ ଶେଷ ହୋଇନାହିଁ। ଗୋଟିଏ ଶେଷ କରନ୍ତୁ, ତାପରେ କାର୍ଡ ପଠାଇ ହେବ।',
              'आज अभी तक कोई अभ्यास या टाइमर पूरा नहीं हुआ। एक पूरा करें, फिर कार्ड भेज सकेंगे।',
              'No practice or timer finished today yet. Finish one, then the card can be sent.'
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
