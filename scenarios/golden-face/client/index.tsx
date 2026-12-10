import { useEffect, useRef, useState } from 'react';
import type { ScenarioClientProps } from '@bv/engine';
import { arDigits } from '@bv/engine';
import type { GoldenAction, GoldenView } from '../shared.ts';
import { Crates, LastPlate, LightTable, Receipt, Report, Telegram, Tracks, type Send } from './chapters.tsx';
import { loadFonts } from './fonts.ts';
import { sound } from './sound.ts';
import cover from '../assets/cover.jpg';
import './game.css';

const CHAPTERS = [
  { title: 'البرقية', brief: 'آخر حاجة عملها حسن لبيب قبل ما يقع: برقية بشفرة المصلحة. فكّوها.' },
  { title: 'ترابيزة النور', brief: 'البرقية قالت قارنوا باللوح. حطّوه على ترابيزة النور جنب القناع اللي في الصندوق.' },
  { title: 'الميزان', brief: 'لو القناع اللي في الصندوق نسخة، الأصلي في أنهي صندوق؟ الريّس وزن كل الصناديق الصبح.' },
  { title: 'آثار على الحافة', brief: 'إيفلين رسمت الآثار اللي على رمل فتحة البير قبل ما العمّال يدوسوها. مين كان هناك؟' },
  { title: 'الإيصال', brief: 'في جيب الريّس إيصال دهب متأرّخ بالقبطي. اليوم ده يونس راح فين، ولمين؟' },
  { title: 'اللوح الأخير', brief: 'في شاسيه مارسيل لوح ماتحمّضش. حمّضناه. الظل بيقول الساعة كام؟' },
  { title: 'البرقية لقنا', brief: 'المركب بيوصل قنا الساعة ٣. برقية واحدة، صندوق واحد يتفتح. اكتبوا التقرير.' },
];

const TIMES = ['14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45', '16:00', '16:15', '16:30'];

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

