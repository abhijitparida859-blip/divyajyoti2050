// WhatsApp card of a palm reading (1080 × 1350). It shows only what the reading holds: the
// hand as an old engraving with what was picked beside it, three sentences of the books about it, plain counts, the books the meanings come from and
// one line that palm reading is a tradition. No verdict, no yoga, no stamp of approval.
import React, { useEffect, useState } from 'react';
import { MessageCircle, Download } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { generateQrMatrix } from '../../core/qr/offlineQrGenerator';
import { brandLogoUrl } from '../common/DivyaJyotiBrandLogo';
import { APP_PLAY_STORE_URL } from '../../core/appLinks';
import { BottomSheet } from '../ui/BottomSheet';
import { paintLabelledHand } from './look/handPicture';
import type { PalmReading } from './palmReading';
import { savePosterImage, sharePosterImage } from '../../core/share/mobilePosterShare';

export type ViralPalmTheme = 'gold' | 'indigo' | 'emerald';

export interface PalmCardLine {
  title: string;
  /** What the book says about it. */
  says: string;
}

interface Props {
  reading: PalmReading;
  open: boolean;
  onClose: () => void;
  nativeName: string;
  handLabel: string;
  shapeLabel: string;
  summary: string;
  lines: PalmCardLine[];
  sourcesLine: string;
  dateLabel: string;
  palmPhotoUrl?: string;
}

const CARD_THEMES: Record<ViralPalmTheme, { top: string; mid: string; bot: string; edge: string; accent: string; box: string; swatch: string; label: { or: string; hi: string; en: string } }> = {
  gold: {
    top: '#1d0d05',
    mid: '#4c1e09',
    bot: '#120703',
    edge: '#f59e0b',
    accent: '#fde68a',
    box: 'rgba(46, 18, 8, 0.85)',
    swatch: '#b45309',
    label: { or: 'ସୁନେଲି', hi: 'सुनहरा', en: 'Gold' },
  },
  indigo: {
    top: '#070b1e',
    mid: '#181a4a',
    bot: '#040610',
    edge: '#38bdf8',
    accent: '#fde68a',
    box: 'rgba(15, 23, 54, 0.85)',
    swatch: '#3730a3',
    label: { or: 'ନୀଳ', hi: 'नीला', en: 'Indigo' },
  },
  emerald: {
    top: '#051912',
    mid: '#0d3b2b',
    bot: '#03100b',
    edge: '#34d399',
    accent: '#fde68a',
    box: 'rgba(7, 45, 32, 0.85)',
    swatch: '#047857',
    label: { or: 'ସବୁଜ', hi: 'हरा', en: 'Green' },
  },
};

