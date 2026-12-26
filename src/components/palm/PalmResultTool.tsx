// The result of the hand: what the old books say about what was seen, sorted by part of life, each sentence with
// its book and place. The same parts are used on the page of one line, one mount and the shape of the hand.
import React from 'react';
import { BookOpen, Check, ChevronRight, Sparkles } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { MARK_LEFT_OUT, type BookSay, type PalmSign } from './palmBook';
import { countSays, firstResults, mergeSays, openParts, palmResults, refsKey, THEME_NAME, THEMES, type PalmResult } from './palmResults';
import { palmDigits, type PalmReading } from './palmReading';
import type { PalmToolId } from './PalmPhoneHome';
import { PALM_BOOK_VOICE, PALM_LEFT_OUT, PALM_NOTICE, pick, refLabel, type Tri } from './palmSources';

type Lang = Language;
const L = (lang: Lang, t: Tri) => pick(lang, t);
const card = 'space-y-2 rounded-2xl border border-dj-line bg-dj-surface p-3';

/** Sentences of the books, each with its book and place; one place for several sentences is written once. */
export const BookSays: React.FC<{ lang: Lang; says: BookSay[]; testId?: string }> = ({ lang, says, testId }) => (
  <ul className="space-y-2.5" data-testid={testId}>
    {mergeSays(says).map((s, i, list) => {
      const same = i < list.length - 1 && refsKey(list[i + 1].refs) === refsKey(s.refs);
      return (
        <li key={`${s.text.en}-${i}`}>
          <p className="text-[0.9375rem] font-medium leading-snug text-dj-text">{L(lang, s.text)}</p>
          {!same && (
            <p data-palm-ref="" className="mt-0.5 flex items-start gap-1 text-xs leading-snug text-dj-muted">
              <BookOpen className="mt-[0.15em] h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="min-w-0">
                {s.refs.map(r => (
                  <span key={refLabel('en', r)} className="block">
                    {refLabel(lang, r)}
                  </span>
                ))}
              </span>
            </p>
          )}
        </li>
      );
    })}
  </ul>
);

export const HiddenNote: React.FC<{ lang: Lang }> = ({ lang }) => (
  <p data-testid="palm-mark-left-out" className="rounded-xl bg-dj-surface-2 px-3 py-2 text-xs leading-snug text-dj-muted">
    {L(lang, MARK_LEFT_OUT)}
  </p>
);

