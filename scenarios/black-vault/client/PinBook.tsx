import { useState } from 'react';
import type { BlackVaultView, BookPage } from '../shared.ts';
import { sound } from './sound.ts';
import workbench from '../assets/workbench.webp';

/** Words stay whole when wrapping, while each character keeps its offset so pinholes land exactly. */
function PageText({ page }: { page: BookPage }) {
  const holes = new Set(page.holes);
  let offset = 0;
  return (
    <p className="page-text">
      {page.text.split(' ').map((word, w) => {
        const start = offset;
        offset += word.length + 1;
        return (
          <span key={w}>
            <span className="page-word">
              {[...word].map((c, i) => (
                <span key={i} className={holes.has(start + i) ? 'ch ch-hole' : 'ch'}>
                  {c}
                </span>
              ))}
            </span>{' '}
          </span>
        );
      })}
    </p>
  );
}

export function PinBook({ book }: { book: NonNullable<BlackVaultView['book']> }) {
  const [index, setIndex] = useState(0);
  const [lit, setLit] = useState(false);
  const page = book.pages[index]!;

  const turn = (next: number) => {
    sound.tick();
    setIndex(next);
  };

  return (
    <div className="station station-book">
      <img className="station-bg station-bg-dim" src={workbench} alt="" />
      <div className="book-layout">
        <article className={lit ? 'leaf leaf-lit' : 'leaf'} dir="ltr" lang="en">
          <h3 className="leaf-title">{book.title}</h3>
          <PageText page={page} />
          <p className="leaf-number">{index + 41}</p>
        </article>
        <div className="book-controls">
          <button type="button" className="btn btn-ghost" disabled={index === 0} onClick={() => turn(index - 1)}>
            الصفحة اللي فاتت
          </button>
          <button type="button" className="btn btn-primary" aria-pressed={lit} onClick={() => setLit((v) => !v)}>
            {lit ? 'ابعدوها عن اللمبة' : 'قرّبوها من اللمبة'}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={index === book.pages.length - 1}
            onClick={() => turn(index + 1)}
          >
            الصفحة اللي بعدها
          </button>
        </div>
      </div>
    </div>
  );
}
