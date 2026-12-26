// The tool screens of the Palm page. Each one shows what the reading holds, lets the user change
// it (the change is marked "you picked"), and gives the book's view with the book and place.
import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Check, ExternalLink, FileText, Heart, MapPin, MessageCircle, Trash2 } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import type { HastaType, ParvatKey, RekhaKey, RekhaObs, ParvatObs } from './palmShastra1';
import { FigurePic, HandShapePic, KnotPic, LevelPic, LineStatePic, MarkPic, ThumbPic, TipPic, WristPic, type FigureId } from './look/palmPics';
import {
  DEPTH_LABEL,
  HAND_LABEL,
  isEmptyReading,
  itemOrigin,
  LENGTH_LABEL,
  LEVEL_LABEL,
  lineField,
  lineSeen,
  MARK_KEYS,
  markPlace,
  mountLevel,
  ORIGIN_LABEL,
  palmDigits,
  PARVAT_KEYS,
  readingSummary,
  seenMarks,
  setLine,
  setMount,
  setShape,
  toggleFigure,
  toggleSign,
  VISIBLE_LABEL,
  type ItemOrigin,
  type PalmItemKey,
  type PalmReading,
  type PalmShape,
} from './palmReading';
import {
  FLEX_LABEL,
  HASTA_NOTE,
  HASTA_REF,
  HASTA_SHAPE,
  KNOT_LABEL,
  LINE_NAME,
  LINE_QUALITY_NOTE,
  LINE_TRADITION,
  LINE_WHERE,
  MARK_NAME,
  MOUNT_LEVEL_NOTE,
  MOUNT_NAME,
  MOUNT_TRADITION,
  MOUNT_WHERE,
  PALM_BOOKS,
  PALM_LEFT_OUT,
  PALM_NEVER,
  PALM_NOTICE,
  PALM_PHOTO_NOTE,
  pick,
  refLabel,
  TIP_LABEL,
  type PalmRef,
  type Tri,
} from './palmSources';
import { HAND_SIGNS, LINE_SIGNS, lineMarkSays, MOUNT_BASE, MOUNT_MARKS, mountMarkSays, PALM_FIGURES } from './palmBook';
import { lineResult, mountResult, shapeResults, type PalmResult } from './palmResults';
import { BookSays, HiddenNote, SignPicker } from './PalmResultTool';

type Lang = Language;
const L = (lang: Lang, t: Tri) => pick(lang, t);

const card = 'space-y-2 rounded-2xl border border-dj-line bg-dj-surface p-3';
const h2 = 'text-sm font-bold text-dj-text';

