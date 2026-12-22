// Speak a task's name (Naya kaam form). Uses the browser's speech recognition when it exists;
// the mic button is hidden where it does not (many Android WebViews). Text is kept as spoken.
type Lang = 'or' | 'hi' | 'en';

type Rec = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function recognitionCtor(): (new () => Rec) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function canDictateTask(): boolean {
  return recognitionCtor() !== null;
}

export const DICTATION_LOCALE: Record<Lang, string> = { or: 'or-IN', hi: 'hi-IN', en: 'en-IN' };

/** Starts listening; returns a stop function, or null when speech input is not available. */
export function startTaskDictation(
  language: Lang,
  onText: (text: string) => void,
  onEnd: () => void
): (() => void) | null {
  const Ctor = recognitionCtor();
  if (!Ctor) return null;
  try {
    const rec = new Ctor();
    rec.lang = DICTATION_LOCALE[language];
    rec.continuous = false;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = e => {
      const text = String(e?.results?.[0]?.[0]?.transcript || '').trim();
      if (text) onText(text);
    };
    rec.onend = onEnd;
    rec.onerror = onEnd;
    rec.start();
    return () => {
      try {
        rec.stop();
      } catch {
        /* already stopped */
      }
    };
  } catch {
    onEnd();
    return null;
  }
}
