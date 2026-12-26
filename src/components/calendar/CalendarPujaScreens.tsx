// Puja guide: the Sankalpa of the picked date and five stotras to read (the Puja samagri list is
// in VedicTithiToolsSuite). Counting japa has its home on the Mala page.
import React, { useEffect, useMemo, useState } from 'react';
import { Copy, MessageCircle, Square, Volume2 } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { generateVedicSankalpa, type DynamicOdiaDayInfo, type OdishaCityLocation } from '../../core/panjika/odia_calendar_engine';
import { VEDIC_STOTRA_LIST } from '../../core/panjika/vedicStotras';
import { cardClass, Chips, rowButtonClass } from './calendarUi';
import { limbUntilLabel } from '../home/LimbProgressTile';
import { openWhatsApp, pickTri } from './calendarShared';

/**
 * Reads a Devanagari text with the phone's own Hindi voice. 'none' = this phone cannot speak (no
 * button then), 'missing' = it can, but has no Hindi voice.
 */
export function useHindiVoice() {
  const can = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  const [playing, setPlaying] = useState(false);
  const [missing, setMissing] = useState(false);
  const stop = () => {
    if (can) window.speechSynthesis.cancel();
    setPlaying(false);
  };
  useEffect(() => {
    if (!can) return;
    window.speechSynthesis.getVoices(); // starts loading the list
    return () => window.speechSynthesis.cancel();
  }, [can]);
  const speak = (text: string) => {
    if (!can) return;
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find((v) => /^hi\b/i.test(v.lang));
    if (voices.length > 0 && !voice) {
      setMissing(true);
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'hi-IN';
    if (voice) u.voice = voice;
    u.rate = 0.85;
    u.onend = () => setPlaying(false);
    u.onerror = () => setPlaying(false);
    window.speechSynthesis.speak(u);
    setPlaying(true);
  };
  return { can, playing, missing, speak, stop };
}

const inputClass = 'min-h-[3rem] w-full rounded-2xl border border-dj-line bg-dj-surface-2 px-3 text-base text-dj-text placeholder:text-dj-muted';

type Purpose = 'daily_puja' | 'vrata' | 'gruha_shanti' | 'dana_dharma' | 'karya_siddhi';

export const CalendarSankalpa: React.FC<{
  day: DynamicOdiaDayInfo;
  city: OdishaCityLocation;
  isToday: boolean;
  isOdisha: boolean;
  onToast: (msg: string) => void;
}> = ({ day, city, isToday, isOdisha, onToast }) => {
  const { language, formatNumber, formatTime, tTithiFromKey } = useI18n();
  const L = (or: string, hi: string, en: string) => pickTri(language, or, hi, en);
  /** Said for a name or gotra not written, as on the Mala page: "so-and-so", never a gotra of our own. */
  const amuka = L('ଅମୁକ', 'अमुक', 'Amuka');
  const [name, setName] = useState('');
  const [gotra, setGotra] = useState('');
  const [purpose, setPurpose] = useState<Purpose>('daily_puja');
  const voice = useHindiVoice();
  const s = useMemo(
    () =>
      generateVedicSankalpa(
        day,
        city,
        name.trim() || amuka,
        gotra.trim() || amuka,
        purpose,
        isToday
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [day, city, name, gotra, purpose, isToday, language]
  );
  const mantra = L(s.sanskritMantra, s.sanskritMantraHi || s.sanskritMantra, s.sanskritMantraEn || s.sanskritMantra);
  const meaning = L(s.odiaExplanation, s.explanationHi || '', s.explanationEn || '');
  const era = isOdisha
    ? L(s.gajapatiAnka, s.vikramSamvatHi || s.vikramSamvat, s.vikramSamvatEn || s.vikramSamvat)
    : day.regionalCalendar?.primaryEra[language] || L(s.vikramSamvat, s.vikramSamvatHi || s.vikramSamvat, s.vikramSamvatEn || s.vikramSamvat);
  useEffect(() => voice.stop, [mantra]); // eslint-disable-line react-hooks/exhaustive-deps

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(mantra);
      onToast(L('ସଙ୍କଳ୍ପ କପି ହେଲା', 'संकल्प कॉपी हो गया', 'Sankalpa copied'));
    } catch {
      onToast(L('କପି ହୋଇପାରିଲା ନାହିଁ', 'कॉपी नहीं हो सका', 'Could not copy'));
    }
  };

  return (
    <div className="space-y-3" data-testid="calendar-sankalpa">
      <section className={cardClass}>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            {L('ଆପଣଙ୍କ ନାମ', 'आपका नाम', 'Your name')}
            <input data-testid="sankalpa-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={L('ନାମ ଲେଖନ୍ତୁ', 'नाम लिखें', 'Write your name')} className={`${inputClass} mt-1 font-normal`} />
          </label>
          <label className="block text-sm font-semibold">
            {L('ଗୋତ୍ର', 'गोत्र', 'Gotra')}
            <input data-testid="sankalpa-gotra" value={gotra} onChange={(e) => setGotra(e.target.value)} placeholder={L('ଗୋତ୍ର ଲେଖନ୍ତୁ', 'गोत्र लिखें', 'Write your gotra')} className={`${inputClass} mt-1 font-normal`} />
          </label>
        </div>
        {(!name.trim() || !gotra.trim()) && (
          <p data-testid="sankalpa-amuka-note" className="mt-2 text-xs leading-snug text-dj-muted">
            {L(
              'ନାମ ବା ଗୋତ୍ର ନ ଲେଖିଲେ ସଂକଳ୍ପରେ "ଅମୁକ" ରହେ। ଗୋତ୍ର ଜଣା ନ ଥିଲେ ପରମ୍ପରାରେ "କାଶ୍ୟପ" କୁହାଯାଏ।',
              'नाम या गोत्र न भरें तो संकल्प में "अमुक" रहता है। गोत्र पता न हो तो परंपरा में "कश्यप" बोला जाता है।',
              'Without a name or gotra the Sankalpa says "Amuka" (so-and-so). When the gotra is not known, tradition says "Kashyapa".'
            )}
          </p>
        )}
        <p className="mb-1.5 mt-3 text-sm font-semibold">{L('କେଉଁଥି ପାଇଁ?', 'किसके लिए?', 'What for?')}</p>
        <Chips
          testId="sankalpa-purpose"
          label={L('ଉଦ୍ଦେଶ୍ୟ', 'उद्देश्य', 'Purpose')}
          value={purpose}
          onChange={setPurpose}
          items={[
            { id: 'daily_puja', label: L('ନିତ୍ୟ ପୂଜା', 'नित्य पूजा', 'Daily puja') },
            { id: 'vrata', label: L('ବ୍ରତ-ଉପବାସ', 'व्रत-उपवास', 'Vrat & fast') },
            { id: 'gruha_shanti', label: L('ଗୃହ ଶାନ୍ତି', 'गृह शांति', 'Peace at home') },
            { id: 'dana_dharma', label: L('ଦାନ-ଧର୍ମ', 'दान-धर्म', 'Charity') },
            { id: 'karya_siddhi', label: L('କାର୍ଯ୍ୟ ସିଦ୍ଧି', 'कार्य सिद्धि', 'Success in work') },
          ]}
        />
      </section>
      <section className={cardClass}>
        {era && <p className="text-xs font-semibold text-dj-muted">{era}</p>}
        <p data-testid="sankalpa-mantra" className="mt-1 whitespace-pre-line text-lg font-medium leading-relaxed">{mantra}</p>
        <p data-testid="sankalpa-tithi-note" className="mt-2 text-xs leading-snug text-dj-muted">
          {L(
            `ଏଥିରେ ସୂର୍ଯ୍ୟୋଦୟର ତିଥି ଅଛି: ${tTithiFromKey(day.panjika.tithi.nameKey)}, ${limbUntilLabel(language, formatTime, day.panjika.tithi)}। ତା’ପରେ ପୂଜା କଲେ ନିଜ ପଣ୍ଡିତଙ୍କୁ ତିଥି ପଚାରନ୍ତୁ।`,
            `इसमें सूर्योदय की तिथि है: ${tTithiFromKey(day.panjika.tithi.nameKey)}, ${limbUntilLabel(language, formatTime, day.panjika.tithi)}। उसके बाद पूजा हो तो तिथि अपने पंडित जी से पूछें।`,
            `It names the Tithi of sunrise: ${tTithiFromKey(day.panjika.tithi.nameKey)}, ${limbUntilLabel(language, formatTime, day.panjika.tithi)}. For a puja after that, ask your priest which Tithi to say.`
          )}
        </p>
        {meaning && (
          <p className="mt-2 rounded-2xl bg-dj-surface-2 px-3 py-2 text-sm leading-relaxed">
            <span className="font-semibold text-dj-accent">{L('ଅର୍ଥ', 'अर्थ', 'Meaning')}: </span>
            {meaning}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {voice.can && (
            <button type="button" onClick={() => (voice.playing ? voice.stop() : voice.speak(s.sanskritMantraHi || mantra))} className={`${rowButtonClass} flex-1`}>
              {voice.playing ? <Square className="h-4 w-4" aria-hidden="true" /> : <Volume2 className="h-4 w-4 text-dj-accent" aria-hidden="true" />}
              {voice.playing ? L('ବନ୍ଦ', 'रोकें', 'Stop') : L('ଶୁଣନ୍ତୁ', 'सुनें', 'Listen')}
            </button>
          )}
          <button type="button" onClick={() => void copy()} className={`${rowButtonClass} flex-1`}>
            <Copy className="h-4 w-4 text-dj-info" aria-hidden="true" />
            {L('କପି', 'कॉपी', 'Copy')}
          </button>
          <button
            type="button"
            onClick={() => openWhatsApp(`${L('ସଙ୍କଳ୍ପ', 'संकल्प', 'Sankalpa')}\n\n${mantra}\n\n— ${L('ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ', 'दिव्यज्योति वैदिक पंचांग', 'DivyaJyoti Vedic Panchang')} ${formatNumber(day.gregorianYear)}`)}
            className={`${rowButtonClass} flex-1`}
          >
            <MessageCircle className="h-4 w-4 text-dj-good" aria-hidden="true" />
            WhatsApp
          </button>
        </div>
        {voice.missing && <p className="mt-2 text-sm text-dj-muted">{L('ଏହି ଫୋନରେ ହିନ୍ଦୀ ସ୍ୱର ନାହିଁ।', 'इस फ़ोन में हिंदी आवाज़ नहीं है।', 'This phone has no Hindi voice.')}</p>}
      </section>
    </div>
  );
};

export const CalendarStotras: React.FC<{ isOdisha: boolean; onOpenMala: () => void }> = ({ isOdisha, onOpenMala }) => {
  const { language, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => pickTri(language, or, hi, en);
  const list = VEDIC_STOTRA_LIST.filter((s) => isOdisha || !s.odishaOnly);
  const [id, setId] = useState(list[0].id);
  const voice = useHindiVoice();
  const s = list.find((x) => x.id === id) || list[0];
  return (
    <div className="space-y-3" data-testid="calendar-stotras">
      <Chips
        testId="stotra-pick"
        label={L('ସ୍ତୋତ୍ର ବାଛନ୍ତୁ', 'स्तोत्र चुनें', 'Choose a stotra')}
        value={s.id}
        onChange={(v) => {
          voice.stop();
          setId(v);
        }}
        items={list.map((x) => ({ id: x.id, label: L(x.nameOr, x.nameHi, x.nameEn) }))}
      />
      <section className={cardClass}>
        <h3 className="text-lg font-bold leading-tight">{L(s.nameOr, s.nameHi, s.nameEn)}</h3>
        <p className="text-sm font-semibold text-dj-accent">{L(s.composerOr, s.composerHi, s.composerEn)}</p>
        <p className="mt-1 text-sm leading-snug text-dj-muted">{L(s.summaryOr, s.summaryHi, s.summaryEn)}</p>
        {voice.can && (
          <button type="button" onClick={() => (voice.playing ? voice.stop() : voice.speak(s.verses.map((v) => v.textHi).join('\n')))} className={`${rowButtonClass} mt-2 w-full`}>
            {voice.playing ? <Square className="h-4 w-4" aria-hidden="true" /> : <Volume2 className="h-4 w-4 text-dj-accent" aria-hidden="true" />}
            {voice.playing ? L('ବନ୍ଦ', 'रोकें', 'Stop') : L('ଶୁଣନ୍ତୁ', 'सुनें', 'Listen')}
          </button>
        )}
        {voice.missing && <p className="mt-2 text-sm text-dj-muted">{L('ଏହି ଫୋନରେ ହିନ୍ଦୀ ସ୍ୱର ନାହିଁ।', 'इस फ़ोन में हिंदी आवाज़ नहीं है।', 'This phone has no Hindi voice.')}</p>}
        <ol className="mt-3 space-y-3">
          {s.verses.map((v) => (
            <li key={v.num} className="rounded-2xl bg-dj-surface-2 px-3 py-3 text-center">
              <span className="text-xs font-semibold text-dj-muted">{formatNumber(v.num)}</span>
              <p className="whitespace-pre-line text-lg font-medium leading-relaxed [overflow-wrap:anywhere]">{L(v.textOr, v.textHi, v.textEn)}</p>
            </li>
          ))}
        </ol>
      </section>
      <button type="button" data-testid="stotra-open-mala" onClick={onOpenMala} className={`${rowButtonClass} w-full text-dj-accent`}>
        {L('ମାଳାରେ ଜପ ଗଣନ୍ତୁ', 'माला पर जप गिनें', 'Count japa on the Mala')}
      </button>
    </div>
  );
};
