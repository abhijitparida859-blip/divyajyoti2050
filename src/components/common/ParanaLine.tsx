// One line under an Ekadashi: when to break the fast (core/panjika/ekadashiParana.ts).
import React from 'react';
import { useI18n } from '../../localization/i18n';
import { timeRange } from '../../core/ui/timeRange';
import { paranaClock, type EkadashiParana } from '../../core/panjika/ekadashiParana';

const MONTHS = {
  or: ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରିଲ୍', 'ମେ', 'ଜୁନ୍', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
} as const;

export const ParanaLine: React.FC<{ parana: EkadashiParana; testId?: string; className?: string }> = ({ parana, testId = 'ekadashi-parana', className = '' }) => {
  const { language, formatNumber, formatTime } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const lang = language === 'or' || language === 'hi' ? language : 'en';
  const date = `${formatNumber(parana.date.day)} ${MONTHS[lang][parana.date.month]}`;
  const span = timeRange(formatTime(paranaClock(parana.date, parana.from)), formatTime(paranaClock(parana.date, parana.to)));
  const why =
    parana.kind === 'aparahna'
      ? L('ସକାଳେ ହରିବାସର ଥିବାରୁ ମଧ୍ୟାହ୍ନ ପରେ', 'सुबह हरि वासर होने से मध्याह्न के बाद', 'after midday, as Hari Vasara lasts through the morning')
      : parana.kind === 'dwadashi'
        ? L('ଦ୍ୱାଦଶୀ ଶେଷ ପୂର୍ବରୁ', 'द्वादशी समाप्त होने से पहले', 'before Dwadashi ends')
        : '';
  return (
    <span data-testid={testId} className={`block text-sm font-semibold leading-snug text-dj-good tabular-nums ${className}`}>
      {L('ପାରଣ', 'पारण', 'Parana (break the fast)')}: {date}, {span}
      {why && <span className="font-normal text-dj-muted"> · {why}</span>}
    </span>
  );
};
