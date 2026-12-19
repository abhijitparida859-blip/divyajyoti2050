import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import { getLocalizedNativeName } from '../../localization/nameTransliteration';
import { BirthChartData } from '../../types/jataka';
import { generateQrMatrix } from '../../core/qr/offlineQrGenerator';
import { savePosterImage, sharePosterImage } from '../../core/share/mobilePosterShare';
import { brandLogoUrl } from '../common/DivyaJyotiBrandLogo';
import { Download, MessageCircle, Sparkles, X } from 'lucide-react';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { APP_PLAY_STORE_URL } from '../../core/appLinks';

export type ViralCardTheme = 'cosmic_gold' | 'sindoor_maroon' | 'emerald_peacock';

interface Props {
  open: boolean;
  onClose: () => void;
  chartData: BirthChartData;
  birthPlaceLabel: string;
}

const PLAY_STORE_URL = APP_PLAY_STORE_URL;

const CARD_THEMES: Record<
  ViralCardTheme,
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
  cosmic_gold: {
    bgTop: '#060b26',
    bgMid: '#0d1538',
    bgBot: '#050819',
    borderOuter: '#fbbf24',
    borderInner: '#d97706',
    accent: '#fde047',
    accentSoft: '#fef08a',
    cardFill: 'rgba(15, 23, 52, 0.88)',
    cardStroke: 'rgba(251, 191, 36, 0.45)',
    label: { or: 'ବ୍ରହ୍ମାଣ୍ଡ ସ୍ୱର୍ଣ୍ଣ', hi: 'ब्रह्मांड स्वर्ण', en: 'Cosmic Gold' },
    swatch: 'from-indigo-950 via-amber-500 to-yellow-300',
  },
  sindoor_maroon: {
    bgTop: '#2b050d',
    bgMid: '#4c0816',
    bgBot: '#1f0309',
    borderOuter: '#fcd34d',
    borderInner: '#f59e0b',
    accent: '#fde047',
    accentSoft: '#fed7aa',
    cardFill: 'rgba(58, 8, 19, 0.88)',
    cardStroke: 'rgba(252, 211, 77, 0.48)',
    label: { or: 'ସିନ୍ଦୂର ମେରୁନ୍', hi: 'सिंदूर मैरून', en: 'Sacred Sindoor' },
    swatch: 'from-rose-950 via-red-700 to-amber-300',
  },
  emerald_peacock: {
    bgTop: '#022c22',
    bgMid: '#064e3b',
    bgBot: '#021f18',
    borderOuter: '#fcd34d',
    borderInner: '#10b981',
    accent: '#fde047',
    accentSoft: '#a7f3d0',
    cardFill: 'rgba(4, 47, 46, 0.88)',
    cardStroke: 'rgba(252, 211, 77, 0.45)',
    label: { or: 'ମୟୂର ମରକତ', hi: 'मयूर पन्ना', en: 'Royal Peacock' },
    swatch: 'from-emerald-950 via-teal-600 to-amber-300',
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

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let cur = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${cur} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      cur = candidate;
    } else {
      lines.push(cur);
      cur = words[i];
      if (lines.length >= maxLines - 1) {
        const rest = [cur, ...words.slice(i + 1)].join(' ');
        let trimmed = rest;
        while (trimmed.length > 4 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
          trimmed = trimmed.slice(0, -2);
        }
        cur = trimmed === rest ? rest : `${trimmed}…`;
        break;
      }
    }
  }
  lines.push(cur);
  return lines.slice(0, maxLines);
}

