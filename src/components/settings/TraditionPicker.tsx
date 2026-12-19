import React from 'react';
import { Check } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { PAN_INDIA_PANCHANG_EDITIONS, getDefaultStateForPanchangEdition, getRecommendedPanjikaForState } from '../../core/panjika/odia_calendar_engine';
import { saveSelectedPanjikaEdition } from '../../core/geo/mobileLocationService';
import { dailyPlace } from '../../core/daily/dailyCommon';
import { ODIA_TRADITION, ODIA_TRADITION_NOTE } from '../../core/panjika/odiaTradition';

/** Traditions that fit a state: choosing one here never moves the user's city to another state. */
export const traditionsForState = (stateEn: string) =>
  stateEn === 'Odisha' ? [] : PAN_INDIA_PANCHANG_EDITIONS.filter((ed) => getDefaultStateForPanchangEdition(ed.id, stateEn) === null);

/** The Panchang tradition of the saved city's state (Panchang, Calendar and Print follow it). */
export const TraditionPicker: React.FC<{ language: Language; onPicked: () => void }> = ({ language, onPicked }) => {
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const { stateEn, editionId } = dailyPlace();
  if (stateEn === 'Odisha') {
    return (
      <div data-testid="settings-tradition-odisha">
        <p className="text-base font-semibold">{ODIA_TRADITION[language]}</p>
        <p className="mt-1 text-sm leading-relaxed text-dj-muted">{ODIA_TRADITION_NOTE[language]}</p>
      </div>
    );
  }
  const usual = getRecommendedPanjikaForState(stateEn);
  return (
    <div role="radiogroup" aria-label={L('ପଞ୍ଚାଙ୍ଗ ପଦ୍ଧତି', 'पंचांग पद्धति', 'Panchang tradition')} className="space-y-2">
      {traditionsForState(stateEn).map((ed) => {
        const active = ed.id === editionId;
        return (
          <button
            key={ed.id}
            type="button"
            role="radio"
            aria-checked={active}
            data-testid={`settings-tradition-${ed.id}`}
            onClick={() => {
              saveSelectedPanjikaEdition(ed.id);
              onPicked();
            }}
            className={`flex min-h-[3rem] w-full cursor-pointer items-start gap-3 rounded-2xl border px-3 py-2.5 text-left ${
              active ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-bg'
            }`}
          >
            <span
              aria-hidden="true"
              className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${
                active ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-muted'
              }`}
            >
              {active && <Check className="h-3 w-3" />}
            </span>
            <span className="min-w-0">
              <span className="block text-base font-medium leading-snug">{L(ed.nameOr, ed.nameHi, ed.nameEn)}</span>
              {ed.id === usual && (
                <span className="mt-0.5 block text-xs font-semibold text-dj-good">{L('ଆପଣଙ୍କ ରାଜ୍ୟରେ ପ୍ରଚଳିତ', 'आपके राज्य में प्रचलित', 'Usual in your state')}</span>
              )}
              <span className="mt-0.5 block text-sm leading-snug text-dj-muted">{L(ed.descriptionOr, ed.descriptionHi, ed.descriptionEn)}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
};
