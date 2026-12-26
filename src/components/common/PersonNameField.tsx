/**
 * One field for a person's name: type it in English or the app's own script, or say it.
 * The app writes its best spelling and shows the others to tap (core: nameSpelling.ts);
 * what the user picks is kept and comes first next time. A name typed in Hindi or Odia
 * letters is never changed.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Mic, MicOff } from 'lucide-react';
import { cleanAndConvertSpokenName, cleanSpokenName, transliterateName } from '../../localization/nameTransliteration';
import { MAX_SPELLINGS, nameSpellings, pickSpelling } from '../../localization/nameSpelling';
import { startVoiceName, stopVoiceName, type VoiceGuess, type VoiceProblem } from '../../localization/voiceNameCapture';

type Lang = 'or' | 'hi' | 'en';

export interface PersonNameFieldProps {
  language: Lang;
  value: string;
  onChange: (name: string) => void;
  maxLength: number;
  label: string;
  inputTestId: string;
  micTestId: string;
  placeholder?: string;
}

const PROBLEM: Record<Exclude<VoiceProblem, 'cancelled'>, Record<Lang, string>> = {
  unsupported: {
    or: 'ଏଠାରେ ମାଇକ୍ ଚାଲେ ନାହିଁ। ନାମ ଲେଖନ୍ତୁ, ତଳେ ବନାନ ଆସିବ।',
    hi: 'यहाँ माइक नहीं चलता। नाम लिखें, नीचे वर्तनी आ जाएगी।',
    en: 'The microphone does not work here. Type the name instead.',
  },
  denied: {
    or: 'ମାଇକ୍ ର ଅନୁମତି ନାହିଁ। ଫୋନ୍ ସେଟିଂରେ ଅନୁମତି ଦିଅନ୍ତୁ।',
    hi: 'माइक की अनुमति नहीं है। फ़ोन की सेटिंग में अनुमति दें।',
    en: 'The microphone is not allowed. Allow it in the phone settings.',
  },
  nothing: {
    or: 'ନାମ ଶୁଣାଗଲା ନାହିଁ। ପୁଣି ଥରେ ଧୀରେ କୁହନ୍ତୁ।',
    hi: 'नाम सुनाई नहीं दिया। एक बार फिर धीरे बोलें।',
    en: 'The name was not heard. Say it once more, slowly.',
  },
  offline: {
    or: 'ମାଇକ୍ ପାଇଁ ଇଣ୍ଟରନେଟ୍ ଦରକାର। ନାମ ଲେଖିପାରିବେ।',
    hi: 'माइक के लिए इंटरनेट चाहिए। नाम लिख सकते हैं।',
    en: 'The microphone needs the internet. You can type the name.',
  },
  failed: {
    or: 'ମାଇକ୍ ଚାଲିଲା ନାହିଁ। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ ବା ନାମ ଲେଖନ୍ତୁ।',
    hi: 'माइक नहीं चला। फिर कोशिश करें या नाम लिखें।',
    en: 'The microphone did not start. Try again or type the name.',
  },
};

const hasLatin = (s: string) => /[A-Za-z]/.test(s);
const wordsOf = (s: string) => s.trim().split(/\s+/).filter(Boolean);

const chip = (on: boolean) =>
  `inline-flex min-h-[2.75rem] items-center gap-1 rounded-xl border px-3 text-sm font-bold cursor-pointer active:scale-95 ${
    on ? 'border-dj-accent bg-dj-accent/15 text-dj-accent' : 'border-dj-line bg-dj-surface-2 text-dj-text'
  }`;

export const PersonNameField: React.FC<PersonNameFieldProps> = ({ language, value, onChange, maxLength, label, inputTestId, micTestId, placeholder }) => {
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  /** The English letters the shown name was made from. */
  const [typed, setTyped] = useState(() => (hasLatin(value) ? value : ''));
  const [guesses, setGuesses] = useState<VoiceGuess[]>([]);
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState<VoiceProblem | null>(null);
  const [more, setMore] = useState(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const listeningRef = useRef(false);
  listeningRef.current = listening;
  useEffect(() => () => void (listeningRef.current && stopVoiceName()), []);

  const limit = (s: string) => s.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, maxLength);

  const spellings = useMemo(() => {
    if (language === 'en') return [];
    const source = cleanSpokenName(hasLatin(value) ? value : typed);
    if (!source) return [];
    const groups = nameSpellings(source, language);
    const shown = wordsOf(hasLatin(value) ? cleanAndConvertSpokenName(value, language) : value);
    const guess = wordsOf(cleanAndConvertSpokenName(source, language));
    if (shown.length !== wordsOf(source).length) return [];
    // The name may have been changed from outside (another couple, the sample): then the spellings are not its own.
    const own = shown.every((w, i) => w === guess[i] || groups.some((g) => g.index === i && g.options.includes(w)));
    return own ? groups.map((g) => ({ ...g, now: shown[g.index] })) : [];
  }, [value, typed, language]);

  const commit = () => {
    if (!value.trim()) return;
    if (hasLatin(value)) setTyped(cleanSpokenName(value));
    const converted = limit(cleanAndConvertSpokenName(value, language));
    if (converted && converted !== value) onChange(converted);
  };

  const choose = (index: number, spelling: string) => {
    const source = cleanSpokenName(hasLatin(value) ? value : typed);
    const shown = hasLatin(value) ? cleanAndConvertSpokenName(value, language) : value;
    setTyped(source);
    onChange(limit(pickSpelling(source, shown, index, spelling, language)));
  };

  const takeGuess = (g: VoiceGuess) => {
    setGuesses([]);
    setMore(false);
    setTyped(language === 'en' ? '' : hasLatin(g.heard) ? g.heard : transliterateName(g.name).en);
    onChange(limit(g.name));
  };

  const toggleMic = () => {
    if (listening) {
      stopVoiceName();
      return;
    }
    setProblem(null);
    setGuesses([]);
    startVoiceName({
      language,
      onListening: (on) => mounted.current && setListening(on),
      onProblem: (p) => mounted.current && setProblem(p),
      onGuesses: (list) => {
        if (!mounted.current) return;
        if (list.length === 1) takeGuess(list[0]);
        else setGuesses(list);
      },
    });
  };

  // A tap on a spelling must not first take the focus away: the list would jump under the finger.
  const keepFocus = (e: React.PointerEvent | React.MouseEvent) => e.preventDefault();
  const hasMore = spellings.some((g) => g.options.length > MAX_SPELLINGS);

  return (
    <div>
      <div className="relative flex items-center">
        <input
          type="text"
          data-testid={inputTestId}
          aria-label={label}
          value={value}
          maxLength={maxLength}
          autoComplete="off"
          autoCapitalize="words"
          spellCheck={false}
          placeholder={placeholder ?? L('ନାମ ଲେଖନ୍ତୁ ବା କୁହନ୍ତୁ', 'नाम लिखें या बोलें', 'Type or say the name')}
          onChange={(e) => {
            const next = limit(e.target.value);
            setGuesses([]);
            setProblem(null);
            setMore(false);
            setTyped(hasLatin(next) ? next : '');
            onChange(next);
          }}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit();
          }}
          className="min-h-[3rem] w-full rounded-xl border border-dj-line bg-dj-surface-2 py-2 pl-3.5 pr-14 text-sm font-bold text-dj-text outline-none placeholder:font-medium placeholder:text-dj-muted focus:border-dj-accent"
        />
        <button
          type="button"
          data-testid={micTestId}
          onClick={toggleMic}
          aria-pressed={listening}
          aria-label={listening ? L('ମାଇକ୍ ବନ୍ଦ କରନ୍ତୁ', 'माइक बंद करें', 'Stop the microphone') : L('ନାମ କୁହନ୍ତୁ', 'नाम बोलें', 'Say the name')}
          className={`absolute right-0.5 grid h-11 w-11 place-items-center rounded-xl border cursor-pointer active:scale-95 ${
            listening ? 'border-dj-bad bg-dj-bad text-dj-surface animate-pulse' : 'border-dj-accent/35 bg-dj-accent/15 text-dj-accent'
          }`}
        >
          {listening ? <MicOff className="h-4 w-4" aria-hidden="true" /> : <Mic className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>

      <div role="status" className="text-xs font-semibold">
        {listening && <p className="mt-1.5 text-dj-accent">{L('ଶୁଣୁଛି… ପୂରା ନାମ କୁହନ୍ତୁ', 'सुन रहा है… पूरा नाम बोलें', 'Listening… say the full name')}</p>}
        {!listening && problem && problem !== 'cancelled' && (
          <p data-testid={`${micTestId}-problem`} className="mt-1.5 text-dj-bad">{PROBLEM[problem][language]}</p>
        )}
      </div>

      {guesses.length > 0 && (
        <div data-testid={`${inputTestId}-guesses`} className="mt-2">
          <p className="mb-1 text-xs font-semibold text-dj-muted">{L('କେଉଁଟି ଠିକ୍? ଛୁଅନ୍ତୁ', 'कौन सा सही है? छूएँ', 'Which one is right? Tap it')}</p>
          <div className="flex flex-wrap gap-1.5">
            {guesses.map((g) => (
              <button key={g.name} type="button" onPointerDown={keepFocus} onMouseDown={keepFocus} onClick={() => takeGuess(g)} className={chip(false)}>
                {g.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {guesses.length === 0 && spellings.length > 0 && (
        <div data-testid={`${inputTestId}-spellings`} className="mt-2 space-y-1.5">
          <p className="text-xs font-semibold text-dj-muted">{L('ଠିକ୍ ବନାନ ବାଛନ୍ତୁ', 'सही वर्तनी चुनें', 'Pick the right spelling')}</p>
          {spellings.map((g) => {
            const list = more ? g.options : g.options.slice(0, MAX_SPELLINGS);
            const options = list.includes(g.now) ? list : [g.now, ...list];
            return (
              <div key={g.index} role="group" className="flex flex-wrap gap-1.5">
                {options.map((o) => (
                  <button
                    key={o}
                    type="button"
                    data-spelling={o}
                    aria-pressed={o === g.now}
                    onPointerDown={keepFocus}
                    onMouseDown={keepFocus}
                    onClick={() => choose(g.index, o)}
                    className={chip(o === g.now)}
                  >
                    {o === g.now && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                    {o}
                  </button>
                ))}
              </div>
            );
          })}
          {hasMore && !more && (
            <button type="button" data-testid={`${inputTestId}-more`} onPointerDown={keepFocus} onMouseDown={keepFocus} onClick={() => setMore(true)} className="min-h-[2.75rem] px-1 text-sm font-semibold text-dj-accent cursor-pointer">
              {L('ଆହୁରି ବନାନ', 'और वर्तनी', 'More spellings')}
            </button>
          )}
          {more && (
            <p className="text-xs text-dj-muted">
              {L(
                'ଠିକ୍ ବନାନ ନାହିଁ? ଫୋନ୍ ର ଓଡ଼ିଆ କିବୋର୍ଡରେ ଲେଖନ୍ତୁ, ସେମିତି ହିଁ ରହିବ।',
                'सही नहीं मिली? फ़ोन के हिंदी कीबोर्ड से लिखें, वैसी ही रहेगी।',
                'Not here? Type it with the phone keyboard of your language; it stays as typed.',
              )}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default PersonNameField;
