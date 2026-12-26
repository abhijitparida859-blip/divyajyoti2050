import React, { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { getPlanBySku } from '../../core/commerce/plans';
import { saveAll } from '../../core/storage/bigStore';
import { entitlementService } from '../../core/commerce/entitlementService';
import { getAndroidAlarmBridge, sendNativeAlarms, takeNativeAlarmActions } from '../../core/todo/nativeAlarms';
import { syncDailyReminders } from '../../core/daily/dailyReminders';
import { widgetBridge } from '../../core/widget/homeWidget';

/** Removes everything, then the planned alarms and reminders of the phone, and opens the app afresh. */
export function deleteEverything(language: Language): void {
  entitlementService.deleteAllLocalUserData();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  sendNativeAlarms([], {
    done: L('ହୋଇଗଲା', 'हो गया', 'Done'),
    snooze: L('୫ ମିନିଟ୍ ପରେ', '५ मिनट बाद', 'In 5 minutes'),
    stop: L('ବନ୍ଦ', 'बंद', 'Stop'),
    channel: L('ପ୍ଲାନର ଆଲାର୍ମ', 'प्लानर अलार्म', 'Planner alarm'),
    channelDesc: L('କାମର ଆଲାର୍ମ', 'काम का अलार्म', 'Alarms for tasks'),
    alarmTitle: L('ପ୍ଲାନର ଆଲାର୍ମ', 'प्लानर अलार्म', 'Planner alarm'),
  });
  // Presses made with the app closed and the note about a missed alarm belong to the old tasks
  takeNativeAlarmActions();
  try {
    getAndroidAlarmBridge()?.clearMissed?.();
  } catch {
    /* an older app build */
  }
  void syncDailyReminders(language);
  // The home screen widget keeps the place and the coming days by itself
  widgetBridge()?.clear?.();
}

/** Something bought that Google Play cannot give back: a book, or a pack without an end date. */
const losesPurchase = () => entitlementService.getState().orders.some((o) => getPlanBySku(o.sku)?.durationDays === null);

/** Two steps: what goes, then a clear yes. The Drive backup is not touched. */
export const DeleteDataCard: React.FC<{ language: Language; onBackup: () => void }> = ({ language, onBackup }) => {
  const [asking, setAsking] = useState(false);
  const ask = useRef<HTMLDivElement | null>(null);
  // The question opens at the foot of the page: bring its two answers into view
  useEffect(() => {
    if (asking) ask.current?.scrollIntoView({ block: 'end' });
  }, [asking]);
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  if (!asking) {
    return (
      <button
        type="button"
        data-testid="delete-local-data-btn"
        onClick={() => setAsking(true)}
        className="flex min-h-[3.5rem] w-full cursor-pointer items-center gap-3 text-left"
      >
        <Trash2 className="h-6 w-6 shrink-0 text-dj-bad" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold text-dj-bad">{L('ଏହି ଫୋନରୁ ସବୁ ଡାଟା ହଟାନ୍ତୁ', 'इस फ़ोन से सारा डेटा हटाएँ', 'Delete all data from this phone')}</span>
          <span className="block text-sm leading-snug text-dj-muted">{L('ପ୍ରଥମେ ପଚାରାଯିବ', 'पहले आपसे पूछा जाएगा', 'You will be asked first')}</span>
        </span>
      </button>
    );
  }
  return (
    <div ref={ask} data-testid="delete-local-data-ask" className="space-y-3">
      <p className="text-base font-semibold text-dj-bad">{L('ସବୁ ହଟାଇଦେବେ?', 'सब कुछ हटा दें?', 'Delete everything?')}</p>
      <p className="text-sm leading-relaxed">
        {L(
          'ସେଭ୍ କରିଥିବା କୁଣ୍ଡଳୀ, କାମ ଓ ଆଲାର୍ମ, ପରିବାରର ତିଥି, ଜପ ଓ ଧ୍ୟାନର ହିସାବ, ହାତ ପଢ଼ା, ନିଜ ଅଡିଓ ଓ ସବୁ ସେଟିଂସ୍ ଏହି ଫୋନରୁ ଲିଭିଯିବ। ଏହାକୁ ଫେରାଇ ହେବ ନାହିଁ। Google Drive ର ବ୍ୟାକଅପ୍ ଲିଭିବ ନାହିଁ।',
          'सहेजी कुण्डलियाँ, काम व अलार्म, परिवार की तिथियाँ, जप व ध्यान का हिसाब, हस्तरेखा, अपना ऑडियो और सारी सेटिंग्स इस फ़ोन से मिट जाएँगी। इसे वापस नहीं लाया जा सकता। Google Drive का बैकअप नहीं मिटेगा।',
          'Saved Kundalis, tasks and alarms, family dates, japa and meditation records, palm readings, your own audio and all settings are erased from this phone. This cannot be undone. Your Google Drive backup is not erased.'
        )}
      </p>
      {losesPurchase() && (
        <p data-testid="delete-loses-purchase" className="rounded-xl bg-dj-bad/10 p-3 text-sm font-semibold leading-relaxed">
          {L(
            'ଆପଣ କିଣିଥିବା କୁଣ୍ଡଳୀ ପୁସ୍ତକ ଓ ପ୍ୟାକ୍ ମଧ୍ୟ ହଟିଯିବ ଏବଂ ଫେରିବ ନାହିଁ। ପ୍ରଥମେ PDF ସେଭ୍ କରନ୍ତୁ। ଚାଲୁଥିବା ପାସ୍ Google Play ରୁ ଫେରିଆସେ।',
            'आपकी ख़रीदी कुण्डली किताबें और पैक भी हट जाएँगे और वापस नहीं आएँगे। पहले PDF सेव कर लें। चालू पास Google Play से वापस आ जाते हैं।',
            'The Kundali books and packs you bought go too and do not come back. Save the PDFs first. Running passes come back from Google Play.'
          )}
        </p>
      )}
      <button type="button" onClick={onBackup} className="min-h-[2.75rem] w-full cursor-pointer rounded-xl border border-dj-line bg-dj-bg px-3 text-sm font-semibold">
        {L('ପ୍ରଥମେ ବ୍ୟାକଅପ୍ ନିଅନ୍ତୁ', 'पहले बैकअप लें', 'Back up first')}
      </button>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          data-testid="delete-local-data-cancel"
          onClick={() => setAsking(false)}
          className="min-h-[3rem] cursor-pointer rounded-xl bg-dj-accent px-2 text-sm font-semibold text-dj-on-accent"
        >
          {L('ନାହିଁ, ରଖନ୍ତୁ', 'नहीं, रहने दें', 'No, keep it')}
        </button>
        <button
          type="button"
          data-testid="delete-local-data-confirm"
          onClick={() => {
            deleteEverything(language);
            // The big store is emptied a moment later: open the app afresh only then.
            void Promise.race([saveAll(), new Promise((ok) => window.setTimeout(ok, 4000))]).then(() => window.location.reload());
          }}
          className="min-h-[3rem] cursor-pointer rounded-xl border border-dj-bad px-2 text-sm font-semibold text-dj-bad"
        >
          {L('ହଁ, ହଟାନ୍ତୁ', 'हाँ, हटाएँ', 'Yes, delete')}
        </button>
      </div>
    </div>
  );
};