export default function GoldenFaceGame({ view: raw, send: rawSend }: ScenarioClientProps) {
  const view = raw as GoldenView;
  const send = rawSend as Send;
  const [entered, enter] = useSeen('gf.entered');
  const [shown, setShown] = useState<number | null>(null);
  const [muted, setMuted] = useState(sound.muted);
  const lastStep = useRef(view.step);

  useEffect(loadFonts, []);
  useEffect(() => () => sound.stop(), []);
  useEffect(() => {
    if (entered) void sound.ambience('wind');
  }, [entered]);

  // A chapter just closed: show its reveal as a stamped card.
  useEffect(() => {
    if (view.step > lastStep.current && view.reveals.length) {
      setShown(view.reveals.length - 1);
      void sound.play(view.ending === 'solved' ? 'horn' : 'stamp', 0.8);
    }
    lastStep.current = view.step;
  }, [view.step, view.reveals.length, view.ending]);

  // Time ran out: the steamer sails without anyone stopping it.
  useEffect(() => {
    if (view.ending === 'late') void sound.play('horn', 0.8);
  }, [view.ending]);

  if (!entered && view.step === 0 && !view.ending) {
    return (
      <Intro
        onEnter={() => {
          sound.unlock();
          void sound.play('shutter', 0.7);
          enter();
        }}
      />
    );
  }

  if (view.ending) return <Ending view={view} />;

  const ch = CHAPTERS[view.step]!;
  const ev = view.evidence;
  return (
    <div className="gf">
      <header className="gf-head">
        <div>
          <p className="gf-kicker">
            الفصل {arDigits(view.step + 1)} من {arDigits(CHAPTERS.length)}
          </p>
          <h2 className="gf-title">{ch.title}</h2>
          <p className="gf-brief">{ch.brief}</p>
        </div>
        <button
          type="button"
          className="gf-btn gf-mute"
          aria-pressed={muted}
          onClick={() => {
            sound.unlock();
            setMuted(sound.toggle());
          }}
        >
          {muted ? 'الصوت مقفول' : 'الصوت شغّال'}
        </button>
      </header>

      <div className="gf-desk">
        <main className="gf-work" key={view.step}>
          {ev.telegram && <Telegram ev={ev.telegram} send={send} wrong={view.wrong} />}
          {ev.lightTable && <LightTable ev={ev.lightTable} send={send} wrong={view.wrong} />}
          {ev.crates && <Crates ev={ev.crates} send={send} wrong={view.wrong} />}
          {ev.tracks && <Tracks ev={ev.tracks} send={send} wrong={view.wrong} />}
          {ev.receipt && <Receipt ev={ev.receipt} send={send} wrong={view.wrong} />}
          {ev.shadow && <LastPlate ev={ev.shadow} send={send} wrong={view.wrong} />}
          {ev.report && <Report ev={ev.report} send={send} wrong={view.wrong} times={TIMES} />}
        </main>
        <CaseFile view={view} onOpen={setShown} />
      </div>

      {shown != null && view.reveals[shown] && (
        <div className="gf-reveal" role="dialog" aria-modal="true" aria-labelledby="gf-reveal-h">
          <div className="gf-reveal-card">
            <p className="gf-stamp" aria-hidden="true">
              ثابت
            </p>
            <h2 id="gf-reveal-h">{view.reveals[shown]!.title}</h2>
            <p>{view.reveals[shown]!.text}</p>
            <button type="button" className="gf-btn gf-btn-primary" autoFocus onClick={() => setShown(null)}>
              كمّلوا
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CaseFile({ view, onOpen }: { view: GoldenView; onOpen: (i: number) => void }) {
  return (
    <aside className="gf-file" aria-label="ملف القضية">
      <h3>ملف القضية</h3>
      {view.reveals.length === 0 && <p className="gf-small">لسه مفيش حاجة ثابتة. كل فصل بتقفلوه بيتحط هنا.</p>}
      <ol>
        {view.reveals.map((r, i) => (
          <li key={r.title}>
            <button type="button" onClick={() => onOpen(i)}>
              <span className="gf-num">{arDigits(i + 1)}</span>
              {r.title}
            </button>
          </li>
        ))}
      </ol>
    </aside>
  );
}

function Intro({ onEnter }: { onEnter: () => void }) {
  const lines = [
    'الأقصر، البر الغربي. ١٣ يناير ١٩٢٤.',
    'بعثة إنجليزية لقت مقبرة سليمة لسيدة اسمها «نفر-مرت»، وجواها قناع دهب.',
    'القانون الجديد بيقول اللي يطلع من أرض مصر يفضل في مصر. والممول في لندن مش موافق.',
    'الساعة ٤ العصر، مفتش الآثار حسن لبيب اتلقى في قاع بير المقبرة. عايش، ومش بيتكلم.',
    'الصناديق اتشمّعت بالليل. المركب «دلتا» بيقوم بيها الضهر.',
  ];
  const [n, setN] = useState(1);
  useEffect(() => {
    if (n >= lines.length) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const id = setTimeout(() => setN((x) => x + 1), reduce ? 0 : 2200);
    return () => clearTimeout(id);
  }, [n, lines.length]);
  return (
    <section className="gf-intro" aria-label="البداية">
      <img className="gf-intro-art" src={cover} alt="" />
      <div className="gf-intro-text">
        <p className="gf-kicker">مصلحة الآثار · مكتب قنا</p>
        {lines.slice(0, n).map((l) => (
          <p key={l} className="gf-intro-line">
            {l}
          </p>
        ))}
        <div className="gf-intro-actions">
          {n < lines.length && (
            <button type="button" className="gf-btn" onClick={() => setN(lines.length)}>
              اعرض الكل
            </button>
          )}
          <button type="button" className="gf-btn gf-btn-primary" onClick={onEnter}>
            ادخلوا بيت البعثة
          </button>
        </div>
      </div>
    </section>
  );
}

const EPILOGUE = [
  ['حسن لبيب', 'خرج من المستشفى على عكاز بعد شهر، ورجع البر الغربي. اسمه مكتوب على كشف تسليم القناع للمتحف.'],
  ['إيفلين هارتلي', 'رسوماتها للقناع اتطبعت في تقرير المصلحة، تحت اسمها. ماسافرتش مع خالها.'],
  ['الريّس عبد الصمد', 'شهد في المحكمة. قال إنه خبّى الإيصال علشان «الضنا غالي»، والقاضي ماسألوش تاني.'],
  ['يونس', 'بقى بيشتغل مع إيفلين في الرسم. بيمسك القلم كويس.'],
  ['إدموند هارتلي', 'رجع لندن من غير القناع ومن غير البعثة الجاية.'],
  ['مارسيل دونوا', 'اتحكم عليه في قنا. ألواحه كلها اتسلّمت للمصلحة، ومنها اللوح رقم ٧.'],
];

function Ending({ view }: { view: GoldenView }) {
  const solved = view.ending === 'solved';
  const last = view.reveals[view.reveals.length - 1];
  return (
    <section className="gf gf-ending" aria-labelledby="gf-end-h">
      <img className="gf-intro-art" src={cover} alt="" />
      <div className="gf-ending-card">
        <p className="gf-kicker">{solved ? 'رصيف قنا، الساعة ٣:٢٠' : 'مكتب قنا'}</p>
        <h2 id="gf-end-h" className="gf-title">
          {solved ? 'الوش رجع لصاحبته' : 'برقية فرقة تانية وصلت قبلكم'}
        </h2>
        {solved && last ? (
          <>
            <p className="gf-doc">{last.text}</p>
            <ul className="gf-epilogue">
              {EPILOGUE.map(([who, what]) => (
                <li key={who}>
                  <strong>{who}</strong>
                  <span>{what}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="gf-doc">المأمور فتح الصندوق الصح ببرقية بعثة تانية. شغلكم في الملف، بس التوقيع اللي على التقرير مش توقيعكم.</p>
        )}
        <details className="gf-file-end">
          <summary>ملف القضية ({arDigits(view.reveals.length)} من {arDigits(CHAPTERS.length)})</summary>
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

export type { GoldenAction };
