// Buttons and choices of the one-page papers (Japa, Dhyana, palm report, Muhurta sheet) in BookScreen.
import React from 'react';
import { Building2, Crown, Download, Loader2, Printer, Share2 } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { bookActionClass } from './BookScreen';

interface ActionsProps {
  busy: boolean;
  /** False: one ad first. */
  allowed: boolean;
  onSave: () => void;
  onShare: () => void;
  onPrint: () => void;
  saveTestId?: string;
}

export const CertificateActions: React.FC<ActionsProps> = ({ busy, allowed, onSave, onShare, onPrint, saveTestId }) => {
  const { language } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  return (
    <>
      <button type="button" data-testid={saveTestId} disabled={busy} onClick={onSave} className={bookActionClass(true)}>
        {busy ? <Loader2 className="h-5 w-5 shrink-0 animate-spin" aria-hidden="true" /> : <Download className="h-5 w-5 shrink-0" aria-hidden="true" />}
        {allowed ? L('PDF ସେଭ୍', 'PDF सेव', 'Save PDF') : L('PDF (୧ ବିଜ୍ଞାପନ)', 'PDF (१ विज्ञापन)', 'PDF (1 ad)')}
      </button>
      <button type="button" disabled={busy} onClick={onShare} className={bookActionClass()}>
        <Share2 className="h-5 w-5 shrink-0" aria-hidden="true" />
        {L('ପଠାନ୍ତୁ', 'भेजें', 'Send')}
      </button>
      <button type="button" disabled={busy} onClick={onPrint} className={bookActionClass()}>
        <Printer className="h-5 w-5 shrink-0" aria-hidden="true" />
        {L('ପ୍ରିଣ୍ଟ', 'प्रिंट', 'Print')}
      </button>
    </>
  );
};

interface PanelProps {
  themes: { id: string; dot: string; label: string }[];
  theme: string;
  onTheme: (id: string) => void;
  /** A clean paper without the stamp. */
  buy?: { label: string; onClick: () => void; testId?: string };
  pandit?: { label: string; onClick: () => void };
  children?: React.ReactNode;
}

export const CertificatePanel: React.FC<PanelProps> = ({ themes, theme, onTheme, buy, pandit, children }) => {
  const row = 'inline-flex min-h-[3rem] w-full items-center justify-center gap-2 rounded-2xl border border-dj-line bg-dj-surface px-3 text-sm font-semibold cursor-pointer';
  return (
    <div className="space-y-3">
      {children}
      <div className="grid grid-cols-2 gap-2">
        {themes.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={theme === t.id}
            onClick={() => onTheme(t.id)}
            className={`inline-flex min-h-[3rem] items-center gap-2 rounded-2xl border-2 px-3 text-left text-sm font-semibold cursor-pointer ${theme === t.id ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface'}`}
          >
            <span className={`h-5 w-5 shrink-0 rounded-full bg-gradient-to-br ${t.dot}`} />
            {t.label}
          </button>
        ))}
      </div>
      {buy && (
        <button type="button" data-testid={buy.testId} onClick={buy.onClick} className={row}>
          <Crown className="h-4 w-4 text-dj-accent" aria-hidden="true" />
          {buy.label}
        </button>
      )}
      {pandit && (
        <button type="button" onClick={pandit.onClick} className={row}>
          <Building2 className="h-4 w-4 text-dj-info" aria-hidden="true" />
          {pandit.label}
        </button>
      )}
    </div>
  );
};
