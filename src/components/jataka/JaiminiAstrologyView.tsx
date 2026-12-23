import React from 'react';
import { useI18n } from '../../localization/i18n';
import { JaiminiData } from '../../types/jataka';
import { formatSignDMS } from '../../core/jataka/jataka_localization';
import { Compass } from 'lucide-react';
import { LockCard, useToolOpen } from '../commerce/ToolLock';

interface Props {
  jaimini: JaiminiData;
}

export const JaiminiAstrologyView: React.FC<Props> = ({ jaimini }) => {
  const { t, formatNumber, tRashi, tGraha, language } = useI18n();
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;
  // Free: the Atmakaraka (the first of the seven); the rest is behind the lock
  const open = useToolOpen('kundali:jaimini');
  const karakas = open ? jaimini.charaKarakas : jaimini.charaKarakas.slice(0, 1);

  return (
    <div className="bg-dj-surface-2/85 border border-dj-accent/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      <div className="border-b border-dj-line pb-4">
        <h3 className="text-base font-bold text-dj-text flex items-center gap-2 font-serif">
          <Compass className="w-5 h-5 text-dj-accent" />
          <span>{pick({
            en: 'Maharishi Jaimini Sutra Astrology',
            hi: 'महर्षि जैमिनी सूत्र ज्योतिष (चर कारक एवं आरूढ़)',
            or: 'ମହର୍ଷି ଜୈମିନି ସୂତ୍ର ଜ୍ୟୋତିଷ (ଚର କାରକ ଓ ଆରୁଢ଼ ଲଗ୍ନ)'
          })}</span>
        </h3>
        <p className="text-xs text-dj-muted mt-1">
          {pick({
            en: '7 Chara Karakas, Arudha Lagna (AL), Upapada Lagna (UL), and Karakamsha analysis.',
            hi: '७ चर कारक, आरूढ़ लग्न (AL), उपपद लग्न (UL) एवं कारकांश विश्लेषण।',
            or: '୭ ଚର କାରକ, ଆରୁଢ଼ ଲଗ୍ନ (AL), ଉପପଦ ଲଗ୍ନ (UL) ଓ କାରକାଂଶ ବିଶ୍ଳେଷଣ।'
          })}
        </p>
      </div>

      {open && (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-dj-surface/85 border border-dj-accent/30 rounded-2xl p-4">
          <span className="text-xs font-bold text-dj-accent block mb-1">
            {pick({ en: 'Arudha Lagna (AL)', hi: 'आरूढ़ लग्न (AL)', or: 'ଆରୁଢ଼ ଲଗ୍ନ (AL)' })}
          </span>
          <div className="text-base font-black text-dj-accent">
            {tRashi(jaimini.arudhaLagna.sign)} ({pick({ en: `H${jaimini.arudhaLagna.house}`, hi: `भाव ${formatNumber(jaimini.arudhaLagna.house)}`, or: `ଭାବ ${formatNumber(jaimini.arudhaLagna.house)}` })})
          </div>
          <p className="text-[0.6875rem] text-dj-muted mt-1">
            {pick({
              en: 'Governs societal perception, career reputation, public image, and material rise.',
              hi: 'सामाजिक प्रतिष्ठा, सार्वजनिक छवि, और काम के सम्मान का सूचक।',
              or: 'ସାମାଜିକ ପ୍ରତିଷ୍ଠା, କର୍ମ ସମ୍ମାନ, ଜନପ୍ରିୟତା ଓ ଭୌତିକ ସମୃଦ୍ଧିର ସୂଚକ।'
            })}
          </p>
        </div>

        <div className="bg-dj-surface/85 border border-dj-accent/30 rounded-2xl p-4">
          <span className="text-xs font-bold text-dj-bad block mb-1">
            {pick({ en: 'Upapada Lagna (UL)', hi: 'उपपद लग्न (UL)', or: 'ଉପପଦ ଲଗ୍ନ (UL)' })}
          </span>
          <div className="text-base font-black text-dj-bad">
            {tRashi(jaimini.upapadaLagna.sign)} ({pick({ en: `H${jaimini.upapadaLagna.house}`, hi: `भाव ${formatNumber(jaimini.upapadaLagna.house)}`, or: `ଭାବ ${formatNumber(jaimini.upapadaLagna.house)}` })})
          </div>
          <p className="text-[0.6875rem] text-dj-muted mt-1">
            {pick({
              en: 'Read in the Jaimini tradition for marriage and the life partner.',
              hi: 'जैमिनी परंपरा में यहाँ से विवाह और जीवनसाथी का विचार होता है।',
              or: 'ଜୈମିନୀ ପରମ୍ପରାରେ ଏଠାରୁ ବିବାହ ଓ ଜୀବନସାଥୀଙ୍କ ବିଚାର ହୁଏ।'
            })}
          </p>
        </div>

        <div className="bg-dj-surface/85 border border-dj-accent/30 rounded-2xl p-4">
          <span className="text-xs font-bold text-dj-info block mb-1">
            {pick({ en: 'Karakamsha Lagna', hi: 'कारकांश लग्न', or: 'କାରକାଂଶ ଲଗ୍ନ' })}
          </span>
          <div className="text-base font-black text-dj-info">
            {tRashi(jaimini.karakamsha.sign)} {pick({ en: '(D9)', hi: '(नवांश)', or: '(ନବାଂଶ)' })}
          </div>
          <p className="text-[0.6875rem] text-dj-muted mt-1">
            {pick({
              en: 'Read in the Jaimini tradition for a person\'s bent and the Ishta Devata.',
              hi: 'जैमिनी परंपरा में यहाँ से झुकाव और इष्ट देवता का विचार होता है।',
              or: 'ଜୈମିନୀ ପରମ୍ପରାରେ ଏଠାରୁ ପ୍ରବୃତ୍ତି ଓ ଇଷ୍ଟ ଦେବତାଙ୍କ ବିଚାର ହୁଏ।'
            })}
          </p>
        </div>
      </div>
      )}

      {/* Mobile Jaimini Chara Karaka Cards */}
      <div className="md:hidden grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {karakas.map(k => (
          <div key={k.karaka} className="rounded-2xl border border-dj-line bg-dj-surface/80 p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-xs text-dj-accent">
                <span className="px-1.5 py-0.5 rounded-md bg-dj-accent/15 border border-dj-accent/30 text-[0.6875rem] font-mono shrink-0">
                  {k.karaka}
                </span>
                <span>{k.karakaName[language]}</span>
              </div>
              <span className="text-xs font-bold text-dj-text shrink-0">{tGraha(k.planet)}</span>
            </div>
            <div className="flex items-center justify-between text-xs bg-dj-surface-2/65 rounded-xl px-2.5 py-1.5">
              <span className="text-dj-info font-semibold">{tRashi(k.sign)}</span>
              <span className="font-mono text-dj-muted">{formatSignDMS(k.degreeInSign, false, formatNumber)}</span>
            </div>
            <p className="text-[0.6875rem] text-dj-muted leading-snug">{k.signification[language]}</p>
          </div>
        ))}
      </div>

      {/* Desktop Chara Karaka Table */}
      <div className="hidden md:block overflow-x-auto mobile-touch-scroll">
        <table className="w-full text-left text-xs text-dj-text min-w-[560px]">
          <thead>
            <tr className="border-b border-dj-line text-dj-muted font-semibold">
              <th className="pb-3">{pick({ en: 'Karaka Role', hi: 'चर कारक', or: 'ଚର କାରକ' })}</th>
              <th className="pb-3">{t('planet_col')}</th>
              <th className="pb-3">{t('rashi_col')}</th>
              <th className="pb-3">{pick({ en: 'Degree', hi: 'अंश', or: 'ଅଂଶ' })}</th>
              <th className="pb-3">{pick({ en: 'Core Signification', hi: 'मुख्य कारकत्व', or: 'ମୁଖ୍ୟ କାରକତ୍ୱ' })}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dj-line/60">
            {karakas.map(k => (
              <tr key={k.karaka} className="hover:bg-dj-text/5 transition-colors">
                <td className="py-2.5 font-bold text-dj-accent flex items-center gap-2">
                  <span className="w-7 h-6 rounded-md bg-dj-accent/15 border border-dj-accent/30 text-dj-accent text-[0.6875rem] font-bold flex items-center justify-center font-mono shrink-0">
                    {k.karaka}
                  </span>
                  <span>{k.karakaName[language]}</span>
                </td>
                <td className="py-2.5 font-bold text-dj-text">{tGraha(k.planet)}</td>
                <td className="py-2.5 text-dj-info font-semibold">{tRashi(k.sign)}</td>
                <td className="py-2.5 font-mono text-dj-muted">{formatSignDMS(k.degreeInSign, false, formatNumber)}</td>
                <td className="py-2.5 text-dj-muted text-xs">{k.signification[language]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!open && <LockCard id="kundali:jaimini" />}
    </div>
  );
};