export const ViralPalmCardModal: React.FC<Props> = ({ reading, open, onClose, nativeName, handLabel, shapeLabel, summary, lines, sourcesLine, dateLabel, palmPhotoUrl }) => {
  const { language } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [theme, setTheme] = useState<ViralPalmTheme>('gold');
  const [dataUrl, setDataUrl] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    let cancelled = false;
    const render = async () => {
      const W = 1080;
      const H = 1350;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const pal = CARD_THEMES[theme];
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, pal.top);
      bg.addColorStop(0.5, pal.mid);
      bg.addColorStop(1, pal.bot);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = pal.edge;
      ctx.lineWidth = 5;
      ctx.strokeRect(24, 24, W - 48, H - 48);

      const sans = 'system-ui, "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif';
      const serif = 'Georgia, "Noto Serif Oriya", "Noto Serif Devanagari", serif';
      const fit = (text: string, x: number, y: number, maxW: number, px: number, weight: number, family: string) => {
        let size = px;
        ctx.font = `${weight} ${size}px ${family}`;
        while (size > 24 && ctx.measureText(text).width > maxW) {
          size -= 1;
          ctx.font = `${weight} ${size}px ${family}`;
        }
        ctx.fillText(text, x, y, maxW);
      };
      const box = (x: number, y: number, w: number, h: number) => {
        ctx.save();
        ctx.fillStyle = pal.box;
        ctx.strokeStyle = pal.edge;
        ctx.globalAlpha = 1;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 24);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };
      const loadImg = (src: string) =>
        new Promise<HTMLImageElement | null>(resolve => {
          const im = new Image();
          im.crossOrigin = 'anonymous';
          im.onload = () => resolve(im);
          im.onerror = () => resolve(null);
          im.src = src;
        });

      const logo = await loadImg(brandLogoUrl);
      if (logo) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(W - 122, 112, 50, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(logo, W - 172, 62, 100, 100);
        ctx.restore();
      }
      const safe = W - 180;
      ctx.textAlign = 'center';
      ctx.fillStyle = pal.accent;
      fit(L('ସାମୁଦ୍ରିକ ପରମ୍ପରା · ହସ୍ତରେଖା', 'सामुद्रिक परंपरा · हस्तरेखा', 'Samudrika tradition · Palm reading'), W / 2, 84, safe - 170, 28, 700, sans);
      ctx.fillStyle = '#ffffff';
      fit(nativeName.trim() || L('ମୋ ହାତ', 'मेरी हथेली', 'My palm'), W / 2, 144, safe - 170, 48, 800, serif);
      ctx.fillStyle = '#e2e8f0';
      fit(`${handLabel} · ${dateLabel}`, W / 2, 190, safe - 170, 28, 600, sans);

      if (palmPhotoUrl) {
        const p = await loadImg(palmPhotoUrl);
        if (p) {
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(72, 50, 112, 148, 16);
          ctx.clip();
          const k = Math.max(112 / p.width, 148 / p.height);
          ctx.drawImage(p, 72 + (112 - p.width * k) / 2, 50 + (148 - p.height * k) / 2, p.width * k, p.height * k);
          ctx.restore();
        }
      }
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(72, 216, W - 144, 636, 28);
      ctx.fillStyle = '#f8e9c6';
      ctx.fill();
      ctx.strokeStyle = pal.edge;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.clip();
      try {
        await paintLabelledHand(ctx, reading, language, 92, 224, W - 184, 620, 25);
      } catch {
        /* without the picture the card still has its words */
      }
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#ffffff';
      fit([shapeLabel, summary].filter(Boolean).join(' · '), W / 2, 892, W - 160, 28, 700, sans);
      // Name on the left, the sentence beside it in two lines; a longer one gets smaller letters, never a cut
      const rows = (text: string, maxW: number): string[] => {
        const out: string[] = [];
        for (const w of text.split(' ')) {
          const cur = out[out.length - 1];
          if (cur !== undefined && ctx.measureText(`${cur} ${w}`).width <= maxW) out[out.length - 1] = `${cur} ${w}`;
          else out.push(w);
        }
        return out;
      };
      lines.slice(0, 3).forEach((ln, i) => {
        const by = 912 + i * 76;
        box(72, by, W - 144, 68);
        ctx.textAlign = 'left';
        ctx.fillStyle = pal.accent;
        fit(ln.title, 94, by + 42, 216, 26, 800, sans);
        ctx.fillStyle = '#f1f5f9';
        let size = 25;
        let text = [ln.says];
        for (; size > 17; size--) {
          ctx.font = `600 ${size}px ${sans}`;
          text = rows(ln.says, W - 144 - 270);
          if (text.length <= 2) break;
        }
        text.forEach((t, n) => ctx.fillText(t, 326, by + (text.length === 1 ? 42 : 29 + n * 27)));
      });

      ctx.textAlign = 'center';
      ctx.fillStyle = '#cbd5e1';
      fit(sourcesLine, W / 2, 1164, W - 160, 24, 500, sans);
      fit(L('ପରମ୍ପରାର କଥା, ବିଜ୍ଞାନ ପ୍ରମାଣିତ ନୁହେଁ', 'परंपरा की बात है, विज्ञान से साबित नहीं', 'A tradition, not proven by science'), W / 2, 1194, W - 160, 24, 500, sans);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      fit(L('ଦିବ୍ୟଜ୍ୟୋତି ଆପରେ ନିଜ ହାତ ଦେଖନ୍ତୁ', 'दिव्यज्योति ऐप में अपनी हथेली देखें', 'See your own palm in the DivyaJyoti app'), 84, 1254, 730, 30, 700, sans);
      ctx.fillStyle = pal.accent;
      fit(L('ଆପ୍ ପାଇଁ QR ସ୍କାନ୍ କରନ୍ତୁ', 'ऐप के लिए QR स्कैन करें', 'Scan the QR for the app'), 84, 1294, 730, 26, 600, sans);
      const qr = generateQrMatrix(APP_PLAY_STORE_URL);
      const n = qr.length || 1;
      const size = 112;
      const qx = W - 64 - size;
      const qy = 1204;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(qx, qy, size, size, 14);
      ctx.fill();
      const pad = 8;
      const cell = (size - pad * 2) / n;
      ctx.fillStyle = '#090d16';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr[r][c]) ctx.fillRect(qx + pad + c * cell, qy + pad + r * cell, Math.ceil(cell), Math.ceil(cell));

      if (!cancelled) setDataUrl(canvas.toDataURL('image/png'));
    };
    void render();
    return () => {
      cancelled = true;
    };
    // L follows `language`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, theme, nativeName, handLabel, shapeLabel, summary, lines, sourcesLine, dateLabel, palmPhotoUrl, language, reading]);

  const fileName = `DivyaJyoti_Palm_${reading.date}.png`;
  const caption = `${L('ମୋ ହାତର ପଢ଼ା (ସାମୁଦ୍ରିକ ପରମ୍ପରା)', 'मेरी हथेली की पढ़ाई (सामुद्रिक परंपरा)', 'My palm reading (Samudrika tradition)')}\n${APP_PLAY_STORE_URL}`;

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={L('WhatsApp କାର୍ଡ', 'WhatsApp कार्ड', 'WhatsApp card')}
      closeLabel={L('ବନ୍ଦ', 'बंद करें', 'Close')}
      testId="palm-card-sheet"
      backKey="djPalmCard"
      footer={
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!dataUrl}
            onClick={() => void savePosterImage(dataUrl, fileName)}
            className="flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-xl border border-dj-line bg-dj-surface-2 px-3 text-sm font-semibold text-dj-text disabled:opacity-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {L('ସେଭ୍', 'सेव करें', 'Save')}
          </button>
          <button
            type="button"
            data-testid="palm-card-share"
            disabled={busy || !dataUrl}
            onClick={async () => {
              setBusy(true);
              try {
                await sharePosterImage({ dataUrl, fileName, title: fileName, caption });
              } finally {
                setBusy(false);
              }
            }}
            className="flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-xl bg-dj-accent px-3 text-sm font-bold text-dj-on-accent disabled:opacity-50"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            WhatsApp
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap justify-center gap-1.5">
          {(Object.keys(CARD_THEMES) as ViralPalmTheme[]).map(k => (
            <button
              key={k}
              type="button"
              aria-pressed={theme === k}
              onClick={() => setTheme(k)}
              className={`inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full border px-3 text-xs font-semibold ${
                theme === k ? 'border-dj-accent bg-dj-accent/15 text-dj-text' : 'border-dj-line bg-dj-surface text-dj-muted'
              }`}
            >
              <span className="h-3 w-3 rounded-full" style={{ background: CARD_THEMES[k].swatch }} />
              {CARD_THEMES[k].label[language]}
            </button>
          ))}
        </div>
        {dataUrl ? (
          <img src={dataUrl} alt="" className="mx-auto max-h-[55vh] w-full rounded-2xl object-contain" />
        ) : (
          <div className="grid h-64 place-items-center rounded-2xl bg-dj-surface-2 text-xs text-dj-muted">
            {L('କାର୍ଡ ତିଆରି ହେଉଛି…', 'कार्ड बन रहा है…', 'Making the card…')}
          </div>
        )}
      </div>
    </BottomSheet>
  );
};
