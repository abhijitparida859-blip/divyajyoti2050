// Feedback: a Google Play rating (in-app review card in the Android app, the Play page elsewhere)
// and, once the owner has picked an address, an email with the user's own words.
import { APP_PLAY_STORE_URL, FEEDBACK_EMAIL } from '../appLinks';

export type FeedbackKind = 'idea' | 'problem' | 'praise';

interface ReviewBridge {
  requestReview(requestId: string): void;
}

type ReviewWindow = Window & {
  AndroidReviewBridge?: ReviewBridge;
  __djOnReview?: (requestId: string, result: string) => void;
};

/** True when the address for "Write to us" has been set. */
export const canWriteFeedback = (email: string = FEEDBACK_EMAIL): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

/**
 * Asks Google Play for its rating card. Play decides whether it shows and never tells the app
 * whether a rating was given. Without the Android app, or when Play cannot show it, the Play page opens.
 */
export function requestPlayRating(win: ReviewWindow | undefined = typeof window !== 'undefined' ? (window as ReviewWindow) : undefined): 'card' | 'page' | 'none' {
  if (!win) return 'none';
  const openPage = () => {
    try {
      win.open(APP_PLAY_STORE_URL, '_blank', 'noopener');
    } catch {
      /* ignore */
    }
  };
  const bridge = win.AndroidReviewBridge;
  if (bridge && typeof bridge.requestReview === 'function') {
    const id = `review-${Date.now()}`;
    win.__djOnReview = (requestId, result) => {
      if (requestId !== id) return;
      win.__djOnReview = undefined;
      if (result !== 'done') openPage();
    };
    bridge.requestReview(id);
    return 'card';
  }
  openPage();
  return 'page';
}

const KIND_SUBJECT: Record<FeedbackKind, string> = { idea: 'Idea', problem: 'Problem', praise: 'Praise' };

/** A mailto link with the user's words and plain app details (no personal data). */
export function feedbackMailto(
  kind: FeedbackKind,
  text: string,
  details: { appVersion: string; language: string; page: string },
  email: string = FEEDBACK_EMAIL,
): string | null {
  if (!canWriteFeedback(email)) return null;
  const words = text.trim().slice(0, 2000);
  if (!words) return null;
  const subject = `DivyaJyoti feedback: ${KIND_SUBJECT[kind]}`;
  const body = `${words}\n\n---\nApp ${details.appVersion} · ${details.language} · ${details.page}`;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
