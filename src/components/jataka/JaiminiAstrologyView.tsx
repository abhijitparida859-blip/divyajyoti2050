import React from 'react';
import { useI18n } from '../../localization/i18n';
import { JaiminiData } from '../../types/jataka';
import { formatSignDMS } from '../../core/jataka/jataka_localization';
import { Compass } from 'lucide-react';

interface Props {
  jaimini: JaiminiData;
}

export const JaiminiAstrologyView: React.FC<Props> = ({ jaimini }) => {
  const { t, formatNumber, tRashi, tGraha, language } = useI18n();
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;

  return (
    <div className="bg-cosmic-900/85 border border-cosmic-gold/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      <div className="border-b border-slate-800 pb-4">
        <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 font-serif">
          <Compass className="w-5 h-5 text-cosmic-gold" />
          <span>{pick({
            en: 'Maharishi Jaimini Sutra Astrology',
            hi: 'महर्षि जैमिनी सूत्र ज्योतिष (चर कारक एवं आरूढ़)',
            or: 'ମହର୍ଷି ଜୈମିନି ସୂତ୍ର ଜ୍ୟୋତିଷ (ଚର କାରକ ଓ ଆରୁଢ଼ ଲଗ୍ନ)'
          })}</span>
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          {pick({
            en: '7 Chara Karakas, Arudha Lagna (AL), Upapada Lagna (UL), and Karakamsha analysis.',
            hi: '७ चर कारक, आरूढ़ लग्न (AL), उपपद लग्न (UL) एवं कारकांश विश्लेषण।',
            or: '୭ ଚର କାରକ, ଆରୁଢ଼ ଲଗ୍ନ (AL), ଉପପଦ ଲଗ୍ନ (UL) ଓ କାରକାଂଶ ବିଶ୍ଳେଷଣ।'
          })}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-cosmic-950/85 border border-cosmic-gold/30 rounded-2xl p-4">
          <span className="text-xs font-bold text-cosmic-gold block mb-1">
            🏛️ {pick({ en: 'Arudha Lagna (AL)', hi: 'आरूढ़ लग्न (AL)', or: 'ଆରୁଢ଼ ଲଗ୍ନ (AL)' })}
          </span>
          <div className="text-base font-black text-amber-300">
            {tRashi(jaimini.arudhaLagna.sign)} ({pick({ en: `H${jaimini.arudhaLagna.house}`, hi: `भाव ${formatNumber(jaimini.arudhaLagna.house)}`, or: `ଭାବ ${formatNumber(jaimini.arudhaLagna.house)}` })})
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {pick({
              en: 'Governs societal perception, career reputation, public image, and material rise.',
              hi: 'सामाजिक प्रतिष्ठा, सार्वजनिक छवि, कार्य सम्मान एवं भौतिक समृद्धि का सूचक।',
              or: 'ସାମାଜିକ ପ୍ରତିଷ୍ଠା, କର୍ମ ସମ୍ମାନ, ଜନପ୍ରିୟତା ଓ ଭୌତିକ ସମୃଦ୍ଧିର ସୂଚକ।'
            })}
          </p>
        </div>

        <div className="bg-cosmic-950/85 border border-cosmic-gold/30 rounded-2xl p-4">
          <span className="text-xs font-bold text-rose-400 block mb-1">
            💍 {pick({ en: 'Upapada Lagna (UL)', hi: 'उपपद लग्न (UL)', or: 'ଉପପଦ ଲଗ୍ନ (UL)' })}
          </span>
          <div className="text-base font-black text-rose-300">
            {tRashi(jaimini.upapadaLagna.sign)} ({pick({ en: `H${jaimini.upapadaLagna.house}`, hi: `भाव ${formatNumber(jaimini.upapadaLagna.house)}`, or: `ଭାବ ${formatNumber(jaimini.upapadaLagna.house)}` })})
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {pick({
              en: 'Reveals matrimonial harmony, marital longevity, and nature of life partner.',
              hi: 'दांपत्य सुख, वैवाहिक स्थायित्व एवं जीवनसाथी के स्वभाव का परिचायक।',
              or: 'ଦାମ୍ପତ୍ୟ ସୁଖ, ବିବାହ ସ୍ଥାୟିତ୍ୱ ଓ ଜୀବନସାଥୀଙ୍କ ସ୍ୱଭାବର ପରିଚାୟକ।'
            })}
          </p>
        </div>

        <div className="bg-cosmic-950/85 border border-cosmic-gold/30 rounded-2xl p-4">
          <span className="text-xs font-bold text-cyan-400 block mb-1">
            ✨ {pick({ en: 'Karakamsha Lagna', hi: 'कारकांश लग्न', or: 'କାରକାଂଶ ଲଗ୍ନ' })}
          </span>
          <div className="text-base font-black text-cyan-300">
            {tRashi(jaimini.karakamsha.sign)} {pick({ en: '(D9)', hi: '(नवांश)', or: '(ନବାଂଶ)' })}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {pick({
              en: 'Highest spiritual mission of the soul and alignment with Ishta Devata.',
              hi: 'आत्मा का उच्च आध्यात्मिक लक्ष्य एवं इष्ट देवता से जुड़ाव।',
              or: 'ଆତ୍ମାର ଉଚ୍ଚ ଆଧ୍ୟାତ୍ମିକ ଲକ୍ଷ୍ୟ ଓ ଇଷ୍ଟ ଦେବତାଙ୍କ ପ୍ରତି ଭକ୍ତି।'
            })}
          </p>
        </div>
      </div>

      {/* Mobile Jaimini Chara Karaka Cards */}
      <div className="md:hidden grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {jaimini.charaKarakas.map(k => (
          <div key={k.karaka} className="rounded-2xl border border-slate-800 bg-cosmic-950/80 p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-xs text-amber-300">
                <span className="px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-[10px] font-mono shrink-0">
                  {k.karaka}
                </span>
                <span>{k.karakaName[language]}</span>
              </div>
              <span className="text-xs font-bold text-slate-100 shrink-0">{tGraha(k.planet)}</span>
            </div>
            <div className="flex items-center justify-between text-xs bg-slate-900/65 rounded-xl px-2.5 py-1.5">
              <span className="text-cosmic-celestial font-semibold">{tRashi(k.sign)}</span>
              <span className="font-mono text-slate-300">{formatSignDMS(k.degreeInSign, false, formatNumber)}</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-snug">{k.signification[language]}</p>
          </div>
        ))}
      </div>

      {/* Desktop Chara Karaka Table */}
      <div className="hidden md:block overflow-x-auto mobile-touch-scroll">
        <table className="w-full text-left text-xs text-slate-200 min-w-[560px]">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-semibold">
              <th className="pb-3">{pick({ en: 'Karaka Role', hi: 'चर कारक', or: 'ଚର କାରକ' })}</th>
              <th className="pb-3">{t('planet_col')}</th>
              <th className="pb-3">{t('rashi_col')}</th>
              <th className="pb-3">{pick({ en: 'Degree', hi: 'अंश', or: 'ଅଂଶ' })}</th>
              <th className="pb-3">{pick({ en: 'Core Signification', hi: 'मुख्य कारकत्व', or: 'ମୁଖ୍ୟ କାରକତ୍ୱ' })}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {jaimini.charaKarakas.map(k => (
              <tr key={k.karaka} className="hover:bg-white/5 transition-colors">
                <td className="py-2.5 font-bold text-amber-300 flex items-center gap-2">
                  <span className="w-7 h-6 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-bold flex items-center justify-center font-mono shrink-0">
                    {k.karaka}
                  </span>
                  <span>{k.karakaName[language]}</span>
                </td>
                <td className="py-2.5 font-bold text-slate-100">{tGraha(k.planet)}</td>
                <td className="py-2.5 text-cosmic-celestial font-semibold">{tRashi(k.sign)}</td>
                <td className="py-2.5 font-mono text-slate-300">{formatSignDMS(k.degreeInSign, false, formatNumber)}</td>
                <td className="py-2.5 text-slate-300 text-xs">{k.signification[language]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