/** Looks to tick; a ticked one opens its meaning. */
export const SignPicker: React.FC<{ lang: Lang; signs: PalmSign[]; on: string[]; onToggle: (id: string) => void }> = ({ lang, signs, on, onToggle }) => (
  <div className="divide-y divide-dj-line">
    {signs.map(s => {
      const ticked = on.includes(s.id);
      return (
        <div key={s.id}>
          <button type="button" data-testid={`palm-sign-${s.id}`} aria-pressed={ticked} onClick={() => onToggle(s.id)} className="flex min-h-[2.875rem] w-full items-center gap-2.5 py-2 text-left text-sm font-semibold leading-snug text-dj-text cursor-pointer">
            <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg border-2 ${ticked ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface-2'}`}>
              {ticked && <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}
            </span>
            <span className="min-w-0 flex-1">{L(lang, s.cond)}</span>
          </button>
          {ticked && (
            <div className="pb-3 pl-[2.125rem]">
              <BookSays lang={lang} says={s.says} />
            </div>
          )}
        </div>
      );
    })}
  </div>
);

const toolOf = (x: PalmResult): PalmToolId =>
  x.part === 'line' ? (`line-${x.key.slice(5)}` as PalmToolId) : x.part === 'mount' ? 'mounts' : x.part === 'shape' ? 'shape' : x.part === 'sign' ? 'signs' : 'bs-figures';

export const ResultTool: React.FC<{ lang: Lang; reading: PalmReading; onOpen: (id: PalmToolId, mount?: string) => void }> = ({ lang, reading, onOpen }) => {
  const all = palmResults(reading);
  const open = openParts(reading);
  const n = (x: number) => palmDigits(lang, x);
  const more: { id: PalmToolId; text: Tri }[] = [];
  if (open.lines) more.push({ id: 'line-ayu', text: { or: `${n(open.lines)}ଟି ରେଖା ବାକି`, hi: `${n(open.lines)} ${open.lines === 1 ? 'रेखा' : 'रेखाएँ'} बाकी`, en: `${open.lines} line${open.lines === 1 ? '' : 's'} left` } });
  if (open.mounts) more.push({ id: 'mounts', text: { or: `${n(open.mounts)}ଟି ପର୍ବତ ବାକି`, hi: `${n(open.mounts)} पर्वत बाकी`, en: `${open.mounts} mount${open.mounts === 1 ? '' : 's'} left` } });
  if (open.shape) more.push({ id: 'shape', text: { or: 'ଆଙ୍ଗୁଠି ଓ ବୁଢ଼ା ଆଙ୍ଗୁଠି', hi: 'उँगलियाँ और अँगूठा', en: 'Fingers and thumb' } });
  if (open.signs) more.push({ id: 'signs', text: { or: 'ଆଉ ଲକ୍ଷଣ', hi: 'और लक्षण', en: 'More signs' } });
  if (open.figures) more.push({ id: 'bs-figures', text: { or: 'ଶଙ୍ଖ, ଚକ୍ର, ମାଛ…', hi: 'शंख, चक्र, मछली…', en: 'Conch, wheel, fish…' } });
  return (
    <div className="space-y-3" data-testid="palm-result">
      <p className="px-1 text-[0.8125rem] leading-snug text-dj-muted">{L(lang, PALM_BOOK_VOICE)}</p>
      {THEMES.map(theme => {
        const list = all.filter(x => x.theme === theme);
        return list.length ? (
          <section key={theme} className={card} data-testid={`palm-result-${theme}`}>
            <h3 className="text-base font-bold leading-snug text-dj-accent">{L(lang, THEME_NAME[theme])}</h3>
            <div className="divide-y divide-dj-line">
              {list.map(x => (
                <div key={x.key} data-testid={`palm-result-item-${x.key.replace(':', '-')}`} className="space-y-1.5 py-2.5 first:pt-0 last:pb-0">
                  <button type="button" onClick={() => onOpen(toolOf(x), x.part === 'mount' ? x.key.slice(6) : undefined)} className="-my-1 flex min-h-[2.75rem] w-full items-center gap-2 text-left cursor-pointer">
                    <span className="min-w-0 flex-1 text-sm font-bold leading-snug text-dj-text">
                      {L(lang, x.title)}
                      {x.seen && <span className="font-medium text-dj-muted"> · {L(lang, x.seen)}</span>}
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-dj-muted" aria-hidden="true" />
                  </button>
                  <BookSays lang={lang} says={x.says} />
                  {x.hidden && <HiddenNote lang={lang} />}
                </div>
              ))}
            </div>
          </section>
        ) : null;
      })}
      {!all.length && (
        <div data-testid="palm-result-empty" className={`${card} text-sm leading-snug text-dj-text`}>
          {L(lang, { or: 'ଏପର୍ଯ୍ୟନ୍ତ କିଛି ବଛାଯାଇନାହିଁ। ତଳୁ ଆରମ୍ଭ କରନ୍ତୁ।', hi: 'अभी कुछ चुना नहीं है। नीचे से शुरू करें।', en: 'Nothing is picked yet. Start below.' })}
        </div>
      )}
      {more.length > 0 && (
        <div className={card} data-testid="palm-result-more">
          <div className="text-sm font-bold leading-snug text-dj-text">{L(lang, { or: 'ଏସବୁ ବାଛିଲେ ଆଉ ଫଳ ମିଳିବ', hi: 'ये चुनें तो और फल मिलेंगे', en: 'Pick these for more' })}</div>
          <div className="flex flex-wrap gap-2">
            {more.map(m => (
              <button key={m.id} type="button" data-testid={`palm-result-more-${m.id}`} onClick={() => onOpen(m.id)} className="min-h-[2.75rem] rounded-full border border-dj-line bg-dj-surface-2 px-3.5 text-sm font-semibold text-dj-text cursor-pointer active:scale-[0.98]">
                {L(lang, m.text)}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className={card} data-testid="palm-result-notice">
        <p className="text-xs leading-snug text-dj-muted">{L(lang, PALM_NOTICE[0])} {L(lang, PALM_NOTICE[1])}</p>
        <p className="text-xs leading-snug text-dj-muted">{L(lang, PALM_LEFT_OUT)}</p>
        <button type="button" data-testid="palm-result-sources" onClick={() => onOpen('sources')} className="min-h-[2.75rem] text-sm font-bold text-dj-accent cursor-pointer">
          {L(lang, { or: 'ସବୁ ପୁସ୍ତକର ନାମ →', hi: 'सब किताबों के नाम →', en: 'All the books →' })}
        </button>
      </div>
    </div>
  );
};

/** The way to the result from the first page: how much there is, and on wide screens the first few sentences. */
export const ResultButton: React.FC<{ lang: Lang; reading: PalmReading; onOpen: () => void; peek?: boolean }> = ({ lang, reading, onOpen, peek }) => {
  const all = palmResults(reading);
  const c = countSays(all);
  return (
    <button type="button" data-testid={peek ? 'palm-result-peek' : 'palm-open-result'} onClick={onOpen} className={`w-full cursor-pointer rounded-2xl text-left active:scale-[0.99] ${peek ? 'dj-palm-peek space-y-2.5 border border-dj-line bg-dj-surface p-3 text-dj-text' : 'dj-palm-cta mb-2.5 flex min-h-[3rem] items-center gap-2.5 px-3.5 py-1.5'}`}>
      {peek ? (
        <>
          {firstResults(all).map(x => (
            <span key={x.key} className="block">
              <span className="block text-xs font-bold text-dj-accent">{L(lang, THEME_NAME[x.theme])}</span>
              <span className="block text-[0.9375rem] font-medium leading-snug">{L(lang, x.says[0].text)}</span>
              <span className="block text-xs leading-snug text-dj-muted">{L(lang, x.title)} · {refLabel(lang, x.says[0].ref)}</span>
            </span>
          ))}
          <span className="flex min-h-[2.25rem] items-center gap-1 text-sm font-bold text-dj-accent">
            {L(lang, { or: 'ପୂରା ଫଳ ପଢ଼ନ୍ତୁ', hi: 'पूरा फल पढ़ें', en: 'Read the whole result' })}
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </>
      ) : (
        <>
          <Sparkles className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1 text-[0.9375rem] font-bold leading-tight">{L(lang, { or: 'ଆପଣଙ୍କ ହାତର ଫଳ', hi: 'आपके हाथ का फल', en: 'What your hand says' })}</span>
          <span className="shrink-0 text-[0.8125rem] font-semibold">{L(lang, { or: `${palmDigits(lang, c)}ଟି କଥା`, hi: `${palmDigits(lang, c)} ${c === 1 ? 'बात' : 'बातें'}`, en: `${c} point${c === 1 ? '' : 's'}` })}</span>
          <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </>
      )}
    </button>
  );
};
