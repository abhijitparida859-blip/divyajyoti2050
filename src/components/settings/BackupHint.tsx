import React, { useEffect, useState } from 'react';
import { CloudUpload, X } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { backupHint, backupHintSeen, type HintKind } from '../../core/backup/autoBackup';

/** Only one small note at a time on the page. */
const OTHERS = '[data-testid="location-guess-banner"],[data-testid="travel-location-banner"],[data-testid="storage-notice"]';

/**
 * "Kept only on this phone": said once, after the user has saved the first thing of their own, never
 * when the app opens for the first time. Again only when much more has come together (a month later at
 * the earliest), or when the backup is on and has not worked for a week.
 */
export const BackupHint: React.FC<{ enabled: boolean; page: string; onOpen: () => void; show?: HintKind }> = ({ enabled, page, onOpen, show }) => {
  const { language } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [kind, setKind] = useState<HintKind | null>(show ?? null);

  useEffect(() => {
    if (!enabled || kind) return;
    const look = () => {
      if (document.visibilityState === 'hidden' || document.querySelector(OTHERS)) return;
      setKind(backupHint());
    };
    const first = window.setTimeout(look, 2500);
    const each = window.setInterval(look, 20_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(each);
    };
  }, [enabled, page, kind]);

  if (!enabled || !kind) return null;
  const close = () => {
    backupHintSeen();
    setKind(null);
  };

  return (
    <div
      role="status"
      data-testid="backup-hint"
      data-kind={kind}
      style={{ bottom: 'calc(var(--dj-bottom-nav-h, 4.5rem) + var(--dj-peek-h, 0px) + 0.75rem)' }}
      className="dj-page dj-float-note fixed inset-x-3 z-[9988] mx-auto max-w-md rounded-2xl border border-dj-accent/60 bg-dj-surface p-3.5 text-dj-text shadow-[0_10px_30px_rgba(0,0,0,0.35)] print:hidden"
    >
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-dj-accent/15 text-dj-accent">
          <CloudUpload className="h-6 w-6" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-base font-semibold leading-snug">
            {kind === 'stopped'
              ? L('ବ୍ୟାକଅପ୍ କିଛି ଦିନରୁ ହୋଇନାହିଁ', 'बैकअप कुछ दिनों से नहीं हुआ', 'No backup for some days')
              : L('ଏହା କେବଳ ଏହି ଫୋନରେ ଅଛି', 'यह सिर्फ़ इसी फ़ोन में है', 'This is only on this phone')}
          </p>
          <p className="text-[0.8125rem] leading-snug text-dj-muted">
            {kind === 'stopped'
              ? L('ଥରେ ଖୋଲି ଦେଖନ୍ତୁ, Google ପୁଣି ଅନୁମତି ମାଗୁଥାଇପାରେ।', 'एक बार खोलकर देखें, Google फिर से अनुमति माँग रहा हो सकता है।', 'Open it once: Google may be asking for permission again.')
              : L(
                  'ଆପଣ ଯାହା ସେଭ୍ କଲେ, ଫୋନ୍ ହଜିଲେ ବା ଆପ୍ ହଟାଇଲେ ଚାଲିଯିବ। ଆପଣଙ୍କ ନିଜ Google Drive ରେ ଏକ କପି ରଖନ୍ତୁ।',
                  'आपने जो सहेजा है, वह फ़ोन खोने या ऐप हटाने पर चला जाएगा। अपनी Google Drive में एक कॉपी रखें।',
                  'What you saved is lost if the phone is lost or the app is removed. Keep a copy in your own Google Drive.'
                )}
          </p>
        </div>
        <button
          type="button"
          onClick={close}
          data-testid="backup-hint-close"
          aria-label={L('ପରେ', 'बाद में', 'Later')}
          className="-mr-1 -mt-1 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-dj-muted hover:bg-dj-surface-2"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <button
        type="button"
        data-testid="backup-hint-open"
        onClick={() => {
          close();
          onOpen();
        }}
        className="mt-3 flex min-h-[2.75rem] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-dj-accent text-sm font-semibold text-dj-on-accent active:scale-95"
      >
        <CloudUpload className="h-4 w-4" aria-hidden="true" />
        {kind === 'stopped' ? L('ବ୍ୟାକଅପ୍ ଖୋଲନ୍ତୁ', 'बैकअप खोलें', 'Open backup') : L('ବ୍ୟାକଅପ୍ ଚାଲୁ କରନ୍ତୁ', 'बैकअप चालू करें', 'Switch on backup')}
      </button>
    </div>
  );
};
