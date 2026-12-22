// The tool screens of the Palm page. Each one shows what the reading holds, lets the user change
// it (the change is marked "you picked"), and gives the book's view with the book and place.
import React, { useState } from 'react';
import { BookOpen, ExternalLink, FileText, Heart, MessageCircle, Trash2 } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import type { HastaType, ParvatKey, RekhaKey, RekhaObs, ParvatObs } from './palmShastra1';
import {
  DEPTH_LABEL,
  HAND_LABEL,
  itemOrigin,
  LENGTH_LABEL,
  LEVEL_LABEL,
  lineSeen,
  MARK_KEYS,
  markPlace,
  ORIGIN_LABEL,
  PARVAT_KEYS,
  readingSummary,
  seenMarks,
  setLine,
  setMount,
  setShape,
  VISIBLE_LABEL,
  type ItemOrigin,
  type PalmItemKey,
  type PalmReading,
  type PalmShape,
} from './palmReading';
import {
  BS_HAND_FIGURES,
  BS_LEFT_OUT,
  FINGERS_REF,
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
  MARKS_NOTE,
  MARKS_REFS,
  MOUNT_LEVEL_NOTE,
  MOUNT_NAME,
  MOUNT_TRADITION,
  MOUNT_WHERE,
  PALM_BOOKS,
  PALM_NEVER,
  PALM_NOTICE,
  PALM_PHOTO_NOTE,
  pick,
  refLabel,
  THUMB_MEANING,
  THUMB_REF,
  TIP_LABEL,
  type PalmRef,
  type Tri,
} from './palmSources';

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

function Seg<T extends string>({ lang, value, options, labels, onPick, testId, dim }: { lang: Lang; value: T; options: readonly T[]; labels: Record<T, Tri>; onPick: (v: T) => void; testId: string; dim?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup" data-testid={testId}>
      {options.map(o => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={value === o}
          data-testid={`${testId}-${o}`}
          onClick={() => onPick(o)}
          className={`min-h-[2.75rem] rounded-xl border px-3 text-sm font-semibold cursor-pointer ${
            value === o
              ? dim
                ? 'border-dj-accent/50 bg-dj-surface-2 text-dj-text'
                : 'border-dj-accent bg-dj-accent text-dj-on-accent'
              : 'border-dj-line bg-dj-surface text-dj-muted'
          }`}
        >
          {L(lang, labels[o])}
        </button>
      ))}
    </div>
  );
}

const MarkToggles: React.FC<{ lang: Lang; marks: string[]; onToggle: (m: string) => void; testId: string }> = ({ lang, marks, onToggle, testId }) => (
  <div className="flex flex-wrap gap-1.5" data-testid={testId}>
    {MARK_KEYS.map(m => (
      <button
        key={m}
        type="button"
        aria-pressed={marks.includes(m)}
        onClick={() => onToggle(m)}
        className={`min-h-[2.75rem] rounded-full border px-3 text-xs font-semibold cursor-pointer ${
          marks.includes(m) ? 'border-dj-accent bg-dj-accent/15 text-dj-text' : 'border-dj-line bg-dj-surface text-dj-muted'
        }`}
      >
        {L(lang, MARK_NAME[m])}
      </button>
    ))}
  </div>
);

const toggle = (list: string[], m: string) => (list.includes(m) ? list.filter(x => x !== m) : [...list, m]);

// ---------------------------------------------------------------- one line

