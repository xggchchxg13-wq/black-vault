import { useEffect, useState } from 'react';
import type { ScenarioClientProps } from '@bv/engine';
import type { BlackVaultAction, BlackVaultView } from '../shared.ts';
import { Basement } from './Basement.tsx';
import { CipherBench } from './CipherBench.tsx';
import { Collation } from './Collation.tsx';
import { DrawerLock, OpenDrawer } from './Drawer.tsx';
import { Finale } from './Finale.tsx';
import { Phones } from './Phones.tsx';
import { PinBook } from './PinBook.tsx';
import { Shelf } from './Shelf.tsx';
import { sound } from './sound.ts';
import { Tapes } from './Tapes.tsx';
import { Terminal } from './Terminal.tsx';
import arcade from '../assets/arcade.webp';
import shop from '../assets/shop.webp';
import './game.css';
import './chapter2.css';
import './chapter3.css';
import './late.css';

// The Handler's recorded briefing. Optional: the intro shows its text alone until the file exists.
const briefingAudio = Object.values(
  import.meta.glob<string>('../assets/handler-briefing.mp3', { eager: true, query: '?url', import: 'default' }),
)[0];

type Station = 'bench' | 'press' | 'shelf' | 'book' | 'drawer' | 'radio' | 'calendar';

/** Tap targets over the shop illustration, in % of the image. */
const HOTSPOTS: { id: Station; label: string; x: number; y: number }[] = [
  { id: 'shelf', label: 'رف الكتب', x: 13, y: 18 },
  { id: 'press', label: 'المكبس', x: 29, y: 52 },
  { id: 'bench', label: 'الترابيزة', x: 54, y: 76 },
  { id: 'book', label: 'الكتاب المتخرّم', x: 63, y: 62 },
  { id: 'drawer', label: 'تحت الترابيزة', x: 66, y: 91 },
  { id: 'radio', label: 'الراديو', x: 60, y: 43 },
  { id: 'calendar', label: 'النتيجة', x: 63, y: 20 },
];

const FLAVOR: Partial<Record<Station, string>> = {
  radio: 'الراديو مظبوط على محطة مش شغّالة غير وشّ.',
  calendar: 'النتيجة واقفة على نوفمبر 1995. محدش قلب ورقة من ساعتها.',
};

const LOCKED: Partial<Record<Station, string>> = {
  press: 'ورق مفكك تحت المكبس. لسه مش واضح تعملوا بيه إيه.',
  shelf: 'مئات الكتب. من غير ما تعرفوا بتدوّروا على إيه، هتقعدوا للصبح.',
  drawer: 'مفيش حاجة تحت الترابيزة باينة دلوقتي.',
};

/** A once-per-tab "we've been past this screen" flag. */
function useSeen(key: string): [boolean, () => void] {
  const [seen, set] = useState(() => {
    try {
      return sessionStorage.getItem(key) === '1';
    } catch {
      return false;
    }
  });
  return [
    seen,
    () => {
      try {
        sessionStorage.setItem(key, '1');
      } catch {
        /* the screen just shows again after a refresh */
      }
      set(true);
    },
  ];
}

