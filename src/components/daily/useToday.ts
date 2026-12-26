// The phone's date of today, kept true while a screen stays open past midnight.
import { useEffect, useState } from 'react';
import { dateKey } from '../../core/daily/dailyCommon';

export function useToday(): string {
  const [today, setToday] = useState(() => dateKey(new Date()));
  useEffect(() => {
    const look = () => setToday(dateKey(new Date()));
    const t = window.setInterval(look, 30_000);
    document.addEventListener('visibilitychange', look);
    return () => {
      window.clearInterval(t);
      document.removeEventListener('visibilitychange', look);
    };
  }, []);
  return today;
}
