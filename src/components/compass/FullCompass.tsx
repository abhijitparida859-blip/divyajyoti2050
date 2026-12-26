// ============================================================================
//  FULL-SCREEN COMPASS — free, no ad
//  Degrees, 8 directions, and today's travel colours (Dishashool + Yogini Vasa from
//  core/panjika/yatraDisha.ts, always for today at the user's place).
//  The dial turns with the phone; without a sensor it stays north-up and says why.
//  Esc closes it; App.tsx adds the Android back button (useBackToClose).
// ============================================================================
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Compass, Minus, X } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { getCivilWeekday, getIstCivilDateParts } from '../../core/astronomy/istTime';
import { calculatePanjika } from '../../core/panjika/panjika_engine';
import { DIGASHULA_DATA } from '../../core/panjika/odia_calendar_engine';
import { DISHAS, computeYatraDisha, type DishaVerdict } from '../../core/panjika/yatraDisha';
import { getActiveLocationInfo } from '../../core/todo/todoPlanner';
import { useCompass, wholeDegree, type CompassProblem, type CompassState } from '../../core/ui/compass';
import { SIDE_LABEL, VERDICT } from '../panjika/YatraDishaCard';

const C = 200;
const polar = (r: number, deg: number): [number, number] => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [+(C + r * Math.cos(a)).toFixed(2), +(C + r * Math.sin(a)).toFixed(2)];
};
const R_RING = 196;
const R_OUT = 162;
const R_IN = 88;
const sectorPath = (i: number) => {
  const a = i * 45 - 22;
  const b = i * 45 + 22;
  return `M${polar(R_OUT, a)} A${R_OUT} ${R_OUT} 0 0 1 ${polar(R_OUT, b)} L${polar(R_IN, b)} A${R_IN} ${R_IN} 0 0 0 ${polar(R_IN, a)} Z`;
};

type Tr = { or: string; hi: string; en: string };
/** "Your phone has no compass" is said only when the phone itself reports it. */
export const COMPASS_PROBLEM_TEXT: Record<CompassProblem, Tr> = {
  'no-sensor': {
    or: 'ଏହି ସୁବିଧା ଆପଣଙ୍କ ଫୋନ୍‌ରେ ଚାଲିବ ନାହିଁ, କାରଣ ଏଥିରେ କମ୍ପାସ୍ ସେନ୍‌ସର୍ ନାହିଁ।',
    hi: 'यह सुविधा आपके फ़ोन में नहीं चलेगी, क्योंकि इसमें कंपास सेंसर नहीं है।',
    en: 'This feature cannot work on your phone, because it has no compass sensor.',
  },
  insecure: {
    or: 'ଆପଣଙ୍କ ଫୋନ୍ ଠିକ୍ ଅଛି। ଏହି ଲିଙ୍କ୍ (http) ରେ ବ୍ରାଉଜର୍ କମ୍ପାସ୍ ଚଳାଇବାକୁ ଦିଏ ନାହିଁ; ଆପ୍ ବା https ଲିଙ୍କ୍‌ରୁ ଖୋଲନ୍ତୁ।',
    hi: 'आपका फ़ोन ठीक है। इस लिंक (http) पर ब्राउज़र कंपास नहीं चलने देता; ऐप या https लिंक से खोलें।',
    en: 'Your phone is fine. On this link (http) the browser does not allow the compass; open the app or an https link.',
  },
  computer: {
    or: 'କମ୍ପ୍ୟୁଟରରେ କମ୍ପାସ୍ ନଥାଏ। ଏହାକୁ ଫୋନ୍‌ରେ ଖୋଲନ୍ତୁ।',
    hi: 'कंप्यूटर में कंपास नहीं होता। इसे फ़ोन में खोलें।',
    en: 'A computer has no compass. Open this on a phone.',
  },
  browser: {
    or: 'କମ୍ପାସ୍‌ରୁ କିଛି ସଙ୍କେତ ମିଳିଲା ନାହିଁ। ଫୋନ୍‌କୁ ଟିକେ ହଲାଇ ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ। ଫୋନ୍‌ରେ କମ୍ପାସ୍ ନଥିଲେ ଏହା ଚାଲିବ ନାହିଁ।',
    hi: 'कंपास से कोई संकेत नहीं मिला। फ़ोन को थोड़ा हिलाकर फिर कोशिश करें। फ़ोन में कंपास न हो तो यह नहीं चलेगा।',
    en: 'No signal came from the compass. Move the phone a little and try again. It cannot work if the phone has no compass.',
  },
};

