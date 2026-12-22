import React from 'react';
import { HardDrive } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { localDigits } from '../../core/daily/dailyCommon';
import { lastBackupAt } from '../../core/backup/googleDrive';
import { VAULT_KEY, bigStoreReady, bigStoreSize, loadBigList } from '../../core/storage/bigStore';

/** What is kept on this phone, in plain counts. Nothing while the big store is not in use. */
export const KeptOnPhone: React.FC<{ language: Language }> = ({ language }) => {
  if (!bigStoreReady()) return null;
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const n = (v: number | string) => localDigits(language === 'or' ? 'or' : language === 'hi' ? 'hi' : 'en', v);
  const { chars, photos } = bigStoreSize();
  const parts = [
    [loadBigList(VAULT_KEY).length, L('କୁଣ୍ଡଳୀ', 'कुण्डली', 'Kundalis')],
    [loadBigList('divyajyoti_milan_saved_v1').length, L('ଯୋଡ଼ି', 'जोड़ी', 'couples')],
    [loadBigList('divyajyoti_palm_readings_v2').length, L('ହାତ ପଢ଼ା', 'हस्तरेखा', 'palm readings')],
    [photos, L('ଫଟୋ', 'फ़ोटो', 'photos')],
  ] as [number, string][];
  const some = parts.filter(([c]) => c > 0);
  const mb = chars / 1_000_000;
  return (
    <div data-testid="settings-kept" className="flex items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface px-4 py-3">
      <HardDrive className="h-6 w-6 shrink-0 text-dj-accent" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold">{L('ଏହି ଫୋନରେ ସେଭ୍ ଅଛି', 'इस फ़ोन में सहेजा है', 'Kept on this phone')}</span>
        <span className="block text-sm leading-snug text-dj-muted">
          {some.length
            ? `${some.map(([c, name]) => `${n(c)} ${name}`).join(' · ')} · ${mb < 0.1 ? L('୦.୧ MB ରୁ କମ୍', '०.१ MB से कम', 'under 0.1 MB') : `${n(mb.toFixed(1))} MB`}`
            : L('ଏପର୍ଯ୍ୟନ୍ତ କିଛି ନାହିଁ', 'अभी कुछ नहीं', 'Nothing yet')}
        </span>
        {some.length > 0 && !lastBackupAt() && (
          <span className="mt-0.5 block text-sm leading-snug text-dj-accent" data-testid="settings-kept-only">
            {L('କେବଳ ଏହି ଫୋନରେ। ଆପ୍ ହଟାଇଲେ ଚାଲିଯିବ।', 'सिर्फ़ इसी फ़ोन में। ऐप हटाने पर चला जाएगा।', 'Only on this phone. Lost if the app is removed.')}
          </span>
        )}
      </span>
    </div>
  );
};
