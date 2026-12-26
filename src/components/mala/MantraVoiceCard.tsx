// "Japa by listening": the recited mantra of the present mala, its music, and which other mantras can be heard.
// Playing and counting are in DigitalMala108.tsx and core/audio/mantraPlayer.ts; this only shows and asks.
import React from 'react';
import { Pause, Play, Volume1, Volume2 } from 'lucide-react';
import type { MantraPlayerState } from '../../core/audio/mantraPlayer';
import { getMantraById } from '../../core/japa/mantra_library';
import { cycleSeconds, MANTRA_MUSIC, MANTRA_VOICES, musicFor, voicesOf, type MantraMusicChoice, type MantraMusicPrefs, type MantraVoice } from '../../core/japa/mantraVoices';
import type { Language } from '../../localization/i18n';
import { toOdiaScript } from '../../localization/odiaTranslit';

/** The words that are recited just now, for the pictures that show the mantra; null while nothing is heard. */
export const useSungWords = (voice: MantraVoice | undefined, on: boolean, language: Language): string | null =>
  React.useMemo(() => (on && voice ? toOdiaScript(voice.text, language) : null), [voice, on, language]);

interface Props {
  language: Language;
  formatNumber: (v: number | string) => string;
  mantraId: string;
  voice: MantraVoice | undefined;
  state: MantraPlayerState;
  problem: boolean;
  count: number;
  target: number;
  prefs: MantraMusicPrefs;
  onToggle: () => void;
  onPrefs: (p: MantraMusicPrefs) => void;
  onVoice: (id: string) => void;
  onMantra: (id: string) => void;
}

