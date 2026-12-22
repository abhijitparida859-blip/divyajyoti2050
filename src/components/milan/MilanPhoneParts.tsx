// Pieces of the phone page of Marriage Match that change with the look: the top of the page (names, gun and
// the big picture) and the four options. What they show is the same in every look; the words, numbers and
// buttons around them live in MilanPhoneHome, once for all three.
import React from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Grid, HandHeart, Heart, Orbit, Plus, Star } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { useI18n } from '../../localization/i18n';
import type { AdvancedMilanResult, DoshaCheck, PartnerChartSummary } from '../../types/milan';
import { kootLights, type MilanLook } from '../../core/milan/milanLook';
import { useSkyTopBar } from '../jataka/look/useSkyTopBar';
import { KootStatus, LookHero, milanLookClass } from './MilanLooks';
import { MILAN_HUBS, type MilanHubId, type MilanToolId } from './milanHubs';
import { lang3, say } from './look/artTypes';

/** The whole page in the colours of the look; its picture starts behind the top bar. */
export const MilanLookPage: React.FC<{ look: MilanLook; testId: string; children: React.ReactNode }> = ({ look, testId, children }) => {
  useSkyTopBar();
  return (
    <div data-testid={testId} data-look={look} className={`${milanLookClass(look)} dj-sky-hero dj-ml-page relative overflow-hidden`}>
      {look === 'mandap' && <MandapFrame />}
      {children}
    </div>
  );
};

