import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../localization/i18n';
import { APP_PLAY_STORE_URL, APP_VERSION_NAME, FEEDBACK_EMAIL } from '../core/appLinks';
import { canWriteFeedback, feedbackMailto, requestPlayRating } from '../core/feedback/feedback';
import { FeedbackBody } from '../components/settings/FeedbackSheet';

const ROOT = resolve(__dirname, '..', '..');
const read = (p: string) => readFileSync(resolve(ROOT, p), 'utf8').replace(/\r\n/g, '\n');

describe('Rate and feedback (audit point 6)', () => {
  it("writes to the owner's address, the same one the privacy policy gives", () => {
    expect(canWriteFeedback()).toBe(true);
    expect(read('public/privacy-policy.html')).toContain(`mailto:${FEEDBACK_EMAIL}`);
    expect(canWriteFeedback('')).toBe(false);
    expect(feedbackMailto('idea', 'hello', { appVersion: '1', language: 'en', page: 'panjika' }, '')).toBeNull();
  });

  it('builds a mail with the words and plain app details once an address is set', () => {
    const link = feedbackMailto('problem', '  Tithi looks wrong  ', { appVersion: APP_VERSION_NAME, language: 'hi', page: 'calendar' }, 'team@example.org');
    expect(link?.startsWith('mailto:team@example.org?subject=')).toBe(true);
    const body = decodeURIComponent(link!.split('&body=')[1]);
    expect(body).toContain('Tithi looks wrong');
    expect(body).toContain(`App ${APP_VERSION_NAME} · hi · calendar`);
    expect(feedbackMailto('idea', '   ', { appVersion: '1', language: 'en', page: 'x' }, 'team@example.org')).toBeNull();
  });

  it('the version in feedback mails is the Android versionName', () => {
    expect(read('setup_android.cjs')).toContain(`versionName "${APP_VERSION_NAME}"`);
  });

  it('asks Play for its rating card in the Android app, and opens the Play page if it cannot show', () => {
    const opened: string[] = [];
    let asked = '';
    const win = {
      open: (u: string) => void opened.push(u),
      AndroidReviewBridge: { requestReview: (id: string) => void (asked = id) },
    } as unknown as Window & { __djOnReview?: (id: string, r: string) => void };
    expect(requestPlayRating(win)).toBe('card');
    expect(opened).toEqual([]);
    win.__djOnReview?.(asked, 'failed');
    expect(opened).toEqual([APP_PLAY_STORE_URL]);
  });

  it('opens the Play page on the web', () => {
    const open = vi.fn();
    expect(requestPlayRating({ open } as unknown as Window)).toBe('page');
    expect(open).toHaveBeenCalledWith(APP_PLAY_STORE_URL, '_blank', 'noopener');
  });

  it('the Android app has the review bridge and the Play review library', () => {
    const js = read('setup_android.cjs');
    expect(js).toContain('webView.addJavascriptInterface(new AndroidReviewBridge(), "AndroidReviewBridge");');
    expect(js).toContain("implementation 'com.google.android.play:review:2.0.2'");
  });

  it('Settings has the row, and the sheet shows the write form only with an address', () => {
    expect(read('src/components/settings/SettingsSheet.tsx')).toContain('testId="settings-feedback-btn"');
    const w = (canWrite: boolean) =>
      renderToStaticMarkup(
        <I18nProvider>
          <FeedbackBody canWrite={canWrite} />
        </I18nProvider>
      );
    const now = w(false);
    expect(now).toContain('data-testid="feedback-rate"');
    expect(now).not.toContain('data-testid="feedback-write"');
    expect(w(true)).toContain('data-testid="feedback-write"');
  });
});
