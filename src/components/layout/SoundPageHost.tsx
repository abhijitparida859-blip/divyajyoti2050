import React from 'react';
import { PageUnseen, useStayingPages, type SoundPage } from '../../core/ui/keepRunning';

interface Props {
  page: SoundPage;
  activeTab: string;
  children: React.ReactNode;
}

/**
 * Holds the Mala or the Dhyan page. Open: as any other page. Not open: taken away, unless a sound, a count
 * or a timer of it runs (keepRunning.ts); then it stays unseen. The two share their instruments (the Om
 * drone, the bells), so opening one ends the other, as before.
 */
export const SoundPageHost: React.FC<Props> = ({ page, activeTab, children }) => {
  const staying = useStayingPages();
  const open = activeTab === page;
  const otherOpen = !open && (activeTab === 'mala' || activeTab === 'meditation');
  if (!open && (otherOpen || !staying.has(page))) return null;
  return (
    <div className={open ? 'contents' : 'hidden'} data-page-unseen={open ? undefined : page}>
      <PageUnseen.Provider value={!open}>{children}</PageUnseen.Provider>
    </div>
  );
};
