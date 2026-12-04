import type { BlackVaultView, BookColor } from '../shared.ts';
import shelfArt from '../assets/shelf.webp';

const COLOR_NAME: Record<BookColor, string> = {
  green: 'أخضر',
  black: 'أسود',
  brown: 'بني',
  white: 'أبيض',
  olive: 'زيتوني',
  red: 'أحمر',
};

export function Shelf(props: { data: NonNullable<BlackVaultView['shelf']>; onPick: (bookId: string) => void }) {
  const { data, onPick } = props;
  return (
    <div className="station station-shelf">
      <img className="station-bg" src={shelfArt} alt="" />
      {data.shelves.map((books, s) => (
        <ul key={s} className={`shelf-row shelf-row-${s + 1}`} dir="ltr" aria-label={`الرف ${s + 1} من فوق`}>
          {books.map((b, i) => (
            <li key={b.id} style={{ flexGrow: b.width, height: `${b.height}%` }}>
              <button
                type="button"
                className={`spine spine-${b.color}${data.foundId === b.id ? ' spine-found' : ''}`}
                aria-label={`كتاب ${COLOR_NAME[b.color]}، الرف ${s + 1}، مكانه ${i + 1}`}
                onClick={() => onPick(b.id)}
              />
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
