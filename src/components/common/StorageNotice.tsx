import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HardDrive } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { saveAll } from '../../core/storage/bigStore';
import { onStorageProblem, saveUnsaved, storageProblemOver, type StorageProblem } from '../../core/storage/storageProblem';

/** Closed by the user: the same thing is not said again for this long. */
const QUIET_MS = 5 * 60 * 1000;

type Lang = 'or' | 'hi' | 'en';
const TEXT: Record<StorageProblem, { title: Record<Lang, string>; body: Record<Lang, string> }> = {
  full: {
    title: { or: 'ଫୋନରେ ଜାଗା ଭରିଯାଇଛି', hi: 'फ़ोन में जगह भर गई है', en: 'The phone has no room left' },
    body: {
      or: 'ଆପଣଙ୍କ ଶେଷ ବଦଳ ସେଭ୍ ହୋଇନାହିଁ। ଫୋନରୁ କିଛି ଭିଡିଓ ବା ଆପ୍ ହଟାନ୍ତୁ, ତାପରେ ଏଠାକୁ ଆସି ପୁଣି ସେଭ୍ କରନ୍ତୁ। ସେ ପର୍ଯ୍ୟନ୍ତ ଏହି ଆପ୍ ବନ୍ଦ କରନ୍ତୁ ନାହିଁ।',
      hi: 'आपका आख़िरी बदलाव सेव नहीं हुआ। फ़ोन से कुछ वीडियो या ऐप हटाएँ, फिर यहाँ आकर दोबारा सेव करें। तब तक यह ऐप बंद न करें।',
      en: 'Your last change is not saved. Remove some videos or apps from the phone, then come back and save again. Do not close this app until then.',
    },
  },
  failed: {
    title: { or: 'ସେଭ୍ ହେଲା ନାହିଁ', hi: 'सेव नहीं हुआ', en: 'Not saved' },
    body: {
      or: 'ଆପଣଙ୍କ ଶେଷ ବଦଳ ଫୋନରେ ସେଭ୍ ହୋଇପାରିଲା ନାହିଁ। ପୁଣି ସେଭ୍ କରନ୍ତୁ।',
      hi: 'आपका आख़िरी बदलाव फ़ोन में सेव नहीं हो सका। दोबारा सेव करें।',
      en: 'Your last change could not be saved on the phone. Please save again.',
    },
  },
  unreadable: {
    title: { or: 'ସେଭ୍ ଜିନିଷ ଖୋଲିଲା ନାହିଁ', hi: 'सहेजी चीज़ें नहीं खुलीं', en: 'Saved items did not open' },
    body: {
      or: 'ଆପଣଙ୍କ ସେଭ୍ କୁଣ୍ଡଳୀ ଓ ଫଟୋ ଏବେ ପଢ଼ି ହେଲା ନାହିଁ। ଆପ୍ କିଛି ଡିଲିଟ୍ କରିନାହିଁ। ଆପ୍ ପୁଣି ଖୋଲନ୍ତୁ।',
      hi: 'आपकी सहेजी कुण्डलियाँ और फ़ोटो अभी पढ़ी नहीं जा सकीं। ऐप ने कुछ नहीं मिटाया है। ऐप दोबारा खोलें।',
      en: 'Your saved Kundalis and photos could not be read just now. The app has not deleted anything. Open the app again.',
    },
  },
};

/** Tells the user when something could not be saved, and saves it again on a tap. Mounted once in App.tsx. */
export const StorageNotice: React.FC<{ show?: StorageProblem }> = ({ show }) => {
  const { language } = useI18n();
  const lang: Lang = language === 'or' ? 'or' : language === 'hi' ? 'hi' : 'en';
  const [problem, setProblem] = useState<StorageProblem | null>(show ?? null);
  const [state, setState] = useState<'ask' | 'busy' | 'still' | 'saved'>('ask');
  const quietUntil = useRef(0);
  const leaving = useRef(0);

  useEffect(
    () =>
      onStorageProblem((p) => {
        if (Date.now() < quietUntil.current) return;
        // A new problem while "Saved" still stands: the card stays.
        window.clearTimeout(leaving.current);
        setProblem(p);
        setState((s) => (s === 'busy' ? s : 'ask'));
      }),
    []
  );

  if (!problem) return null;
  const L = (or: string, hi: string, en: string) => (lang === 'or' ? or : lang === 'hi' ? hi : en);

  const close = () => {
    quietUntil.current = Date.now() + QUIET_MS;
    storageProblemOver();
    setProblem(null);
    setState('ask');
  };
  const again = async () => {
    if (problem === 'unreadable') {
      window.location.reload();
      return;
    }
    setState('busy');
    const ok = saveUnsaved(localStorage) && (await saveAll());
    setState(ok ? 'saved' : 'still');
    if (ok) {
      storageProblemOver();
      leaving.current = window.setTimeout(() => {
        setProblem(null);
        setState('ask');
      }, 1800);
    }
  };

  const card = (
    <div className="fixed inset-x-0 bottom-0 z-[124000] flex justify-center p-3 print:hidden" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.75rem)' }}>
      <section
        role="alert"
        data-testid="storage-notice"
        data-problem={problem}
        className="w-full max-w-md rounded-3xl border border-dj-bad/50 bg-dj-bg p-4 text-dj-text shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-dj-bad/15 text-dj-bad">
            <HardDrive className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-bold leading-snug">{state === 'saved' ? L('ସେଭ୍ ହୋଇଗଲା', 'सेव हो गया', 'Saved') : TEXT[problem].title[lang]}</h2>
            {state !== 'saved' && <p className="mt-1 text-sm leading-snug text-dj-muted">{TEXT[problem].body[lang]}</p>}
            {state === 'still' && (
              <p className="mt-1.5 text-sm font-semibold leading-snug text-dj-bad">
                {problem === 'full' ? L('ଏବେ ବି ଜାଗା ନାହିଁ।', 'अभी भी जगह नहीं है।', 'There is still no room.') : L('ଏବେ ବି ସେଭ୍ ହେଲା ନାହିଁ।', 'अभी भी सेव नहीं हुआ।', 'It is still not saved.')}
              </p>
            )}
          </div>
        </div>
        {state !== 'saved' && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" data-testid="storage-notice-close" onClick={close} className="min-h-[2.75rem] rounded-xl border border-dj-line text-sm font-semibold cursor-pointer">
              {L('ପରେ', 'बाद में', 'Later')}
            </button>
            <button
              type="button"
              data-testid="storage-notice-again"
              disabled={state === 'busy'}
              onClick={() => void again()}
              className="min-h-[2.75rem] rounded-xl bg-dj-accent text-sm font-bold text-dj-on-accent cursor-pointer disabled:opacity-60"
            >
              {problem === 'unreadable' ? L('ପୁଣି ଖୋଲନ୍ତୁ', 'दोबारा खोलें', 'Open again') : L('ପୁଣି ସେଭ୍ କରନ୍ତୁ', 'दोबारा सेव करें', 'Save again')}
            </button>
          </div>
        )}
      </section>
    </div>
  );
  return typeof document === 'undefined' ? card : createPortal(card, document.body);
};
