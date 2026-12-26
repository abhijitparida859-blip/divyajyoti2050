import React, { useEffect, useState } from 'react';
import { Check, Headphones, Hourglass, X } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { useRunning } from '../../core/ui/keepRunning';
import { focusTimer, useFocusTimer } from '../../core/todo/focusTimer';
import type { NavTab } from './navTab';

interface Row {
  id: NavTab;
  icon: React.ReactNode;
  title: string;
  note: string;
  stop: () => void;
  stopLabel: string;
}

const clock = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

/**
 * What still runs on a page that is not open: a japa that plays and counts, a meditation timer or its
 * sound, the focus timer. A tap goes there, the cross stops it. The focus bell rings from here, so it
 * rings on every page. Mounted once in App.tsx.
 */
export const RunningBar: React.FC<{ activeTab: NavTab; onOpen: (tab: NavTab) => void }> = ({ activeTab, onOpen }) => {
  const { language, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const running = useRunning();
  const focus = useFocusTimer();
  const [focusOver, setFocusOver] = useState(false);

  useEffect(
    () =>
      focusTimer.onDone(() => {
        setFocusOver(true);
        void import('../../core/todo/vedicAlarmAudio').then((m) => m.vedicAlarmAudio.playRingtoneOnce('bell'));
      }),
    []
  );
  // Read on the Planner, or begun anew: the word that it is over has done its work
  useEffect(() => {
    if (activeTab === 'todo' || focus.running) setFocusOver(false);
  }, [activeTab, focus.running]);

  const rows: Row[] = running
    .filter((r) => r.page !== activeTab)
    .map((r) => ({
      id: r.page,
      icon: <Headphones className="h-5 w-5" aria-hidden="true" />,
      title: r.title,
      note: r.note,
      stop: r.stop,
      stopLabel: L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Stop'),
    }));
  if (activeTab !== 'todo' && (focus.running || focusOver)) {
    rows.push({
      id: 'todo',
      icon: focusOver ? <Check className="h-5 w-5" aria-hidden="true" /> : <Hourglass className="h-5 w-5" aria-hidden="true" />,
      title: focusOver ? L('ଫୋକସ୍‌ର ସମୟ ପୂରା ହେଲା', 'फोकस का समय पूरा हुआ', 'Focus time is complete') : L('ଫୋକସ୍ ଚାଲିଛି', 'फोकस चल रहा है', 'Focus is running'),
      note: focusOver ? '' : formatNumber(clock(focus.leftSec)),
      stop: () => {
        setFocusOver(false);
        focusTimer.reset();
      },
      stopLabel: focusOver ? L('ଠିକ୍ ଅଛି', 'ठीक है', 'OK') : L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Stop'),
    });
  }
  const shown = rows.length;
  // The page leaves room for it at its end (App.tsx)
  useEffect(() => {
    const root = document.documentElement.style;
    if (shown) root.setProperty('--dj-running-h', `${shown * 3.5}rem`);
    else root.removeProperty('--dj-running-h');
    return () => {
      root.removeProperty('--dj-running-h');
    };
  }, [shown]);
  if (!shown) return null;

  return (
    <div
      data-testid="running-bar"
      style={{ bottom: 'calc(var(--dj-bottom-nav-h, 4.5rem) + var(--dj-peek-h, 0px) + 0.5rem)' }}
      className="dj-page fixed inset-x-3 z-[9986] mx-auto flex max-w-md flex-col gap-2 print:hidden"
    >
      {rows.map((r) => (
        <div key={r.id} className="flex min-h-[3rem] items-stretch overflow-hidden rounded-full border border-dj-accent/60 bg-dj-surface text-dj-text shadow-[0_6px_18px_rgba(0,0,0,0.3)]">
          <button
            type="button"
            data-testid={`running-open-${r.id}`}
            onClick={() => onOpen(r.id)}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 py-1 pl-4 pr-2 text-left"
          >
            <span className="shrink-0 text-dj-accent">{r.icon}</span>
            <span className="min-w-0 flex-1 text-[0.9375rem] font-semibold leading-snug">{r.title}</span>
            {r.note && <span className="shrink-0 text-[0.9375rem] font-bold tabular-nums text-dj-accent">{r.note}</span>}
          </button>
          <button
            type="button"
            data-testid={`running-stop-${r.id}`}
            aria-label={r.stopLabel}
            onClick={r.stop}
            className="grid w-14 shrink-0 cursor-pointer place-items-center border-l border-dj-line text-dj-muted active:scale-95"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
};
