/**
 * Listens to a spoken name and gives back several guesses, the likeliest first.
 * A phone often mishears names, so nothing is written for the user here: the name
 * field (PersonNameField) shows the guesses and the user taps the right one.
 *
 * Android app: the phone's own voice typing through AndroidVoiceBridge (the browser's
 * speech service is not meant for an app's web view). Browser: the Web Speech service.
 */
import { cleanSpokenName, cleanAndConvertSpokenName } from './nameTransliteration';

export type VoiceTargetLang = 'en' | 'hi' | 'or';

export interface VoiceGuess {
  /** The name in the app's script. */
  name: string;
  /** What the phone heard, without "my name is". */
  heard: string;
}

export type VoiceProblem = 'unsupported' | 'denied' | 'nothing' | 'offline' | 'failed' | 'cancelled';

export interface VoiceNameOptions {
  language: VoiceTargetLang;
  onListening: (listening: boolean) => void;
  onGuesses: (guesses: VoiceGuess[]) => void;
  onProblem: (problem: VoiceProblem) => void;
}

const MAX_GUESSES = 5;

interface VoiceBridge {
  listen: (requestId: string, languageTag: string) => void;
}
interface VoiceWindow {
  AndroidVoiceBridge?: VoiceBridge;
  __djOnVoice?: (requestId: string, results: string[], error: string) => void;
  SpeechRecognition?: new () => any;
  webkitSpeechRecognition?: new () => any;
}

/** Odia is not understood everywhere; Hindi hears an Odia name far better than English does. */
const TAGS: Record<VoiceTargetLang, string[]> = { hi: ['hi-IN', 'en-IN'], or: ['or-IN', 'hi-IN', 'en-IN'], en: ['en-IN'] };
/** Languages this phone has refused since the app was opened. */
const refused = new Set<string>();
const tagFor = (lang: VoiceTargetLang): string => TAGS[lang].find((t) => !refused.has(t)) || 'en-IN';

export function guessesFrom(heard: readonly string[], language: VoiceTargetLang): VoiceGuess[] {
  const out: VoiceGuess[] = [];
  for (const raw of heard) {
    const clean = cleanSpokenName(String(raw || ''));
    const name = clean && cleanAndConvertSpokenName(clean, language);
    if (name && !/\d/.test(name) && !out.some((g) => g.name === name)) out.push({ name, heard: clean });
    if (out.length >= MAX_GUESSES) break;
  }
  return out;
}

let stopCurrent: (() => void) | null = null;

/** Stops whatever field is listening now. */
export function stopVoiceName(): void {
  stopCurrent?.();
  stopCurrent = null;
}

export function startVoiceName(options: VoiceNameOptions): void {
  if (typeof window === 'undefined') return;
  stopVoiceName();
  const w = window as unknown as VoiceWindow;
  if (typeof w.AndroidVoiceBridge?.listen === 'function') listenInApp(w, options);
  else listenInBrowser(w, options);
}

function finish(heard: readonly string[], { language, onGuesses, onProblem }: VoiceNameOptions) {
  const guesses = guessesFrom(heard, language);
  if (guesses.length) onGuesses(guesses);
  else onProblem('nothing');
}

function listenInApp(w: VoiceWindow, options: VoiceNameOptions) {
  const id = `voice-${Date.now()}`;
  const tag = tagFor(options.language);
  let live = true;
  const end = () => {
    live = false;
    stopCurrent = null;
    options.onListening(false);
  };
  stopCurrent = end;
  w.__djOnVoice = (requestId, results, error) => {
    if (!live || requestId !== id) return;
    end();
    if (error === 'cancelled') {
      // The phone's own window also closes this way when it does not know the language.
      if (tag === 'or-IN') refused.add(tag);
      options.onProblem('cancelled');
    } else if (error) options.onProblem(error === 'unavailable' ? 'unsupported' : 'failed');
    else finish(Array.isArray(results) ? results : [], options);
  };
  options.onListening(true);
  try {
    w.AndroidVoiceBridge!.listen(id, tag);
  } catch {
    end();
    options.onProblem('failed');
  }
}

function listenInBrowser(w: VoiceWindow, options: VoiceNameOptions) {
  const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Recognition) {
    options.onProblem('unsupported');
    return;
  }
  let stopped = false;
  const listen = () => {
    const tag = tagFor(options.language);
    let settled = false;
    let rec: any;
    try {
      rec = new Recognition();
      rec.lang = tag;
      rec.continuous = false;
      rec.interimResults = false;
      rec.maxAlternatives = MAX_GUESSES;
    } catch {
      options.onProblem('failed');
      return;
    }
    const done = (then?: () => void) => {
      if (settled) return;
      settled = true;
      stopCurrent = null;
      options.onListening(false);
      then?.();
    };
    rec.onresult = (event: any) => {
      const result = event?.results?.[0];
      const heard: string[] = [];
      for (let i = 0; i < (result?.length || 0); i++) heard.push(result[i]?.transcript);
      done(() => finish(heard, options));
    };
    rec.onerror = (event: any) => {
      const code = String(event?.error || '');
      if (code === 'language-not-supported' && tag !== 'en-IN' && !stopped) {
        refused.add(tag);
        settled = true;
        listen();
        return;
      }
      done(() =>
        options.onProblem(
          code === 'aborted' ? 'cancelled'
          : code === 'no-speech' ? 'nothing'
          : code === 'network' ? 'offline'
          : code === 'not-allowed' ? 'denied'
          : code === 'service-not-allowed' || code === 'language-not-supported' ? 'unsupported'
          : 'failed',
        ),
      );
    };
    rec.onend = () => done(() => options.onProblem(stopped ? 'cancelled' : 'nothing'));
    stopCurrent = () => {
      stopped = true;
      try {
        rec.abort();
      } catch {
        /* already ended */
      }
      done(() => options.onProblem('cancelled'));
    };
    options.onListening(true);
    try {
      rec.start();
    } catch {
      done(() => options.onProblem('failed'));
    }
  };
  listen();
}
