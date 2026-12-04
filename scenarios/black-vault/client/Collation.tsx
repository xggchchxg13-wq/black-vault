import { useState } from 'react';
import type { BlackVaultView } from '../shared.ts';
import { sound } from './sound.ts';
import shop from '../assets/shop.webp';

/** The unbound book on the press: tap two sections to swap them, then press the stack. */
export function Collation(props: { data: NonNullable<BlackVaultView['collate']>; onSubmit: (order: string[]) => void }) {
  const { data, onSubmit } = props;
  const [order, setOrder] = useState(() => data.strips.map((s) => s.id));
  const [held, setHeld] = useState<string | null>(null);

  const strips = data.solved ? data.strips : order.map((id) => data.strips.find((s) => s.id === id)!);

  function tap(id: string) {
    sound.tick();
    if (!held) return setHeld(id);
    if (held !== id) {
      setOrder((o) => o.map((x) => (x === held ? id : x === id ? held : x)));
    }
    setHeld(null);
  }

  return (
    <div className="station station-press">
      <img className="station-bg station-bg-dim" src={shop} alt="" />
      <div className="press-layout">
        <p className="station-note">
          {data.solved ? 'الكراريس اترتبت. اقروا الضهر من فوق لتحت.' : 'كتاب متفكك على المكبس. المسوا كرّاستين علشان تبدّلوا مكانهم.'}
        </p>
        <ol className={data.solved ? 'stack stack-solved' : 'stack'} dir="ltr">
          {strips.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                className={held === s.id ? 'section section-held' : 'section'}
                disabled={data.solved}
                aria-pressed={held === s.id}
                aria-label={`الكرّاسة رقم ${i + 1}، العلامة في الموضع ${s.mark + 1} من 8${data.solved ? `، الحرف ${s.glyph}` : ''}`}
                onClick={() => tap(s.id)}
              >
                <span className="section-mark" style={{ transform: `translateX(${s.mark * 100}%)` }} />
                {data.solved && <span className="section-glyph">{s.glyph}</span>}
              </button>
            </li>
          ))}
        </ol>
        {data.solved ? (
          <p className="spine-word" dir="ltr">
            {strips.map((s) => s.glyph).join('')}
          </p>
        ) : (
          <button type="button" className="btn btn-primary" onClick={() => onSubmit(order)}>
            اكبسوا الكتاب
          </button>
        )}
      </div>
    </div>
  );
}
