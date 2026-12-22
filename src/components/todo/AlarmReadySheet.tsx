import React, { useEffect, useState } from 'react';
import { AlarmClock, Bell, Check, ChevronRight, Settings, Smartphone, TriangleAlert } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import {
  ALARM_TEST_SECONDS,
  alarmSteps,
  alarmTestState,
  backgroundHelp,
  formatClockTime,
  type AlarmStepId,
} from '../../core/todo/alarmReady';
import { getAndroidAlarmBridge, type NativeAlarmStatus } from '../../core/todo/nativeAlarms';
import { BottomSheet } from '../ui/BottomSheet';

interface Props {
  open: boolean;
  onClose: () => void;
  status: NativeAlarmStatus;
  /** Read the phone's answers again. */
  onRefresh: () => void;
}

const STEP_ICON: Record<AlarmStepId, React.ElementType> = {
  notifications: Bell,
  exact: AlarmClock,
  fullScreen: Smartphone,
};

const askPhoneFor = (id: AlarmStepId) => {
  const bridge = getAndroidAlarmBridge();
  if (id === 'notifications') bridge?.requestNotifications();
  else if (id === 'exact') bridge?.openExactAlarmSettings();
  else bridge?.openFullScreenSettings();
};

/** The steps, the test and, only where it is needed, the phone's own "let the app run" setting. */
export const AlarmReadyBody: React.FC<Omit<Props, 'open' | 'onClose'> & { now?: number }> = ({ status, onRefresh, now: fixedNow }) => {
  const { language } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [tick, setTick] = useState(() => fixedNow ?? Date.now());
  const now = fixedNow ?? tick;
  const test = alarmTestState(status, now);

  useEffect(() => {
    if (fixedNow !== undefined || test !== 'waiting') return;
    const t = window.setInterval(() => {
      setTick(Date.now());
      onRefresh();
    }, 1000);
    return () => window.clearInterval(t);
  }, [test, fixedNow, onRefresh]);

  const steps = alarmSteps(status);
  const next = steps.find(s => !s.done && s.must);
  const ready = !next;
  const secondsLeft = Math.max(0, Math.ceil(((status.testAt || 0) - now) / 1000));
  const missed = status.missedAt || 0;
  const showBackground = ready && (status.restricted || test === 'failed' || (missed > 0 && status.missedWhy === 'late'));

  const stepText: Record<AlarmStepId, { title: string; why: string; button: string }> = {
    notifications: {
      title: L('ସୂଚନା', 'सूचना', 'Notifications'),
      why: L('ଏହା ବିନା ଆପ୍ ବନ୍ଦ ଥିଲେ ଆଲାର୍ମ ବାଜିବ ନାହିଁ।', 'इसके बिना ऐप बंद होने पर अलार्म नहीं बजेगा।', 'Without it no alarm rings while the app is closed.'),
      button: L('ସୂଚନା ଅନୁମତି ଦିଅନ୍ତୁ', 'सूचना की अनुमति दें', 'Allow notifications'),
    },
    exact: {
      title: L('ଠିକ୍ ସମୟ', 'ठीक समय', 'On time'),
      why: L('ଏହା ବିନା ଆଲାର୍ମ କିଛି ମିନିଟ୍ ଡେରିରେ ବାଜିପାରେ।', 'इसके बिना अलार्म कुछ मिनट देर से बज सकता है।', 'Without it the alarm can ring some minutes late.'),
      button: L('ଠିକ୍ ସମୟର ଅନୁମତି ଦିଅନ୍ତୁ', 'ठीक समय की अनुमति दें', 'Allow alarms on time'),
    },
    fullScreen: {
      title: L('ଲକ୍ ସ୍କ୍ରିନ୍', 'लॉक स्क्रीन', 'Lock screen'),
      why: L('ଫୋନ୍ ଲକ୍ ଥିଲେ ଆଲାର୍ମ ପୂରା ସ୍କ୍ରିନ୍‌ରେ ଦେଖାଯିବ।', 'फ़ोन लॉक हो तब अलार्म पूरी स्क्रीन पर दिखेगा।', 'Shows the alarm on the whole screen while the phone is locked.'),
      button: L('ଲକ୍ ସ୍କ୍ରିନ୍‌ରେ ଦେଖାନ୍ତୁ', 'लॉक स्क्रीन पर दिखाएँ', 'Show on lock screen'),
    },
  };

  const mainButton =
    'dj-3d-press w-full min-h-[3rem] px-4 rounded-2xl bg-dj-accent text-dj-on-accent text-[0.9375rem] font-bold cursor-pointer flex items-center justify-center gap-2';

  return (
    <div className="space-y-3" data-testid="alarm-ready-body">
      {missed > 0 && (
        <p data-testid="alarm-missed-note" className="flex gap-2.5 rounded-2xl border border-dj-bad/40 bg-dj-bad/10 p-3 text-sm leading-snug">
          <TriangleAlert className="w-5 h-5 shrink-0 text-dj-bad" aria-hidden="true" />
          <span>
            {status.missedWhy === 'blocked'
              ? L(
                  `${formatClockTime(missed, 'or')}ର ଆଲାର୍ମ ବାଜିଲା ନାହିଁ, କାରଣ ସୂଚନାର ଅନୁମତି ନଥିଲା।`,
                  `${formatClockTime(missed, 'hi')} का अलार्म नहीं बजा, क्योंकि सूचना की अनुमति नहीं थी।`,
                  `The ${formatClockTime(missed, 'en')} alarm did not ring, because notifications were not allowed.`
                )
              : L(
                  `${formatClockTime(missed, 'or')}ର ଆଲାର୍ମ ସମୟରେ ବାଜିଲା ନାହିଁ। ଫୋନ୍ ବନ୍ଦ ଥିଲା କିମ୍ବା ଫୋନ୍ ଆପ୍‌କୁ ଅଟକାଇଥିଲା।`,
                  `${formatClockTime(missed, 'hi')} का अलार्म समय पर नहीं बजा। फ़ोन बंद था या फ़ोन ने ऐप को रोक दिया था।`,
                  `The ${formatClockTime(missed, 'en')} alarm did not ring on time. The phone was off, or it had stopped the app.`
                )}
          </span>
        </p>
      )}

      <ol className="space-y-2">
        {steps.map(s => {
          const Icon = STEP_ICON[s.id];
          return (
            <li
              key={s.id}
              data-testid={`alarm-step-${s.id}`}
              data-done={s.done ? 'yes' : 'no'}
              className={`flex items-center gap-3 rounded-2xl border p-3 ${next?.id === s.id ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface'}`}
            >
              <span
                className={`w-10 h-10 shrink-0 rounded-full grid place-items-center ${s.done ? 'bg-dj-good/15 text-dj-good' : 'bg-dj-surface-2 text-dj-muted'}`}
              >
                {s.done ? <Check className="w-5 h-5" aria-hidden="true" /> : <Icon className="w-5 h-5" aria-hidden="true" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.9375rem] font-semibold leading-snug">{stepText[s.id].title}</span>
                <span className="block text-[0.8125rem] text-dj-muted leading-snug">
                  {s.done ? L('ଅନୁମତି ଅଛି', 'अनुमति है', 'Allowed') : stepText[s.id].why}
                </span>
              </span>
              {!s.done && !s.must && ready && (
                <button
                  type="button"
                  data-testid={`alarm-allow-${s.id}`}
                  onClick={() => askPhoneFor(s.id)}
                  aria-label={stepText[s.id].button}
                  className="shrink-0 w-11 h-11 rounded-full grid place-items-center text-dj-accent cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </li>
          );
        })}
      </ol>

      {next && (
        <button type="button" data-testid={`alarm-allow-${next.id}`} onClick={() => askPhoneFor(next.id)} className={mainButton}>
          {stepText[next.id].button}
        </button>
      )}

      {showBackground && (
        <section data-testid="alarm-background-help" className="rounded-2xl border border-dj-accent/50 bg-dj-surface p-3 space-y-2.5">
          <h3 className="text-[0.9375rem] font-semibold leading-snug">
            {L('ଫୋନ୍ ଆପ୍‌କୁ ଅଟକାଉଛି', 'फ़ोन ऐप को रोक रहा है', 'The phone stops the app')}
          </h3>
          <p className="text-sm leading-snug">{backgroundHelp(status.maker || '')[language === 'or' ? 'or' : language === 'hi' ? 'hi' : 'en']}</p>
          <button
            type="button"
            data-testid="alarm-open-background"
            onClick={() => getAndroidAlarmBridge()?.openBackgroundSettings?.()}
            className="w-full min-h-[2.75rem] rounded-xl border border-dj-accent/60 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
            {L('ଫୋନ୍ ସେଟିଂ ଖୋଲନ୍ତୁ', 'फ़ोन की सेटिंग खोलें', 'Open the phone setting')}
          </button>
        </section>
      )}

      {ready && (
        <section className="space-y-2.5">
          <p data-testid="alarm-test-state" data-state={test} aria-live="polite" className="text-sm leading-snug">
            {test === 'waiting'
              ? L(
                  `${secondsLeft} ସେକେଣ୍ଡରେ ବାଜିବ। ଏବେ ଆପ୍ ବନ୍ଦ କରି ସ୍କ୍ରିନ୍ ଅଫ୍ କରନ୍ତୁ।`,
                  `${secondsLeft} सेकंड में बजेगा। अभी ऐप बंद करके स्क्रीन ऑफ़ करें।`,
                  `Rings in ${secondsLeft} seconds. Now close the app and turn the screen off.`
                )
              : test === 'ok'
                ? L('ଯାଞ୍ଚ ଠିକ୍: ଆଲାର୍ମ ସମୟରେ ବାଜିଲା।', 'जाँच ठीक रही: अलार्म समय पर बजा।', 'The test went well: the alarm rang on time.')
                : test === 'failed'
                  ? L('ଯାଞ୍ଚରେ ଆଲାର୍ମ ସମୟରେ ବାଜିଲା ନାହିଁ। ଉପରର ସେଟିଂ ଠିକ୍ କରି ପୁଣି ଯାଞ୍ଚ କରନ୍ତୁ।', 'जाँच में अलार्म समय पर नहीं बजा। ऊपर की सेटिंग ठीक करके फिर जाँचें।', 'In the test the alarm did not ring on time. Change the setting above and test again.')
                  : L(
                      'ଥରେ ଯାଞ୍ଚ କରନ୍ତୁ: ଆପ୍ ବନ୍ଦ ଥିଲେ ମଧ୍ୟ ବାଜୁଛି କି ନାହିଁ।',
                      'एक बार जाँच लें कि ऐप बंद होने पर भी बजता है।',
                      'Test once that it rings with the app closed too.'
                    )}
          </p>
          <button
            type="button"
            data-testid="alarm-test-btn"
            disabled={test === 'waiting'}
            onClick={() => {
              getAndroidAlarmBridge()?.testAlarm?.(L('ଆଲାର୍ମ ଯାଞ୍ଚ', 'अलार्म की जाँच', 'Alarm test'), ALARM_TEST_SECONDS);
              setTick(Date.now());
              onRefresh();
            }}
            className={`${mainButton} disabled:opacity-60`}
          >
            <Bell className="w-5 h-5" aria-hidden="true" />
            {L('ଆଲାର୍ମ ଯାଞ୍ଚ କରନ୍ତୁ', 'अलार्म जाँचें', 'Test the alarm')}
          </button>
        </section>
      )}
    </div>
  );
};

export const AlarmReadySheet: React.FC<Props> = ({ open, onClose, ...body }) => {
  const { language } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={L('ଆଲାର୍ମ ପ୍ରସ୍ତୁତ କରନ୍ତୁ', 'अलार्म तैयार करें', 'Get the alarm ready')}
      closeLabel={L('ବନ୍ଦ', 'बंद करें', 'Close')}
      testId="alarm-ready-sheet"
      backKey="djAlarmReady"
    >
      <AlarmReadyBody {...body} />
    </BottomSheet>
  );
};
