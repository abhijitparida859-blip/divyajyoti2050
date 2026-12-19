import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import { generateQrMatrix } from '../../core/qr/offlineQrGenerator';
import { brandLogoUrl } from '../common/DivyaJyotiBrandLogo';
import { Download, MessageCircle, Sparkles, X } from 'lucide-react';
import { APP_PLAY_STORE_URL } from '../../core/appLinks';

export type ViralPalmTheme = 'samudrika_gold' | 'cosmic_indigo' | 'shankha_emerald';

interface Props {
  open: boolean;
  onClose: () => void;
  nativeName: string;
  handContextLabel: string;
  elementLabel: string;
  yogas: { badge: string; title: string }[];
  overallSummary: string;
  cityLabel: string;
  dateLabel: string;
  palmPhotoUrl?: string;
}

const PLAY_STORE_URL = APP_PLAY_STORE_URL;

const CARD_THEMES: Record<
  ViralPalmTheme,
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
  samudrika_gold: {
    bgTop: '#1d0d05',
    bgMid: '#4c1e09',
    bgBot: '#120703',
    borderOuter: '#fde047',
    borderInner: '#f59e0b',
    accent: '#fde047',
    cardFill: 'rgba(46, 18, 8, 0.88)',
    cardStroke: 'rgba(251, 191, 36, 0.45)',
    swatch: 'from-amber-950 via-orange-700 to-yellow-300',
    label: { or: 'ସାମୁଦ୍ରିକ ସ୍ୱର୍ଣ୍ଣ', hi: 'सामुद्रिक स्वर्ण', en: 'Samudrika Gold' },
  },
  cosmic_indigo: {
    bgTop: '#070b1e',
    bgMid: '#181a4a',
    bgBot: '#040610',
    borderOuter: '#38bdf8',
    borderInner: '#fde047',
    accent: '#fde047',
    cardFill: 'rgba(15, 23, 54, 0.88)',
    cardStroke: 'rgba(56, 189, 248, 0.45)',
    swatch: 'from-indigo-950 via-blue-800 to-amber-300',
    label: { or: 'କସ୍ମିକ୍ ରାଜଯୋଗ', hi: 'कॉस्मिक राजयोग', en: 'Cosmic Royal' },
  },
  shankha_emerald: {
    bgTop: '#051912',
    bgMid: '#0d3b2b',
    bgBot: '#03100b',
    borderOuter: '#a7f3d0',
    borderInner: '#34d399',
    accent: '#fde68a',
    cardFill: 'rgba(7, 45, 32, 0.88)',
    cardStroke: 'rgba(52, 211, 153, 0.45)',
    swatch: 'from-emerald-950 via-teal-700 to-emerald-300',
    label: { or: 'ଶଙ୍ଖ ମରକତ', hi: 'शंख मरकत', en: 'Emerald Shankha' },
  },
};

