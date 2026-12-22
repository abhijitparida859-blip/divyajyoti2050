// The three looks of the Jap Mala phone page: the page in its colours, the switch, and the picture with the
// count on it. Buttons, numbers and tools stand once, for all three, in DigitalMala108 and MalaPhoneHome.
import React from 'react';
import type { Language } from '../../localization/i18n';
import { BEADS_PER_MALA } from '../../core/japa/japaCount';
import { MALA_LOOKS, malaRound, type FlowerSet, type MalaLook } from '../../core/japa/malaLook';
import type { MalaSkinId } from '../../core/japa/vedicMalaSkins';
import { useSkyTopBar } from '../jataka/look/useSkyTopBar';
import { MalaScene } from './look/MalaScene';
import { PAGE_W, STAGE, malaArtUrl } from './look/malaPainter';

type Tri = { or: string; hi: string; en: string };
const pick = (language: Language, t: Tri) => (language === 'or' ? t.or : language === 'hi' ? t.hi : t.en);

/** Class that sets the dj-* colours of a look (light or dark with the theme); tool screens take it too. */
export const malaLookClass = (look: MalaLook): string => `dj-mala dj-mala-${look}`;

export const MALA_LOOK_LABEL: Record<MalaLook, Tri> = {
  tapovan: { or: 'ତପୋବନ ମାଳା', hi: 'तपोवन माला', en: 'Forest mala' },
  stambh: { or: 'ଦୀପ ସ୍ତମ୍ଭ', hi: 'दीपस्तंभ', en: 'Lamp tower' },
  pushp: { or: 'ପୁଷ୍ପ ଅର୍ଚ୍ଚନା', hi: 'पुष्प अर्चना', en: 'Flower offering' },
};

/** The whole page in the colours of the look; its picture starts behind the top bar. */
export const MalaLookPage: React.FC<{ look: MalaLook; children: React.ReactNode }> = ({ look, children }) => {
  useSkyTopBar();
  return (
    <div data-testid="mala-look-page" data-look={look} className={`${malaLookClass(look)} dj-sky-hero dj-mala-page relative overflow-hidden`}>
      {look === 'pushp' && (
        <div className="pointer-events-none absolute inset-x-0 top-[calc(var(--dj-head-h,3.75rem)-0.625rem)] z-[1]" aria-hidden="true">
          <div className="h-11 w-full" style={{ background: `url(${malaArtUrl('garland')}) center top / 130px 44px repeat-x` }} />
          {(['left', 'right'] as const).map((side) => (
            <div key={side} className={`absolute top-0.5 h-[7.75rem] w-[1.125rem] ${side === 'left' ? '-left-2' : '-right-2'}`} style={{ background: `url(${malaArtUrl('garland-side')}) center top / 18px 124px no-repeat` }} />
          ))}
        </div>
      )}
      {children}
    </div>
  );
};

/** Three buttons that change the look; the pick is kept on the phone. */
export const MalaLookSwitch: React.FC<{ language: Language; look: MalaLook; onChange: (l: MalaLook) => void; testId?: string }> = ({
  language,
  look,
  onChange,
  testId = 'mala-look-switch',
}) => (
  <div data-testid={testId} className="flex items-center gap-2">
    <span className="shrink-0 text-xs font-semibold text-dj-muted">{pick(language, { or: 'ରୂପ', hi: 'रूप', en: 'Look' })}</span>
    <div role="radiogroup" aria-label={pick(language, { or: 'ଜପ ମାଳାର ରୂପ', hi: 'जप माला का रूप', en: 'Look of the japa mala' })} className="flex min-w-0 flex-1 gap-1.5">
      {MALA_LOOKS.map((id) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={look === id}
          data-testid={`${testId}-${id}`}
          onClick={() => onChange(id)}
          className={`min-h-[2.75rem] min-w-0 flex-1 rounded-xl border px-1 text-[0.8125rem] font-bold leading-tight transition-colors ${
            look === id ? 'dj-mala-cta border-transparent text-dj-on-accent shadow' : 'border-dj-line bg-dj-surface text-dj-text'
          }`}
        >
          {pick(language, MALA_LOOK_LABEL[id])}
        </button>
      ))}
    </div>
  </div>
);

/** Digits of the big count; the longer the number, the smaller, so it always stays inside the picture. */
const sizeClass = (text: string) => (text.length <= 2 ? 'dj-mala-num-2' : text.length === 3 ? 'dj-mala-num-3' : 'dj-mala-num-4');