/** Drapes, side curtains and pillars of the mandap. */
const MandapFrame: React.FC = () => (
  <div className="pointer-events-none absolute inset-x-0 top-0" aria-hidden="true">
    <svg viewBox="0 0 390 100" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-[calc(var(--dj-head-h,3.75rem)+1.9rem)] w-full">
      <defs>
        <linearGradient id="dj-ml-drape" x2="0" y2="1">
          <stop stopColor="#5e0a30" />
          <stop offset=".6" stopColor="#a3154f" />
          <stop offset="1" stopColor="#ea4a86" />
        </linearGradient>
      </defs>
      <path d="M92 74Q195 112 298 74V0H92z" fill="#ffbe32" />
      <path d="M-20 80Q60 122 140 80Q195 104 250 80Q330 122 410 80V0H-20z" fill="url(#dj-ml-drape)" />
      <path d="M-20 80Q60 122 140 80Q195 104 250 80Q330 122 410 80" fill="none" stroke="#e8b04a" strokeWidth="3" vectorEffect="non-scaling-stroke" />
      {[0.3, 0.5, 0.7, 0.86].map((t) => (
        <path key={t} d={`M-12 ${20 * t}Q60 ${122 * t} 132 ${20 * t}M258 ${20 * t}Q330 ${122 * t} 402 ${20 * t}`} fill="none" stroke="#fff" strokeOpacity=".13" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
    {(['left', 'right'] as const).map((side) => (
      <React.Fragment key={side}>
        <span className={`dj-ml-pillar absolute top-[calc(var(--dj-head-h,3.75rem)+1rem)] h-[27rem] w-3 ${side === 'left' ? 'left-0.5' : 'right-0.5'}`} />
        <svg viewBox="0 0 40 200" preserveAspectRatio="none" className={`absolute top-[calc(var(--dj-head-h,3.75rem)-0.4rem)] h-[12rem] w-[1.9rem] ${side === 'left' ? 'left-0' : 'right-0 -scale-x-100'}`}>
          <path d="M0 0Q54 60 30 140Q12 190 0 200z" fill="url(#dj-ml-drape)" />
          <path d="M0 0Q54 60 30 140Q12 190 0 200" fill="none" stroke="#e8b04a" strokeWidth="3" vectorEffect="non-scaling-stroke" />
        </svg>
      </React.Fragment>
    ))}
  </div>
);

/** A window frame of the mandap: the arch is drawn, the box under it grows with the words. */
const Jharokha: React.FC<{ onClick: () => void; label: string; testId: string; children: React.ReactNode }> = ({ onClick, label, testId, children }) => (
  <button type="button" onClick={onClick} aria-label={label} data-testid={testId} className="flex w-[min(8.9rem,38vw)] flex-col text-center cursor-pointer active:scale-[0.98]">
    <svg viewBox="0 0 124 44" className="block h-auto w-full" aria-hidden="true">
      <path d="M1.5 45Q2 33 20 29Q34 25 42 16Q52 6 62 1.8Q72 6 82 16Q90 25 104 29Q122 33 122.5 45" fill="#fffdf6" stroke="#d79a2b" strokeWidth="3" />
      <path d="M7 45Q8 38 23 34Q39 30 47 20Q55 11 62 7.5Q69 11 77 20Q85 30 101 34Q116 38 117 45" fill="none" stroke="#e7a7bf" />
    </svg>
    <span className="-mt-px flex flex-1 flex-col items-center rounded-b-lg border-x-[0.2rem] border-b-[0.2rem] border-[#d79a2b] bg-[#fffdf6] px-1 pb-2">{children}</span>
  </button>
);

const MoonBall: React.FC = () => (
  <span className="dj-ml-moon block h-[min(4.4rem,22vw)] w-[min(4.4rem,22vw)] rounded-full" aria-hidden="true">
    <img src="/textures/graha/chandra.webp" alt="" width={96} height={96} className="h-full w-full scale-[1.33]" />
  </span>
);

const EmptyBall: React.FC<{ dark?: boolean }> = ({ dark }) => (
  <span className={`grid h-[4.2rem] w-[4.2rem] place-items-center rounded-full border-2 border-dashed ${dark ? 'border-[#ffe7b0] bg-white/10 text-[#ffe7b0]' : 'border-[#d79a2b] bg-[#fff0cf] text-[#b3164f]'}`} aria-hidden="true">
    <Plus className="h-7 w-7" />
  </span>
);

interface PersonLine {
  name: string;
  /** Birth date, time and place. */
  line: string;
  /** Moon sign and nakshatra. */
  sign: string;
  star: string;
  state?: string;
}

/** Everything the top of the page needs from the match. */
export interface MilanHeroData {
  groom: PersonLine;
  bride: PersonLine;
  gun: string;
  percentLabel: string;
  verdictLabel: string;
  kootas: AdvancedMilanResult['kootas'];
  planets: { groom: PartnerChartSummary; bride: PartnerChartSummary } | null;
  /** A birth time is not known: the picture is that of the Moon at noon. */
  noonMoon: boolean;
}

/** A name keeps its words whole in a narrow box: the longer its longest word, the smaller the letters. */
function nameSize(name: string, normal: string): string {
  const longest = Math.max(...name.split(/\s+/).map((word) => word.length));
  return longest > 14 ? 'text-[min(0.8125rem,3.1vw)]' : longest > 10 ? 'text-[min(0.9375rem,3.9vw)]' : normal;
}

const Verdict: React.FC<{ d: MilanHeroData; className?: string }> = ({ d, className = 'text-[0.875rem]' }) => (
  <span data-testid="milan-phone-verdict" className={`dj-ml-cta inline-block max-w-full rounded-full px-3.5 py-1 font-bold leading-tight text-dj-on-accent ${className}`}>
    {d.verdictLabel}
  </span>
);
/** "Depends on birth time" does not fit beside the picture and gets its own line under it. */
const longVerdict = (d: MilanHeroData) => d.verdictLabel.length > 13;

const GunScore: React.FC<{ d: MilanHeroData; className: string; muted: string; /** Inside a drawing: the words may not outgrow it. */ inside?: boolean }> = ({ d, className, muted, inside }) => {
  const { language, formatNumber } = useI18n();
  const l = lang3(language);
  return (
    <div data-testid="milan-phone-score" className="flex min-w-0 flex-col items-center text-center">
      <span className={`whitespace-nowrap font-extrabold leading-none tabular-nums ${d.gun.length > 4 ? 'text-[min(2rem,9vw)]' : 'text-[min(3.4rem,14.5vw)]'} ${className}`}>{formatNumber(d.gun)}</span>
      <span className={`mt-1 leading-tight ${inside ? 'text-[min(0.8125rem,3.6vw)]' : 'text-[0.8125rem]'} ${muted}`}>
        {say(l, '୩୬ ରୁ ଗୁଣ', '३६ में से गुण', 'of 36 Guna')}
        {d.percentLabel && ` · ${d.percentLabel}`}
      </span>
      {!longVerdict(d) && <Verdict d={d} className={`mt-1.5 ${inside ? 'text-[min(0.875rem,3.9vw)]' : 'text-[0.875rem]'}`} />}
    </div>
  );
};

/** What the picture says, for a screen reader. */
function pictureLabel(l: 'or' | 'hi' | 'en', d: MilanHeroData | null, num: (n: number | string) => string): string {
  if (!d) return say(l, '୮ କୂଟ, ୩୬ ଗୁଣ', '८ कूट, ३६ गुण', '8 Kootas, 36 Gunas');
  return `${say(l, 'ଗୁଣ ମେଳକ', 'गुण मिलान', 'Guna match')}: ${d.kootas.map((k) => `${k.name[l]} ${num(k.points)}/${num(k.maxPoints)}`).join(', ')}`;
}

const NoonNote: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { language } = useI18n();
  return (
    <p data-testid="milan-hero-noon" className={`text-center text-xs leading-snug ${className}`}>
      {say(lang3(language), 'ଚିତ୍ର ଦିନ ୧୨ଟାର ଚନ୍ଦ୍ରରୁ; ଜନ୍ମ ସମୟ ଜଣା ନାହିଁ', 'चित्र दोपहर १२ बजे के चंद्र से है; जन्म का समय पता नहीं', 'The picture uses the Moon at noon; a birth time is not known')}
    </p>
  );
};

interface HeroProps {
  look: MilanLook;
  /** null: the couple is not filled in yet. */
  data: MilanHeroData | null;
  states?: { groom?: string; bride?: string };
  onEdit: () => void;
  onOpenTool: (id: MilanToolId) => void;
}

export const MilanHero: React.FC<HeroProps> = (p) => (p.look === 'yantra' ? <YantraTop {...p} /> : p.look === 'mandap' ? <MandapTop {...p} /> : <SetuTop {...p} />);

const useWords = () => {
  const { language, formatNumber } = useI18n();
  const l = lang3(language);
  return {
    l,
    num: formatNumber,
    title: say(l, 'ବିବାହ ମେଳକ', 'विवाह मिलान', 'Marriage match'),
    groom: say(l, 'ବର', 'वर', 'Groom'),
    bride: say(l, 'କନ୍ୟା', 'वधू', 'Bride'),
    fill: say(l, 'ଜନ୍ମ ବିବରଣୀ ଦିଅନ୍ତୁ', 'जन्म विवरण भरें', 'Enter birth details'),
    edit: say(l, 'ଜନ୍ମ ବିବରଣୀ ବଦଳାନ୍ତୁ', 'जन्म विवरण बदलें', 'Change birth details'),
    eight: say(l, '୮ କୂଟ ଦେଖନ୍ତୁ', '८ कूट देखें', 'See the 8 Kootas'),
  };
};

const SetuTop: React.FC<HeroProps> = ({ look, data, states, onEdit, onOpenTool }) => {
  const w = useWords();
  const people = [
    { who: w.groom, p: data?.groom, right: false },
    { who: w.bride, p: data?.bride, right: true },
  ];
  return (
    <div className="relative">
      <div className="dj-sky-words relative z-10 mx-auto max-w-[36rem] px-3.5 pt-1 text-white">
        {data ? (
          <div className="grid grid-cols-2 gap-3">
            {people.map(({ who, p, right }) => (
              <button key={who} type="button" onClick={onEdit} aria-label={`${p!.name}, ${w.edit}`} className={`min-h-[2.75rem] min-w-0 cursor-pointer ${right ? 'text-right' : 'text-left'}`}>
                <span className={`line-clamp-2 break-words font-bold leading-snug ${nameSize(p!.name, 'text-[1.0625rem]')}`}>{p!.name}</span>
                <span className="line-clamp-3 text-[0.71875rem] leading-snug text-[#e3ddff]">{p!.line}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="pb-1 text-center">
            <h2 className="text-[1.6875rem] font-extrabold leading-tight">{w.title}</h2>
            <p className="mx-auto max-w-[19rem] text-[0.8125rem] leading-snug text-[#ece6ff]">
              {say(w.l, 'ଯେଉଁ କୂଟରେ ଗୁଣ ମିଳିବ, ତାହାର ଦୀପ ଜଳିବ', 'जिस कूट में गुण मिलेंगे, उसका दीप जलेगा', 'A lamp is lit for each Koota that gives points')}
            </p>
          </div>
        )}
        <div className="mt-1.5 grid grid-cols-[1fr_auto_1fr] items-start gap-1">
          {people.map(({ who, p, right }) => (
            <div key={who} className={`flex min-w-0 flex-col items-center text-center ${right ? 'order-3' : 'order-1'}`}>
              {p ? (
                <>
                  <MoonBall />
                  <span className="mt-1.5 text-[0.84375rem] font-bold leading-tight text-[#ffe7b0]">{p.sign}</span>
                  <span className="text-[0.71875rem] leading-tight">{p.star}</span>
                </>
              ) : (
                <button type="button" onClick={onEdit} aria-label={`${who}: ${w.fill}`} className="flex flex-col items-center gap-1 text-base font-bold cursor-pointer">
                  <EmptyBall dark />
                  {who}
                </button>
              )}
            </div>
          ))}
          <div className="order-2 pt-1.5">{data ? <GunScore d={data} className="text-white" muted="text-[#efe9ff]" /> : <span className="block w-14" />}</div>
        </div>
        {data && longVerdict(data) && (
          <p className="mt-1.5 text-center">
            <Verdict d={data} />
          </p>
        )}
        {data?.noonMoon && <NoonNote className="mt-1 text-[#efe9ff]" />}
      </div>
      <button type="button" data-testid="milan-hero-open" aria-label={data ? w.eight : w.fill} onClick={data ? () => onOpenTool('kootas') : onEdit} className="relative z-0 mt-7 block w-full cursor-pointer pb-6">
        <LookHero look={look} language={w.l} num={w.num} lights={kootLights(data?.kootas)} label={pictureLabel(w.l, data, w.num)} groomState={states?.groom} brideState={states?.bride} />
      </button>
    </div>
  );
};

const MandapTop: React.FC<HeroProps> = ({ look, data, onEdit, onOpenTool }) => {
  const w = useWords();
  const people = [
    { id: 'groom', who: w.groom, p: data?.groom },
    { id: 'bride', who: w.bride, p: data?.bride },
  ];
  return (
    <div className="relative mx-auto max-w-[36rem] pt-6">
      <div className="flex items-stretch justify-between px-[8.2%]">
        {people.map(({ id, who, p }) => (
          <Jharokha key={id} testId={`milan-frame-${id}`} onClick={onEdit} label={p ? `${p.name}, ${w.edit}` : `${who}: ${w.fill}`}>
            {p ? (
              <>
                <span className="text-[0.6875rem] font-semibold leading-tight text-[#b3164f]">{who}</span>
                <span className={`line-clamp-2 max-w-full break-words font-bold leading-snug text-dj-text ${nameSize(p.name, 'text-[1rem]')}`}>{p.name}</span>
                <span className="line-clamp-3 text-[0.6875rem] leading-snug text-dj-muted">{p.line}</span>
                <span className="mt-auto w-[92%] rounded-lg bg-[#fff0cf] px-1 py-1 leading-tight text-[#7a4104]">
                  <span className="block text-[0.78125rem] font-bold">{p.sign}</span>
                  <span className="block text-[0.6875rem]">{p.star}</span>
                </span>
              </>
            ) : (
              <span className="flex flex-col items-center gap-1 pb-1 text-[1.0625rem] font-bold text-dj-text">
                <EmptyBall />
                {who}
              </span>
            )}
          </Jharokha>
        ))}
      </div>
      <div className="relative -mt-1">
        <button type="button" data-testid="milan-hero-open" aria-label={data ? w.eight : w.fill} onClick={data ? () => onOpenTool('kootas') : onEdit} className="block w-full cursor-pointer">
          <LookHero look={look} language={w.l} num={w.num} lights={kootLights(data?.kootas)} label={pictureLabel(w.l, data, w.num)} />
        </button>
        <div className="pointer-events-none absolute left-[27%] right-[27%] top-[11%] text-center">
          {data ? (
            <GunScore d={data} className="text-[#a3154f]" muted="text-dj-muted" inside />
          ) : (
            <h2 className="text-[min(1.6rem,7vw)] font-extrabold leading-tight text-[#a3154f]">{w.title}</h2>
          )}
        </div>
      </div>
      {data && longVerdict(data) && (
        <p className="pt-1 text-center">
          <Verdict d={data} />
        </p>
      )}
      <p className="px-6 pt-1 text-center text-[0.8125rem] leading-snug text-dj-muted">
        {say(w.l, 'ଯେତେ ଗୁଣ ମିଳେ, ସେତେ ଫୁଲ ଫୁଟେ', 'हर खिला फूल एक मिला हुआ गुण', 'Each flower in bloom is one Guna matched')}
      </p>
      {data?.noonMoon && <NoonNote className="px-6 text-dj-muted" />}
    </div>
  );
};

const YantraTop: React.FC<HeroProps> = ({ look, data, onEdit, onOpenTool }) => {
  const w = useWords();
  const { l, num } = w;
  // The first koot that gave nothing is the one people ask about
  const [picked, setPicked] = React.useState<number | null>(null);
  const [view, setView] = React.useState<'gun' | 'planets'>('gun');
  const kootas = data?.kootas ?? [];
  const worst = Math.max(0, kootas.reduce((best, k, i) => (k.maxPoints - k.points > (kootas[best]?.maxPoints ?? 0) - (kootas[best]?.points ?? 0) ? i : best), 0));
  const index = picked ?? worst;
  const koot = kootas[index];
  const showPlanets = Boolean(data?.planets) && view === 'planets';
  const step = (by: number) => setPicked((index + by + kootas.length) % kootas.length);
  const arrow = 'grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-dj-line text-dj-text cursor-pointer active:scale-95';
  const wide = 'flex min-h-[2.75rem] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-2 text-[0.8125rem] font-bold leading-tight cursor-pointer active:scale-[0.98]';
  return (
    <div className="relative mx-auto max-w-[36rem] space-y-2.5 px-3 pt-1">
      {data ? (
        <>
          <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-1.5">
            {[data.groom, data.bride].map((p, i) => (
              <button key={i} type="button" onClick={onEdit} aria-label={`${p.name}, ${w.edit}`} className={`min-w-0 rounded-2xl border border-dj-line bg-dj-surface px-2.5 py-2 cursor-pointer ${i ? 'order-3 text-right' : 'order-1 text-left'}`}>
                <span className={`line-clamp-2 break-words font-bold leading-snug text-dj-text ${nameSize(p.name, 'text-[0.9375rem]')}`}>{p.name}</span>
                <span className="line-clamp-3 text-[0.6875rem] leading-snug text-dj-muted">{p.line}</span>
                <span className="block text-[0.71875rem] font-semibold leading-snug text-dj-accent">
                  {p.star ? `${p.sign} · ${p.star}` : p.sign}
                </span>
              </button>
            ))}
            <Heart className="order-2 h-5 w-5 self-center fill-current text-dj-pink" aria-hidden="true" />
          </div>
          {data.planets && (
            <div role="radiogroup" aria-label={say(l, 'ଚକ୍ରରେ କ’ଣ ଦେଖିବେ', 'चक्र में क्या देखें', 'What the wheel shows')} className="grid grid-cols-2 gap-1 rounded-2xl bg-black/30 p-1">
              {(['gun', 'planets'] as const).map((v) => (
                <button key={v} type="button" role="radio" aria-checked={view === v} data-testid={`milan-wheel-${v}`} onClick={() => setView(v)} className={`${wide} ${view === v ? 'dj-ml-cta text-dj-on-accent' : 'text-dj-muted'}`}>
                  {v === 'gun' ? <Star className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Orbit className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  {v === 'gun' ? say(l, '୩୬ ଗୁଣ', '३६ गुण', '36 Gunas') : say(l, 'ଦୁହିଁଙ୍କ ଗ୍ରହ', 'दोनों के ग्रह', 'Both charts')}
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="text-center">
          <h2 className="text-[1.6875rem] font-extrabold leading-tight text-dj-accent">{w.title}</h2>
          <p className="text-[0.8125rem] leading-snug text-dj-muted">
            {say(l, 'ଯେତେ ଗୁଣ ମିଳିବ, ସେତେ ପାଖୁଡ଼ାରେ ରଙ୍ଗ ଆସିବ', 'जितने गुण मिलेंगे, उतनी पंखुड़ियाँ रंग लेंगी', 'A petal takes colour for each Guna that matches')}
          </p>
        </div>
      )}
      <LookHero
        look={look}
        language={l}
        num={num}
        lights={kootLights(data?.kootas)}
        label={pictureLabel(l, data, num)}
        selected={data ? index : undefined}
        onPick={data ? setPicked : onEdit}
        planets={showPlanets ? data!.planets : null}
        hub={
          !data ? (
            <span className="text-[min(1rem,4.4vw)]">
              {w.groom}
              <br />+ {w.bride}
            </span>
          ) : showPlanets ? (
            <Heart className="h-8 w-8 fill-current text-[#a3154f]" />
          ) : (
            <span data-testid="milan-phone-score" className="flex w-full flex-col items-center">
              <span data-testid="milan-phone-verdict" className="line-clamp-2 text-[min(0.8125rem,3.4vw)] leading-[1.1] text-[#0a5a40]">{data.verdictLabel}</span>
              <span className={`whitespace-nowrap font-extrabold leading-none tabular-nums ${data.gun.length > 4 ? 'text-[min(1.3rem,5.6vw)]' : 'text-[min(1.95rem,8.2vw)]'}`}>{num(data.gun)}</span>
              <span className="text-[min(0.75rem,3.1vw)] text-[#3d2a0a]">
                / {num(36)}
                {data.percentLabel && ` · ${data.percentLabel}`}
              </span>
            </span>
          )
        }
      />
      {data?.noonMoon && <NoonNote className="text-dj-muted" />}
      {data && koot && !showPlanets && (
        <div data-testid="milan-wheel-panel" aria-live="polite" className="rounded-[1.25rem] border border-dj-line bg-dj-surface p-3">
          <div className="flex items-center gap-2">
            <h3 className="min-w-0 text-base font-bold leading-tight text-dj-text">{koot.name[l]}</h3>
            <KootStatus status={koot.status} />
            <span className="ml-auto shrink-0 text-xl font-extrabold tabular-nums text-dj-accent">
              {num(koot.points)}
              <span className="text-[0.8125rem] font-semibold text-dj-muted">/{num(koot.maxPoints)}</span>
            </span>
          </div>
          <p className="mt-1 text-[0.8125rem] leading-snug text-dj-text">{koot.headline[l]}</p>
          <p className="text-xs leading-snug text-dj-muted">{num(koot.detail[l])}</p>
          <div className="mt-2.5 flex gap-2">
            <button type="button" data-testid="milan-wheel-prev" onClick={() => step(-1)} aria-label={say(l, 'ପୂର୍ବ କୂଟ', 'पिछला कूट', 'Previous Koota')} className={arrow}>
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            {koot.status === 'dosha' && ['gana', 'bhakoot', 'nadi'].includes(koot.key) ? (
              <button type="button" data-testid="milan-wheel-upaya" onClick={() => onOpenTool('upaya')} className={`${wide} dj-ml-cta text-dj-on-accent`}>
                <HandHeart className="h-4 w-4 shrink-0" aria-hidden="true" />
                {say(l, 'ପରମ୍ପରାରୁ ଉପାୟ', 'परंपरा के उपाय', 'Traditional remedies')}
              </button>
            ) : (
              <button type="button" data-testid="milan-wheel-kootas" onClick={() => onOpenTool('kootas')} className={`${wide} dj-ml-cta text-dj-on-accent`}>
                <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                {w.eight}
              </button>
            )}
            <button type="button" data-testid="milan-wheel-next" onClick={() => step(1)} aria-label={say(l, 'ପରବର୍ତ୍ତୀ କୂଟ', 'अगला कूट', 'Next Koota')} className={arrow}>
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      {data && showPlanets && (
        <div data-testid="milan-wheel-panel" className="rounded-[1.25rem] border border-dj-line bg-dj-surface p-3 text-[0.8125rem] leading-snug">
          <p className="flex items-center gap-2 text-dj-text">
            <span className="h-3 w-3 shrink-0 rounded-full bg-[#9cd2ff]" />
            <span>
              {say(l, 'ବାହାର ଘେରା', 'बाहर का घेरा', 'Outer ring')}: <b>{data.groom.name}</b>
            </span>
          </p>
          <p className="mt-1 flex items-center gap-2 text-dj-text">
            <span className="h-3 w-3 shrink-0 rounded-full bg-[#ffb3d1]" />
            <span>
              {say(l, 'ଭିତର ଘେରା', 'अंदर का घेरा', 'Inner ring')}: <b>{data.bride.name}</b>
            </span>
          </p>
          <button type="button" data-testid="milan-wheel-charts" onClick={() => onOpenTool('charts')} className={`${wide} dj-ml-cta mt-2.5 w-full text-dj-on-accent`}>
            <Grid className="h-4 w-4 shrink-0" aria-hidden="true" />
            {say(l, 'ଦୁହିଁଙ୍କ ଚକ୍ର ଦେଖନ୍ତୁ', 'दोनों के चक्र देखें', 'See both charts')}
          </button>
        </div>
      )}
    </div>
  );
};

/* ───────────────────────────── The four options ───────────────────────────── */

const CHART = 'M0 0H34V34H0zM0 0L34 34M34 0L0 34M17 0L34 17L17 34L0 17z';

/** Small picture of an option, from this match. */
const HubPicture: React.FC<{ hub: MilanHubId; kootas: AdvancedMilanResult['kootas']; doshas: DoshaCheck[]; nextDay: string }> = ({ hub, kootas, doshas, nextDay }) => {
  if (hub === 'guna') {
    return (
      <svg viewBox="0 0 78 44" className="h-11 w-auto" aria-hidden="true">
        {kootas.map((k, i) => (
          <g key={k.key} fill="var(--ml-ink)">
            <rect x={i * 10} y={44 - k.maxPoints * 5.2} width={7} height={k.maxPoints * 5.2} rx={2} opacity={0.28} />
            <rect x={i * 10} y={44 - k.points * 5.2} width={7} height={k.points * 5.2} rx={2} />
          </g>
        ))}
      </svg>
    );
  }
  if (hub === 'dosh') {
    return (
      <svg viewBox="0 0 70 36" className="h-10 w-auto" aria-hidden="true">
        {doshas.slice(0, 8).map((d, i) => {
          const on = d.active && !d.cancelled && !d.unsure;
          const at = `translate(${9 + (i % 4) * 17} ${9 + (i > 3 ? 18 : 0)})`;
          return (
            <g key={d.key} transform={at} data-dosha={d.unsure ? 'unsure' : on ? 'on' : 'ok'}>
              <circle r={7} fill={on || d.unsure ? 'none' : 'var(--ml-ok)'} stroke={on ? 'var(--ml-no)' : d.unsure ? 'var(--ml-ink)' : 'var(--ml-ok)'} strokeWidth={2} strokeDasharray={d.unsure ? '2 2.5' : undefined} />
              {on ? <path d="M0 -3.5V1M0 3.4V3.6" stroke="var(--ml-no)" strokeWidth={2.2} strokeLinecap="round" /> : d.unsure ? null : <path d="M-3.2 .2L-.8 2.8L3.4 -2.4" stroke="var(--ml-ok-ink)" strokeWidth={2} fill="none" strokeLinecap="round" />}
            </g>
          );
        })}
      </svg>
    );
  }
  if (hub === 'kundali') {
    return (
      <svg viewBox="-2 -2 78 38" className="h-10 w-auto" fill="none" strokeWidth={1.7} strokeLinejoin="round" aria-hidden="true">
        <path d={CHART} stroke="var(--ml-groom)" />
        <path d={CHART} transform="translate(40 0)" stroke="var(--ml-bride)" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 46" className="h-11 w-auto" aria-hidden="true">
      <rect x={2} y={2} width={44} height={42} rx={8} fill="#fffaf0" stroke="var(--ml-leaf-edge)" />
      <path d="M2 10a8 8 0 0 1 8-8h28a8 8 0 0 1 8 8v4H2z" fill="var(--ml-leaf)" />
      {nextDay ? (
        <text x={24} y={36} textAnchor="middle" fontSize={19} fontWeight={800} fill="#3a1030">
          {nextDay}
        </text>
      ) : (
        <path d="M16 29H32" stroke="#3a1030" strokeWidth={2.5} strokeLinecap="round" />
      )}
    </svg>
  );
};

const TILE: Record<MilanHubId, string> = {
  guna: 'linear-gradient(150deg,#b8660f,#8a3a0a)',
  dosh: 'linear-gradient(150deg,#c23a62,#7f1d4d)',
  kundali: 'linear-gradient(150deg,#2f72c2,#263f9d)',
  muhurta: 'linear-gradient(150deg,#13795f,#0e5647)',
};

export const MilanHubTiles: React.FC<{
  look: MilanLook;
  language: Language;
  kootas: AdvancedMilanResult['kootas'];
  doshas: DoshaCheck[];
  nextDay: string;
  facts: Partial<Record<MilanHubId, string>>;
  onOpen: (id: MilanHubId) => void;
}> = ({ look, language, kootas, doshas, nextDay, facts, onOpen }) => {
  const l = lang3(language);
  const { formatNumber } = useI18n();
  return (
    <div data-testid="milan-hub-grid" className={look === 'yantra' ? 'grid grid-cols-4 gap-1' : 'grid grid-cols-2 gap-2.5'}>
      {MILAN_HUBS.map((hub) => {
        const Icon = hub.icon;
        const title = hub.title[l];
        const fact = facts[hub.id];
        const factId = `milan-hub-fact-${hub.id}`;
        const tools = hub.tools.map((t) => t.label[l]).join(' · ');
        const picture = <HubPicture hub={hub.id} kootas={kootas} doshas={doshas} nextDay={nextDay} />;
        const common = { type: 'button' as const, 'data-testid': `milan-hub-${hub.id}`, onClick: () => onOpen(hub.id) };
        if (look === 'yantra') {
          return (
            <button key={hub.id} {...common} className="flex min-w-0 flex-col items-center px-0.5 text-center cursor-pointer active:scale-[0.97]">
              <span className="dj-ml-coin mb-1.5 grid h-[3.6rem] w-[3.6rem] place-items-center rounded-full text-dj-accent">
                <Icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="max-w-full break-words text-[min(0.78125rem,3.3vw)] font-bold leading-tight text-dj-text">{title}</span>
              {fact && (
                <span data-testid={factId} className="mt-0.5 line-clamp-3 max-w-full break-words text-[0.6875rem] leading-snug text-dj-muted">
                  {fact}
                </span>
              )}
            </button>
          );
        }
        if (look === 'mandap') {
          return (
            <button key={hub.id} {...common} className="dj-3d-press flex min-h-[9rem] min-w-0 flex-col items-center rounded-[4rem_4rem_1.1rem_1.1rem] border-2 border-[#e0aa45] bg-dj-surface px-3 pb-2.5 pt-3 text-center shadow-md cursor-pointer">
              {picture}
              <span className="mt-1.5 text-[0.9375rem] font-bold leading-tight text-dj-text">{title}</span>
              {fact && (
                <span data-testid={factId} className="mt-0.5 line-clamp-3 text-xs font-semibold leading-snug text-dj-accent">
                  {fact}
                </span>
              )}
              <span className="mt-auto line-clamp-2 pt-1 text-[0.6875rem] leading-tight text-dj-muted">{tools}</span>
            </button>
          );
        }
        return (
          <button key={hub.id} {...common} style={{ background: TILE[hub.id] }} className="dj-ml-tile dj-3d-press flex min-h-[8rem] min-w-0 flex-col overflow-hidden rounded-[1.25rem] p-3 text-left text-white cursor-pointer">
            <span className="text-[0.96875rem] font-bold leading-tight">{title}</span>
            {fact && (
              <span data-testid={factId} className="mt-0.5 line-clamp-3 text-[0.78125rem] font-semibold leading-snug">
                {fact}
              </span>
            )}
            <span className="mt-auto flex items-end justify-between gap-1 pt-1.5">
              <span className="text-[0.6875rem] leading-tight text-white/90">
                {hub.tools.length > 1 ? `${formatNumber(hub.tools.length)} ${say(l, 'ଟି ଟୁଲ୍', 'टूल', 'tools')}` : hub.tools[0].label[l]}
              </span>
              {picture}
            </span>
          </button>
        );
      })}
    </div>
  );
};
