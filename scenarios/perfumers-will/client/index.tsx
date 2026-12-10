import { useEffect, useRef, useState } from 'react';
import type { ScenarioClientProps } from '@bv/engine';
import { arDigits } from '@bv/engine';
import type { WillView } from '../shared.ts';
import { Claims, Formula, Label, MusicBox, Note, Tickets, type Send } from './chapters.tsx';
import { loadFonts } from './fonts.ts';
import { sound } from './sound.ts';
import cover from '../assets/cover.jpg';
import './game.css';

const CHAPTERS = [
  { title: 'ورقة بحروف غريبة', brief: 'في جيب جاكتة الخواجة ورقة مطوية، مكتوبة بحروف يوناني. المعلّم محمود بيقول: «ده مش يوناني، أنا بفهم يوناني.»' },
  { title: 'تركيبة الشتا', brief: 'جوّا الإزازة مفتاح صغير، ودرج البنك مقفول بقفل نقط: لازم الفلاكون يتملي بالتركيبة اللي اتعملت ليلة وفاته.' },
  { title: 'تذاكر الترام', brief: 'علبة صفيح مليانة تذاكر ترام قديمة. ليه راجل غني يحتفظ بتذاكر ترام بمليم؟' },
  { title: 'صندوق الموسيقى', brief: 'صندوق موسيقى صغير، والغطا محفور عليه جملة واحدة.' },
  { title: 'الطلبات الأربعة', brief: 'أربع طلبات وراثة وصلت لمكتب الأستاذ فهمي، من غير أسامي. واحد بس صاحبه يعرف الخواجة بجد.' },
  { title: 'اللوحة', brief: 'الوصية بتطلب حاجة أخيرة: اسمه الحقيقي يتكتب بحروفه هو، والمحل يروح لصاحبه.' },
];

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
        /* shows again after a refresh */
      }
      set(true);
    },
  ];
}

