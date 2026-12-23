// Speak a task's name. Android app: the phone's own voice typing window (AndroidVoiceBridge, the
// same one the name fields use). Browser: its speech recognition. The mic is hidden where neither exists.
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

interface SpeechWindow {
  AndroidVoiceBridge?: { listen?: (requestId: string, languageTag: string) => void };
  __djOnVoice?: (requestId: string, results: string[], error: string) => void;
  SpeechRecognition?: new () => Rec;
  webkitSpeechRecognition?: new () => Rec;
}

const speechWindow = (): SpeechWindow | null => (typeof window === 'undefined' ? null : (window as unknown as SpeechWindow));
const recognitionCtor = (w: SpeechWindow | null) => w?.SpeechRecognition || w?.webkitSpeechRecognition || null;

export function canDictateTask(): boolean {
  const w = speechWindow();
  return typeof w?.AndroidVoiceBridge?.listen === 'function' || recognitionCtor(w) !== null;
}

export const DICTATION_LOCALE: Record<Lang, string> = { or: 'or-IN', hi: 'hi-IN', en: 'en-IN' };

/** Starts listening; returns a stop function, or null when speech input is not available. */
export function startTaskDictation(language: Lang, onText: (text: string) => void, onEnd: () => void): (() => void) | null {
  const w = speechWindow();
  const heard = (raw: unknown) => {
    const text = String(raw || '').trim();
    if (text) onText(text);
  };
  if (w && typeof w.AndroidVoiceBridge?.listen === 'function') {
    const id = `task-${Date.now()}`;
    let live = true;
    w.__djOnVoice = (requestId, results, error) => {
      if (!live || requestId !== id) return;
      live = false;
      if (!error && Array.isArray(results)) heard(results[0]);
      onEnd();
    };
    try {
      w.AndroidVoiceBridge.listen(id, DICTATION_LOCALE[language]);
    } catch {
      live = false;
      onEnd();
      return null;
    }
    return () => {
      live = false;
    };
  }
  const Ctor = recognitionCtor(w);
  if (!Ctor) return null;
  try {
    const rec = new Ctor();
    rec.lang = DICTATION_LOCALE[language];
    rec.continuous = false;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = e => heard(e?.results?.[0]?.[0]?.transcript);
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