export const ViralPalmCardModal: React.FC<Props> = ({
  open,
  onClose,
  nativeName,
  handContextLabel,
  elementLabel,
  yogas,
  overallSummary,
  cityLabel,
  dateLabel,
  palmPhotoUrl,
}) => {
  const { language, formatNumber } = useI18n();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [theme, setTheme] = useState<ViralPalmTheme>('samudrika_gold');
  const [dataUrl, setDataUrl] = useState('');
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

      const logo = new Image();
      logo.crossOrigin = 'anonymous';
      await new Promise<void>(resolve => {
        logo.onload = () => resolve();
        logo.onerror = () => resolve();
        logo.src = brandLogoUrl;
      });
      if (logo.complete && logo.naturalWidth > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(W / 2, 126, 52, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(logo, W / 2 - 52, 74, 104, 104);
        ctx.restore();
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(W / 2, 126, 54, 0, Math.PI * 2);
        ctx.stroke();
      }

      const safeW = W - 180;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      drawFitted(
        L('ଗରୁଡ଼ ପୁରାଣ ସାମୁଦ୍ରିକ ଶାସ୍ତ୍ର • ହସ୍ତରେଖା ବିଚାର', 'गरुड़ पुराण सामुद्रिक शास्त्र • हस्तरेखा विचार', 'GARUDA PURANA • SAMUDRIKA HASTA-REKHA REPORT'),
        W / 2,
        220,
        safeW,
        24,
        700,
        fontSans
      );

      ctx.fillStyle = '#ffffff';
      drawFitted(nativeName.trim() || L('ଆଧ୍ୟାତ୍ମିକ ସାଧକ', 'आध्यात्मिक साधक', 'Vedic Seeker'), W / 2, 286, safeW, 44, 900, fontSerif);

      ctx.fillStyle = '#bae6fd';
      drawFitted(`${handContextLabel} • ${cityLabel} • ${formatNumber(dateLabel)}`, W / 2, 336, safeW, 22, 700, fontSans);

      drawBox(72, 376, W - 144, 245);
      if (palmPhotoUrl) {
        const pImg = new Image();
        pImg.crossOrigin = 'anonymous';
        await new Promise<void>(resolve => {
          pImg.onload = () => resolve();
          pImg.onerror = () => resolve();
          pImg.src = palmPhotoUrl;
        });
        if (pImg.complete && pImg.naturalWidth > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(96, 404, 168, 190, 18);
          ctx.clip();
          ctx.drawImage(pImg, 96, 404, 168, 190);
          ctx.restore();
          ctx.strokeStyle = pal.accent;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(96, 404, 168, 190);
        }
      }

      const txCenterX = palmPhotoUrl ? W / 2 + 86 : W / 2;
      const boxSafeW = palmPhotoUrl ? safeW - 190 : safeW;
      ctx.fillStyle = pal.accent;
      drawFitted(elementLabel, txCenterX, 456, boxSafeW, 38, 900, fontSerif);
      ctx.fillStyle = '#a7f3d0';
      const yogaHeadline =
        yogas.length > 0
          ? yogas.slice(0, 2).map(y => y.badge).join('  •  ')
          : L('୭ ମହା-ରେଖା ଓ ୯ ଗ୍ରହ ପର୍ବତ ପ୍ରମାଣିତ', '७ महा-रेखा व ९ ग्रह पर्वत प्रमाणित', '7 Core Lines & 9 Planetary Mounts Verified');
      drawFitted(yogaHeadline, txCenterX, 520, boxSafeW, 25, 800, fontSans);
      ctx.fillStyle = '#e2e8f0';
      drawFitted(
        yogas[0]?.title || L('ସାମୁଦ୍ରିକ ଶାସ୍ତ୍ରୋକ୍ତ ସମ୍ପୂର୍ଣ୍ଣ ବିଶ୍ଳେଷଣ', 'सामुद्रिक शास्त्रोक्त संपूर्ण विश्लेषण', 'Complete Biometric & Shastric Reading'),
        txCenterX,
        572,
        boxSafeW,
        22,
        700,
        fontSans
      );

      drawBox(72, 650, W - 144, 390, pal.cardStroke, 'rgba(8, 12, 26, 0.72)');
      ctx.fillStyle = '#fcd34d';
      ctx.textAlign = 'center';
      drawFitted(
        L('🛕 ସମଗ୍ର ସାମୁଦ୍ରିକ ମହା-ନିର୍ଣ୍ଣୟ', '🛕 समग्र सामुद्रिक महा-निर्णय', '🛕 SAMUDRIKA GRAND VERDICT'),
        W / 2,
        716,
        safeW,
        26,
        800,
        fontSans
      );

      ctx.fillStyle = '#ffffff';
      const cleanSum = (overallSummary || '').replace(/\s+/g, ' ').trim();
      const mid = Math.ceil(cleanSum.length / 2);
      const splitIdx = cleanSum.indexOf(' ', mid > 15 ? mid - 12 : mid);
      const line1 = splitIdx > 0 ? cleanSum.slice(0, splitIdx) : cleanSum;
      const line2 = splitIdx > 0 ? cleanSum.slice(splitIdx + 1) : '';
      drawFitted(line1, W / 2, 805, safeW, 30, 700, fontSerif);
      if (line2) drawFitted(line2, W / 2, 860, safeW, 28, 700, fontSerif);

      ctx.fillStyle = '#bae6fd';
      drawFitted(
        L(
          'କରାଗ୍ରେ ବସତେ ଲକ୍ଷ୍ମୀଃ କରମଧ୍ୟେ ସରସ୍ୱତୀ — ନିଜ ହାତର ରାଜଯୋଗ ଜାଣନ୍ତୁ',
          'कराग्रे वसते लक्ष्मीः करमध्ये सरस्वती — अपनी हथेली के राजयोग जानें',
          'Scan your own palm on-device in 10 seconds to reveal your Raja Yogas'
        ),
        W / 2,
        960,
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
        L('ଦିବ୍ୟଜ୍ୟୋତି 3D ହସ୍ତରେଖା ଓ କୁଣ୍ଡଳୀ', 'दिव्यज्योति 3D हस्तरेखा व कुण्डली', 'DivyaJyoti 3D Palmistry & Kundali'),
        106,
        1148,
        coW,
        32,
        900,
        fontSerif
      );
      ctx.fillStyle = '#e2e8f0';
      drawFitted(
        L('3D ହସ୍ତ ସ୍କାନର୍ • ୭ ରେଖା • ଦମ୍ପତି ମିଳନ • କୁଣ୍ଡଳୀ ଷଡ଼ବଳ', '3D हस्त स्कैनर • ७ रेखा • दंपति मिलन • कुण्डली षड्बल', 'On-Device 3D Palm Scanner • Couple Milan • Kundali Sync'),
        106,
        1194,
        coW,
        22,
        700,
        fontSans
      );
      ctx.fillStyle = '#6ee7b7';
      drawFitted(
        L('ମାଗଣା ଆପ୍ ପାଇଁ QR ସ୍କାନ୍ କରନ୍ତୁ ->', 'निःशुल्क ऐप हेतु QR स्कैन करें ->', 'Scan QR on right for FREE App ->'),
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
  }, [open, theme, nativeName, handContextLabel, elementLabel, yogas, overallSummary, cityLabel, dateLabel, palmPhotoUrl, language]);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const handleDownload = () => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `DivyaJyoti_Palm_Yogas_${dateLabel}.png`;
    a.click();
  };

  const handleWhatsAppShare = async () => {
    setBusy(true);
    try {
      const yBadge = yogas[0]?.badge || elementLabel;
      const caption = `${L('✋ ମୋର 3D ହସ୍ତରେଖା ସାମୁଦ୍ରିକ ଫଳ:', '✋ मेरी 3D हस्तरेखा सामुद्रिक रिपोर्ट:', '✋ My 3D Vedic Samudrika Palm Verdict:')} *${yBadge}* (${cityLabel})\n📲 DivyaJyoti App: ${PLAY_STORE_URL}`;
      if (dataUrl && navigator.share && typeof File === 'function') {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], `DivyaJyoti_Palm_Yogas_${dateLabel}.png`, { type: 'image/png' });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({ title: yBadge, text: caption, files: [file] });
          setBusy(false);
          return;
        }
      }
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(caption)}`, '_blank', 'noopener,noreferrer');
    } catch {
      /* cancelled */
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      style={{ zIndex: 10025 }}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[10025] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-lg rounded-3xl bg-slate-950 border border-amber-400/40 p-4 sm:p-5 shadow-2xl space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-amber-300 font-black text-sm">
            <Sparkles className="w-4 h-4" />
            <span>{L('ହସ୍ତରେଖା WhatsApp ସେୟାର୍ କାର୍ଡ', 'हस्तरेखा WhatsApp शेयर कार्ड', 'Viral Samudrika Status Card')}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 text-slate-300 hover:bg-rose-500/30 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 justify-center">
          {(Object.keys(CARD_THEMES) as ViralPalmTheme[]).map(tk => (
            <button
              key={tk}
              type="button"
              onClick={() => setTheme(tk)}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border cursor-pointer ${
                theme === tk
                  ? 'border-amber-300 bg-amber-400/20 text-amber-100'
                  : 'border-white/15 bg-white/5 text-slate-300'
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full bg-gradient-to-br ${CARD_THEMES[tk].swatch}`} />
              <span>{CARD_THEMES[tk].label[language]}</span>
            </button>
          ))}
        </div>

        {dataUrl ? (
          <img
            src={dataUrl}
            alt="Palm Share Card"
            className="w-full max-h-[55vh] object-contain rounded-2xl border border-amber-400/30 bg-black"
          />
        ) : (
          <div className="h-64 rounded-2xl bg-slate-900/70 grid place-items-center text-xs text-slate-400">
            {L('କାର୍ଡ ପ୍ରସ୍ତୁତ ହେଉଛି...', 'कार्ड तैयार हो रहा है...', 'Rendering Palm Status Card...')}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={!dataUrl}
            onClick={handleDownload}
            className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{L('PNG ସେଭ୍', 'PNG सेव', 'Save Status PNG')}</span>
          </button>
          <button
            type="button"
            disabled={busy || !dataUrl}
            onClick={() => void handleWhatsAppShare()}
            className="py-2.5 px-3 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span>WhatsApp</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