export default function BlackVaultGame({ view: raw, send }: ScenarioClientProps) {
  const view = raw as BlackVaultView;
  const [station, setStation] = useState<Station | null>(null);
  const [note, setNote] = useState<{ id: number; text: string; ok: boolean } | null>(null);
  const [entered, enter] = useSeen('bv.ch1.entered');
  const [tookPhones, takePhones] = useSeen('bv.ch2.started');
  const [foundTapes, findTapes] = useSeen('bv.ch3.started');
  const [wentDown, goDown] = useSeen('bv.ch4.started');

  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(null), 4500);
    return () => clearTimeout(id);
  }, [note]);

  const say = (text: string, ok: boolean) => setNote({ id: Date.now(), text, ok });

  async function act(action: BlackVaultAction, then?: Station) {
    const outcome = await send(action);
    if (!outcome) return;
    if (outcome.correct) sound.unlock();
    else sound.wrong();
    if (outcome.note) say(outcome.note, outcome.correct);
    if (outcome.correct && then) setStation(then);
  }

  function open(id: Station) {
    sound.tick();
    const flavor = FLAVOR[id];
    if (flavor) return say(flavor, true);
    const locked = (id === 'press' && !view.collate) || (id === 'shelf' && !view.shelf) || (id === 'drawer' && view.step !== 'drawer');
    if (locked) return say(LOCKED[id]!, false);
    setStation(id);
  }

  if (view.drawer) {
    return (
      <div className="bv-game">
        {view.step === 'tags' && !tookPhones ? (
          <OpenDrawer journal={view.drawer.journal} onTake={takePhones} />
        ) : view.board ? (
          <Finale view={view} act={act} />
        ) : view.login ? (
          <Terminal view={view} act={act} />
        ) : view.basement && (view.step !== 'pages' || wentDown) ? (
          <Basement view={view} act={act} />
        ) : view.cassette && (view.step !== 'cassette' || foundTapes) ? (
          <Tapes view={view} act={act} onNext={goDown} />
        ) : (
          <Phones view={view} act={act} onNext={findTapes} />
        )}
        {note && (
          <p key={note.id} className={note.ok ? 'toast toast-fixed' : 'toast toast-fixed toast-wrong'} role="status">
            {note.text}
          </p>
        )}
      </div>
    );
  }

  if (!entered && view.step === 'cipher') {
    return (
      <div className="bv-game">
        <div className="bv-stage bv-intro">
          <img className="station-bg" src={arcade} alt="ممر في وسط البلد بالليل، ومحل واحد بابه نص مفتوح" />
          <div className="intro-text">
            <p className="intro-time">القاهرة، 2:00 بالليل</p>
            <p>"صحّيتكم من النوم عارف. مفيش وقت للاعتذار. الورّاق، واحد من رجالتنا، طلع خاين. اختفى، وساب وراه جهاز هيبعت أسماء كل عميل عندنا الساعة ستة الصبح. محله قدامكم، وكسرنا لكم القفل. الراجل ده بيحب الألغاز، فما تصدّقوش أي حاجة من أول نظرة. وأي حاجة تلاقوها، تبلّغوني أنا. أنا وبس."</p>
            {briefingAudio && <audio className="intro-audio" controls autoPlay src={briefingAudio} aria-label="رسالة الناظر الصوتية" />}
            <button type="button" className="btn btn-primary" onClick={enter}>
              ادخلوا المحل
            </button>
          </div>
        </div>
      </div>
    );
  }

  const available = HOTSPOTS.filter((h) => h.id !== 'book' || view.book);

  return (
    <div className="bv-game">
      <div className="bv-stage">
        {station === null && (
          <div className="station">
            <img className="station-bg" src={shop} alt="محل تجليد كتب قديم: رفوف، مكبس، وترابيزة شغل تحت لمبة" />
            {available.map((h) => (
              <button key={h.id} type="button" className="hotspot" style={{ left: `${h.x}%`, top: `${h.y}%` }} onClick={() => open(h.id)}>
                {h.label}
              </button>
            ))}
          </div>
        )}
        {station === 'bench' && <CipherBench cipher={view.cipher} onSubmit={(word) => act({ type: 'cipher', word })} />}
        {station === 'press' && view.collate && <Collation data={view.collate} onSubmit={(order) => act({ type: 'collate', order })} />}
        {station === 'shelf' && view.shelf && (
          <Shelf data={view.shelf} onPick={(bookId) => act({ type: 'pickBook', bookId }, 'book')} />
        )}
        {station === 'book' && view.book && <PinBook book={view.book} />}
        {station === 'drawer' && <DrawerLock onSubmit={(word) => act({ type: 'unlock', word })} />}

        {station !== null && (
          <button type="button" className="btn btn-ghost btn-sm back" onClick={() => setStation(null)}>
            ارجعوا للمحل
          </button>
        )}
        {note && (
          <p key={note.id} className={note.ok ? 'toast' : 'toast toast-wrong'} role="status">
            {note.text}
          </p>
        )}
      </div>
    </div>
  );
}