export default function PerfumersWillGame({ view: raw, send: rawSend }: ScenarioClientProps) {
  const view = raw as WillView;
  const send = rawSend as Send;
  const [entered, enter] = useSeen('pw.entered');
  const [shown, setShown] = useState<number | null>(null);
  const [muted, setMuted] = useState(sound.muted);
  const lastStep = useRef(view.step);

  useEffect(loadFonts, []);
  useEffect(() => () => sound.stop(), []);
  useEffect(() => {
    if (entered) void sound.ambience('sea', 0.16);
  }, [entered]);
  useEffect(() => {
    if (view.step > lastStep.current && view.reveals.length) {
      setShown(view.reveals.length - 1);
      void sound.play(view.step === 3 ? 'page' : 'cork', 0.8);
    }
    lastStep.current = view.step;
  }, [view.step, view.reveals.length]);

  if (!entered && view.step === 0 && !view.ending) {
    return (
      <Intro
        onEnter={() => {
          sound.unlock();
          void sound.play('page', 0.7);
          enter();
        }}
      />
    );
  }
  if (view.ending) return <Ending view={view} />;

  const ch = CHAPTERS[view.step]!;
  const ev = view.evidence;
  return (
    <div className="pw">
      <header className="pw-head">
        <div>
          <p className="pw-kicker">
            {arDigits(view.step + 1)} / {arDigits(CHAPTERS.length)} · عطارة كالوجيروبولوس، شارع العطارين
          </p>
          <h2 className="pw-title">{ch.title}</h2>
          <p className="pw-brief">{ch.brief}</p>
        </div>
        <button
          type="button"
          className="pw-btn pw-mute"
          aria-pressed={muted}
          onClick={() => {
            sound.unlock();
            setMuted(sound.toggle());
          }}
        >
          {muted ? 'الصوت مقفول' : 'الصوت شغّال'}
        </button>
      </header>

      <div className="pw-desk">
        <main className="pw-work" key={view.step}>
          {ev.note && <Note ev={ev.note} send={send} wrong={view.wrong} />}
          {ev.formula && <Formula ev={ev.formula} send={send} wrong={view.wrong} />}
          {ev.tickets && <Tickets ev={ev.tickets} send={send} wrong={view.wrong} />}
          {ev.musicbox && <MusicBox ev={ev.musicbox} send={send} wrong={view.wrong} />}
          {ev.claims && <Claims ev={ev.claims} send={send} wrong={view.wrong} />}
          {ev.label && <Label ev={ev.label} send={send} wrong={view.wrong} />}
        </main>
        <aside className="pw-file" aria-label="ملف القضية">
          <h3>ملف الأستاذ فهمي</h3>
          {view.reveals.length === 0 && <p className="pw-small">لسه فاضي. كل حاجة تتأكد بتتسجّل هنا.</p>}
          <ol>
            {view.reveals.map((r, i) => (
              <li key={r.title}>
                <button type="button" onClick={() => setShown(i)}>
                  <span className="pw-num">{arDigits(i + 1)}</span>
                  {r.title}
                </button>
              </li>
            ))}
          </ol>
        </aside>
      </div>

      {shown != null && view.reveals[shown] && (
        <div className="pw-reveal" role="dialog" aria-modal="true" aria-labelledby="pw-reveal-h">
          <div className="pw-reveal-card">
            <p className="pw-kicker">اتأكد</p>
            <h2 id="pw-reveal-h">{view.reveals[shown]!.title}</h2>
            <p>{view.reveals[shown]!.text}</p>
            <button type="button" className="pw-btn pw-btn-go" autoFocus onClick={() => setShown(null)}>
              كمّلوا
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Intro({ onEnter }: { onEnter: () => void }) {
  const lines = [
    'إسكندرية، ٤ نوفمبر ١٩٥٦. الحرب على القنال من أسبوع، ونص الخواجات بيحجزوا مراكب.',
    'الخواجة يني كالوجيروبولوس، عطّار العطارين، مات امبارح في محلّه. عنده ٤٨ سنة، ومالوش ولاد.',
    'قال للأستاذ فهمي من شهر إن الوصية سطر واحد: «المحل وتركيبة نسمة البحر للّي يعرف اسمي». بس الورقة نفسها مستخبية في المحل.',
    'قريبه ستافروس وصل من أثينا، ومعاه ورق، وعنده مركب يوم الخميس.',
    'إنتو كتبة الأستاذ فهمي رزق. المحل قدامكم، والأسامي كتير.',
  ];
  const [n, setN] = useState(1);
  useEffect(() => {
    if (n >= lines.length) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const id = setTimeout(() => setN((x) => x + 1), reduce ? 0 : 2300);
    return () => clearTimeout(id);
  }, [n, lines.length]);
  return (
    <section className="pw-intro" aria-label="البداية">
      <img className="pw-intro-art" src={cover} alt="" />
      <div className="pw-intro-text">
        <p className="pw-kicker">شارع العطارين، إسكندرية</p>
        {lines.slice(0, n).map((l) => (
          <p key={l} className="pw-intro-line">
            {l}
          </p>
        ))}
        <div className="pw-intro-actions">
          {n < lines.length && (
            <button type="button" className="pw-btn" onClick={() => setN(lines.length)}>
              اعرض الكل
            </button>
          )}
          <button type="button" className="pw-btn pw-btn-go" onClick={onEnter}>
            افتحوا المحل
          </button>
        </div>
      </div>
    </section>
  );
}

const EPILOGUE = [
  ['مريم عبد الله', 'فتحت المحل تاني يوم، وكتبت على الإزاز اسمين: «كالوجيروبولوس» و«يحيى». وكل سنة، في نفس اليوم، بتركب الترام لنفس المحطة.'],
  ['المعلّم محمود', 'فضل ورا البنك. مريم قالت له: «إنت اللي بتعرف الصندل، وأنا اللي بعرف الحكاية. المحل محتاج الاتنين.»'],
  ['فوتيني', 'رفضت ترجع أثينا. قالت إنها مش هتسيب الواد اللي كان بيعيط بالعربي.'],
  ['ستافروس', 'بعد سنين بعت من أثينا جواب صغير لمريم، سطر واحد: «أنا كمان ماكنتش أعرف.»'],
];

function Ending({ view }: { view: WillView }) {
  const ok = view.ending === 'heir';
  const last = view.reveals[view.reveals.length - 1];
  return (
    <section className="pw pw-ending" aria-labelledby="pw-end-h">
      <img className="pw-intro-art" src={cover} alt="" />
      <div className="pw-ending-card">
        <p className="pw-kicker">{ok ? 'المقابر اليونانية بالشاطبي · ٩ نوفمبر ١٩٥٦' : 'مكتب الأستاذ فهمي'}</p>
        <h2 id="pw-end-h" className="pw-title">
          {ok ? 'اسمه كان يحيى' : 'مكتب تاني سبقكم'}
        </h2>
        <p>
          {ok
            ? `${last?.text ?? ''} على قبره إزازة نسمة البحر، وعليها لوحة بحروفه: يحيى.`
            : 'كتبة مكتب تاني قدّموا المذكرة قبلكم، والوصية اتقرت من غيركم. اللي لقيتوه متسجّل في الملف.'}
        </p>
        {ok && (
          <ul className="pw-epilogue">
            {EPILOGUE.map(([who, what]) => (
              <li key={who}>
                <strong>{who}</strong>
                <span>{what}</span>
              </li>
            ))}
          </ul>
        )}
        <details className="pw-file-end">
          <summary>
            ملف القضية ({arDigits(view.reveals.length)} من {arDigits(CHAPTERS.length)})
          </summary>
          <ol>
            {view.reveals.map((r) => (
              <li key={r.title}>
                <strong>{r.title}</strong>
                <p>{r.text}</p>
              </li>
            ))}
          </ol>
        </details>
      </div>
    </section>
  );
}
