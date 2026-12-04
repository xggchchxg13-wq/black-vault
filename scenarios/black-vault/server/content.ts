// SERVER ONLY: chapter 1 answer pools. Each pool needs at least as many entries as the maximum team count (6).
import type { BookColor } from '../shared.ts';

export const SHIFTS = [3, 5, 7, 11, 15, 19];

/** Every sentence points at the unbound book; the team types its last word. */
export const CIPHERS = [
  { text: 'THE KEY IS IN THE BOOK I NEVER FINISHED', word: 'FINISHED' },
  { text: 'LOOK FOR THE BOOK THAT HAS NO SPINE', word: 'SPINE' },
  { text: 'MY SECRET SLEEPS UNDER THE PRESS', word: 'PRESS' },
  { text: 'BEGIN WITH THE PAGES I LEFT UNSEWN', word: 'UNSEWN' },
  { text: 'THE BOOK WITHOUT A COVER STILL REMEMBERS', word: 'REMEMBERS' },
  { text: 'WHAT I DID NOT STITCH HOLDS THE TRUTH', word: 'TRUTH' },
];

export const COLLATIONS: { color: BookColor; shelf: number }[] = [
  { color: 'green', shelf: 2 },
  { color: 'black', shelf: 3 },
  { color: 'brown', shelf: 1 },
  { color: 'white', shelf: 4 },
  { color: 'olive', shelf: 3 },
  { color: 'red', shelf: 2 },
];

export const WORDS = ['VELUM', 'QUIRE', 'FOLIO', 'PASTE', 'INKED', 'GLYPH'];

export const BOOK_TITLE = 'Walks in Old Cairo, 1911';

/** Original travel-book prose, long and varied enough to hide any chunk of the pinprick message. */
export const PAGES = [
  'We set out from the hotel while the water carriers were still washing the pavement. Whoever wishes to know this city should walk it early, before the shutters rise. The guide spoke little, yet he stopped at every doorway to show us how the stone had been cut, and he insisted that nothing here was built without a reason. Toward noon the heat sent us into a narrow passage where the booksellers sit among their towers of paper.',
  'The old man who received us offered coffee and would not hear of payment. You must understand, he said, that a volume once opened is never quite the same. Upon the highest shelf he kept manuscripts from Upper Egypt, wrapped in faded cloth. I asked whether he would part with one. He laughed, weighed it in his hands, and put it back with the quiet pride of a father. We went on past the mosque, where pigeons wheeled over the court.',
  'Evening found us on the hill below the citadel, looking down upon a forest of minarets. Far off, the pyramids stood like grey tents against the sky. Our guide gave a quick account of each quarter, pointing with his pipe, and promised that tomorrow we should visit the printing house by the river. I confess I slept very badly, for the dogs quarrelled until dawn and my notes lay unfinished beside the lamp, damp with ink, a few loose leaves drifting to the floor.',
];

export const JOURNAL_1 = [
  '٣ نوفمبر ١٩٩٥',
  'النهارده دفنّا اتنين. أو الأصح: ما دفنّاش حاجة، لإن الأرشيف بيقول إنهم ما كانوش موجودين أصلًا.',
  'الساعاتي كان بيقول إن مفيش قفل بيتفتح لوحده. دايمًا في إيد.',
  'حد فتح علينا الباب من جوه. وأنا مش هنام قبل ما أعرف صاحب الإيد.',
  'لو الصفحة دي وصلت لحد غيري: التليفونات ما بتكدبش. اسمعوها كلها.',
];