export const LineTool: React.FC<{ lang: Lang; reading: PalmReading; k: RekhaKey; onChange: (r: PalmReading) => void }> = ({ lang, reading, k, onChange }) => {
  const o = reading.rekha[k];
  const origin = itemOrigin(reading, `line:${k}`);
  const t = LINE_TRADITION[k];
  const patch = (p: Partial<RekhaObs>) => onChange(setLine(reading, k, p));
  return (
    <div className="space-y-3" data-testid={`palm-line-${k}`}>
      <div className={card}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-base font-black text-dj-text">{L(lang, LINE_NAME[k])}</div>
            <div className="text-xs text-dj-muted">{L(lang, LINE_WHERE[k])}</div>
          </div>
          <OriginPill lang={lang} origin={origin} testId={`palm-line-origin-${k}`} />
        </div>
        <div data-testid={`palm-line-seen-${k}`} className="rounded-xl bg-dj-surface-2 px-3 py-2 text-sm font-semibold text-dj-text">
          {origin === 'none' ? L(lang, { or: 'ତଳେ ଆପଣଙ୍କ ରେଖା ବାଛନ୍ତୁ', hi: 'नीचे अपनी रेखा चुनें', en: 'Pick your line below' }) : lineSeen(lang, o)}
        </div>
      </div>

      <div className={card}>
        <div className={h2}>{L(lang, { or: 'ଆପଣଙ୍କ ହାତରେ ଏହା କିପରି', hi: 'आपके हाथ में यह कैसी है', en: 'How it looks on your hand' })}</div>
        <Seg lang={lang} value={o.visible} options={['clear', 'faint', 'broken', 'absent'] as const} labels={VISIBLE_LABEL} onPick={v => patch({ visible: v })} testId={`palm-line-visible-${k}`} dim={origin === 'none'} />
        {o.visible !== 'absent' && (
          <>
            <Seg lang={lang} value={o.length} options={['long', 'medium', 'short'] as const} labels={LENGTH_LABEL} onPick={v => patch({ length: v })} testId={`palm-line-length-${k}`} dim={origin === 'none'} />
            <Seg lang={lang} value={o.depth} options={['deep', 'medium', 'shallow'] as const} labels={DEPTH_LABEL} onPick={v => patch({ depth: v })} testId={`palm-line-depth-${k}`} dim={origin === 'none'} />
            <div className="text-xs font-semibold text-dj-muted">{L(lang, { or: 'ଏହି ରେଖାରେ ଚିହ୍ନ', hi: 'इस रेखा पर निशान', en: 'Marks on this line' })}</div>
            <MarkToggles lang={lang} marks={o.marks} onToggle={m => patch({ marks: toggle(o.marks, m) })} testId={`palm-line-marks-${k}`} />
          </>
        )}
      </div>

      <div className={card} data-testid={`palm-line-book-${k}`}>
        <div className={h2}>{L(lang, { or: 'ଗ୍ରନ୍ଥ କ’ଣ କହେ', hi: 'ग्रंथ क्या कहता है', en: 'What the books say' })}</div>
        <p className="text-sm leading-snug text-dj-text">{L(lang, t.meaning)}</p>
        <RefChips lang={lang} refs={t.refs} />
        <p className="text-xs leading-snug text-dj-muted">{L(lang, LINE_QUALITY_NOTE.text)}</p>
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

// ---------------------------------------------------------------- mounts

export const MountsTool: React.FC<{ lang: Lang; reading: PalmReading; onChange: (r: PalmReading) => void }> = ({ lang, reading, onChange }) => (
  <div className="space-y-3" data-testid="palm-mounts">
    <div className={card}>
      <p className="text-xs leading-snug text-dj-muted">{L(lang, MOUNT_LEVEL_NOTE.text)}</p>
      <RefChips lang={lang} refs={[MOUNT_LEVEL_NOTE.ref]} />
      {reading.source === 'photo' && (
        <p className="text-xs leading-snug text-dj-muted">
          {L(lang, {
            or: 'ଫଟୋରୁ ପର୍ବତର ଉଚ୍ଚତା କେବଳ ଆଲୋକ ଓ ଛାଇରୁ ଅନୁମାନ। ହାତ ଛୁଇଁ ଦେଖି ଠିକ୍ କରନ୍ତୁ।',
            hi: 'फोटो से पर्वत का उभार सिर्फ़ रोशनी और छाया से अंदाज़ा है। हाथ छूकर देखें और ठीक करें।',
            en: 'From a photo the height of a mount is only guessed from light and shade. Feel your palm and correct it.',
          })}
        </p>
      )}
    </div>
    {PARVAT_KEYS.map((k: ParvatKey) => {
      const o = reading.parvat[k];
      const origin = itemOrigin(reading, `mount:${k}`);
      const t = MOUNT_TRADITION[k];
      return (
        <div key={k} className={card} data-testid={`palm-mount-${k}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[0.9375rem] font-bold text-dj-text">{L(lang, MOUNT_NAME[k])}</div>
              <div className="text-xs text-dj-muted">{L(lang, MOUNT_WHERE[k])}</div>
            </div>
            <OriginPill lang={lang} origin={origin} />
          </div>
          <Seg lang={lang} value={o.level} options={['raised', 'normal', 'flat', 'depressed'] as const} labels={LEVEL_LABEL} onPick={v => onChange(setMount(reading, k, { level: v as ParvatObs['level'] }))} testId={`palm-mount-level-${k}`} dim={origin === 'none'} />
          <p className="text-sm leading-snug text-dj-text">{L(lang, t.meaning)}</p>
          <RefChips lang={lang} refs={t.refs} />
        </div>
      );
    })}
  </div>
);

// ---------------------------------------------------------------- shape

export const ShapeTool: React.FC<{ lang: Lang; reading: PalmReading; onChange: (r: PalmReading) => void }> = ({ lang, reading, onChange }) => {
  const s = reading.shape;
  const set = <K extends keyof PalmShape>(k: K, v: PalmShape[K]) => onChange(setShape(reading, k, v));
  const o = (k: keyof PalmShape) => itemOrigin(reading, `shape:${k}` as PalmItemKey);
  const hint = (k: keyof PalmShape) =>
    reading.source === 'photo' && o(k) === 'none' ? (
      <p className="text-[0.6875rem] leading-snug text-dj-muted">
        {L(lang, { or: 'ଫଟୋରୁ କେବଳ ସଙ୍କେତ ମିଳେ, ଆପଣ ବାଛନ୍ତୁ।', hi: 'फोटो से बस संकेत मिलता है, आप चुनें।', en: 'A photo only hints at this, please pick.' })}
      </p>
    ) : null;
  const hastaOpts = ['jala', 'vayu', 'agni', 'prithvi'] as const;
  const hastaLabels = Object.fromEntries(hastaOpts.map(h => [h, HASTA_SHAPE[h].name])) as Record<(typeof hastaOpts)[number], Tri>;
  return (
    <div className="space-y-3" data-testid="palm-shape">
      <div className={card}>
        <div className="flex items-start justify-between gap-2">
          <div className={h2}>{L(lang, { or: 'ହାତର ଗଢ଼ଣ', hi: 'हाथ की बनावट', en: 'Shape of the hand' })}</div>
          <OriginPill lang={lang} origin={o('hasta')} />
        </div>
        <div className="rounded-xl bg-dj-surface-2 px-3 py-2 text-sm font-semibold text-dj-text">
          {L(lang, HASTA_SHAPE[s.hasta].name)} · {L(lang, HASTA_SHAPE[s.hasta].shape)}
        </div>
        <Seg lang={lang} value={s.hasta as (typeof hastaOpts)[number]} options={hastaOpts} labels={hastaLabels} onPick={v => set('hasta', v as HastaType)} testId="palm-shape-hasta" dim={o('hasta') === 'none'} />
        <p className="text-xs leading-snug text-dj-muted">{L(lang, HASTA_NOTE)}</p>
        <RefChips lang={lang} refs={[HASTA_REF]} />
      </div>
      <div className={card}>
        <div className="flex items-start justify-between gap-2">
          <div className={h2}>{L(lang, { or: 'ବୁଢ଼ା ଆଙ୍ଗୁଠି', hi: 'अँगूठा', en: 'Thumb' })}</div>
          <OriginPill lang={lang} origin={o('flex')} />
        </div>
        <Seg lang={lang} value={s.flex} options={['flexible', 'medium', 'stiff'] as const} labels={FLEX_LABEL} onPick={v => set('flex', v)} testId="palm-shape-flex" dim={o('flex') === 'none'} />
        {hint('flex')}
        <p className="text-sm leading-snug text-dj-text">{L(lang, THUMB_MEANING)}</p>
        <RefChips lang={lang} refs={[THUMB_REF]} />
      </div>
      <div className={card}>
        <div className="flex items-start justify-between gap-2">
          <div className={h2}>{L(lang, { or: 'ଆଙ୍ଗୁଠି ମୁନ', hi: 'उँगलियों के सिरे', en: 'Finger tips' })}</div>
          <OriginPill lang={lang} origin={o('tip')} />
        </div>
        <Seg lang={lang} value={s.tip} options={['pointed', 'conic', 'square', 'spatulate', 'mixed'] as const} labels={TIP_LABEL} onPick={v => set('tip', v)} testId="palm-shape-tip" dim={o('tip') === 'none'} />
        {hint('tip')}
        <div className="flex items-start justify-between gap-2 pt-1">
          <div className={h2}>{L(lang, { or: 'ଆଙ୍ଗୁଠି ଗଣ୍ଠି', hi: 'उँगलियों के जोड़', en: 'Finger joints' })}</div>
          <OriginPill lang={lang} origin={o('knots')} />
        </div>
        <Seg lang={lang} value={s.knots} options={['smooth', 'knotted', 'mixed'] as const} labels={KNOT_LABEL} onPick={v => set('knots', v)} testId="palm-shape-knots" dim={o('knots') === 'none'} />
        {hint('knots')}
        <RefChips lang={lang} refs={[FINGERS_REF]} />
      </div>
      <div className={card}>
        <div className="flex items-start justify-between gap-2">
          <div className={h2}>{L(lang, { or: 'ମଣିବନ୍ଧ ରେଖା', hi: 'कलाई की रेखाएँ', en: 'Wrist lines' })}</div>
          <OriginPill lang={lang} origin={o('manibandha')} />
        </div>
        <div className="flex flex-wrap gap-1.5" data-testid="palm-shape-manibandha">
          {[0, 1, 2, 3, 4].map(n => (
            <button
              key={n}
              type="button"
              aria-pressed={s.manibandha === n}
              onClick={() => set('manibandha', n)}
              className={`min-h-[2.75rem] min-w-[2.75rem] rounded-xl border px-3 text-sm font-bold cursor-pointer ${
                s.manibandha === n ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface text-dj-muted'
              }`}
            >
              {lang === 'or' ? '୦୧୨୩୪'[n] : n}
            </button>
          ))}
        </div>
        <p className="text-xs leading-snug text-dj-muted">
          {L(lang, {
            or: 'କେବଳ ଗଣନା ଦେଖାଉ। ପୁସ୍ତକ ଏହାକୁ ଆୟୁ ସହ ଯୋଡ଼େ, ତାହା ଆମେ କହୁ ନାହିଁ।',
            hi: 'हम सिर्फ़ गिनती दिखाते हैं। किताबें इसे आयु से जोड़ती हैं, वह हम नहीं कहते।',
            en: 'We only show the count. Books tie it to lifespan; we do not say that.',
          })}
        </p>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- marks

export const MarksTool: React.FC<{ lang: Lang; reading: PalmReading; onOpenLine: (k: RekhaKey) => void }> = ({ lang, reading, onOpenLine }) => {
  const list = seenMarks(reading);
  return (
    <div className="space-y-3" data-testid="palm-marks">
      <div className={card}>
        <p className="text-xs leading-snug text-dj-muted">{L(lang, MARKS_NOTE)}</p>
        <RefChips lang={lang} refs={MARKS_REFS} />
      </div>
      {list.length === 0 ? (
        <div data-testid="palm-marks-empty" className={`${card} text-sm text-dj-muted`}>
          {L(lang, {
            or: 'କୌଣସି ଚିହ୍ନ ଦେଖାଯାଇନାହିଁ। ରେଖା ପୃଷ୍ଠାରେ ଆପଣ ଚିହ୍ନ ଯୋଡ଼ି ପାରିବେ।',
            hi: 'कोई निशान नहीं दिखा। रेखा के पेज पर आप निशान जोड़ सकते हैं।',
            en: 'No marks seen. You can add marks on a line’s page.',
          })}
        </div>
      ) : (
        list.map((m, i) => (
          <button
            key={`${m.mark}-${m.key}-${i}`}
            type="button"
            onClick={() => m.where === 'line' && onOpenLine(m.key as RekhaKey)}
            className={`${card} flex w-full min-h-[2.75rem] items-center justify-between gap-2 text-left cursor-pointer`}
          >
            <span className="min-w-0">
              <span className="block text-sm font-bold text-dj-text">{L(lang, MARK_NAME[m.mark])}</span>
              <span className="block text-xs text-dj-muted">{markPlace(lang, m)}</span>
            </span>
            <OriginPill lang={lang} origin={m.origin} />
          </button>
        ))
      )}
    </div>
  );
};

export const FiguresTool: React.FC<{ lang: Lang }> = ({ lang }) => (
  <div className="space-y-3" data-testid="palm-bs-figures">
    <div className={card}>
      <p className="text-xs leading-snug text-dj-muted">
        {L(lang, {
          or: 'ବୃହତ୍ ସଂହିତା ହାତରେ କିଛି ଆକାରର ଚିହ୍ନର ନାମ ନେଇଛି। ଏହା ଫଟୋରୁ ଖୋଜା ଯାଏ ନାହିଁ, କେବଳ ଜାଣିବା ପାଇଁ।',
          hi: 'बृहत् संहिता हथेली पर कुछ आकृतियों के नाम लेती है। फोटो से इन्हें खोजा नहीं जाता, यह सिर्फ़ जानकारी है।',
          en: 'Brihat Samhita names some figures on the hands. The photo is not searched for them; this is for reading only.',
        })}
      </p>
    </div>
    {BS_HAND_FIGURES.map(f => (
      <div key={f.id} className={card}>
        <div className="text-[0.9375rem] font-bold text-dj-text">{L(lang, f.name)}</div>
        <p className="text-sm leading-snug text-dj-text">{L(lang, f.says)}</p>
        <RefChips lang={lang} refs={[f.ref]} />
      </div>
    ))}
    <p data-testid="palm-bs-leftout" className="rounded-xl bg-dj-surface-2 px-3 py-2 text-xs leading-snug text-dj-muted">
      {L(lang, BS_LEFT_OUT)}
    </p>
  </div>
);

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

export const PatrikaTool: React.FC<{ lang: Lang; reading: PalmReading; onPdf: () => void; onCard: () => void }> = ({ lang, reading, onPdf, onCard }) => (
  <div className="space-y-3" data-testid="palm-patrika">
    <div className={`${card} text-sm font-semibold text-dj-text`}>{readingSummary(lang, reading)}</div>
    <button type="button" data-testid="palm-open-pdf" onClick={onPdf} className="dj-3d-press flex min-h-[3.25rem] w-full items-center gap-3 rounded-2xl border border-dj-accent bg-dj-accent px-4 text-[0.9375rem] font-bold text-dj-on-accent cursor-pointer">
      <FileText className="h-5 w-5" aria-hidden="true" />
      {L(lang, { or: 'PDF ପତ୍ରିକା (୨ ପୃଷ୍ଠା)', hi: 'PDF पत्रिका (2 पेज)', en: 'PDF report (2 pages)' })}
    </button>
    <button type="button" data-testid="palm-open-card" onClick={onCard} className="dj-3d-press flex min-h-[3.25rem] w-full items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface px-4 text-[0.9375rem] font-bold text-dj-text cursor-pointer">
      <MessageCircle className="h-5 w-5 text-dj-accent" aria-hidden="true" />
      {L(lang, { or: 'WhatsApp କାର୍ଡ', hi: 'WhatsApp कार्ड', en: 'WhatsApp card' })}
    </button>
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
              hi: `${list.length} पढ़ाई और उनकी फोटो इस फ़ोन से हमेशा के लिए मिट जाएँगी। पक्का?`,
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