export const MantraVoiceCard: React.FC<Props> = ({ language, formatNumber, mantraId, voice, state, problem, count, target, prefs, onToggle, onPrefs, onVoice, onMantra }) => {
  const tr = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const pick = (t: { or: string; hi: string; en: string }) => tr(t.or, t.hi, t.en);
  const nameOf = (id: string) => {
    const m = getMantraById(id);
    return m ? toOdiaScript(pick(m.name), language) : '';
  };
  const music = voice ? musicFor(voice, prefs.music) : null;
  const left = count >= target ? target : target - count;
  const minutes = voice ? Math.max(1, Math.round((left * cycleSeconds(voice.spoken, music)) / 60)) : 0;
  const on = state !== 'idle';
  const choices: { id: MantraMusicChoice; name: string; what: string }[] = [
    ...MANTRA_MUSIC.map((m) => ({ id: m.id, name: pick(m.name), what: pick(m.what) })),
    { id: 'none', name: tr('ସଙ୍ଗୀତ ନାହିଁ', 'संगीत नहीं', 'No music'), what: tr('ଖାଲି ମନ୍ତ୍ର', 'सिर्फ़ मंत्र', 'Only the mantra') },
  ];
  const chosen = prefs.music === 'none' ? 'none' : music?.id;
  const others = MANTRA_VOICES.filter((v, i, a) => v.mantraId !== mantraId && a.findIndex((x) => x.mantraId === v.mantraId) === i);

  return (
    <section data-testid="mala-voice-card" className="w-full space-y-3 rounded-2xl border border-dj-line bg-dj-surface p-3.5">
      <h3 className="text-base font-bold text-dj-text">{tr('ମନ୍ତ୍ର ଶୁଣି ଜପ', 'मंत्र सुनकर जप', 'Japa by listening')}</h3>

      {voice ? (
        <>
          {voicesOf(mantraId).length > 1 && (
            <div className="grid grid-cols-2 gap-2">
              {voicesOf(mantraId).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  data-testid={`mala-voice-${v.id}`}
                  aria-pressed={v.id === voice.id}
                  onClick={() => onVoice(v.id)}
                  className={`min-h-[2.75rem] rounded-xl border px-2 py-1.5 text-sm font-semibold ${v.id === voice.id ? 'border-dj-accent bg-dj-accent/15 text-dj-text' : 'border-dj-line bg-dj-surface-2 text-dj-muted'}`}
                >
                  {v.name ? pick(v.name) : nameOf(mantraId)}
                </button>
              ))}
            </div>
          )}
          <p data-testid="mala-voice-words" className="whitespace-pre-line text-center text-base font-semibold leading-relaxed text-dj-accent">
            {toOdiaScript(voice.text, language)}
          </p>
          <button
            type="button"
            data-testid="mala-voice-toggle"
            aria-pressed={on}
            onClick={onToggle}
            className={`dj-3d-press flex min-h-[3.25rem] w-full items-center justify-center gap-2 rounded-2xl px-3 text-base font-bold ${on ? 'border border-dj-bad/50 bg-dj-bad/10 text-dj-bad' : 'bg-dj-accent text-dj-on-accent'}`}
          >
            {on ? <Pause className="h-5 w-5 shrink-0" aria-hidden="true" /> : <Play className="h-5 w-5 shrink-0" aria-hidden="true" />}
            {state === 'loading'
              ? tr('ଆରମ୍ଭ ହେଉଛି…', 'शुरू हो रहा है…', 'Starting…')
              : on
              ? `${tr('ରୋକନ୍ତୁ', 'रोकें', 'Stop')} · ${formatNumber(count)}/${formatNumber(target)}`
              : count > 0 && count < target
              ? tr(`${formatNumber(count)} ପରଠାରୁ ଶୁଣନ୍ତୁ`, `${formatNumber(count)} के आगे से सुनें`, `Go on from ${count}`)
              : tr(`${formatNumber(target)} ଥର ଶୁଣନ୍ତୁ`, `${formatNumber(target)} बार सुनें`, `Hear it ${target} times`)}
          </button>
          <p className="text-center text-sm text-dj-muted">
            {problem
              ? tr('ଧ୍ୱନି ଖୋଲିଲା ନାହିଁ, ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।', 'आवाज़ नहीं खुली, फिर कोशिश करें।', 'The sound did not open, please try again.')
              : tr(`ପ୍ରାୟ ${formatNumber(minutes)} ମିନିଟ୍। ପ୍ରତି ଜପ ନିଜେ ଗଣାଯିବ।`, `करीब ${formatNumber(minutes)} मिनट। हर जप अपने-आप गिना जाएगा।`, `About ${minutes} min. Each japa is counted by itself.`)}
          </p>

          <div>
            <h4 className="mb-1.5 text-sm font-bold text-dj-text">{tr('ସାଙ୍ଗରେ ସଙ୍ଗୀତ', 'साथ का संगीत', 'Music with it')}</h4>
            <div className="grid grid-cols-2 gap-2">
              {choices.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  data-testid={`mala-music-${c.id}`}
                  aria-pressed={chosen === c.id}
                  onClick={() => onPrefs({ ...prefs, music: c.id })}
                  className={`min-h-[3.25rem] rounded-xl border px-2.5 py-1.5 text-left ${chosen === c.id ? 'border-dj-accent bg-dj-accent/15' : 'border-dj-line bg-dj-surface-2'}`}
                >
                  <span className="block text-sm font-bold text-dj-text">{c.name}</span>
                  <span className="block text-xs leading-tight text-dj-muted">{c.what}</span>
                </button>
              ))}
            </div>
            {music && (
              <label className="mt-2.5 flex min-h-[2.75rem] items-center gap-2.5 text-dj-muted">
                <Volume1 className="h-5 w-5 shrink-0" aria-hidden="true" />
                <input
                  type="range"
                  data-testid="mala-music-volume"
                  aria-label={tr('ସଙ୍ଗୀତର ସ୍ୱର', 'संगीत की आवाज़', 'Music volume')}
                  min={0.3}
                  max={1.4}
                  step={0.05}
                  value={prefs.volume}
                  onChange={(e) => onPrefs({ ...prefs, volume: Number(e.target.value) })}
                  className="h-11 min-w-0 flex-1 accent-dj-accent"
                />
                <Volume2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              </label>
            )}
          </div>
          <p className="text-xs leading-relaxed text-dj-muted">
            {tr(
              'ଏହି ସ୍ୱର କମ୍ପ୍ୟୁଟରରେ ତିଆରି। ସଙ୍ଗୀତ ଆପର ନିଜର।',
              'यह आवाज़ कंप्यूटर से बनी है। संगीत ऐप का अपना है।',
              'The voice is made by a computer. The music is the app’s own.'
            )}
          </p>
        </>
      ) : (
        <p data-testid="mala-voice-none" className="text-sm leading-relaxed text-dj-muted">
          {tr('ଏହି ମନ୍ତ୍ରର ସ୍ୱର ଏପର୍ଯ୍ୟନ୍ତ ନାହିଁ। ଏଗୁଡ଼ିକ ଶୁଣିପାରିବେ:', 'इस मंत्र की आवाज़ अभी नहीं है। ये सुन सकते हैं:', 'This mantra has no voice yet. You can hear these:')}
        </p>
      )}

      {(!voice || !on) && others.length > 0 && (
        <div className={voice ? 'border-t border-dj-line pt-3' : ''}>
          {voice && <h4 className="mb-1.5 text-sm font-bold text-dj-text">{tr('ଏଗୁଡ଼ିକ ମଧ୍ୟ ଶୁଣିପାରିବେ', 'ये भी सुन सकते हैं', 'You can also hear')}</h4>}
          <div className="flex flex-wrap gap-2">
            {others.map((v) => (
              <button
                key={v.id}
                type="button"
                data-testid={`mala-voice-go-${v.id}`}
                onClick={() => onMantra(v.mantraId)}
                className="min-h-[2.75rem] rounded-full border border-dj-line bg-dj-surface-2 px-3.5 py-1.5 text-sm font-semibold text-dj-text"
              >
                {v.name ? pick(v.name) : nameOf(v.mantraId)}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
