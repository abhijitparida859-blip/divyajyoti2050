import React from 'react';
import { useI18n } from '../../localization/i18n';
import { AvakhadaData, GhatakaData } from '../../types/jataka';
import { getLocalizedSign } from '../../core/jataka/jataka_localization';
import { ShieldAlert, Compass, AlertTriangle, Activity } from 'lucide-react';

interface Props {
  avakhada: AvakhadaData;
  ghataka: GhatakaData;
}

const stripParens = (val: string, lang: 'en' | 'hi' | 'or'): string => {
  const m = val.match(/^([^(]+)\s*\(([^)]+)\)$/);
  if (!m) return val;
  if (lang === 'en') return m[2].trim();
  return m[1].trim();
};

export const AvakhadaChakraView: React.FC<Props> = ({ avakhada, ghataka }) => {
  const { language, formatNumber } = useI18n();
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;
  const namaLetters = avakhada.namaAksharasLocalized?.[language] ?? avakhada.namaAksharas;

  return (
    <div className="bg-cosmic-900/85 border border-cosmic-gold/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      {/* Header */}
      <div className="border-b border-slate-800 pb-4">
        <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 font-serif">
          <Compass className="w-5 h-5 text-cosmic-gold" />
          <span>{pick({
            en: 'Avakhada Chakra & Ghataka Warnings',
            hi: 'अवकहड़ा चक्र एवं घातक विचार',
            or: 'ଅବକହଡ଼ା ଚକ୍ର ଓ ଘାତକ ବିଚାର'
          })}</span>
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          {pick({
            en: 'Classical Parashari elemental attributes, Ayurvedic constitution, and auspicious timing warnings.',
            hi: 'शास्त्रीय पाराशरी तत्व, आयुर्वेदिक प्रकृति एवं सावधानी समय संकेत।',
            or: 'ଶାସ୍ତ୍ରୀୟ ପାରାଶରୀ ତତ୍ତ୍ୱ, ଆୟୁର୍ବେଦିକ ପ୍ରକୃତି ଓ ଶୁଭ-ଅଶୁଭ ସମୟ ସଙ୍କେତ।'
          })}
        </p>
      </div>

      {/* Avakhada Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {/* Varna */}
        <div className="bg-cosmic-950/80 border border-slate-800 hover:border-cosmic-gold/40 rounded-2xl p-3 sm:p-4 transition-all">
          <span className="text-[10px] uppercase font-bold text-cosmic-gold tracking-wider block mb-1">
            {pick({ en: 'Varna', hi: 'वर्ण', or: 'ବର୍ଣ୍ଣ' })}
          </span>
          <div className="text-sm sm:text-base font-bold text-slate-100 mb-1">
            {avakhada.varna[language]}
          </div>
          <p className="text-[11px] text-slate-400">{pick({
            en: 'Natural soul archetype & disposition',
            hi: 'स्वाभाविक स्वभाव एवं प्रकृति',
            or: 'ସ୍ୱାଭାବିକ ପ୍ରକୃତି ଓ ଗୁଣ'
          })}</p>
        </div>

        {/* Vashya */}
        <div className="bg-cosmic-950/80 border border-slate-800 hover:border-cosmic-gold/40 rounded-2xl p-3 sm:p-4 transition-all">
          <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider block mb-1">
            {pick({ en: 'Vashya', hi: 'वश्य', or: 'ବଶ୍ୟ' })}
          </span>
          <div className="text-sm sm:text-base font-bold text-slate-100 mb-1">
            {avakhada.vashya[language]}
          </div>
          <p className="text-[11px] text-slate-400">{pick({
            en: 'Magnetic affinity & compatibility nature',
            hi: 'मैत्री एवं आकर्षण प्रकृति',
            or: 'ମୈତ୍ରୀ ଓ ସହଯୋଗ ପ୍ରକୃତି'
          })}</p>
        </div>

        {/* Yoni */}
        <div className="bg-cosmic-950/80 border border-slate-800 hover:border-cosmic-gold/40 rounded-2xl p-3 sm:p-4 transition-all">
          <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider block mb-1">
            {pick({ en: 'Yoni', hi: 'योनि', or: 'ଯୋନି' })}
          </span>
          <div className="text-sm sm:text-base font-bold text-slate-100 mb-0.5">
            {avakhada.yoni[language]}
          </div>
          <div className="text-[10px] text-rose-400 font-medium">
            {pick({ en: 'Enemy', hi: 'वैर योनि', or: 'ବୈର ଯୋନି' })}: {avakhada.yoni.enemyYoniLocalized?.[language] ?? avakhada.yoni.enemyYoni}
          </div>
        </div>

        {/* Gana */}
        <div className="bg-cosmic-950/80 border border-slate-800 hover:border-cosmic-gold/40 rounded-2xl p-3 sm:p-4 transition-all">
          <span className="text-[10px] uppercase font-bold text-indigo-400 tracking-wider block mb-1">
            {pick({ en: 'Gana', hi: 'गण', or: 'ଗଣ' })}
          </span>
          <div className="text-sm sm:text-base font-bold text-slate-100 mb-0.5">
            {avakhada.gana[language]}
          </div>
          <p className="text-[10px] text-slate-400 line-clamp-1">{avakhada.gana.trait[language]}</p>
        </div>

        {/* Nadi */}
        <div className="bg-cosmic-950/80 border border-slate-800 hover:border-cosmic-gold/40 rounded-2xl p-3 sm:p-4 transition-all">
          <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider block mb-1">
            {pick({ en: 'Nadi', hi: 'नाड़ी', or: 'ନାଡ଼ି' })}
          </span>
          <div className="text-sm sm:text-base font-bold text-slate-100 mb-0.5">
            {avakhada.nadi[language]}
          </div>
          <span className="text-[10px] text-cyan-300 font-mono">
            {pick({ en: 'Dosha', hi: 'प्रकृति', or: 'ପ୍ରକୃତି' })}: {avakhada.nadi.doshaLocalized?.[language] ?? avakhada.nadi.dosha}
          </span>
        </div>

        {/* Tatwa */}
        <div className="bg-cosmic-950/80 border border-slate-800 hover:border-cosmic-gold/40 rounded-2xl p-3 sm:p-4 transition-all">
          <span className="text-[10px] uppercase font-bold text-orange-400 tracking-wider block mb-1">
            {pick({ en: 'Tatwa', hi: 'तत्त्व', or: 'ତତ୍ତ୍ୱ' })}
          </span>
          <div className="text-sm sm:text-base font-bold text-slate-100 mb-1">
            {avakhada.tatwa[language]}
          </div>
          <p className="text-[11px] text-slate-400">{pick({
            en: 'Core primordial element',
            hi: 'मूल पंचभूत तत्त्व',
            or: 'ମୂଳ ପଞ୍ଚଭୂତ ତତ୍ତ୍ୱ'
          })}</p>
        </div>

        {/* Pada */}
        <div className="bg-cosmic-950/80 border border-slate-800 hover:border-cosmic-gold/40 rounded-2xl p-3 sm:p-4 transition-all">
          <span className="text-[10px] uppercase font-bold text-purple-400 tracking-wider block mb-1">
            {pick({ en: 'Pada', hi: 'पाद / चरण', or: 'ପାଦ' })}
          </span>
          <div className="text-sm sm:text-base font-bold text-slate-100 mb-1">
            {formatNumber(avakhada.pada)} / {formatNumber(4)}
          </div>
          <p className="text-[11px] text-slate-400">{pick({
            en: 'Nakshatra quarter division',
            hi: 'नक्षत्र चरण विभाग',
            or: 'ନକ୍ଷତ୍ର ପାଦ ବିଭାଗ'
          })}</p>
        </div>

        {/* Nama Aksharas */}
        <div className="bg-cosmic-950/80 border border-slate-800 hover:border-cosmic-gold/40 rounded-2xl p-3 sm:p-4 transition-all">
          <span className="text-[10px] uppercase font-bold text-cosmic-gold tracking-wider block mb-1">
            {pick({ en: 'Nama Aksharas', hi: 'नामाक्षर', or: 'ନାମାକ୍ଷର' })}
          </span>
          <div className="flex gap-1.5 flex-wrap">
            {namaLetters.map((s, idx) => (
              <span
                key={idx}
                className={`text-xs font-bold px-2 py-0.5 rounded-lg ${
                  idx + 1 === avakhada.pada
                    ? 'bg-cosmic-gold/25 text-amber-300 border border-cosmic-gold/60 ring-1 ring-cosmic-gold/30'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {s}
              </span>
            ))}
          </div>
          <p className="text-[10px] text-slate-400 mt-1">
            {pick({
              en: `Highlighted for Pada ${avakhada.pada}`,
              hi: `चरण ${formatNumber(avakhada.pada)} का शुभ अक्षर`,
              or: `${formatNumber(avakhada.pada)}ମ ପାଦର ଶୁଭ ଅକ୍ଷର`
            })}
          </p>
        </div>
      </div>

      {/* Ayurvedic Guidance */}
      <div className="bg-gradient-to-r from-cyan-950/40 to-slate-900/60 border border-cyan-500/30 rounded-2xl p-4">
        <h4 className="text-xs font-bold text-cyan-300 flex items-center gap-2 mb-1.5 uppercase tracking-wider">
          <Activity className="w-4 h-4 text-cyan-400" />
          <span>{pick({
            en: `Ayurvedic Constitution Guidance (${avakhada.nadi.doshaLocalized?.en ?? avakhada.nadi.dosha} Dosha)`,
            hi: `आयुर्वेदिक स्वास्थ्य एवं प्रकृति निर्देश (${avakhada.nadi.doshaLocalized?.hi ?? avakhada.nadi.dosha})`,
            or: `ଆୟୁର୍ବେଦିକ ସ୍ୱାସ୍ଥ୍ୟ ଓ ପ୍ରକୃତି ନିର୍ଦ୍ଦେଶ (${avakhada.nadi.doshaLocalized?.or ?? avakhada.nadi.dosha})`
          })}</span>
        </h4>
        <p className="text-xs text-slate-300 leading-relaxed">
          {avakhada.nadi.ayurvedicGuidance[language]}
        </p>
      </div>

      {/* Ghataka Chakra Box */}
      <div className="bg-gradient-to-br from-rose-950/40 via-cosmic-950/90 to-slate-900 border border-rose-500/40 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-rose-400" />
          <h4 className="text-sm font-bold text-rose-300 uppercase tracking-wider font-serif">
            {pick({
              en: 'Authentic Ghataka Chakra Warnings',
              hi: 'शास्त्रीय घातक चक्र सावधानियां',
              or: 'ପ୍ରାଚୀନ ଘାତକ ଚକ୍ର ସତର୍କତା'
            })}
          </h4>
        </div>
        <p className="text-xs text-slate-400">
          {pick({
            en: 'Inauspicious combinations according to Classical Parashari Jyotish. Refrain from major agreements during these combinations.',
            hi: 'शास्त्रीय पाराशरी ज्योतिष के अनुसार सावधानी योग्य योग — इन समयों में बड़े नए अनुबंध या जोखिमपूर्ण यात्रा से बचें।',
            or: 'ଶାସ୍ତ୍ରୀୟ ପାରାଶରୀ ଜ୍ୟୋତିଷ ଅନୁଯାୟୀ ସତର୍କତା — ଏହି ସମୟରେ ବଡ଼ ନୂତନ ଚୁକ୍ତି ବା ଯାତ୍ରାରୁ ଦୂରେଇ ରୁହନ୍ତୁ।'
          })}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs pt-1">
          <div className="bg-slate-900/80 p-2.5 rounded-xl border border-rose-500/20">
            <span className="text-[10px] text-rose-400 block font-semibold">{pick({ en: 'Ghataka Rashi', hi: 'घातक राशि', or: 'ଘାତକ ରାଶି' })}</span>
            <span className="font-bold text-slate-200">{getLocalizedSign(ghataka.ghatakaRashi, language)}</span>
          </div>
          <div className="bg-slate-900/80 p-2.5 rounded-xl border border-rose-500/20">
            <span className="text-[10px] text-rose-400 block font-semibold">{pick({ en: 'Ghataka Masa', hi: 'घातक मास', or: 'ଘାତକ ମାସ' })}</span>
            <span className="font-bold text-slate-200">{ghataka.ghatakaMasaLocalized?.[language] ?? stripParens(ghataka.ghatakaMasa, language)}</span>
          </div>
          <div className="bg-slate-900/80 p-2.5 rounded-xl border border-rose-500/20">
            <span className="text-[10px] text-rose-400 block font-semibold">{pick({ en: 'Ghataka Tithi', hi: 'घातक तिथि', or: 'ଘାତକ ତିଥି' })}</span>
            <span className="font-bold text-slate-200">{ghataka.ghatakaTithiLocalized?.[language] ?? ghataka.ghatakaTithi}</span>
          </div>
          <div className="bg-slate-900/80 p-2.5 rounded-xl border border-rose-500/20">
            <span className="text-[10px] text-rose-400 block font-semibold">{pick({ en: 'Ghataka Vara', hi: 'घातक वार', or: 'ଘାତକ ବାର' })}</span>
            <span className="font-bold text-slate-200">{ghataka.ghatakaVaraLocalized?.[language] ?? stripParens(ghataka.ghatakaVara, language)}</span>
          </div>
          <div className="bg-slate-900/80 p-2.5 rounded-xl border border-rose-500/20">
            <span className="text-[10px] text-rose-400 block font-semibold">{pick({ en: 'Ghataka Nakshatra', hi: 'घातक नक्षत्र', or: 'ଘାତକ ନକ୍ଷତ୍ର' })}</span>
            <span className="font-bold text-slate-200">{ghataka.ghatakaNakshatraLocalized?.[language] ?? stripParens(ghataka.ghatakaNakshatra, language)}</span>
          </div>
          <div className="bg-slate-900/80 p-2.5 rounded-xl border border-rose-500/20">
            <span className="text-[10px] text-rose-400 block font-semibold">{pick({ en: 'Ghataka Lagna', hi: 'घातक लग्न', or: 'ଘାତକ ଲଗ୍ନ' })}</span>
            <span className="font-bold text-slate-200">{getLocalizedSign(ghataka.ghatakaLagna, language)}</span>
          </div>
          <div className="bg-slate-900/80 p-2.5 rounded-xl border border-rose-500/20 sm:col-span-2">
            <span className="text-[10px] text-rose-400 block font-semibold">{pick({ en: 'Ghataka Prahar', hi: 'घातक प्रहर', or: 'ଘାତକ ପ୍ରହର' })}</span>
            <span className="font-bold text-slate-200">{ghataka.ghatakaPraharLocalized?.[language] ?? stripParens(ghataka.ghatakaPrahar, language)}</span>
          </div>
        </div>

        <div className="bg-rose-950/60 border border-rose-500/30 rounded-xl p-3 flex items-start gap-2 text-xs text-rose-200 leading-relaxed">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{ghataka.cautionGuidance[language]}</span>
        </div>
      </div>
    </div>
  );
};