const VERDICT_ICON = { good: Check, medium: Minus, avoid: X } as const;

interface BodyProps {
  state: CompassState;
  angle: number;
  tilted: boolean;
  weak?: boolean;
  problem?: CompassProblem | null;
  onStart: () => void;
  now: Date;
  /** The full-screen compass turns this group itself on every animation frame. */
  dialRef?: React.Ref<SVGGElement>;
}

export const CompassBody: React.FC<BodyProps> = ({ state, angle, tilted, weak, problem, onStart, now, dialRef }) => {
  const { language, formatNumber, formatTime } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const place = useMemo(() => getActiveLocationInfo(language), [language]);
  const tithi = useMemo(() => calculatePanjika(now, place.lat, place.lon).tithi, [now, place]);
  const weekday = getCivilWeekday(getIstCivilDateParts(now));
  const data = useMemo(() => computeYatraDisha(weekday, tithi.number), [weekday, tithi.number]);
  const nextYogini = useMemo(() => computeYatraDisha(weekday, (tithi.number % 30) + 1).yogini, [weekday, tithi.number]);
  const shool = DIGASHULA_DATA[weekday];
  const remedy = L(shool.remedyOr, shool.remedyHi, shool.remedyEn);

  const [picked, setPicked] = useState<number | null>(null);
  const live = state === 'on';
  const degree = wholeDegree(angle);
  const shown = live ? Math.round(degree / 45) % 8 : picked ?? 0;
  const shownDir = data.directions[shown];

  // The dial's tick marks and its 8 directions change only with the language, the day, the
  // facing direction or a tap, not with every degree; so a new degree redraws only the numbers.
  const ring = useMemo(
    () => (
      <>
            <circle cx={C} cy={C} r={R_RING} fill="rgb(var(--dj-surface))" stroke="rgb(var(--dj-line))" strokeWidth="2" />
            {Array.from({ length: 72 }, (_, i) => {
              const major = i % 6 === 0;
              const [x1, y1] = polar(R_RING - 2, i * 5);
              const [x2, y2] = polar(R_RING - (major ? 12 : 7), i * 5);
              return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgb(var(--dj-muted))" strokeWidth={major ? 2.5 : 1.2} />;
            })}
            {Array.from({ length: 12 }, (_, i) => {
              const [x, y] = polar(R_RING - 21, i * 30);
              return (
                <text key={i} x={x} y={y} fill="rgb(var(--dj-text))" fontSize="14" fontWeight="600" textAnchor="middle" dominantBaseline="central" transform={`rotate(${i * 30} ${x} ${y})`} aria-hidden="true">
                  {formatNumber(i * 30)}
                </text>
              );
            })}
      </>
    ),
    [formatNumber]
  );
  const sectors = useMemo(
    () => data.directions.map((d) => {
              const a = d.index * 45;
              const [x, y] = polar(134, a);
              // On the fixed, north-up dial the lower names are turned so that they can be read
              const flip = !live && d.index >= 3 && d.index <= 5 ? 180 : 0;
              const marks = [...(d.isDishashool ? ['!'] : []), ...(d.hasYogini ? ['●'] : [])];
              // While the sensor turns the dial, the card follows the phone, so a tap could change
              // nothing: the directions are buttons only on the still, north-up dial.
              const tap = live
                ? {}
                : {
                    role: 'button',
                    tabIndex: 0,
                    onClick: () => setPicked(d.index),
                    onKeyDown: (e: React.KeyboardEvent) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setPicked(d.index);
                      }
                    },
                    className: 'cursor-pointer outline-none',
                  };
              return (
                <g
                  key={d.index}
                  data-testid={`compass-disha-${d.index}`}
                  data-verdict={d.verdict}
                  aria-label={`${DISHAS[d.index].label[language]}: ${VERDICT[d.verdict].label[language]}`}
                  {...tap}
                >
                  <path d={sectorPath(d.index)} fill={VERDICT[d.verdict].fill} stroke="rgb(var(--dj-text))" strokeWidth={shown === d.index ? 5 : 0} />
                  <text x={x} y={y} fill="#fff" fontSize="18" fontWeight="700" textAnchor="middle" dominantBaseline="central" transform={`rotate(${a + flip} ${x} ${y})`}>
                    {DISHAS[d.index].label[language]}
                  </text>
                  {marks.map((m, k) => {
                    const [mx, my] = polar(107, a + (marks.length > 1 ? (k ? 8 : -8) : 0));
                    return (
                      <g key={m} aria-hidden="true">
                        <circle cx={mx} cy={my} r="10" fill="#fff7e6" stroke="#7c2d12" strokeWidth="1.5" />
                        <text x={mx} y={my} fill="#7c2d12" fontSize="14" fontWeight="800" textAnchor="middle" dominantBaseline="central" transform={`rotate(${a + flip} ${mx} ${my})`}>
                          {m}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            }),
    [data, language, live, shown]
  );

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-4 md:flex-row md:items-start md:justify-center md:gap-8">
      <div className="relative w-full max-w-[min(26rem,58vh)] shrink-0 aspect-square md:w-1/2">
        <svg viewBox="0 0 400 400" className="h-full w-full" role="group" aria-label={L('୮ ଦିଗର କମ୍ପାସ୍', '८ दिशाओं का कंपास', 'Compass with 8 directions')}>
          <g ref={dialRef} style={{ transform: `rotate(${live ? -angle : 0}deg)`, transformOrigin: '200px 200px', willChange: live ? 'transform' : undefined }}>
            {ring}
            {sectors}
            <circle cx={C} cy={C} r={R_IN - 2} fill="rgb(var(--dj-surface-2))" stroke="rgb(var(--dj-line))" strokeWidth="2" />
            {/* Red arrow: always north */}
            <path d="M200 116 L212 137 L188 137 Z" fill="#dc2626" aria-hidden="true" />
            <path d="M200 284 L207 271 L193 271 Z" fill="rgb(var(--dj-muted))" aria-hidden="true" />
          </g>
          {live && <path d="M200 26 L188 3 L212 3 Z" fill="rgb(var(--dj-accent))" stroke="rgb(var(--dj-bg))" strokeWidth="2" aria-hidden="true" />}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          {live ? (
            <span data-testid="compass-degree" className="text-[min(2.25rem,9vw,8vh)] font-bold leading-none tabular-nums">{formatNumber(degree)}°</span>
          ) : (
            <span className="text-sm font-semibold text-dj-muted">{L('ଉପର = ଉତ୍ତର', 'ऊपर = उत्तर', 'Top = North')}</span>
          )}
          <span className="mt-1 text-[min(0.875rem,4.5vh)] font-semibold">{live ? DISHAS[shown].label[language] : ''}</span>
        </div>
      </div>

      <div className="w-full min-w-0 max-w-[26rem] space-y-3 md:flex-1 text-sm leading-snug">
        <div data-testid="compass-facing" className="rounded-2xl border border-dj-line bg-dj-surface px-4 py-3">
          <div className="text-base font-semibold">
            {live && <span className="text-dj-muted font-medium">{L('ଆପଣଙ୍କ ସାମ୍ନାରେ', 'आपके सामने', 'You are facing')}: </span>}
            {DISHAS[shown].label[language]} — <span className={VERDICT[shownDir.verdict].text}>{VERDICT[shownDir.verdict].label[language]}</span>
          </div>
          <div className="mt-0.5 text-dj-muted">
            {shownDir.isDishashool ? `${L('ଦିଗଶୂଳ', 'दिशाशूल', 'Dishashool')} · ` : ''}
            {L('ଯୋଗିନୀ', 'योगिनी', 'Yogini')} {SIDE_LABEL[shownDir.side][language]} · {L('ଦିଗ୍‌ପାଳ', 'दिक्पाल', 'Guardian')}: {DISHAS[shown].lord[language]}
          </div>
        </div>

        {tilted && live && (
          <p data-testid="compass-tilted" role="status" className="rounded-2xl border border-dj-accent bg-dj-accent/15 px-4 py-2.5 font-semibold text-dj-text">
            {L('ଫୋନ୍‌କୁ ସମତଳ ଧରନ୍ତୁ, ତେବେ ଦିଗ ଠିକ୍ ଆସିବ।', 'फ़ोन को सपाट पकड़ें, तभी दिशा सही आएगी।', 'Hold the phone flat for a right reading.')}
          </p>
        )}

        {weak && live && !tilted && (
          <p data-testid="compass-weak" role="status" className="rounded-2xl border border-dj-accent bg-dj-accent/15 px-4 py-2.5 font-semibold text-dj-text">
            {L('ସଠିକ୍ ଦିଗ ପାଇଁ ଫୋନ୍‌କୁ ହାୱାରେ ୮ ଆକାରରେ ଘୁରାନ୍ତୁ।', 'सही दिशा के लिए फ़ोन को हवा में ८ के आकार में घुमाएँ।', 'For a right reading, move the phone in a figure of 8.')}
          </p>
        )}

        {!live && (
          <div className="space-y-2">
            {state === 'missing' && (
              <p data-testid="compass-missing" data-problem={problem ?? 'browser'} role="status" className="rounded-2xl bg-dj-surface-2 px-4 py-2.5">
                <span className="font-semibold">{COMPASS_PROBLEM_TEXT[problem ?? 'browser'][language]}</span>
                <span className="mt-1 block text-dj-muted">
                  {L(
                    'ଚକ୍ରର ଉପର ପାଖ ଉତ୍ତର; ଦିଗ ଉପରେ ଦବାଇ ଶୁଭ-ଅଶୁଭ ଦେଖନ୍ତୁ।',
                    'चक्र में ऊपर उत्तर है; दिशा पर दबाकर शुभ-अशुभ देखें।',
                    'The top of the dial is north; tap a direction to see if it is good today.'
                  )}
                </span>
              </p>
            )}
            {problem !== 'no-sensor' && problem !== 'insecure' && problem !== 'computer' && (
            <button
              type="button"
              data-testid="compass-start"
              onClick={onStart}
              disabled={state === 'waiting'}
              className="inline-flex min-h-[2.75rem] w-full items-center justify-center gap-2 rounded-2xl bg-dj-accent px-4 text-sm font-semibold text-dj-on-accent cursor-pointer active:scale-[0.99] disabled:opacity-60"
            >
              <Compass className="h-5 w-5 shrink-0" aria-hidden="true" />
              {state === 'waiting'
                ? L('କମ୍ପାସ୍ ଖୋଜୁଛି…', 'कंपास ढूँढ रहा है…', 'Looking for the compass…')
                : state === 'missing'
                  ? L('ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ', 'फिर कोशिश करें', 'Try again')
                  : L('କମ୍ପାସ୍ ଚାଲୁ କରନ୍ତୁ', 'कंपास चालू करें', 'Turn the compass on')}
            </button>
            )}
          </div>
        )}

        <section className="space-y-2 rounded-2xl border border-dj-line bg-dj-surface px-4 py-3">
          <h3 className="text-base font-semibold">{L('ଆଜି ଯାତ୍ରା ପାଇଁ', 'आज यात्रा के लिए', 'Travel today')}</h3>
          {(['good', 'medium', 'avoid'] as DishaVerdict[]).map((v) => {
            const list = data.directions.filter((d) => d.verdict === v).map((d) => DISHAS[d.index].label[language]);
            if (!list.length) return null;
            const Icon = VERDICT_ICON[v];
            return (
              <div key={v} data-testid={`compass-${v}`} className="flex gap-2.5">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white" style={{ background: VERDICT[v].fill }} aria-hidden="true">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span>
                  <span className="font-semibold">{VERDICT[v].label[language]}:</span> {list.join(', ')}
                </span>
              </div>
            );
          })}
          <p>
            <span className="font-semibold">! {L('ଦିଗଶୂଳ', 'दिशाशूल', 'Dishashool')}:</span> {DISHAS[data.dishashool].label[language]}
            <span className="block text-dj-muted">
              {L('ଯିବାକୁ ପଡ଼ିଲେ', 'जाना ज़रूरी हो तो', 'If you must go')}: {remedy}
            </span>
          </p>
          <p data-testid="compass-yogini">
            <span className="font-semibold">● {L('ଯୋଗିନୀ', 'योगिनी', 'Yogini')}:</span> {DISHAS[data.yogini].label[language]}{' '}
            {(() => {
              const end = `${formatTime(tithi.endTime)}${tithi.endTimeNextDay ? L(' (ପରଦିନ)', ' (अगले दिन)', ' (+1d)') : ''}`;
              return L(`${end} ପର୍ଯ୍ୟନ୍ତ, ତା’ପରେ`, `${end} तक, फिर`, `until ${end}, then`);
            })()}{' '}
            {DISHAS[nextYogini].label[language]}
          </p>
          <p className="text-dj-muted">{L('କିଛି ପରମ୍ପରାରେ ଯୋଗିନୀ ନିୟମ ଭିନ୍ନ।', 'कुछ परंपराओं में योगिनी का नियम अलग है।', 'Some traditions follow a different Yogini rule.')}</p>
        </section>

        <p className="px-1 text-dj-muted">
          {L(
            'କମ୍ପାସ୍ ଚୁମ୍ବକୀୟ ଉତ୍ତର ଦେଖାଏ। ଲୁହା, ଚୁମ୍ବକ ଓ ଚୁମ୍ବକ ଥିବା କଭର୍‌ଠାରୁ ଦୂରେଇ ରଖନ୍ତୁ। ଦିଗ ଭୁଲ ଲାଗିଲେ ଫୋନ୍‌କୁ ହାୱାରେ ୮ ଆକାରରେ ଘୁରାନ୍ତୁ।',
            'कंपास चुंबकीय उत्तर दिखाता है। लोहे, चुंबक और चुंबक वाले कवर से दूर रखें। दिशा गलत लगे तो फ़ोन को हवा में ८ के आकार में घुमाएँ।',
            'The compass shows magnetic north. Keep away from iron, magnets and magnetic covers. If it looks wrong, move the phone in a figure of 8.'
          )}
        </p>
      </div>
    </div>
  );
};

export const FullCompass: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { language } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const dialRef = useRef<SVGGElement | null>(null);
  // The dial turns here on every frame; React redraws only the number and the card, a few times a second.
  const compass = useCompass(true, (a) => {
    if (dialRef.current) dialRef.current.style.transform = `rotate(${-a}deg)`;
  });
  const [now, setNow] = useState(() => new Date());
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 60000);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    return () => {
      window.clearInterval(t);
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={L('କମ୍ପାସ୍', 'कंपास', 'Compass')}
      tabIndex={-1}
      data-testid="full-compass"
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        // Only the compass closes: the sheet it was opened from listens for Escape too
        e.stopPropagation();
        onClose();
      }}
      className="dj-page fixed inset-0 z-[10050] flex flex-col bg-dj-bg text-dj-text outline-none"
    >
      <div className="flex items-center gap-2 border-b border-dj-line bg-dj-surface px-2 py-1.5 pt-[max(0.375rem,env(safe-area-inset-top))]">
        <button
          type="button"
          data-testid="compass-close"
          onClick={onClose}
          aria-label={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-dj-surface-2 cursor-pointer active:scale-95"
        >
          <X className="h-6 w-6" aria-hidden="true" />
        </button>
        <h2 className="min-w-0 flex-1 truncate text-lg font-semibold">{L('କମ୍ପାସ୍', 'कंपास', 'Compass')}</h2>
      </div>
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <CompassBody state={compass.state} angle={compass.angle} tilted={compass.tilted} weak={compass.weak} problem={compass.problem} onStart={compass.start} now={now} dialRef={dialRef} />
      </div>
    </div>,
    document.body
  );
};
