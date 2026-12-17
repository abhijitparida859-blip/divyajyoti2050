// Opens "Family Tithi dates" or "My vrat and japa journey" over any page; App.tsx listens.
export const OPEN_TITHI_YAAD_EVENT = 'divyajyoti:open-tithi-yaad';
export const OPEN_JOURNEY_EVENT = 'divyajyoti:open-journey';

const fire = (name: string) => {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') window.dispatchEvent(new Event(name));
};

export const openTithiYaad = (): void => fire(OPEN_TITHI_YAAD_EVENT);
export const openJourney = (): void => fire(OPEN_JOURNEY_EVENT);