export const ViralKundaliCardModal: React.FC<Props> = ({
  open,
  onClose,
  chartData,
  birthPlaceLabel,
}) => {
  const { language, tRashi, tGraha, tNakshatra, formatNumber } = useI18n();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [theme, setTheme] = useState<ViralCardTheme>('cosmic_gold');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const displayNative =
    getLocalizedNativeName(chartData.nativeName, language) || chartData.nativeName;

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

      // 1. Royal Gradient Background
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, pal.bgTop);
      grad.addColorStop(0.5, pal.bgMid);
      grad.addColorStop(1, pal.bgBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Subtle Sacred Mandala Aura Rings
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.08)';
      ctx.lineWidth = 2;
      for (const rad of [220, 340, 460]) {
        ctx.beginPath();
        ctx.arc(W / 2, 260, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // 2. Double Royal Temple Frame
      drawRoundedRect(ctx, 26, 26, W - 52, H - 52, 34);
      ctx.strokeStyle = pal.borderOuter;
      ctx.lineWidth = 5;
      ctx.stroke();

      drawRoundedRect(ctx, 40, 40, W - 80, H - 80, 26);
      ctx.strokeStyle = pal.borderInner;
      ctx.lineWidth = 2;
      ctx.stroke();

      // 3. Load Official Brand Crest Image + Optional Native Portrait Photo safely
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

      let nativePhotoImg: HTMLImageElement | null = null;
      if (chartData.photoDataUrl) {
        try {
          nativePhotoImg = await new Promise<HTMLImageElement>((resolve, reject) => {
            const im = new Image();
            im.onload = () => resolve(im);
            im.onerror = () => reject(new Error('native photo load failed'));
            im.src = chartData.photoDataUrl!;
          });
        } catch {
          nativePhotoImg = null;
        }
      }

      if (typeof document !== 'undefined' && 'fonts' in document) {
        try {
          await (document as Document & { fonts: { ready: Promise<unknown> } }).fonts.ready;
        } catch {
          /* ignore font load wait error */
        }
      }

      if (cancelled) return;

      // Top Invocation + Crest
      ctx.textAlign = 'center';
      ctx.fillStyle = pal.accentSoft;
      ctx.font = `700 24px ${fontStack}`;
      ctx.fillText(
        L('॥ ଓଁ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ ॥', '॥ ॐ श्री गणेशाय नमः ॥', 'OM SHRI GANESHAYA NAMAH'),
        W / 2,
        92
      );

      if (logoImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(W / 2, 162, 48, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(logoImg, W / 2 - 48, 114, 96, 96);
        ctx.restore();

        ctx.beginPath();
        ctx.arc(W / 2, 162, 50, 0, Math.PI * 2);
        ctx.strokeStyle = pal.borderOuter;
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }

      ctx.fillStyle = pal.accent;
      ctx.font = `800 30px ${fontStack}`;
      ctx.fillText(
        L(
          'ଦିବ୍ୟଜ୍ୟୋତି • ବୈଦିକ ଜନ୍ମ କୁଣ୍ଡଳୀ କାର୍ଡ',
          'दिव्यज्योति • वैदिक जन्म कुण्डली कार्ड',
          'DIVYAJYOTI • VEDIC KUNDALI DESTINY CARD'
        ),
        W / 2,
        252
      );

      // 4. Native Name, Optional Portrait Photo & Birth Info Hero Box
      drawRoundedRect(ctx, 72, 280, W - 144, 158, 24);
      ctx.fillStyle = pal.cardFill;
      ctx.fill();
      ctx.strokeStyle = pal.cardStroke;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      const dobRaw = chartData.dateTime.slice(0, 10);
      const hhNum = Number(chartData.dateTime.slice(11, 13)) || 0;
      const mmStr = chartData.dateTime.slice(14, 16) || '00';
      const ssNum = chartData.dateTime.length >= 19 ? Number(chartData.dateTime.slice(17, 19)) || 0 : 0;
      const hh12 = hhNum % 12 || 12;
      const ampmLabel = hhNum >= 12 ? L('ଅପରାହ୍ନ', 'अपराह्न', 'PM') : L('ପୂର୍ବାହ୍ନ', 'पूर्वाह्न', 'AM');
      const tobFormatted = `${formatNumber(String(hh12).padStart(2, '0'))}:${formatNumber(mmStr)}${
        ssNum > 0 ? `:${formatNumber(String(ssNum).padStart(2, '0'))}` : ''
      } ${ampmLabel}`;

      if (nativePhotoImg) {
        const cx = 156;
        const cy = 359;
        const r = 56;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(nativePhotoImg, cx - r, cy - r, r * 2, r * 2);
        ctx.restore();

        // Double royal gold portrait ring
        ctx.beginPath();
        ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
        ctx.strokeStyle = pal.borderOuter;
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffffff';
        ctx.font = `900 46px ${fontStack}`;
        const nameLines = wrapCanvasText(ctx, displayNative, W - 336, 1);
        ctx.fillText(nameLines[0], 238, 350);

        ctx.fillStyle = pal.accentSoft;
        ctx.font = `600 24px ${fontStack}`;
        const metaLine = wrapCanvasText(
          ctx,
          `${formatNumber(dobRaw)} • ${tobFormatted} • ${birthPlaceLabel}`,
          W - 336,
          1
        )[0];
        ctx.fillText(metaLine, 238, 404);
        ctx.textAlign = 'center';
      } else {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = `900 50px ${fontStack}`;
        const nameLines = wrapCanvasText(ctx, displayNative, W - 200, 1);
        ctx.fillText(nameLines[0], W / 2, 350);

        ctx.fillStyle = pal.accentSoft;
        ctx.font = `600 25px ${fontStack}`;
        const metaLine = wrapCanvasText(
          ctx,
          `${formatNumber(dobRaw)} • ${tobFormatted} • ${birthPlaceLabel}`,
          W - 190,
          1
        )[0];
        ctx.fillText(metaLine, W / 2, 405);
      }

      // 5. Three Core Astrological Pillars (Rashi, Lagna, Nakshatra)
      const colW = (W - 144 - 32) / 3;
      const pillars = [
        {
          k: L('ଜନ୍ମ ରାଶି', 'जन्म राशि', 'MOON RASHI'),
          v: tRashi(chartData.planets.Chandra.sign),
          sub: L('ଚନ୍ଦ୍ର ସ୍ଥିତି', 'चन्द्र स्थिति', 'Lunar Sign'),
        },
        {
          k: L('ଜନ୍ମ ଲଗ୍ନ', 'जन्म लग्न', 'ASCENDANT'),
          v: tRashi(chartData.ascendantSign),
          sub: `${formatNumber(chartData.ascendantDegree.toFixed(1))}°`,
        },
        {
          k: L('ଜନ୍ମ ନକ୍ଷତ୍ର', 'जन्म नक्षत्र', 'NAKSHATRA'),
          v: tNakshatra(chartData.planets.Chandra.nakshatra),
          sub: `${L('ପାଦ', 'पाद', 'Pada')} ${formatNumber(chartData.planets.Chandra.pada)}`,
        },
      ];

      pillars.forEach((p, idx) => {
        const px = 72 + idx * (colW + 16);
        const py = 462;
        drawRoundedRect(ctx, px, py, colW, 164, 22);
        ctx.fillStyle = pal.cardFill;
        ctx.fill();
        ctx.strokeStyle = pal.cardStroke;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = pal.accent;
        ctx.font = `800 22px ${fontStack}`;
        ctx.fillText(p.k, px + colW / 2, py + 44);

        ctx.fillStyle = '#ffffff';
        ctx.font = `900 32px ${fontStack}`;
        const vLine = wrapCanvasText(ctx, p.v, colW - 24, 1)[0];
        ctx.fillText(vLine, px + colW / 2, py + 96);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = `600 21px ${fontStack}`;
        ctx.fillText(p.sub, px + colW / 2, py + 138);
      });

      // 6. Active Mahadasha + Top Shastric Rajayogas Box
      drawRoundedRect(ctx, 72, 650, W - 144, 232, 24);
      ctx.fillStyle = pal.cardFill;
      ctx.fill();
      ctx.strokeStyle = pal.cardStroke;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = pal.accent;
      ctx.font = `800 24px ${fontStack}`;
      ctx.fillText(
        L(
          '✦ ପ୍ରମୁଖ ଶାସ୍ତ୍ରୀୟ ରାଜଯୋଗ ଓ ବର୍ତ୍ତମାନ ଦଶା',
          '✦ प्रमुख शास्त्रीय राजयोग व वर्तमान दशा',
          '✦ KEY SHASTRIC YOGAS & ACTIVE DASHA'
        ),
        104,
        698
      );

      const mahaText = `${L('ବର୍ତ୍ତମାନ ଦଶା:', 'वर्तमान दशा:', 'Active Dasha:')} ${tGraha(
        chartData.currentDasha.mahadasha
      )} / ${tGraha(chartData.currentDasha.antardasha)}`;
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 27px ${fontStack}`;
      ctx.fillText(mahaText, 104, 748);

      const topYogas = chartData.yogas
        .filter((y) => y.type === 'Rajayoga' || y.type === 'Auspicious')
        .slice(0, 2);
      const yogaLine1 = topYogas[0]
        ? `★ ${topYogas[0].name[language]}`
        : `★ ${L('ଶୁଭ କର୍ମ-ଧର୍ମ ସମନ୍ୱୟ ଯୋଗ', 'शुभ धर्म-कर्म समन्वय योग', 'Auspicious Dharma-Karma Alignment')}`;
      const yogaLine2 = topYogas[1]
        ? `★ ${topYogas[1].name[language]}`
        : `★ ${L('ଷଡ଼ବଳ ଶ୍ରେଷ୍ଠ ଗ୍ରହ:', 'षड्बल श्रेष्ठ ग्रह:', 'Strongest Graha:')} ${tGraha(
            chartData.shadbala.strongestPlanet
          )}`;

      ctx.fillStyle = pal.accentSoft;
      ctx.font = `700 25px ${fontStack}`;
      ctx.fillText(wrapCanvasText(ctx, yogaLine1, W - 210, 1)[0], 104, 802);
      ctx.fillText(wrapCanvasText(ctx, yogaLine2, W - 210, 1)[0], 104, 848);

      // 7. Safe Lucky Gemstone + Lucky Color / Number / Mantra Box
      drawRoundedRect(ctx, 72, 906, W - 144, 178, 24);
      ctx.fillStyle = pal.cardFill;
      ctx.fill();
      ctx.strokeStyle = pal.cardStroke;
      ctx.lineWidth = 2;
      ctx.stroke();

      const primaryGem = chartData.remedies.gemstones[0];
      const gemLabel = primaryGem
        ? `${primaryGem.gemstone[language]} (${tGraha(primaryGem.rulingPlanet)})`
        : L('ମନ୍ତ୍ର ସାଧନା', 'मंत्र साधना', 'Vedic Mantra');

      ctx.fillStyle = pal.accent;
      ctx.font = `800 23px ${fontStack}`;
      ctx.fillText(
        L('✦ ଶୁଭ ରତ୍ନ, ରଙ୍ଗ ଓ ଭାଗ୍ୟ ସୂତ୍ର', '✦ शुभ रत्न, रंग व भाग्य सूत्र', '✦ LUCKY GEMSTONE, COLOR & KEY'),
        104,
        950
      );

      ctx.fillStyle = '#ffffff';
      ctx.font = `700 26px ${fontStack}`;
      const gemRow = `${L('ଶୁଭ ରତ୍ନ:', 'शुभ रत्न:', 'Lucky Gem:')} ${gemLabel}`;
      ctx.fillText(wrapCanvasText(ctx, gemRow, W - 210, 1)[0], 104, 998);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = `600 24px ${fontStack}`;
      const luckyRow = `${L('ଶୁଭ ରଙ୍ଗ:', 'शुभ रंग:', 'Color:')} ${
        chartData.dailyGuide.luckyGuidelines.color[language]
      }  •  ${L('ଶୁଭ ଅଙ୍କ:', 'शुभ अंक:', 'No:')} ${formatNumber(
        chartData.dailyGuide.luckyGuidelines.number
      )}  •  ${L('ଦିଗ:', 'दिशा:', 'Dir:')} ${
        chartData.dailyGuide.luckyGuidelines.direction[language]
      }`;
      ctx.fillText(wrapCanvasText(ctx, luckyRow, W - 210, 1)[0], 104, 1048);

      // 8. Viral Acquisition Footer + Real Scannable Play Store QR Matrix
      drawRoundedRect(ctx, 72, 1108, W - 144, 174, 24);
      ctx.fillStyle = 'rgba(255, 251, 235, 0.96)';
      ctx.fill();
      ctx.strokeStyle = pal.borderOuter;
      ctx.lineWidth = 3;
      ctx.stroke();

      const qrMatrix = generateQrMatrix(PLAY_STORE_URL);
      const qN = qrMatrix.length;
      const qrBoxSize = 136;
      const qrX = W - 72 - qrBoxSize - 22;
      const qrY = 1108 + 19;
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
      ctx.fillStyle = '#7c2d12';
      ctx.font = `900 28px ${fontStack}`;
      ctx.fillText(
        L(
          'ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ',
          'दिव्यज्योति वैदिक पंचांग',
          'DivyaJyoti Vedic Panchang'
        ),
        102,
        1162
      );

      ctx.fillStyle = '#1c1917';
      ctx.font = `700 22px ${fontStack}`;
      ctx.fillText(
        L(
          'ନିଜର ମାଗଣା ସଠିକ୍ ଜନ୍ମ କୁଣ୍ଡଳୀ (୧୯୦୦–୨୧୫୦) ତିଆରି କରନ୍ତୁ!',
          'अपनी मुफ़्त सटीक जन्म कुण्डली (१९००–२१५०) अभी बनाएँ!',
          'Create Your Free Authentic Kundali (1900–2150)!'
        ),
        102,
        1206
      );

      ctx.fillStyle = '#b45309';
      ctx.font = `800 21px ${fontStack}`;
      ctx.fillText(
        L(
          'Google Play ରୁ ଡାଉନଲୋଡ୍ ପାଇଁ QR ସ୍କାନ୍ କରନ୍ତୁ →',
          'Google Play से ऐप पाने हेतु QR स्कैन करें →',
          'Scan QR to Download Free on Google Play →'
        ),
        102,
        1250
      );

      setPreviewUrl(canvas.toDataURL('image/png'));
    };

    void renderCard();
    return () => {
      cancelled = true;
    };
  }, [open, theme, chartData, birthPlaceLabel, language, displayNative, formatNumber, tGraha, tNakshatra, tRashi]);

  useBackToClose(open, 'kundali-whatsapp-card', onClose);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const getCardDataUrl = (): string | null => {
    const canvas = canvasRef.current;
    if (canvas) {
      try {
        return canvas.toDataURL('image/png', 0.96);
      } catch {
        /* fallback to previewUrl */
      }
    }
    return previewUrl || null;
  };

  const safeFileName = () => {
    const clean = (displayNative || 'Kundali')
      .normalize('NFC')
      .replace(/[^\p{L}\p{M}\p{N}_-]+/gu, '_')
      .replace(/^_+|_+$/g, '') || 'Kundali';
    return `DivyaJyoti-Kundali-Card-${clean}.png`;
  };

  const handleDownloadPng = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const dataUrl = getCardDataUrl();
      if (!dataUrl) {
        setStatusMsg(L('କାର୍ଡ ଚିତ୍ର ପ୍ରସ୍ତୁତ ହୋଇପାରିଲା ନାହିଁ।', 'कार्ड चित्र तैयार नहीं हो सका।', 'Could not prepare card image.'));
        return;
      }
      const res = await savePosterImage(dataUrl, safeFileName());
      setStatusMsg(
        res === 'native_android'
          ? L(
              '✓ HD କୁଣ୍ଡଳୀ କାର୍ଡ ଗ୍ୟାଲେରୀରେ (Pictures/DivyaJyoti) ସେଭ୍ ହେଲା!',
              '✓ HD कुण्डली कार्ड गैलरी (Pictures/DivyaJyoti) में सहेजा गया!',
              '✓ HD Kundali Card saved to Gallery (Pictures/DivyaJyoti)!'
            )
          : L(
              '✓ HD କୁଣ୍ଡଳୀ କାର୍ଡ ଡାଉନଲୋଡ୍ ହେଲା!',
              '✓ HD कुण्डली कार्ड डाउनलोड हो गया!',
              '✓ HD Kundali Card Downloaded!'
            )
      );
    } catch {
      setStatusMsg(L('PNG ସେଭ୍ କରିବାରେ ତ୍ରୁଟି ହେଲା।', 'PNG सहेजने में त्रुटि हुई।', 'Could not save PNG image.'));
    } finally {
      setBusy(false);
    }
  };

  const handleWhatsAppShare = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const dataUrl = getCardDataUrl();
      if (!dataUrl) {
        setStatusMsg(L('କାର୍ଡ ଚିତ୍ର ପ୍ରସ୍ତୁତ ହୋଇପାରିଲା ନାହିଁ।', 'कार्ड चित्र तैयार नहीं हो सका।', 'Could not prepare card image.'));
        return;
      }
      const fileName = safeFileName();
      const shareCaption = L(
        `✨ ${displayNative} — ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ଜନ୍ମ କୁଣ୍ଡଳୀ କାର୍ଡ (${tRashi(
          chartData.planets.Chandra.sign
        )} ରାଶି • ${tRashi(chartData.ascendantSign)} ଲଗ୍ନ)\nନିଜର ମାଗଣା ସଠିକ୍ ଜନ୍ମ କୁଣ୍ଡଳୀ ତିଆରି କରନ୍ତୁ: ${PLAY_STORE_URL}`,
        `✨ ${displayNative} — दिव्यज्योति वैदिक जन्म कुण्डली कार्ड (${tRashi(
          chartData.planets.Chandra.sign
        )} राशि • ${tRashi(chartData.ascendantSign)} लग्न)\nअपनी मुफ़्त सटीक जन्म कुण्डली यहाँ बनाएँ: ${PLAY_STORE_URL}`,
        `✨ ${displayNative} — DivyaJyoti Vedic Kundali Card (${tRashi(
          chartData.planets.Chandra.sign
        )} Rashi • ${tRashi(chartData.ascendantSign)} Lagna)\nCreate your free authentic Kundali on Google Play: ${PLAY_STORE_URL}`
      );

      const res = await sharePosterImage({
        dataUrl,
        fileName,
        title: displayNative,
        caption: shareCaption,
      });

      if (res === 'cancelled') {
        setStatusMsg(L('ସେୟାର ବାତିଲ୍ କରାଗଲା।', 'शेयर रद्द किया गया।', 'Share cancelled.'));
      } else if (res === 'native_android' || res === 'web_share') {
        setStatusMsg(L('✓ ସଫଳତାର ସହ ସେୟାର ହେଲା!', '✓ सफलतापूर्वक शेयर किया गया!', '✓ Shared successfully!'));
      } else {
        setStatusMsg(
          L(
            '✓ କାର୍ଡ ଡାଉନଲୋଡ୍ ହେଲା! WhatsApp ରେ ଫଟୋ ଆଟାଚ୍ କରି ପଠାନ୍ତୁ।',
            '✓ कार्ड डाउनलोड हुआ! WhatsApp में इमेज अटैच कर स्टेटस/चैट पर भेजें।',
            '✓ Card saved! Attach the PNG in WhatsApp chat or Status.'
          )
        );
      }
    } catch {
      setStatusMsg(L('କାର୍ଡ ସେୟାର କରିବାରେ ତ୍ରୁଟି ହେଲା।', 'कार्ड शेयर करने में त्रुटि हुई।', 'Could not share Kundali card.'));
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={L('WhatsApp ଶୁଭ କୁଣ୍ଡଳୀ ଷ୍ଟାଟସ୍ କାର୍ଡ', 'WhatsApp शुभ कुण्डली स्टेटस कार्ड', 'WhatsApp Royal Kundali Destiny Card')}
      data-testid="viral-kundali-card-modal"
      className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-lg rounded-3xl dj-gloss border border-dj-line bg-dj-surface text-dj-text p-4 sm:p-5 shadow-2xl max-h-[92vh] flex flex-col gap-3.5 overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between border-b border-dj-line pb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-dj-good/15 border border-dj-good/35 flex items-center justify-center text-dj-good">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-dj-text">
                {L(
                  'WhatsApp ଶୁଭ କୁଣ୍ଡଳୀ ଷ୍ଟାଟସ୍ କାର୍ଡ',
                  'WhatsApp शुभ कुण्डली स्टेटस कार्ड',
                  'WhatsApp Royal Kundali Destiny Card'
                )}
              </h3>
              <p className="text-[0.6875rem] text-dj-muted">
                {L(
                  'ପରିବାର ଓ ବନ୍ଧୁଙ୍କ ସହ ସେୟାର ପାଇଁ HD କାର୍ଡ (QR ସହ)',
                  'परिवार व मित्रों संग शेयर हेतु HD कार्ड (QR सहित)',
                  '1080×1350 HD Status Card with Scannable App QR'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
            className="p-2 min-w-[2.75rem] min-h-[2.75rem] flex items-center justify-center rounded-xl text-dj-muted hover:text-dj-text hover:bg-dj-surface-2 border border-dj-line cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Royal Theme Swatches */}
        <div className="shrink-0 flex items-center justify-center gap-2 flex-wrap">
          {(Object.keys(CARD_THEMES) as ViralCardTheme[]).map((k) => {
            const item = CARD_THEMES[k];
            const active = theme === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setTheme(k)}
                className={`flex items-center gap-1.5 min-h-[2.75rem] px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-dj-accent text-dj-on-accent border-dj-accent font-black shadow-md'
                    : 'bg-dj-surface-2 text-dj-text border-dj-line hover:border-dj-accent/50'
                }`}
              >
                <span className={`w-3 h-3 rounded-full bg-gradient-to-br ${item.swatch} border border-dj-line`} />
                <span>{item.label[language]}</span>
              </button>
            );
          })}
        </div>

        {/* Live Card Preview */}
        <div className="flex-1 min-h-0 overflow-y-auto flex items-center justify-center bg-dj-surface-2 rounded-2xl p-2.5 border border-dj-line">
          {previewUrl ? (
            <img
              data-testid="viral-kundali-card-preview-img"
              data-has-native-photo={Boolean(chartData.photoDataUrl)}
              src={previewUrl}
              alt="DivyaJyoti Kundali Destiny Card Preview"
              className="max-h-[52vh] w-auto rounded-xl shadow-2xl border border-dj-line object-contain"
            />
          ) : (
            <div className="py-16 text-xs text-dj-muted">
              {L('କାର୍ଡ ପ୍ରସ୍ତୁତ ହେଉଛି…', 'कार्ड तैयार हो रहा है…', 'Rendering HD Card…')}
            </div>
          )}
        </div>

        {statusMsg && (
          <div className="shrink-0 text-center text-xs font-bold text-dj-good bg-dj-good/10 border border-dj-good/30 rounded-xl py-1.5 px-3">
            {statusMsg}
          </div>
        )}

        {/* Action Buttons */}
        <div className="shrink-0 grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleWhatsAppShare()}
            className="flex items-center justify-center gap-2 min-h-[2.75rem] px-4 py-2.5 rounded-xl bg-dj-good text-dj-surface font-black text-xs shadow-lg hover:brightness-105 cursor-pointer active:scale-95"
          >
            <MessageCircle className="w-4 h-4" />
            <span>
              {L('WhatsApp / Status ସେୟାର', 'WhatsApp / स्टेटस शेयर करें', 'Share on WhatsApp / Status')}
            </span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleDownloadPng()}
            className="flex items-center justify-center gap-2 min-h-[2.75rem] px-4 py-2.5 rounded-xl bg-dj-accent text-dj-on-accent font-black text-xs shadow-lg hover:brightness-105 cursor-pointer active:scale-95"
          >
            <Download className="w-4 h-4" />
            <span>{L('HD PNG ଡାଉନଲୋଡ୍', 'HD PNG डाउनलोड करें', 'Download HD PNG')}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
