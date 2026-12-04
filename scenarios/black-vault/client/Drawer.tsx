import { useState } from 'react';
import { sound } from './sound.ts';
import shop from '../assets/shop.webp';
import drawerArt from '../assets/drawer.webp';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function DrawerLock({ onSubmit }: { onSubmit: (word: string) => void }) {
  const [wheels, setWheels] = useState([0, 0, 0, 0, 0]);

  const spin = (w: number, by: number) => {
    sound.tick();
    setWheels((all) => all.map((v, i) => (i === w ? (v + by + 26) % 26 : v)));
  };

  return (
    <div className="station station-drawer">
      <img className="station-bg station-bg-dim" src={shop} alt="" />
      <div className="lock-layout">
        <p className="station-note">درج تحت الترابيزة، عليه قفل بخمس عجلات حروف.</p>
        <div className="lock" dir="ltr">
          {wheels.map((v, w) => (
            <div key={w} className="lock-wheel">
              <button type="button" className="lock-btn" aria-label={`العجلة ${w + 1}: الحرف اللي قبله`} onClick={() => spin(w, -1)}>
                ▲
              </button>
              <output
                className="lock-letter"
                tabIndex={0}
                aria-label={`العجلة ${w + 1}`}
                onKeyDown={(e) => {
                  const i = ALPHABET.indexOf(e.key.toUpperCase());
                  if (e.key.length === 1 && i >= 0) spin(w, i - v);
                  if (e.key === 'ArrowUp') spin(w, -1);
                  if (e.key === 'ArrowDown') spin(w, 1);
                }}
              >
                {ALPHABET[v]}
              </output>
              <button type="button" className="lock-btn" aria-label={`العجلة ${w + 1}: الحرف اللي بعده`} onClick={() => spin(w, 1)}>
                ▼
              </button>
            </div>
          ))}
        </div>
        <button type="button" className="btn btn-primary" onClick={() => onSubmit(wheels.map((v) => ALPHABET[v]).join(''))}>
          شدّوا الدرج
        </button>
      </div>
    </div>
  );
}

export function OpenDrawer({ journal, onTake }: { journal: string[]; onTake: () => void }) {
  const [title, ...lines] = journal;
  return (
    <div className="drawer-open">
      <img src={drawerArt} alt="الدرج مفتوح: أربع موبايلات قديمة وصفحة مذكرات" />
      <article className="journal">
        <h3>{title}</h3>
        {lines.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </article>
      <div className="chapter-end">
        <p>خلصتوا الفصل الأول.</p>
        <button type="button" className="btn btn-primary" onClick={onTake}>
          خدوا الموبايلات الأربعة
        </button>
      </div>
    </div>
  );
}
