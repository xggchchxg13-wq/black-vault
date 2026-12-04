// Types shared by the server and client halves of BLACK VAULT. Types only: no data, no answers.

export type Step = 'cipher' | 'collate' | 'shelf' | 'drawer' | 'done';

export type BookColor = 'green' | 'black' | 'brown' | 'white' | 'olive' | 'red';

export interface Strip {
  id: string;
  /** Column (0..7) of the collation mark on this section's spine fold. */
  mark: number;
  glyph: string;
}

export interface ShelfBook {
  id: string;
  color: BookColor;
  /** Visual variation only. */
  height: number;
  width: number;
}

export interface BookPage {
  text: string;
  /** Character offsets in `text` that have a pinhole under them. */
  holes: number[];
}

export interface BlackVaultView {
  step: Step;
  cipher: { card: string; scratch: { outer: string; inner: string }; solved: boolean };
  collate: { strips: Strip[]; solved: boolean } | null;
  shelf: { shelves: ShelfBook[][]; foundId: string | null } | null;
  book: { title: string; pages: BookPage[] } | null;
  drawer: { journal: string[] } | null;
}

export type BlackVaultAction =
  | { type: 'cipher'; word: string }
  | { type: 'collate'; order: string[] }
  | { type: 'pickBook'; bookId: string }
  | { type: 'unlock'; word: string };
