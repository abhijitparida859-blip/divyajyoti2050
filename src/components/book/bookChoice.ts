// Which of its books a page opens (Kundali: 4 books, Milan: 3 reports). The last pick is kept on the phone.
const KEY = 'dj_book_choice_v1';

function all(): Record<string, string> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}') as unknown;
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, string>) : {};
  } catch {
    return {};
  }
}

/** The book picked last on this page; `first` when none was picked or the saved one no longer exists. */
export function readBookChoice<T extends string>(page: string, ids: readonly T[], first: T): T {
  const was = all()[page];
  return ids.includes(was as T) ? (was as T) : first;
}

export function saveBookChoice(page: string, id: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...all(), [page]: id }));
  } catch {
    /* private mode: the page starts with its first book again */
  }
}