export interface MalaStageProps {
  language: Language;
  formatNumber: (n: number | string) => string;
  look: MalaLook;
  dark: boolean;
  skin: MalaSkinId;
  flowers: FlowerSet;
  count: number;
  target: number;
  beadsLabel: string;
  tapLabel: string;
  eyes?: boolean;
  /** Not given on the eyes-closed screen: there the whole screen takes the touch. */
  tapSurface?: React.HTMLAttributes<HTMLButtonElement>;
}

/** The picture with the count on it. The whole picture is one large button; it holds no other button. */
export const MalaStage: React.FC<MalaStageProps> = ({ language, formatNumber, look, dark, skin, flowers, count, target, beadsLabel, tapLabel, eyes = false, tapSurface }) => {
  const stage = STAGE[look];
  const round = malaRound(count, target);
  const digits = formatNumber(count);
  // Whole malas inside a longer target such as 1008
  const malas = target > BEADS_PER_MALA ? Math.floor(count / BEADS_PER_MALA) : 0;
  const hint = round.done
    ? pick(language, { or: 'ସମ୍ପୂର୍ଣ୍ଣ', hi: 'पूर्ण', en: 'Complete' })
    : malas > 0
      ? pick(language, {
          or: `${formatNumber(malas)} ମାଳା ପୂର୍ଣ୍ଣ`,
          hi: `${formatNumber(malas)} माला पूरी`,
          en: `${malas} ${malas === 1 ? 'mala' : 'malas'} done`,
        })
      : eyes
        ? ''
        : look === 'pushp'
          ? pick(language, { or: 'ଛୁଅନ୍ତୁ', hi: 'छुएँ', en: 'Tap' })
          : pick(language, { or: 'ଯେକୌଣସି ସ୍ଥାନରେ ଛୁଅନ୍ତୁ', hi: 'कहीं भी छुएँ', en: 'Tap anywhere' });
  return (
    <div data-testid={eyes ? 'mala-eyes-stage' : 'mala-stage'} data-look={look} className="dj-mala-stage relative mx-auto w-full max-w-[30rem] select-none">
      {!eyes && (
        <div
          aria-hidden="true"
          className="dj-mala-back pointer-events-none absolute"
          style={{
            width: `${(840 / PAGE_W) * 100}%`,
            left: `${(-(840 - PAGE_W) / 2 / PAGE_W) * 100}%`,
            top: `${(-(stage.top + 100) / stage.height) * 100}%`,
          }}
        >
          {/* A long mantra name pushes the picture down: its mirror fills the place above it */}
          <img src={malaArtUrl(`bg-${look}-${dark ? 'dark' : 'light'}`)} alt="" draggable={false} width={840} height={740} className="absolute bottom-full left-0 block h-auto w-full -scale-y-100" />
          <img src={malaArtUrl(`bg-${look}-${dark ? 'dark' : 'light'}`)} alt="" draggable={false} width={840} height={740} className="block h-auto w-full" />
          <div className="absolute inset-x-0 -bottom-px h-[14%] bg-gradient-to-b from-transparent to-dj-bg" />
        </div>
      )}
      <MalaScene look={look} dark={dark} eyes={eyes} skin={skin} flowers={flowers} count={count} target={target} className="relative" />
      <div className={`dj-mala-count dj-mala-count-${look} pointer-events-none absolute text-center`}>
        <div data-testid={eyes ? 'mala-eyes-count' : 'mala-count'} className={`dj-mala-num ${sizeClass(digits)}`}>
          {digits}
        </div>
        <div className="dj-mala-of font-semibold">
          / {formatNumber(target)}
          {look !== 'pushp' && ` ${beadsLabel}`}
        </div>
        {hint && <div className="dj-mala-hint font-semibold">{hint}</div>}
      </div>
      {tapSurface && (
        <button
          type="button"
          data-testid="mala-main-tap-btn"
          {...tapSurface}
          onKeyDown={(e) => {
            // A key held down is one japa, not many
            if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
          }}
          aria-label={`${digits} / ${formatNumber(target)}. ${tapLabel}`}
          className="dj-mala-tap absolute inset-0 h-full w-full cursor-pointer touch-manipulation rounded-3xl bg-transparent"
        />
      )}
    </div>
  );
};
