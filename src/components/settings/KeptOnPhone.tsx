import React from 'react';
import { HardDrive } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { localDigits } from '../../core/daily/dailyCommon';
import { lastBackupAt } from '../../core/backup/googleDrive';
import { anythingKeptHere, countsHere } from '../../core/backup/backupData';
import { bigStoreReady, bigStoreSize } from '../../core/storage/bigStore';
import { countText } from './countWords';

/** What is kept on this phone, in plain counts. Nothing while the big store is not in use. */
export const KeptOnPhone: React.FC<{ language: Language }> = ({ language }) => {
  if (!bigStoreReady()) return null;
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const n = (v: number | string) => localDigits(language === 'or' ? 'or' : language === 'hi' ? 'hi' : 'en', v);
  const { chars, photos } = bigStoreSize();
  const counts = countText(language, Object.values(countsHere()), photos);
  // Japa, meditation, a typed birth date…: kept too, though there is nothing to count
  const some = counts || (anythingKeptHere() ? L('ଆପଣଙ୍କ ଲେଖା ଓ ହିସାବ', 'आपकी भरी जानकारी और हिसाब', 'Your entries and records') : '');
  const mb = chars / 1_000_000;
  return (
    <div data-testid="settings-kept" className="flex items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface px-4 py-3">
      <HardDrive className="h-6 w-6 shrink-0 text-dj-accent" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold">{L('ଏହି ଫୋନରେ ସେଭ୍ ଅଛି', 'इस फ़ोन में सहेजा है', 'Kept on this phone')}</span>
        <span className="block text-sm leading-snug text-dj-muted">
          {some
            ? `${some} · ${mb < 0.1 ? L('୦.୧ MB ରୁ କମ୍', '०.१ MB से कम', 'under 0.1 MB') : `${n(mb.toFixed(1))} MB`}`
            : L('ଏପର୍ଯ୍ୟନ୍ତ କିଛି ନାହିଁ', 'अभी कुछ नहीं', 'Nothing yet')}
        </span>
        {some && !lastBackupAt() && (
          <span className="mt-0.5 block text-sm leading-snug text-dj-accent" data-testid="settings-kept-only">
            {L('କେବଳ ଏହି ଫୋନରେ। ଆପ୍ ହଟାଇଲେ ଚାଲିଯିବ।', 'सिर्फ़ इसी फ़ोन में। ऐप हटाने पर चला जाएगा।', 'Only on this phone. Lost if the app is removed.')}
          </span>
        )}
      </span>
    </div>
  );
};
