import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import { AdvancedMilanResult } from '../../types/milan';
import { generateQrMatrix } from '../../core/qr/offlineQrGenerator';
import { brandLogoUrl } from '../common/DivyaJyotiBrandLogo';
import { Download, Heart, MessageCircle, X } from 'lucide-react';
import { APP_PLAY_STORE_URL } from '../../core/appLinks';
import { savePosterImage, sharePosterImage } from '../../core/share/mobilePosterShare';

export type ViralMilanTheme = 'rose_prem' | 'sindoor_royal' | 'cosmic_neelam';

interface Props {
  open: boolean;
  onClose: () => void;
  result: AdvancedMilanResult;
  onOpenWeddingStudio?: () => void;
}

const PLAY_STORE_URL = APP_PLAY_STORE_URL;

const CARD_THEMES: Record<
  ViralMilanTheme,
  {
    bgTop: string;
    bgMid: string;
    bgBot: string;
    borderOuter: string;
    borderInner: string;
    accent: string;
    accentSoft: string;
    cardFill: string;
    cardStroke: string;
    label: { or: string; hi: string; en: string };
    swatch: string;
  }
> = {
  rose_prem: {
    bgTop: '#2d061c',
    bgMid: '#590d36',
    bgBot: '#1f0413',
    borderOuter: '#fbcfe8',
    borderInner: '#fbbf24',
    accent: '#fde047',
    accentSoft: '#fbcfe8',
    cardFill: 'rgba(68, 9, 41, 0.88)',
    cardStroke: 'rgba(244, 114, 182, 0.48)',
    label: { or: 'ଗୋଲାପୀ ପ୍ରେମ', hi: 'गुलाबी प्रेम स्वर्ण', en: 'Rose-Gold Prem' },
    swatch: 'from-pink-900 via-rose-600 to-amber-300',
  },
  sindoor_royal: {
    bgTop: '#2b050d',
    bgMid: '#520a18',
    bgBot: '#1b0308',
    borderOuter: '#fcd34d',
    borderInner: '#f59e0b',
    accent: '#fde047',
    accentSoft: '#fed7aa',
    cardFill: 'rgba(60, 8, 20, 0.88)',
    cardStroke: 'rgba(252, 211, 77, 0.48)',
    label: { or: 'ସିନ୍ଦୂର ସ୍ୱର୍ଣ୍ଣ', hi: 'सिंदूर स्वर्ण', en: 'Sacred Sindoor' },
    swatch: 'from-rose-950 via-red-700 to-amber-300',
  },
  cosmic_neelam: {
    bgTop: '#060b26',
    bgMid: '#121b4a',
    bgBot: '#050819',
    borderOuter: '#fbbf24',
    borderInner: '#818cf8',
    accent: '#fde047',
    accentSoft: '#c7d2fe',
    cardFill: 'rgba(15, 23, 58, 0.88)',
    cardStroke: 'rgba(251, 191, 36, 0.45)',
    label: { or: 'ରାଜ ନୀଳମ', hi: 'राज नीलम', en: 'Cosmic Neelam' },
    swatch: 'from-indigo-950 via-blue-700 to-amber-300',
  },
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapLine(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text;
  let trimmed = text;
  while (trimmed.length > 4 && ctx.measureText(`${trimmed}…`).width > maxW) {
    trimmed = trimmed.slice(0, -2);
  }
  return `${trimmed}…`;
}

export const ViralMilanCardModal: React.FC<Props> = ({
  open,
  onClose,
  result,
  onOpenWeddingStudio,
}) => {
  const { language, tRashi, tNakshatra, formatNumber, tVerdict } = useI18n();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [theme, setTheme] = useState<ViralMilanTheme>('rose_prem');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Kootas with their full points: shown beside the gun (no made-up score on the card)
  const fullKootas = result.kootas.filter(k => k.points === k.maxPoints).length;
  const doshaLeft = result.doshaChecks.filter(d => d.active && !d.cancelled).length;

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    let cancelled = false;

    const renderCard = async () => {
      const W = 1080;
      const H = 1350;
      const canvas = canvasRef.current || document.createElement('canvas');
      canvasRef.current = canvas;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const pal = CARD_THEMES[theme];
      const fontStack = "'Outfit', 'Noto Sans Oriya', 'Noto Sans Devanagari', sans-serif";

      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, pal.bgTop);
      grad.addColorStop(0.5, pal.bgMid);
      grad.addColorStop(1, pal.bgBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.09)';
      ctx.lineWidth = 2;
      for (const rad of [210, 330, 450]) {
        ctx.beginPath();
        ctx.arc(W / 2, 260, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      drawRoundedRect(ctx, 26, 26, W - 52, H - 52, 34);
      ctx.strokeStyle = pal.borderOuter;
      ctx.lineWidth = 5;
      ctx.stroke();

      drawRoundedRect(ctx, 40, 40, W - 80, H - 80, 26);
      ctx.strokeStyle = pal.borderInner;
      ctx.lineWidth = 2;
      ctx.stroke();

      let logoImg: HTMLImageElement | null = null;
      try {
        logoImg = await new Promise<HTMLImageElement>((resolve, reject) => {
          const im = new Image();
          im.crossOrigin = 'anonymous';
          im.onload = () => resolve(im);
          im.onerror = () => reject(new Error('logo load failed'));
          im.src = brandLogoUrl;
        });
      } catch {
        logoImg = null;
      }
      if (cancelled) return;

      ctx.textAlign = 'center';
      ctx.fillStyle = pal.accentSoft;
      ctx.font = `700 24px ${fontStack}`;
      ctx.fillText(
        L('॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ • ଶୁଭ ପରିଣୟ ॥', '॥ श्री गणेशाय नमः • शुभ परिणय ॥', 'OM SHRI GANESHAYA NAMAH • VEDIC UNION'),
        W / 2,
        92
      );

      if (logoImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(W / 2, 160, 46, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(logoImg, W / 2 - 46, 114, 92, 92);
        ctx.restore();
        ctx.beginPath();
        ctx.arc(W / 2, 160, 48, 0, Math.PI * 2);
        ctx.strokeStyle = pal.borderOuter;
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }

      ctx.fillStyle = pal.accent;
      ctx.font = `800 29px ${fontStack}`;
      ctx.fillText(
        L('ଦିବ୍ୟଜ୍ୟୋତି • ୩୬ ଗୁଣ କୁଣ୍ଡଳୀ ମେଳକ', 'दिव्यज्योति • ३६ गुण कुण्डली मिलान', 'DIVYAJYOTI • 36 GUNA KUNDALI MATCH'),
        W / 2,
        248
      );

      // Couple Names Hero Box
      drawRoundedRect(ctx, 72, 276, W - 144, 178, 26);
      ctx.fillStyle = pal.cardFill;
      ctx.fill();
      ctx.strokeStyle = pal.cardStroke;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = `900 44px ${fontStack}`;
      const coupleLine = wrapLine(ctx, `${result.groomName}  ❤️  ${result.brideName}`, W - 200);
      ctx.fillText(coupleLine, W / 2, 344);

      ctx.fillStyle = pal.accentSoft;
      ctx.font = `700 24px ${fontStack}`;
      const starLine = wrapLine(
        ctx,
        `${tRashi(result.groomMoon.sign)} (${tNakshatra(result.groomMoon.nakshatra)})  ✦  ${tRashi(
          result.brideMoon.sign
        )} (${tNakshatra(result.brideMoon.nakshatra)})`,
        W - 190
      );
      ctx.fillText(starLine, W / 2, 408);

      // 3 Big Score Pillars
      const colW = (W - 144 - 32) / 3;
      const pillars = [
        {
          k: L('ଅଷ୍ଟକୂଟ ଗୁଣ', 'अष्टकूट गुण', 'ASHTAKOOT GUNA'),
          v: `${formatNumber(result.totalScore)}/${formatNumber(36)}`,
          sub: tVerdict(result.verdict),
        },
        {
          k: L('ପୂରା ଅଙ୍କର କୂଟ', 'पूरे अंक वाले कूट', 'FULL KOOTAS'),
          v: `${formatNumber(fullKootas)}/${formatNumber(8)}`,
          sub: L('ଅଷ୍ଟକୂଟ', 'अष्टकूट', 'Ashtakoot'),
        },
        {
          k: L('ବାକି ଦୋଷ', 'बाकी दोष', 'DOSHA LEFT'),
          v: formatNumber(doshaLeft),
          sub: L('ପରିହାର ପରେ', 'परिहार के बाद', 'After parihar'),
        },
      ];

      pillars.forEach((p, idx) => {
        const px = 72 + idx * (colW + 16);
        const py = 478;
        drawRoundedRect(ctx, px, py, colW, 174, 22);
        ctx.fillStyle = pal.cardFill;
        ctx.fill();
        ctx.strokeStyle = pal.cardStroke;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = pal.accent;
        ctx.font = `800 21px ${fontStack}`;
        ctx.fillText(p.k, px + colW / 2, py + 44);

        ctx.fillStyle = '#ffffff';
        ctx.font = `900 42px ${fontStack}`;
        ctx.fillText(p.v, px + colW / 2, py + 104);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = `700 21px ${fontStack}`;
        ctx.fillText(wrapLine(ctx, p.sub, colW - 20), px + colW / 2, py + 148);
      });

      // Shastric Highlights Box
      drawRoundedRect(ctx, 72, 676, W - 144, 398, 26);
      ctx.fillStyle = pal.cardFill;
      ctx.fill();
      ctx.strokeStyle = pal.cardStroke;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = pal.accent;
      ctx.font = `800 26px ${fontStack}`;
      ctx.fillText(
        L(
          '✦ ମେଳକର ମୁଖ୍ୟ କଥା',
          '✦ मिलान की मुख्य बातें',
          '✦ MAIN POINTS OF THE MATCH'
        ),
        104,
        728
      );

      const doshaRow = (key: string) => {
        const d = result.doshaChecks.find((x) => x.key === key);
        if (!d) return '';
        const state = d.unsure
          ? L('ନିଶ୍ଚିତ ନୁହେଁ (ଜନ୍ମ ସମୟ ଜଣା ନାହିଁ)', 'पक्का नहीं (जन्म समय पता नहीं)', 'not sure (birth time not known)')
          : !d.active
          ? L('ଦୋଷ ନାହିଁ', 'दोष नहीं', 'no dosha')
          : d.cancelled
          ? L('ଦୋଷର ପରିହାର ଅଛି', 'दोष का परिहार है', 'dosha cancelled')
          : L('ଦୋଷ ବାକି ଅଛି', 'दोष बाकी है', 'dosha left');
        return `★ ${d.label[language]}: ${state}`;
      };
      const nextDay = result.muhurta.upcomingVivahaDates?.[0];
      const rows = [
        `★ ${L('ଗୁଣ ଅନୁସାରେ:', 'गुण के अनुसार:', 'By the gun:')} ${tVerdict(result.verdict)}`,
        doshaRow('mangal'),
        doshaRow('nadi'),
        doshaRow('bhakoot'),
        nextDay ? `★ ${L('ପରବର୍ତ୍ତୀ ଶୁଭ ବିବାହ ଦିନ:', 'अगला शुभ विवाह दिन:', 'Next good wedding day:')} ${formatNumber(nextDay.displayDate[language])}` : '',
      ].filter(Boolean);

      ctx.fillStyle = '#ffffff';
      ctx.font = `700 25px ${fontStack}`;
      rows.forEach((rText, idx) => {
        ctx.fillStyle = idx === 0 ? pal.accentSoft : '#f1f5f9';
        ctx.fillText(wrapLine(ctx, rText, W - 210), 104, 784 + idx * 62);
      });

      // Viral Acquisition Footer + Real Scannable Play Store QR
      drawRoundedRect(ctx, 72, 1102, W - 144, 178, 24);
      ctx.fillStyle = 'rgba(255, 251, 235, 0.97)';
      ctx.fill();
      ctx.strokeStyle = pal.borderOuter;
      ctx.lineWidth = 3;
      ctx.stroke();

      const qrMatrix = generateQrMatrix(PLAY_STORE_URL);
      const qN = qrMatrix.length;
      const qrBoxSize = 140;
      const qrX = W - 72 - qrBoxSize - 22;
      const qrY = 1102 + 19;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(qrX, qrY, qrBoxSize, qrBoxSize);
      const quiet = 2;
      const modPx = qrBoxSize / (qN + quiet * 2);
      ctx.fillStyle = '#0f172a';
      for (let r = 0; r < qN; r++) {
        for (let c = 0; c < qN; c++) {
          if (qrMatrix[r][c]) {
            ctx.fillRect(
              qrX + (c + quiet) * modPx,
              qrY + (r + quiet) * modPx,
              Math.ceil(modPx),
              Math.ceil(modPx)
            );
          }
        }
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#881337';
      ctx.font = `900 28px ${fontStack}`;
      ctx.fillText(
        L(
          'ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ',
          'दिव्यज्योति वैदिक पंचांग',
          'DivyaJyoti Vedic Panchang'
        ),
        102,
        1158
      );

      ctx.fillStyle = '#1c1917';
      ctx.font = `700 22px ${fontStack}`;
      ctx.fillText(
        L(
          'ନିଜ ଯୋଡ଼ିର ୩୬ ଗୁଣ ମେଳକ ଦେଖନ୍ତୁ',
          'अपनी जोड़ी का ३६ गुण मिलान देखें',
          'See the 36 guna match of your own pair'
        ),
        102,
        1204
      );

      ctx.fillStyle = '#b45309';
      ctx.font = `800 21px ${fontStack}`;
      ctx.fillText(
        L(
          'Google Play ରୁ ଡାଉନଲୋଡ୍ ପାଇଁ QR ସ୍କାନ୍ କରନ୍ତୁ →',
          'Google Play से ऐप पाने हेतु QR स्कैन करें →',
          'Scan the QR for the app on Google Play →'
        ),
        102,
        1248
      );

      setPreviewUrl(canvas.toDataURL('image/png'));
    };

    void renderCard();
    return () => {
      cancelled = true;
    };
  }, [open, theme, result, language, fullKootas, doshaLeft, formatNumber, tNakshatra, tRashi, tVerdict]);

  if (!open || typeof document === 'undefined') return null;

  const cardDataUrl = () => canvasRef.current?.toDataURL('image/png') || '';

  const fileName = () => {
    const clean = (s: string) =>
      (s || 'Partner')
        .normalize('NFC')
        .replace(/[^\p{L}\p{M}\p{N}_-]+/gu, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 20) || 'Partner';
    return `DivyaJyoti-Match-${clean(result.groomName)}-${clean(result.brideName)}.png`;
  };

  const failed = L('⚠ ହୋଇପାରିଲା ନାହିଁ। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।', '⚠ नहीं हो पाया। फिर कोशिश करें।', '⚠ That did not work. Please try again.');

  // Saved and sent through the app's own helpers: a plain browser download does nothing inside the Android app
  const handleDownload = async () => {
    const dataUrl = cardDataUrl();
    if (busy || !dataUrl) return;
    setBusy(true);
    try {
      const how = await savePosterImage(dataUrl, fileName());
      setStatusMsg(
        how === 'native_android'
          ? L('✓ କାର୍ଡ ଗ୍ୟାଲେରୀରେ ସେଭ୍ ହେଲା', '✓ कार्ड गैलरी में सेव हुआ', '✓ Card saved to the gallery')
          : L('✓ କାର୍ଡ ସେଭ୍ ହେଲା', '✓ कार्ड सेव हुआ', '✓ Card saved')
      );
    } catch {
      setStatusMsg(failed);
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    const dataUrl = cardDataUrl();
    if (busy || !dataUrl) return;
    setBusy(true);
    try {
      const gun = `${formatNumber(result.totalScore)}/${formatNumber(36)}`;
      const how = await sharePosterImage({
        dataUrl,
        fileName: fileName(),
        title: `${result.groomName} ♡ ${result.brideName}`,
        caption: `${result.groomName} ♡ ${result.brideName}: ${L(`ଗୁଣ ମେଳକ ${gun}`, `गुण मिलान ${gun}`, `Guna match ${gun}`)}\n${L('ଦିବ୍ୟଜ୍ୟୋତି ଆପ୍', 'दिव्यज्योति ऐप', 'DivyaJyoti app')}: ${PLAY_STORE_URL}`,
      });
      if (how === 'downloaded') {
        setStatusMsg(L('✓ କାର୍ଡ ସେଭ୍ ହେଲା। ଏବେ WhatsApp ରେ ପଠାନ୍ତୁ।', '✓ कार्ड सेव हुआ। अब WhatsApp पर भेजें।', '✓ Card saved. Now send it on WhatsApp.'));
      } else if (how !== 'cancelled') {
        setStatusMsg('');
      }
    } catch {
      setStatusMsg(failed);
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      data-testid="viral-milan-card-modal"
      className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-lg rounded-3xl border-2 border-pink-400/55 bg-gradient-to-b from-cosmic-900 via-cosmic-950 to-cosmic-900 p-4 sm:p-5 shadow-2xl max-h-[92vh] flex flex-col gap-3.5 overflow-hidden">
        <div className="flex items-center justify-between border-b border-pink-400/25 pb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-pink-500/20 border border-pink-400/45 flex items-center justify-center text-pink-300">
              <Heart className="w-4 h-4 fill-pink-400/40" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-100">
                {L(
                  'WhatsApp / Insta ଯୋଡ଼ି ମେଳକ ଷ୍ଟାଟସ୍ କାର୍ଡ',
                  'WhatsApp / Insta कपल मिलान स्टेटस कार्ड',
                  'WhatsApp / Insta Couple Match Card'
                )}
              </h3>
              <p className="text-[11px] text-slate-400">
                {L(
                  'ସାଥୀ ଓ ପରିବାର ସହ ସେୟାର ପାଇଁ HD କାର୍ଡ (QR ସହ)',
                  'पार्टनर व परिवार संग शेयर हेतु HD कार्ड (QR सहित)',
                  '1080×1350 HD Couple Card with Scannable App QR'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 border border-slate-700/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-center gap-2 flex-wrap">
          {(Object.keys(CARD_THEMES) as ViralMilanTheme[]).map((k) => {
            const item = CARD_THEMES[k];
            const active = theme === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setTheme(k)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-pink-400 to-amber-300 text-slate-950 border-pink-200 font-black shadow-md'
                    : 'bg-cosmic-950/80 text-slate-300 border-slate-700 hover:border-pink-400/50'
                }`}
              >
                <span className={`w-3 h-3 rounded-full bg-gradient-to-br ${item.swatch} border border-white/40`} />
                <span>{item.label[language]}</span>
              </button>
            );
          })}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto flex items-center justify-center bg-black/40 rounded-2xl p-2.5 border border-white/10">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="DivyaJyoti Couple Match Card Preview"
              className="max-h-[52vh] w-auto rounded-xl shadow-2xl border border-pink-400/30 object-contain"
            />
          ) : (
            <div className="py-16 text-xs text-slate-400">
              {L('କାର୍ଡ ପ୍ରସ୍ତୁତ ହେଉଛି…', 'कार्ड तैयार हो रहा है…', 'Rendering HD Couple Card…')}
            </div>
          )}
        </div>

        {statusMsg && (
          <div className="text-center text-xs font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 rounded-xl py-1.5 px-3">
            {statusMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleShare()}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 text-slate-950 font-black text-xs shadow-lg hover:brightness-105 cursor-pointer active:scale-95"
          >
            <MessageCircle className="w-4 h-4" />
            <span>
              {L('WhatsApp / Status ସେୟାର', 'WhatsApp / स्टेटस शेयर करें', 'Share on WhatsApp / Status')}
            </span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleDownload()}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-pink-400 via-amber-300 to-yellow-400 text-slate-950 font-black text-xs shadow-lg hover:brightness-105 cursor-pointer active:scale-95"
          >
            <Download className="w-4 h-4" />
            <span>{L('HD PNG ଡାଉନଲୋଡ୍', 'HD PNG डाउनलोड करें', 'Download HD PNG')}</span>
          </button>
        </div>

        {onOpenWeddingStudio && (
          <button
            type="button"
            data-testid="viral-card-upgrade-wedding-studio-btn"
            onClick={onOpenWeddingStudio}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-rose-600/30 via-amber-500/25 to-rose-600/30 border border-amber-300/60 text-amber-100 font-black text-xs hover:brightness-110 transition cursor-pointer"
          >
            {L(
              '💍 ଶୁଭ ବିବାହ ଓ ନିର୍ବନ୍ଧ (Sagai) କାର୍ଡ + 9:16 3D ଭିଡିଓ ଷ୍ଟୁଡିଓ ଖୋଲନ୍ତୁ →',
              '💍 सगाई व विवाह निमंत्रण कार्ड + 9:16 3D वीडियो स्टूडियो खोलें →',
              '💍 Open Full Wedding & Ring Ceremony Cards + 9:16 3D Video Studio →'
            )}
          </button>
        )}
      </div>
    </div>,
    document.body
  );
};