export const OriginPill: React.FC<{ lang: Lang; origin: ItemOrigin; testId?: string }> = ({ lang, origin, testId }) => (
  <span
    data-testid={testId}
    data-origin={origin}
    className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[0.6875rem] font-bold ${
      origin === 'mine' ? 'bg-dj-accent/15 text-dj-accent' : origin === 'photo' ? 'bg-dj-info/15 text-dj-info' : 'bg-dj-surface-2 text-dj-muted'
    }`}
  >
    {L(lang, ORIGIN_LABEL[origin])}
  </span>
);

export const RefChips: React.FC<{ lang: Lang; refs: PalmRef[] }> = ({ lang, refs }) =>
  refs.length ? (
    <div className="flex flex-wrap gap-1.5" data-testid="palm-refs">
      {refs.map(r => (
        <span key={`${r.src}-${r.where.en}`} className="inline-flex items-center gap-1 rounded-full border border-dj-line bg-dj-surface-2 px-2 py-0.5 text-[0.6875rem] font-semibold text-dj-muted">
          <BookOpen className="h-3 w-3 shrink-0" aria-hidden="true" />
          {refLabel(lang, r)}
        </span>
      ))}
    </div>
  ) : null;

/**
 * One question, one answer. While nobody has picked (`value` null) no answer looks picked: the old page showed the
 * stand-in value as chosen.
 */
function Choice<T extends string>({ lang, value, options, labels, onPick, testId, pic, label, cols }: { lang: Lang; value: T | null; options: readonly T[]; labels: Record<T, Tri>; onPick: (v: T) => void; testId: string; pic?: (o: T, on: boolean) => React.ReactNode; label: Tri; cols?: string }) {
  return (
    <div role="radiogroup" aria-label={L(lang, label)} data-testid={testId} className={pic ? `grid gap-2 ${cols ?? 'grid-cols-4'}` : 'dj-palm-seg flex overflow-hidden rounded-[0.875rem] bg-dj-surface-2'}>
      {options.map(o => {
        const on = value === o;
        return (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={on}
            data-testid={`${testId}-${o}`}
            onClick={() => onPick(o)}
            className={
              pic
                ? `dj-palm-pick flex min-h-[4.5rem] min-w-0 flex-col items-center justify-between rounded-2xl border p-1 pb-1.5 text-center text-[0.8125rem] font-bold leading-tight cursor-pointer active:scale-[0.97] ${on ? 'dj-palm-on border-transparent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface-2 text-dj-text'}`
                : `min-h-[2.75rem] min-w-0 flex-1 px-1 text-[0.8125rem] font-semibold leading-tight cursor-pointer ${on ? 'dj-palm-on bg-dj-accent text-dj-on-accent' : 'text-dj-text'}`
            }
          >
            {pic?.(o, on)}
            <span className={pic ? 'mt-1 block max-w-full [overflow-wrap:anywhere]' : 'block'}>{L(lang, labels[o])}</span>
          </button>
        );
      })}
    </div>
  );
}

const MarkToggles: React.FC<{ lang: Lang; marks: string[]; onToggle: (m: string) => void; testId: string; options?: readonly string[] }> = ({ lang, marks, onToggle, testId, options = MARK_KEYS }) => (
  <div className="flex flex-wrap gap-1.5" data-testid={testId}>
    {options.map(m => (
      <button
        key={m}
        type="button"
        aria-pressed={marks.includes(m)}
        onClick={() => onToggle(m)}
        className={`inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full border px-3 text-[0.8125rem] font-semibold cursor-pointer ${
          marks.includes(m) ? 'dj-palm-on border-transparent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface-2 text-dj-text'
        }`}
      >
        <MarkPic mark={m} className="h-5 w-5" />
        {L(lang, MARK_NAME[m])}
      </button>
    ))}
  </div>
);

/** What the books say about what was just picked. */
const SaysCard: React.FC<{ lang: Lang; result: PalmResult | null; testId: string; ask: Tri }> = ({ lang, result, testId, ask }) => (
  <div className={card} data-testid={testId} aria-live="polite">
    <div className={h2}>{L(lang, { or: 'ପୁସ୍ତକ କଣ କହେ', hi: 'किताब क्या कहती है', en: 'What the books say' })}</div>
    {result ? <BookSays lang={lang} says={result.says} /> : <p className="text-sm leading-snug text-dj-muted">{L(lang, ask)}</p>}
    {result?.hidden && <HiddenNote lang={lang} />}
  </div>
);
const PICK_ABOVE: Tri = { or: 'ଉପରେ ବାଛନ୍ତୁ, ଏଠାରେ ଫଳ ଦେଖାଯିବ।', hi: 'ऊपर चुनें, यहाँ फल दिखेगा।', en: 'Pick above and the meaning shows here.' };

const toggle = (list: string[], m: string) => (list.includes(m) ? list.filter(x => x !== m) : [...list, m]);

// ---------------------------------------------------------------- one line

export const LineTool: React.FC<{ lang: Lang; reading: PalmReading; k: RekhaKey; onChange: (r: PalmReading) => void }> = ({ lang, reading, k, onChange }) => {
  const o = reading.rekha[k];
  const origin = itemOrigin(reading, `line:${k}`);
  const visible = lineField(reading, k, 'visible');
  const t = LINE_TRADITION[k];
  const patch = (p: Partial<RekhaObs>) => onChange(setLine(reading, k, p));
  const [marksOpen, setMarksOpen] = useState(o.marks.length > 0);
  const there = visible !== null && visible !== 'absent';
  return (
    <div className="space-y-3" data-testid={`palm-line-${k}`}>
      <div className={card}>
        <div className="flex items-start justify-between gap-2">
          <div className="text-base font-bold leading-snug text-dj-text">{L(lang, { or: 'ଆପଣଙ୍କ ହାତରେ ଏହା କିପରି?', hi: 'आपके हाथ में यह कैसी है?', en: 'How does it look on your hand?' })}</div>
          <OriginPill lang={lang} origin={origin} testId={`palm-line-origin-${k}`} />
        </div>
        <Choice lang={lang} label={LINE_NAME[k]} value={visible} options={['clear', 'faint', 'broken', 'absent'] as const} labels={VISIBLE_LABEL} onPick={v => patch({ visible: v })} testId={`palm-line-visible-${k}`} pic={v => <LineStatePic state={v} />} />
        {there && (
          <div className="grid gap-2.5 min-[380px]:grid-cols-2">
            <div className="min-w-0 space-y-1">
              <div className="text-xs font-semibold text-dj-muted">{L(lang, LENGTH_WORD)}</div>
              <Choice lang={lang} label={LENGTH_WORD} value={lineField(reading, k, 'length')} options={['long', 'medium', 'short'] as const} labels={LENGTH_LABEL} onPick={v => patch({ length: v })} testId={`palm-line-length-${k}`} />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="text-xs font-semibold text-dj-muted">{L(lang, DEPTH_WORD)}</div>
              <Choice lang={lang} label={DEPTH_WORD} value={lineField(reading, k, 'depth')} options={['deep', 'medium', 'shallow'] as const} labels={DEPTH_LABEL} onPick={v => patch({ depth: v })} testId={`palm-line-depth-${k}`} />
            </div>
          </div>
        )}
        {there && (
          <>
            <button type="button" data-testid={`palm-line-marks-open-${k}`} aria-expanded={marksOpen} onClick={() => setMarksOpen(v => !v)} className="inline-flex min-h-[2.75rem] items-center gap-2 rounded-full border border-dj-line bg-dj-surface-2 px-3.5 text-sm font-semibold text-dj-text cursor-pointer">
              <MapPin className="h-4 w-4 text-dj-accent" aria-hidden="true" />
              {L(lang, { or: 'ଏହା ଉପରେ ଚିହ୍ନ', hi: 'इस पर निशान', en: 'Marks on it' })}
              {o.marks.length > 0 && <span className="rounded-full bg-dj-accent px-1.5 text-xs font-bold text-dj-on-accent">{palmDigits(lang, o.marks.length)}</span>}
            </button>
            {marksOpen && <MarkToggles lang={lang} marks={o.marks} onToggle={m => patch({ marks: toggle(o.marks, m) })} testId={`palm-line-marks-${k}`} />}
          </>
        )}
        {visible !== null && (
          <div data-testid={`palm-line-seen-${k}`} className="text-[0.8125rem] font-semibold text-dj-muted">
            {lineSeen(lang, o)}
          </div>
        )}
      </div>

      <SaysCard lang={lang} result={lineResult(reading, k)} testId={`palm-line-says-${k}`} ask={visible === 'absent' ? NOT_IN_PHOTO : PICK_ABOVE} />

      {visible !== 'absent' && LINE_SIGNS[k].length > 0 && (
        <div className={card} data-testid={`palm-line-signs-${k}`}>
          <div className={h2}>{L(lang, { or: 'ଆଉ ଧ୍ୟାନ ଦେଇ ଦେଖନ୍ତୁ: ଯାହା ମିଳେ ଛୁଅନ୍ତୁ', hi: 'और ध्यान से देखें: जो मिले उसे छुएँ', en: 'Look closer: tap what you find' })}</div>
          <SignPicker lang={lang} signs={LINE_SIGNS[k]} on={reading.signs ?? []} onToggle={id => onChange(toggleSign(reading, id))} />
        </div>
      )}

      <div className={card} data-testid={`palm-line-book-${k}`}>
        <p className="text-sm leading-snug text-dj-text">{L(lang, t.meaning)}</p>
        <RefChips lang={lang} refs={t.refs} />
        <p className="border-t border-dj-line pt-2 text-[0.8125rem] leading-snug text-dj-muted">{L(lang, LINE_QUALITY_NOTE.text)}</p>
        <RefChips lang={lang} refs={[LINE_QUALITY_NOTE.ref]} />
        {t.leftOut && (
          <p data-testid={`palm-line-leftout-${k}`} className="rounded-xl bg-dj-surface-2 px-3 py-2 text-xs leading-snug text-dj-muted">
            {L(lang, t.leftOut)}
          </p>
        )}
      </div>
    </div>
  );
};
const NOT_IN_PHOTO: Tri = {
  or: 'ଫଟୋରେ ଏହି ରେଖା ଦେଖାଗଲା ନାହିଁ। ନିଜ ହାତ ଦେଖି ଉପରେ ବାଛନ୍ତୁ, ତାପରେ ଫଳ ଦେଖାଯିବ।',
  hi: 'फोटो में यह रेखा नहीं दिखी। अपना हाथ देखकर ऊपर चुनें, तब फल दिखेगा।',
  en: 'The photo did not show this line. Look at your hand and pick above, then the meaning shows.',
};
const LENGTH_WORD: Tri = { or: 'ଲମ୍ବ', hi: 'लंबाई', en: 'Length' };
const DEPTH_WORD: Tri = { or: 'ଗଭୀରତା', hi: 'गहराई', en: 'Depth' };

// ---------------------------------------------------------------- mounts

const GRAHA_PIC: Partial<Record<ParvatKey, string>> = { guru: 'guru', shani: 'shani', surya: 'surya', budha: 'budha', mangalPos: 'mangala', mangalNeg: 'mangala', chandra: 'chandra', shukra: 'shukra' };

/** One mount at a time, its planet in a row below to go to the next. */
export const MountsTool: React.FC<{ lang: Lang; reading: PalmReading; onChange: (r: PalmReading) => void; k?: ParvatKey; onK?: (k: ParvatKey) => void }> = ({ lang, reading, onChange, k: asked, onK }) => {
  const [own, setOwn] = useState<ParvatKey>('guru');
  const k = asked ?? own;
  const go = onK ?? setOwn;
  const t = MOUNT_TRADITION[k];
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = row.current?.children[PARVAT_KEYS.indexOf(k)] as HTMLElement | undefined;
    if (el) row.current?.scrollTo?.({ left: el.offsetLeft - row.current.offsetLeft - (row.current.clientWidth - el.offsetWidth) / 2 });
  }, [k]);
  return (
    <div className="space-y-3" data-testid="palm-mounts">
      <div ref={row} className="dj-palm-row no-scrollbar -mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1" data-testid="palm-mount-row" onPointerDown={e => e.stopPropagation()}>
        {PARVAT_KEYS.map(p => {
          const level = mountLevel(reading, p);
          return (
            <button key={p} type="button" data-testid={`palm-mount-go-${p}`} aria-pressed={p === k} onClick={() => go(p)} className={`flex w-[4.25rem] shrink-0 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-center text-xs font-semibold leading-tight cursor-pointer ${p === k ? 'text-dj-accent' : 'text-dj-muted'}`}>
              <span className={`relative grid h-11 w-11 place-items-center rounded-full border-2 bg-dj-surface-2 ${p === k ? 'border-dj-accent' : 'border-dj-line'}`}>
                {GRAHA_PIC[p] ? <img src={`/textures/graha/${GRAHA_PIC[p]}.webp`} alt="" className={p === 'shani' ? 'w-10' : 'h-7 w-7 object-contain'} /> : <span className="h-4 w-4 rounded-full border-2 border-dj-muted" />}
                {level && (
                  <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-dj-accent text-dj-on-accent">
                    <Check className="h-3 w-3" strokeWidth={3.5} aria-hidden="true" />
                  </span>
                )}
              </span>
              {L(lang, MOUNT_NAME[p]).replace(/ (पर्वत|ପର୍ବତ|mount)$/, '')}
            </button>
          );
        })}
      </div>
      <div className={card} data-testid={`palm-mount-${k}`}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-base font-bold leading-snug text-dj-text">{L(lang, MOUNT_NAME[k])}</div>
            <div className="text-xs text-dj-muted">{L(lang, MOUNT_WHERE[k])}</div>
          </div>
          <OriginPill lang={lang} origin={itemOrigin(reading, `mount:${k}`)} />
        </div>
        <div className="text-sm font-semibold text-dj-text">{L(lang, LEVEL_ASK)}</div>
        <Choice lang={lang} label={LEVEL_ASK} value={mountLevel(reading, k)} options={['raised', 'normal', 'flat', 'depressed'] as const} labels={LEVEL_LABEL} onPick={v => onChange(setMount(reading, k, { level: v as ParvatObs['level'] }))} testId={`palm-mount-level-${k}`} pic={(v, on) => <LevelPic level={v} on={on} />} />
        {mountLevel(reading, k) !== null && k !== 'ketuRahu' && (
          <>
            <div className="pt-1 text-sm font-semibold text-dj-text">{L(lang, { or: 'ଏହା ଉପରେ ଚିହ୍ନ ଅଛି କି?', hi: 'इस पर कोई निशान है?', en: 'Is there a mark on it?' })}</div>
            <MarkToggles lang={lang} marks={reading.parvat[k].marks} options={MOUNT_MARKS} onToggle={m => onChange(setMount(reading, k, { marks: toggle(reading.parvat[k].marks, m) }))} testId={`palm-mount-marks-${k}`} />
          </>
        )}
        {reading.source === 'photo' && (
          <p className="text-xs leading-snug text-dj-muted">
            {L(lang, {
              or: 'ଫଟୋରୁ ପର୍ବତର ଉଚ୍ଚତା ଜଣାପଡ଼େ ନାହିଁ। ହାତ ଛୁଇଁ ଦେଖନ୍ତୁ ଓ ବାଛନ୍ତୁ।',
              hi: 'फोटो से पर्वत का उभार पता नहीं चलता। हाथ छूकर देखें और चुनें।',
              en: 'A photo cannot show how high a mount is. Feel your palm and pick.',
            })}
          </p>
        )}
      </div>
      <SaysCard lang={lang} result={mountResult(reading, k)} testId={`palm-mount-says-${k}`} ask={PICK_ABOVE} />
      <div className={card}>
        <p className="text-sm leading-snug text-dj-text">{L(lang, t.meaning)}</p>
        <RefChips lang={lang} refs={t.refs} />
        {MOUNT_BASE[k] && (
          <>
            <p className="border-t border-dj-line pt-2 text-[0.8125rem] leading-snug text-dj-muted">{L(lang, MOUNT_LEVEL_NOTE.text)}</p>
            <RefChips lang={lang} refs={[MOUNT_LEVEL_NOTE.ref]} />
          </>
        )}
      </div>
    </div>
  );
};
const LEVEL_ASK: Tri = { or: 'ଏହି ଅଂଶ କେତେ ଉଠିଛି?', hi: 'यह हिस्सा कितना उभरा है?', en: 'How far does this part stand out?' };

// ---------------------------------------------------------------- shape

const HASTA_OPTS = ['jala', 'vayu', 'agni', 'prithvi'] as const;
const HASTA_LABELS = Object.fromEntries(HASTA_OPTS.map(h => [h, HASTA_SHAPE[h].name])) as Record<(typeof HASTA_OPTS)[number], Tri>;
const WRIST_OPTS = ['0', '1', '2', '3', '4'] as const;
const WRIST_LABELS = Object.fromEntries(WRIST_OPTS.map(n => [n, { or: palmDigits('or', n), hi: palmDigits('hi', n), en: n }])) as Record<(typeof WRIST_OPTS)[number], Tri>;
const SHAPE_ASK: Record<keyof PalmShape, Tri> = {
  hasta: { or: 'ହାତର ଗଢ଼ଣ', hi: 'हाथ की बनावट', en: 'Shape of the hand' },
  flex: { or: 'ବୁଢ଼ା ଆଙ୍ଗୁଠି', hi: 'अँगूठा', en: 'Thumb' },
  tip: { or: 'ଆଙ୍ଗୁଠି ମୁନ', hi: 'उँगलियों के सिरे', en: 'Finger tips' },
  knots: { or: 'ଆଙ୍ଗୁଠି ଗଣ୍ଠି', hi: 'उँगलियों के जोड़', en: 'Finger joints' },
  manibandha: { or: 'ମଣିବନ୍ଧ ରେଖା', hi: 'कलाई की रेखाएँ', en: 'Wrist lines' },
};

export const ShapeTool: React.FC<{ lang: Lang; reading: PalmReading; onChange: (r: PalmReading) => void }> = ({ lang, reading, onChange }) => {
  const s = reading.shape;
  const set = <K extends keyof PalmShape>(k: K, v: PalmShape[K]) => onChange(setShape(reading, k, v));
  const o = (k: keyof PalmShape) => itemOrigin(reading, `shape:${k}` as PalmItemKey);
  const val = <K extends keyof PalmShape>(k: K): PalmShape[K] | null => (o(k) === 'none' ? null : s[k]);
  const head = (k: keyof PalmShape) => (
    <div className="flex items-start justify-between gap-2">
      <div className={h2}>{L(lang, SHAPE_ASK[k])}</div>
      <OriginPill lang={lang} origin={o(k)} />
    </div>
  );
  const found = shapeResults(reading);
  const says = (k: keyof PalmShape) => {
    const x = found.find(f => f.key === `shape:${k}`);
    return x ? <BookSays lang={lang} says={x.says} testId={`palm-shape-says-${k}`} /> : null;
  };
  return (
    <div className="space-y-3" data-testid="palm-shape">
      <div className={card}>
        {head('hasta')}
        <Choice lang={lang} label={SHAPE_ASK.hasta} value={val('hasta') as (typeof HASTA_OPTS)[number] | null} options={HASTA_OPTS} labels={HASTA_LABELS} onPick={v => set('hasta', v as HastaType)} testId="palm-shape-hasta" pic={v => <HandShapePic hasta={v} />} />
        {val('hasta') && s.hasta !== 'akasha' && <div className="text-sm font-semibold text-dj-text">{L(lang, HASTA_SHAPE[s.hasta].shape)}</div>}
        <p className="text-xs leading-snug text-dj-muted">{L(lang, HASTA_NOTE)}</p>
        <RefChips lang={lang} refs={[HASTA_REF]} />
      </div>
      <div className={card}>
        {head('flex')}
        <Choice lang={lang} label={SHAPE_ASK.flex} value={val('flex')} options={['flexible', 'medium', 'stiff'] as const} labels={FLEX_LABEL} onPick={v => set('flex', v)} testId="palm-shape-flex" pic={v => <ThumbPic flex={v} />} cols="grid-cols-3" />
        {says('flex')}
      </div>
      <div className={card}>
        {head('tip')}
        <Choice lang={lang} label={SHAPE_ASK.tip} value={val('tip')} options={['pointed', 'conic', 'square', 'spatulate', 'mixed'] as const} labels={TIP_LABEL} onPick={v => set('tip', v)} testId="palm-shape-tip" pic={v => <TipPic tip={v} />} cols="grid-cols-3 min-[480px]:grid-cols-5" />
        {says('tip')}
      </div>
      <div className={card}>
        {head('knots')}
        <Choice lang={lang} label={SHAPE_ASK.knots} value={val('knots')} options={['smooth', 'knotted', 'mixed'] as const} labels={KNOT_LABEL} onPick={v => set('knots', v)} testId="palm-shape-knots" pic={v => <KnotPic knots={v} />} cols="grid-cols-3" />
        {says('knots')}
      </div>
      <div className={card}>
        {head('manibandha')}
        <Choice lang={lang} label={SHAPE_ASK.manibandha} value={val('manibandha') === null ? null : (String(s.manibandha) as (typeof WRIST_OPTS)[number])} options={WRIST_OPTS} labels={WRIST_LABELS} onPick={v => set('manibandha', Number(v))} testId="palm-shape-manibandha" pic={v => <WristPic n={Number(v)} />} cols="grid-cols-5" />
        {says('manibandha')}
        <p className="text-xs leading-snug text-dj-muted">
          {L(lang, {
            or: 'କିଛି ପୁସ୍ତକ କଲାଇ ରେଖାକୁ ଆୟୁ ସହ ଯୋଡ଼େ, ତାହା ଆମେ କହୁ ନାହିଁ।',
            hi: 'कुछ किताबें कलाई की रेखाओं को आयु से जोड़ती हैं, वह हम नहीं कहते।',
            en: 'Some books tie the wrist lines to lifespan; we do not say that.',
          })}
        </p>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- marks

export const MarksTool: React.FC<{ lang: Lang; reading: PalmReading; onOpenLine: (k: RekhaKey) => void; onOpenMount?: (k: ParvatKey) => void }> = ({ lang, reading, onOpenLine, onOpenMount }) => {
  const list = seenMarks(reading);
  return (
    <div className="space-y-3" data-testid="palm-marks">
      {list.length === 0 ? (
        <div data-testid="palm-marks-empty" className={`${card} text-sm text-dj-muted`}>
          {L(lang, {
            or: 'ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଚିହ୍ନ ଲେଖାଯାଇନାହିଁ। ରେଖା ବା ପର୍ବତ ପୃଷ୍ଠାରେ ଆପଣ ଚିହ୍ନ ଯୋଡ଼ି ପାରିବେ।',
            hi: 'अभी कोई निशान दर्ज नहीं है। रेखा या पर्वत के पेज पर आप निशान जोड़ सकते हैं।',
            en: 'No marks noted yet. You can add marks on the page of a line or a mount.',
          })}
        </div>
      ) : (
        list.map((m, i) => {
          const found = m.where === 'line' ? lineMarkSays(m.key as RekhaKey, m.mark) : mountMarkSays(m.key as ParvatKey, m.mark);
          return (
            <div key={`${m.mark}-${m.key}-${i}`} className={card} data-testid={`palm-mark-${m.key}-${m.mark}`}>
              <button type="button" onClick={() => (m.where === 'line' ? onOpenLine(m.key as RekhaKey) : onOpenMount?.(m.key as ParvatKey))} className="flex min-h-[2.75rem] w-full items-center justify-between gap-2 text-left cursor-pointer">
                <MarkPic mark={m.mark} className="h-8 w-8 text-dj-accent" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-dj-text">{L(lang, MARK_NAME[m.mark])}</span>
                  <span className="block text-xs text-dj-muted">{markPlace(lang, m)}</span>
                </span>
                <OriginPill lang={lang} origin={m.origin} />
              </button>
              {found ? <BookSays lang={lang} says={found} /> : <HiddenNote lang={lang} />}
            </div>
          );
        })
      )}
    </div>
  );
};

/** The figures the old books name on a hand, drawn; the user ticks the ones they see and reads what the books say. */
export const FiguresTool: React.FC<{ lang: Lang; reading?: PalmReading | null; onChange?: (r: PalmReading) => void }> = ({ lang, reading, onChange }) => {
  const picked = PALM_FIGURES.filter(f => reading?.figures?.includes(f.id));
  return (
    <div className="space-y-3" data-testid="palm-bs-figures">
      <p className="px-1 text-sm leading-snug text-dj-text">
        {L(lang, {
          or: 'ଆପଣଙ୍କ ହାତର ରେଖାରେ କୌଣସି ଆକୃତି ଦେଖାଗଲେ ତାହାକୁ ଛୁଅନ୍ତୁ। ଏହାକୁ ଫଟୋରୁ ଖୋଜା ଯାଏ ନାହିଁ।',
          hi: 'अपने हाथ की रेखाओं में कोई आकृति दिखे तो उसे छुएँ। फोटो से इन्हें खोजा नहीं जाता।',
          en: 'If the lines of your hand make one of these figures, tap it. The photo is not searched for them.',
        })}
      </p>
      <div className={card}>
        <div className="grid grid-cols-3 gap-2 min-[480px]:grid-cols-4 md:grid-cols-6">
          {PALM_FIGURES.map(f => {
            const on = !!reading?.figures?.includes(f.id);
            return (
              <button
                key={f.id}
                type="button"
                data-testid={`palm-figure-${f.id}`}
                aria-pressed={on}
                disabled={!reading || !onChange}
                onClick={() => reading && onChange?.(toggleFigure(reading, f.id))}
                className={`relative flex min-w-0 flex-col items-center gap-1 rounded-2xl border p-2 text-sm font-bold text-dj-text cursor-pointer active:scale-[0.97] disabled:cursor-default ${on ? 'border-dj-accent bg-dj-accent/15' : 'border-dj-line bg-dj-surface-2'}`}
              >
                <FigurePic id={f.id as FigureId} className="h-14 w-full max-w-[3.75rem]" />
                <span className="max-w-full [overflow-wrap:anywhere]">{L(lang, f.name)}</span>
                {on && (
                  <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-dj-accent text-dj-on-accent">
                    <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      {picked.map(f => (
        <div key={f.id} className={card} data-testid={`palm-figure-says-${f.id}`}>
          <div className={h2}>{L(lang, f.name)}</div>
          <BookSays lang={lang} says={f.says} />
        </div>
      ))}
      <p className="px-1 text-xs leading-snug text-dj-muted">
        {L(lang, {
          or: '“ରାଜା” ଓ “ରାଣୀ” ସେହି ପୁରୁଣା ସମୟର କଥା: ପୁସ୍ତକର ଶବ୍ଦ ଯେମିତି ଅଛି ସେମିତି ଦିଆଯାଇଛି।',
          hi: '“राजा” और “रानी” उस पुराने समय की बात है: किताब के शब्द वैसे ही दिए हैं।',
          en: '“King” and “queen” belong to those old times; the words of the books are given as they are.',
        })}
      </p>
    </div>
  );
};

/** Fingers, thumb, palm and the lines as a whole: a group at a time, tick what fits. */
export const SignsTool: React.FC<{ lang: Lang; reading: PalmReading; onChange: (r: PalmReading) => void }> = ({ lang, reading, onChange }) => {
  const [id, setId] = useState(HAND_SIGNS[0].id);
  const group = HAND_SIGNS.find(g => g.id === id) ?? HAND_SIGNS[0];
  return (
    <div className="space-y-3" data-testid="palm-signs">
      <div className="flex flex-wrap gap-1.5" data-testid="palm-sign-groups">
        {HAND_SIGNS.map(g => {
          const c = g.signs.filter(s => reading.signs?.includes(s.id)).length;
          return (
            <button key={g.id} type="button" data-testid={`palm-sign-group-${g.id}`} aria-pressed={g.id === id} onClick={() => setId(g.id)} className={`inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold cursor-pointer ${g.id === id ? 'dj-palm-on border-transparent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface-2 text-dj-text'}`}>
              {L(lang, g.title)}
              {c > 0 && <span className={`rounded-full px-1.5 text-xs font-bold ${g.id === id ? 'bg-dj-on-accent/20' : 'bg-dj-accent text-dj-on-accent'}`}>{palmDigits(lang, c)}</span>}
            </button>
          );
        })}
      </div>
      <div className={card}>
        <div className={h2}>{L(lang, { or: 'ଯାହା ଆପଣଙ୍କ ହାତରେ ମିଳେ ତାହା ଛୁଅନ୍ତୁ', hi: 'जो आपके हाथ में मिले उसे छुएँ', en: 'Tap what is true for your hand' })}</div>
        <SignPicker lang={lang} signs={group.signs} on={reading.signs ?? []} onToggle={x => onChange(toggleSign(reading, x))} />
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- couple / Kundali

export const MilanLinkTool: React.FC<{ lang: Lang; onMilan: () => void; onKundali: () => void }> = ({ lang, onMilan, onKundali }) => (
  <div className="space-y-3" data-testid="palm-milan">
    <div className={card}>
      <div className="flex items-center gap-2 text-sm font-bold text-dj-text">
        <Heart className="h-4 w-4 text-dj-accent" aria-hidden="true" />
        {L(lang, { or: 'ହାତରୁ ଯୋଡ଼ି ମିଳାନ ନାହିଁ', hi: 'हथेली से जोड़ी मिलान नहीं', en: 'No matching from palms' })}
      </div>
      <p className="text-sm leading-snug text-dj-text">
        {L(lang, {
          or: 'ଆମେ ପଢ଼ିଥିବା ଗ୍ରନ୍ଥରେ ଦୁଇ ଜଣଙ୍କ ହାତ ମିଳାଇବାର କୌଣସି ବିଧି ନାହିଁ, ତେଣୁ ଆମେ ହାତରୁ ଯୋଡ଼ିର ନମ୍ବର ଦେଉ ନାହିଁ। ଯୋଡ଼ି ମିଳାନ ପାଇଁ ଜନ୍ମ ବିବରଣରୁ କୁଣ୍ଡଳୀ ମିଳାନ ଦେଖନ୍ତୁ।',
          hi: 'जिन ग्रंथों को हमने पढ़ा उनमें दो लोगों की हथेली मिलाने की कोई विधि नहीं है, इसलिए हम हथेली से जोड़ी का कोई अंक नहीं देते। जोड़ी मिलान के लिए जन्म विवरण से कुण्डली मिलान देखें।',
          en: 'The books we read give no method for matching two people’s palms, so we give no match score from palms. For matching, use Kundali Milan from birth details.',
        })}
      </p>
    </div>
    <button type="button" data-testid="palm-go-milan" onClick={onMilan} className="dj-3d-press flex min-h-[3.25rem] w-full items-center justify-between gap-2 rounded-2xl border border-dj-accent bg-dj-accent px-4 text-[0.9375rem] font-bold text-dj-on-accent cursor-pointer">
      {L(lang, { or: 'କୁଣ୍ଡଳୀ ମିଳାନ ଖୋଲନ୍ତୁ', hi: 'कुण्डली मिलान खोलें', en: 'Open Kundali Milan' })}
      <ExternalLink className="h-4 w-4" aria-hidden="true" />
    </button>
    <button type="button" data-testid="palm-go-kundali" onClick={onKundali} className="dj-3d-press flex min-h-[3.25rem] w-full items-center justify-between gap-2 rounded-2xl border border-dj-line bg-dj-surface px-4 text-[0.9375rem] font-bold text-dj-text cursor-pointer">
      {L(lang, { or: 'ନିଜ କୁଣ୍ଡଳୀ ଖୋଲନ୍ତୁ', hi: 'अपनी कुण्डली खोलें', en: 'Open my Kundali' })}
      <ExternalLink className="h-4 w-4 text-dj-accent" aria-hidden="true" />
    </button>
  </div>
);

// ---------------------------------------------------------------- report, history, sources

export const PatrikaTool: React.FC<{ lang: Lang; reading: PalmReading; onPdf: () => void; onCard: () => void; onPickLine?: () => void }> = ({ lang, reading, onPdf, onCard, onPickLine }) => (
  <div className="space-y-3" data-testid="palm-patrika">
    <div className={`${card} text-sm font-semibold text-dj-text`}>
      {isEmptyReading(reading)
        ? L(lang, {
            or: 'ପତ୍ରିକା ଓ କାର୍ଡରେ ଆପଣଙ୍କ ପଢ଼ା ଲେଖାଯାଏ। ପ୍ରଥମେ ଅତି କମରେ ଗୋଟିଏ ରେଖା ବା ପର୍ବତ ବାଛନ୍ତୁ।',
            hi: 'पत्रिका और कार्ड में आपकी पढ़ाई लिखी जाती है। पहले कम से कम एक रेखा या पर्वत चुनें।',
            en: 'The report and the card carry your reading. First pick at least one line or mount.',
          })
        : readingSummary(lang, reading)}
    </div>
    {isEmptyReading(reading) ? (
      <button type="button" data-testid="palm-pick-first" onClick={onPickLine} className="dj-3d-press flex min-h-[3.25rem] w-full items-center justify-center rounded-2xl border border-dj-accent bg-dj-accent px-4 text-[0.9375rem] font-bold text-dj-on-accent cursor-pointer">
        {L(lang, { or: 'ରେଖା ବାଛନ୍ତୁ', hi: 'रेखा चुनें', en: 'Pick a line' })}
      </button>
    ) : (
      <>
        <button type="button" data-testid="palm-open-pdf" onClick={onPdf} className="dj-3d-press flex min-h-[3.25rem] w-full items-center gap-3 rounded-2xl border border-dj-accent bg-dj-accent px-4 text-[0.9375rem] font-bold text-dj-on-accent cursor-pointer">
          <FileText className="h-5 w-5" aria-hidden="true" />
          {L(lang, { or: 'PDF ପତ୍ରିକା (୩ ପୃଷ୍ଠା)', hi: 'PDF पत्रिका (३ पेज)', en: 'PDF report (3 pages)' })}
        </button>
        <button type="button" data-testid="palm-open-card" onClick={onCard} className="dj-3d-press flex min-h-[3.25rem] w-full items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface px-4 text-[0.9375rem] font-bold text-dj-text cursor-pointer">
          <MessageCircle className="h-5 w-5 text-dj-accent" aria-hidden="true" />
          {L(lang, { or: 'WhatsApp କାର୍ଡ', hi: 'WhatsApp कार्ड', en: 'WhatsApp card' })}
        </button>
      </>
    )}
    <p className="text-xs leading-snug text-dj-muted">
      {L(lang, {
        or: 'PDF ଓ କାର୍ଡରେ ପ୍ରତି ଅର୍ଥର ଗ୍ରନ୍ଥ ଓ ସୂଚନା ଲେଖାଯାଏ।',
        hi: 'PDF और कार्ड पर हर अर्थ का ग्रंथ और सूचना लिखी जाती है।',
        en: 'The PDF and card name the book of every meaning and carry the notice.',
      })}
    </p>
  </div>
);

const HISTORY_STEP = 20;

export const HistoryTool: React.FC<{ lang: Lang; list: PalmReading[]; currentId?: string; onOpen: (r: PalmReading) => void; onClear: () => void; fmtDate: (d: string) => string }> = ({ lang, list, currentId, onOpen, onClear, fmtDate }) => {
  // "Delete all" asks once more before anything is removed (owner Abhi's yes, 19 Dec 2026).
  const [confirming, setConfirming] = useState(false);
  const [shown, setShown] = useState(HISTORY_STEP);
  return (
    <div className="space-y-2" data-testid="palm-history">
      {list.length === 0 && <div className={`${card} text-sm text-dj-muted`}>{L(lang, { or: 'ଏପର୍ଯ୍ୟନ୍ତ କିଛି ନାହିଁ।', hi: 'अभी कुछ नहीं।', en: 'Nothing yet.' })}</div>}
      {list.slice(0, shown).map(r => (
        <button
          key={r.id}
          type="button"
          onClick={() => onOpen(r)}
          aria-current={r.id === currentId}
          className={`flex w-full min-h-[3.25rem] items-center gap-3 rounded-2xl border p-2.5 text-left cursor-pointer ${r.id === currentId ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface'}`}
        >
          {r.photo ? <img src={r.photo} alt="" className="h-12 w-9 shrink-0 rounded-lg object-cover" /> : <span className="h-12 w-9 shrink-0 rounded-lg bg-dj-surface-2" />}
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-dj-text">
              {fmtDate(r.date)} · {L(lang, HAND_LABEL[r.hand])}
            </span>
            <span className="line-clamp-2 text-xs text-dj-muted">{readingSummary(lang, r)}</span>
          </span>
        </button>
      ))}
      {list.length > shown && (
        <button type="button" data-testid="palm-history-more" onClick={() => setShown(n => n + HISTORY_STEP)} className="min-h-[2.75rem] w-full rounded-xl text-sm font-semibold text-dj-accent cursor-pointer">
          {L(lang, { or: 'ଆହୁରି ଦେଖନ୍ତୁ', hi: 'और देखें', en: 'Show more' })}
        </button>
      )}
      {list.length > 0 && !confirming && (
        <button type="button" data-testid="palm-history-clear" onClick={() => setConfirming(true)} className="flex min-h-[2.75rem] items-center gap-2 rounded-xl px-2 text-sm font-semibold text-dj-bad cursor-pointer">
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          {L(lang, { or: 'ସବୁ ପଢ଼ା ଓ ଫଟୋ ଡିଲିଟ୍ କରନ୍ତୁ', hi: 'सारी पढ़ाई और फोटो मिटाएँ', en: 'Delete all readings and photos' })}
        </button>
      )}
      {list.length > 0 && confirming && (
        <div data-testid="palm-history-confirm" role="alertdialog" className="space-y-2 rounded-2xl border border-dj-bad/40 bg-dj-bad/10 p-3">
          <p className="text-sm font-semibold leading-snug text-dj-text">
            {L(lang, {
              or: `${String(list.length).replace(/[0-9]/g, d => '୦୧୨୩୪୫୬୭୮୯'[Number(d)])}ଟି ପଢ଼ା ଓ ସେମାନଙ୍କ ଫଟୋ ଏହି ଫୋନରୁ ସବୁଦିନ ପାଇଁ ଡିଲିଟ୍ ହେବ। ପକ୍କା?`,
              hi: `${palmDigits('hi', list.length)} पढ़ाई और उनकी फोटो इस फ़ोन से हमेशा के लिए मिट जाएँगी। पक्का?`,
              en: `${list.length} readings and their photos will be deleted from this phone for good. Are you sure?`,
            })}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="palm-history-confirm-yes"
              onClick={() => {
                setConfirming(false);
                onClear();
              }}
              className="min-h-[2.75rem] rounded-xl bg-dj-bad px-3 text-sm font-bold text-dj-on-accent cursor-pointer"
            >
              {L(lang, { or: 'ହଁ, ସବୁ ଡିଲିଟ୍', hi: 'हाँ, सब मिटाएँ', en: 'Yes, delete all' })}
            </button>
            <button
              type="button"
              data-testid="palm-history-confirm-no"
              onClick={() => setConfirming(false)}
              className="min-h-[2.75rem] rounded-xl border border-dj-line bg-dj-surface px-3 text-sm font-semibold text-dj-text cursor-pointer"
            >
              {L(lang, { or: 'ନା, ରଖନ୍ତୁ', hi: 'नहीं, रहने दें', en: 'No, keep them' })}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const SourcesTool: React.FC<{ lang: Lang }> = ({ lang }) => (
  <div className="space-y-3" data-testid="palm-sources">
    {PALM_BOOKS.map(b => (
      <div key={b.id} className={card} data-testid={`palm-book-${b.id}`}>
        <div className="flex items-center gap-2 text-[0.9375rem] font-bold text-dj-text">
          <BookOpen className="h-4 w-4 text-dj-accent" aria-hidden="true" />
          {L(lang, b.name)}
        </div>
        <p className="text-sm leading-snug text-dj-muted">{L(lang, b.detail)}</p>
      </div>
    ))}
    <p data-testid="palm-left-out" className="rounded-xl bg-dj-surface-2 px-3 py-2 text-[0.8125rem] leading-snug text-dj-muted">
      {L(lang, PALM_LEFT_OUT)}
    </p>
    <div className={card} data-testid="palm-notice">
      <div className={h2}>{L(lang, { or: 'ସୂଚନା', hi: 'सूचना', en: 'Notice' })}</div>
      {PALM_NOTICE.map(n => (
        <p key={n.en} className="text-sm leading-snug text-dj-text">
          {L(lang, n)}
        </p>
      ))}
    </div>
    <div className={card} data-testid="palm-never">
      <div className={h2}>{L(lang, { or: 'ଏହି ଆପ୍ କେବେ କହେ ନାହିଁ', hi: 'यह ऐप कभी नहीं कहता', en: 'This app never says' })}</div>
      {PALM_NEVER.map(n => (
        <p key={n.en} className="text-sm leading-snug text-dj-text">
          • {L(lang, n)}
        </p>
      ))}
    </div>
    <p className="text-xs leading-snug text-dj-muted">{L(lang, PALM_PHOTO_NOTE)}</p>
  </div>
);
