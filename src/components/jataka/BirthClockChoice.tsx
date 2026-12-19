import React from 'react';
import { effectiveBirthClock, oldCityClockFor, type BirthClock } from '../../core/geo/birthTimeZone';

type Lang = 'or' | 'hi' | 'en';

interface Props {
  place: { latitude?: number; longitude?: number; timezone?: number; tzName?: string; birthClock?: BirthClock };
  dateStr: string;
  timeStr: string;
  language: string;
  onPick: (clock: BirthClock) => void;
  /** Prefix of the test ids, e.g. `jataka` or `milan-groom`. */
  idPrefix: string;
}

const TEXT = {
  title: {
    or: 'ଜନ୍ମ ସମୟ କେଉଁ ଘଣ୍ଟାର?',
    hi: 'जन्म का समय किस घड़ी का है?',
    en: 'Which clock is the birth time in?',
  },
  bombayNote: {
    or: '୧୯୫୫ ପର୍ଯ୍ୟନ୍ତ ମୁମ୍ବାଇରେ ବମ୍ବେ ଟାଇମ୍ ଚାଲୁଥିଲା, ଯାହା IST ଠାରୁ ୩୯ ମିନିଟ୍ ପଛରେ।',
    hi: '१९५५ तक मुंबई में बॉम्बे टाइम चलता था, जो IST से ३९ मिनट पीछे था।',
    en: 'Until 1955 Mumbai kept Bombay Time, 39 minutes behind IST.',
  },
  calcuttaNote: {
    or: '୧୯୪୮ ପର୍ଯ୍ୟନ୍ତ କୋଲକାତାରେ କଲିକତା ଟାଇମ୍ ଚାଲୁଥିଲା, ଯାହା IST ଠାରୁ ୨୩ ମିନିଟ୍ ଆଗରେ।',
    hi: '१९४८ तक कोलकाता में कलकत्ता टाइम चलता था, जो IST से २३ मिनट आगे था।',
    en: 'Until 1948 Kolkata kept Calcutta Time, 23 minutes ahead of IST.',
  },
  bombay: { or: 'ବମ୍ବେ ଟାଇମ୍ (ସହରର ଘଣ୍ଟା)', hi: 'बॉम्बे टाइम (शहर की घड़ी)', en: 'Bombay Time (city clock)' },
  calcutta: { or: 'କଲିକତା ଟାଇମ୍ (ସହରର ଘଣ୍ଟା)', hi: 'कलकत्ता टाइम (शहर की घड़ी)', en: 'Calcutta Time (city clock)' },
  ist: { or: 'IST (ରେଳ / ରେଡିଓ ସମୟ)', hi: 'IST (रेल / रेडियो का समय)', en: 'IST (railway / radio time)' },
  hint: {
    or: 'ଜଣା ନଥିଲେ ବଛା ହୋଇଥିବାଟି ରଖନ୍ତୁ।',
    hi: 'पता न हो तो चुना हुआ ही रहने दें।',
    en: 'Not sure? Keep the one picked.',
  },
} as const;

/**
 * Mumbai / Kolkata births of the old city-clock years: asks which clock the time
 * was written in. Shows nothing anywhere else.
 */
export function BirthClockChoice({ place, dateStr, timeStr, language, onPick, idPrefix }: Props) {
  const city = oldCityClockFor(place, dateStr, timeStr);
  if (!city) return null;
  const lang: Lang = language === 'or' || language === 'hi' ? language : 'en';
  const current = effectiveBirthClock(city, place.birthClock);
  const localLabel = city.city === 'bombay' ? TEXT.bombay[lang] : TEXT.calcutta[lang];
  const options: { id: BirthClock; label: string }[] =
    city.defaultClock === 'local'
      ? [{ id: 'local', label: localLabel }, { id: 'ist', label: TEXT.ist[lang] }]
      : [{ id: 'ist', label: TEXT.ist[lang] }, { id: 'local', label: localLabel }];

  return (
    <div
      data-testid={`${idPrefix}-birth-clock`}
      data-city={city.city}
      className="rounded-xl border border-dj-line bg-dj-surface-2 p-2.5"
    >
      <div className="text-[0.75rem] font-bold text-dj-text">{TEXT.title[lang]}</div>
      <p className="mt-0.5 text-[0.6875rem] leading-relaxed text-dj-muted">
        {city.city === 'bombay' ? TEXT.bombayNote[lang] : TEXT.calcuttaNote[lang]}
      </p>
      <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2" role="radiogroup" aria-label={TEXT.title[lang]}>
        {options.map(o => {
          const on = current === o.id;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={on}
              data-testid={`${idPrefix}-birth-clock-${o.id}`}
              onClick={() => onPick(o.id)}
              className={`min-h-[44px] rounded-lg border px-2.5 text-left text-[0.75rem] font-semibold transition-colors ${
                on ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface text-dj-text'
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      <p className="mt-1.5 text-[0.6875rem] text-dj-muted">{TEXT.hint[lang]}</p>
    </div>
  );
}
