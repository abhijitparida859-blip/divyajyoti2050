// A task that is japa or meditation by its name can open that very page. Words in Latin, Hindi and Odia letters;
// "ध्यान रखना" (to take care) and "ध्यान देना" (to pay attention) are no meditation.
import type { VedicTask } from '../../types/todo';

export type PracticePage = 'mala' | 'meditation';

const L = '(?<![\\p{L}\\p{M}])';
const R = '(?![\\p{L}\\p{M}])';
const word = (list: string) => new RegExp(`${L}(?:${list})${R}`, 'iu');

const JAPA = word('jap|japa|jaap|jaapa|japam|chanting|जप|जाप|जपना|नामजप|मंत्रजप|मन्त्रजप|ଜପ|ନାମଜପ|ମନ୍ତ୍ରଜପ');
/** A garland is a mala too, so this word counts only for a task of the kind Sadhana. */
const MALA = word('mala|mantra|mantras|माला|मंत्र|मन्त्र|ମାଳା|ମନ୍ତ୍ର');
const DHYAN = word(
  `meditation|meditate|dhyana|pranayam|pranayama|dhyan(?!\\s+(?:rakh|de|se${R}))|प्राणायाम|ध्यान(?!\\s*(?:रख|दे|दो|दि|से${R}))|ଧ୍ୟାନ(?!\\s*(?:ରଖ|ଦେ|ଦିଅ|ରେ${R}))|ପ୍ରାଣାୟାମ`
);

export function practicePageOf(task: Pick<VedicTask, 'title' | 'titleI18n' | 'category'>): PracticePage | null {
  // The ready routines are judged by one name, so the button does not come and go with the language
  const name = task.titleI18n?.en ?? task.title;
  const japa = name.search(JAPA);
  const dhyan = name.search(DHYAN);
  // Both in one name: the one named first
  if (japa >= 0 && (dhyan < 0 || japa < dhyan)) return 'mala';
  if (dhyan >= 0) return 'meditation';
  return task.category === 'sadhana' && MALA.test(name) ? 'mala' : null;
}
