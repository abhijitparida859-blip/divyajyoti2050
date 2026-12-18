import React, { useState } from 'react';
import { Bug } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { crashReportsAvailable, loadCrashReportsOn, saveCrashReportsOn } from '../../core/crash/crashReports';

/**
 * Settings switch for crash reports. Shown only in the Android app once Firebase is set up
 * (`available`), because nothing is sent anywhere else.
 */
export const CrashReportsSwitch: React.FC<{ language: Language; available?: boolean }> = ({
  language,
  available = crashReportsAvailable(),
}) => {
  const [on, setOn] = useState(loadCrashReportsOn);
  if (!available) return null;
  const pick = (t: Record<Language, string>) => t[language] ?? t.en;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      data-testid="settings-crash-reports"
      onClick={() => {
        saveCrashReportsOn(!on);
        setOn(!on);
      }}
      className="flex w-full min-h-[2.75rem] items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface p-4 text-left cursor-pointer"
    >
      <Bug className="w-6 h-6 shrink-0 text-dj-accent" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold">
          {pick({ or: 'ତ୍ରୁଟି ରିପୋର୍ଟ ପଠାନ୍ତୁ', hi: 'गड़बड़ी की रिपोर्ट भेजें', en: 'Send crash reports' })}
        </span>
        <span className="block text-sm leading-snug text-dj-muted">
          {pick({
            or: 'ଆପ୍ ହଠାତ୍ ବନ୍ଦ ହେଲେ କେବଳ ତ୍ରୁଟିର କୋଡ୍ ଓ ଫୋନ୍ ମଡେଲ୍ ଯାଏ। ନାମ, ଜନ୍ମ ବିବରଣୀ, କୁଣ୍ଡଳୀ କି ଫଟୋ କେବେ ନୁହେଁ।',
            hi: 'ऐप अचानक बंद हो तो सिर्फ़ गड़बड़ी का कोड और फ़ोन मॉडल जाता है। नाम, जन्म विवरण, कुण्डली या फ़ोटो कभी नहीं।',
            en: 'If the app stops suddenly, only the error code and phone model are sent. Never your name, birth details, Kundali or photos.',
          })}
        </span>
      </span>
      <span aria-hidden="true" className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? 'bg-dj-accent' : 'bg-dj-line'}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-[left] ${on ? 'left-6' : 'left-1'}`} />
      </span>
    </button>
  );
};
