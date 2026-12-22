// The three looks of the phone page of Marriage Match: the switch, the pictures (each look is a chunk of its
// own, so a phone loads only the look in use) and the list of the eight koots with the picture of the look.
import React, { Suspense, lazy } from 'react';
import { useI18n } from '../../localization/i18n';
import { MILAN_LOOKS, kootLights, type MilanLook } from '../../core/milan/milanLook';
import type { AdvancedMilanResult, MatchSeverity } from '../../types/milan';
import { lang3, say, type HeroArtProps, type KootArtProps, type Lang, type LookArtProps } from './look/artTypes';

const ART: Record<MilanLook, React.LazyExoticComponent<React.FC<LookArtProps>>> = {
  setu: lazy(() => import('./look/SetuArt')),
  mandap: lazy(() => import('./look/MandapArt')),
  yantra: lazy(() => import('./look/YantraArt')),
};

/** Room kept for the picture while its chunk loads, so the page does not jump. */
const HERO_ROOM: Record<MilanLook, string> = { setu: '390 / 184', mandap: '390 / 196', yantra: '348 / 350' };

export const LookHero: React.FC<{ look: MilanLook } & Omit<HeroArtProps, 'part'>> = ({ look, ...p }) => {
  const Art = ART[look];
  return (
    <Suspense fallback={<div className="mx-auto w-full max-w-[36rem]" style={{ aspectRatio: HERO_ROOM[look] }} />}>
      <Art part="hero" {...p} />
    </Suspense>
  );
};

const KootArt: React.FC<{ look: MilanLook } & Omit<KootArtProps, 'part'>> = ({ look, ...p }) => {
  const Art = ART[look];
  return (
    <Suspense fallback={null}>
      <Art part="koot" {...p} />
    </Suspense>
  );
};

/** Class that sets the dj-* colours of a look; everything drawn inside takes them, in every theme. */
export const milanLookClass = (look: MilanLook): string => `dj-ml dj-ml-${look}`;

export const MILAN_LOOK_LABEL: Record<MilanLook, Record<Lang, string>> = {
  setu: { or: 'ଦୀପ ସେତୁ', hi: 'दीप सेतु', en: 'Lamp bridge' },
  mandap: { or: 'ବରମାଳା', hi: 'वरमाला', en: 'Garland' },
  yantra: { or: 'କମଳ ଯନ୍ତ୍ର', hi: 'कमल यंत्र', en: 'Lotus wheel' },
};

/** Three small buttons that change the look of the page; the pick is kept on the phone. */
export const MilanLookSwitch: React.FC<{ look: MilanLook; onChange: (l: MilanLook) => void }> = ({ look, onChange }) => {
  const { language } = useI18n();
  const l = lang3(language);
  return (
    <div data-testid="milan-look-switch" className="flex items-center gap-2">
      <span className="shrink-0 text-xs font-semibold text-dj-muted">{say(l, 'ରୂପ', 'रूप', 'Look')}</span>
      <div role="radiogroup" aria-label={say(l, 'ପୃଷ୍ଠାର ରୂପ', 'पेज का रूप', 'Page look')} className="flex min-w-0 flex-1 gap-1.5">
        {MILAN_LOOKS.map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={look === id}
            data-testid={`milan-look-${id}`}
            onClick={() => onChange(id)}
            className={`min-h-[2.75rem] min-w-0 flex-1 rounded-xl border px-1 text-[0.8125rem] font-bold leading-tight transition-colors ${
              look === id ? 'dj-ml-cta border-transparent text-dj-on-accent shadow' : 'border-dj-line bg-dj-surface text-dj-text'
            }`}
          >
            {MILAN_LOOK_LABEL[id][l]}
          </button>
        ))}
      </div>
    </div>
  );
};

const STATUS: Record<MatchSeverity, { label: Record<Lang, string>; cls: string }> = {
  auspicious: { label: { or: 'ଶୁଭ', hi: 'शुभ', en: 'Auspicious' }, cls: 'bg-dj-good/15 text-dj-good' },
  good: { label: { or: 'ଠିକ୍', hi: 'ठीक', en: 'Good' }, cls: 'bg-dj-info/15 text-dj-info' },
  mixed: { label: { or: 'ମଧ୍ୟମ', hi: 'मध्यम', en: 'Mixed' }, cls: 'bg-dj-accent-2/15 text-dj-accent-2' },
  dosha: { label: { or: 'ଦୋଷ', hi: 'दोष', en: 'Dosha' }, cls: 'bg-dj-bad/15 text-dj-bad' },
};
export const KootStatus: React.FC<{ status: MatchSeverity }> = ({ status }) => {
  const { language } = useI18n();
  return <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[0.6875rem] font-bold ${STATUS[status].cls}`}>{STATUS[status].label[lang3(language)]}</span>;
};

/** The eight koots on a phone: the same words as on a wide screen, with the picture of the look. */
export const MilanKootList: React.FC<{ look: MilanLook; kootas: AdvancedMilanResult['kootas'] }> = ({ look, kootas }) => {
  const { language, formatNumber } = useI18n();
  const l = lang3(language);
  const lights = kootLights(kootas);
  const card = 'rounded-2xl border border-dj-line bg-dj-surface';
  return (
    <ul data-testid="milan-koot-list" className={look === 'yantra' ? 'grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-2' : 'space-y-2'}>
      {kootas.map((k) => {
        const light = lights.find((x) => x.key === k.key)!;
        const art = <KootArt look={look} light={light} num={formatNumber} />;
        const gun = (
          <span className="ml-auto shrink-0 text-lg font-extrabold tabular-nums text-dj-accent">
            {formatNumber(k.points)}
            <span className="text-xs font-semibold text-dj-muted">/{formatNumber(k.maxPoints)}</span>
          </span>
        );
        const words = (
          <>
            <p className="text-[0.8125rem] leading-snug text-dj-text">{k.headline[l]}</p>
            <p className="text-xs leading-snug text-dj-muted">{formatNumber(k.detail[l])}</p>
          </>
        );
        const head = (
          <div className="flex items-center gap-2">
            <h4 className="min-w-0 text-[0.9375rem] font-bold leading-tight text-dj-text">{k.name[l]}</h4>
            <KootStatus status={k.status} />
            {gun}
          </div>
        );
        if (look === 'yantra') {
          return (
            <li key={k.key} data-testid={`milan-koot-${k.key}`} className={`${card} p-2.5 text-center`}>
              {art}
              <h4 className="mb-1 text-[0.875rem] font-bold leading-tight text-dj-text">{k.name[l]}</h4>
              <KootStatus status={k.status} />
              <div className="mt-1.5 space-y-0.5">{words}</div>
            </li>
          );
        }
        if (look === 'mandap') {
          return (
            <li key={k.key} data-testid={`milan-koot-${k.key}`} className={`${card} space-y-1 px-3 py-2.5 shadow-sm`}>
              {head}
              {art}
              {words}
            </li>
          );
        }
        return (
          <li key={k.key} data-testid={`milan-koot-${k.key}`} className="grid grid-cols-[4rem_1fr] items-center gap-2">
            {art}
            <div className={`${card} space-y-0.5 px-3 py-2.5`}>
              {head}
              {words}
            </div>
          </li>
        );
      })}
    </ul>
  );
};
