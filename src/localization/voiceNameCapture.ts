import { cleanAndConvertSpokenName } from './nameTransliteration';

export type VoiceTargetLang = 'en' | 'hi' | 'or';

export interface VoiceNameRecognitionOptions {
  language: VoiceTargetLang;
  isListening: boolean;
  recognitionRef: { current: any };
  onListeningChange: (listening: boolean) => void;
  onNameCaptured: (convertedName: string) => void;
  onFeedback: (msg: string, autoClearMs?: number) => void;
}

/**
 * Toggles phone/browser microphone voice recognition for person names.
 * Accepts speech in any Indian or English language, strips filler phrases
 * ("My name is...", "मेरा नाम...", "ମୋ ନାମ..."), and converts the captured name
 * cleanly into the currently active app script (Odia / Hindi / English).
 */
export function toggleVoiceNameRecognition({
  language,
  isListening,
  recognitionRef,
  onListeningChange,
  onNameCaptured,
  onFeedback,
}: VoiceNameRecognitionOptions): void {
  if (typeof window === 'undefined') return;

  if (isListening && recognitionRef.current) {
    try {
      recognitionRef.current.stop();
    } catch {
      /* ignore stop race */
    }
    onListeningChange(false);
    return;
  }

  const SpeechRec =
    (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any }).SpeechRecognition ||
    (window as unknown as { webkitSpeechRecognition?: any }).webkitSpeechRecognition;

  if (!SpeechRec) {
    onFeedback(
      language === 'or'
        ? 'ଏହି ବ୍ରାଉଜରରେ ଭଏସ୍ ଇନପୁଟ୍ ଉପଲବ୍ଧ ନାହିଁ — ଦୟାକରି ଟାଇପ୍ କରନ୍ତୁ (ଆପେଆପେ ଓଡ଼ିଆରେ ବଦଳିବ)।'
        : language === 'hi'
        ? 'इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है — किसी भी भाषा में टाइप करें, स्वतः हिंदी में बदल जाएगा।'
        : 'Voice input is not supported in this browser — type in any language to auto-convert.',
      4200
    );
    return;
  }

  const startWithLocale = (recLang: string, allowFallback: boolean) => {
    try {
      const rec = new SpeechRec();
      recognitionRef.current = rec;
      rec.lang = recLang;
      rec.continuous = false;
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onstart = () => {
        onListeningChange(true);
        onFeedback(
          language === 'or'
            ? '🎤 କୁହନ୍ତୁ… ଯେକୌଣସି ଭାଷାରେ ନାମ କୁହନ୍ତୁ (ଓଡ଼ିଆରେ ଲେଖାଯିବ)'
            : language === 'hi'
            ? '🎤 बोलिए… किसी भी भाषा में नाम बोलें (स्वतः हिंदी में लिखा जाएगा)'
            : '🎤 Listening… speak the name in any Indian language or English'
        );
      };

      rec.onresult = (event: any) => {
        const transcript = String(event?.results?.[0]?.[0]?.transcript || '').trim();
        if (transcript) {
          const converted = cleanAndConvertSpokenName(transcript, language);
          if (converted) {
            onNameCaptured(converted);
            onFeedback(
              language === 'or'
                ? `✓ ନାମ ଲେଖାଗଲା: ${converted}`
                : language === 'hi'
                ? `✓ नाम दर्ज हुआ: ${converted}`
                : `✓ Name captured: ${converted}`,
              3400
            );
          }
        }
        onListeningChange(false);
      };

      rec.onerror = (ev: any) => {
        const code = String(ev?.error || '');
        if (allowFallback && (code === 'language-not-supported' || code === 'service-not-allowed')) {
          startWithLocale('en-IN', false);
          return;
        }
        onListeningChange(false);
        if (code !== 'aborted' && code !== 'no-speech') {
          onFeedback(
            language === 'or'
              ? 'ମାଇକ୍ ଅନୁମତି ଯାଞ୍ଚ କରନ୍ତୁ ବା ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।'
              : language === 'hi'
              ? 'माइक अनुमति जाँचें या पुनः बोलने का प्रयास करें।'
              : 'Please allow microphone access and try speaking again.',
            3400
          );
        } else {
          onFeedback('');
        }
      };

      rec.onend = () => {
        onListeningChange(false);
      };

      rec.start();
    } catch {
      onListeningChange(false);
    }
  };

  const preferredLocale = language === 'hi' ? 'hi-IN' : language === 'or' ? 'or-IN' : 'en-IN';
  startWithLocale(preferredLocale, preferredLocale !== 'en-IN');
}
