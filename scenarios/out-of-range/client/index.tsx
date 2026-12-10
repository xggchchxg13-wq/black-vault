import { useEffect, useRef, useState } from 'react';
import type { ScenarioClientProps } from '@bv/engine';
import { arDigits } from '@bv/engine';
import type { RangeView } from '../shared.ts';
import { Bell, Dispatch, Ransom, SkyPhoto, Sms, Towers, type Send } from './chapters.tsx';
import { loadFonts } from './fonts.ts';
import { sound } from './sound.ts';
import cover from '../assets/cover.jpg';
import './game.css';

const CHAPTERS = [
  { title: 'صورة الفدية', brief: 'حساب مجهول بعت لمنى صورة نور وطلب فدية. قبل أي حاجة: الصورة دي اتاخدت إمتى؟' },
  { title: 'آخر إشارة', brief: 'شركة المحمول بعتت آخر اتصال لتليفون نور بتلات أبراج. حدّدوا المربع.' },
  { title: 'جرس الدير', brief: 'في نفس الثواني دي نور بعتت رسالة صوتية لمامتها. وراها صوت جرس.' },
  { title: 'رسالة سالم', brief: 'الساعة ٩:٤٢ بالليل، جهاز سالم بالقمر الصناعي بعت رسالة واحدة لعيد. فيها رقمين ضايعين.' },
  { title: 'صورة السما', brief: 'الساعة ١٠:١٠ تليفون نور لقط شبكة ثانيتين ونزّل صورة واحدة. الكهف فاتح على أنهي ناحية؟' },
  { title: 'البلاغ للطيارة', brief: 'النور طلع. الطيارة في الجو ومستنية نقطة نزول. الوقود مايكفيش غير تلات طلعات.' },
];
const MAX_MISDISPATCH = 3;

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

export default function OutOfRangeGame({ view: raw, send: rawSend }: ScenarioClientProps) {
  const view = raw as RangeView;
  const send = rawSend as Send;
  const [entered, enter] = useSeen('or.entered');
  const [shown, setShown] = useState<number | null>(null);
  const [muted, setMuted] = useState(sound.muted);
  const lastStep = useRef(view.step);

  useEffect(loadFonts, []);
  useEffect(() => () => sound.stop(), []);
  useEffect(() => {
    if (entered) void sound.ambience('wind');
  }, [entered]);
  useEffect(() => {
    if (view.step > lastStep.current && view.reveals.length) {
      setShown(view.reveals.length - 1);
      void sound.play(view.ending === 'rescued' ? 'rotor' : 'ping', 0.8);
    }
    lastStep.current = view.step;
  }, [view.step, view.reveals.length, view.ending]);

  if (!entered && view.step === 0 && !view.ending) {
    return (
      <Intro
        onEnter={() => {
          sound.unlock();
          void sound.play('ping', 0.7);
          enter();
        }}
      />
    );
  }
  if (view.ending) return <Ending view={view} />;

  const ch = CHAPTERS[view.step]!;
  const ev = view.evidence;
  return (
    <div className="or">
      <header className="or-head">
        <div>
          <p className="or-kicker">
            {arDigits(view.step + 1)} / {arDigits(CHAPTERS.length)} · غرفة عمليات سانت كاترين
          </p>
          <h2 className="or-title">{ch.title}</h2>
          <p className="or-brief">{ch.brief}</p>
        </div>
        <button
          type="button"
          className="or-btn or-mute"
          aria-pressed={muted}
          onClick={() => {
            sound.unlock();
            setMuted(sound.toggle());
          }}
        >
          {muted ? 'الصوت مقفول' : 'الصوت شغّال'}
        </button>
      </header>

      <div className="or-desk">
        <main className="or-work" key={view.step}>
          {ev.ransom && <Ransom ev={ev.ransom} send={send} wrong={view.wrong} />}
          {ev.towers && <Towers ev={ev.towers} send={send} wrong={view.wrong} />}
          {ev.bell && <Bell ev={ev.bell} send={send} wrong={view.wrong} />}
          {ev.sms && <Sms ev={ev.sms} send={send} wrong={view.wrong} />}
          {ev.sky && <SkyPhoto ev={ev.sky} send={send} wrong={view.wrong} />}
          {ev.landing && <Dispatch ev={ev.landing} send={send} wrong={view.wrong} misdispatch={view.misdispatch} max={MAX_MISDISPATCH} />}
        </main>
        <aside className="or-log" aria-label="اللي اتأكد">
          <h3>اللي اتأكد</h3>
          {view.reveals.length === 0 && <p className="or-small">لسه مفيش. كل خطوة بتقفلوها بتتسجّل هنا.</p>}
          <ol>
            {view.reveals.map((r, i) => (
              <li key={r.title}>
                <button type="button" onClick={() => setShown(i)}>
                  <span className="or-num">{arDigits(i + 1)}</span>
                  {r.title}
                </button>
              </li>
            ))}
          </ol>
        </aside>
      </div>

      {shown != null && view.reveals[shown] && (
        <div className="or-reveal" role="dialog" aria-modal="true" aria-labelledby="or-reveal-h">
          <div className="or-reveal-card">
            <p className="or-kicker">اتأكد</p>
            <h2 id="or-reveal-h">{view.reveals[shown]!.title}</h2>
            <p>{view.reveals[shown]!.text}</p>
            <button type="button" className="or-btn or-btn-go" autoFocus onClick={() => setShown(null)}>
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
    'سانت كاترين، جنوب سينا. ١٠ ديسمبر ٢٠٢٦، الساعة ٥ ونص الفجر.',
    'نور كمال، طالبة جيولوجيا عندها ٢٣ سنة، طلعت امبارح الصبح تجمع عيّنات مع الدليل سالم أبو عيد. مارجعوش.',
    'الحرارة بالليل كانت ٤ تحت الصفر.',
    'الساعة ٩ ونص بالليل، حساب مجهول بعت لمامتها صورتها وطلب فدية.',
    'الطيارة جاهزة أول ما النور يطلع. إنتو غرفة العمليات. فين هما؟',
  ];
  const [n, setN] = useState(1);
  useEffect(() => {
    if (n >= lines.length) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const id = setTimeout(() => setN((x) => x + 1), reduce ? 0 : 2200);
    return () => clearTimeout(id);
  }, [n, lines.length]);
  return (
    <section className="or-intro" aria-label="البداية">
      <img className="or-intro-art" src={cover} alt="" />
      <div className="or-intro-text">
        <p className="or-kicker">غرفة عمليات سانت كاترين</p>
        {lines.slice(0, n).map((l) => (
          <p key={l} className="or-intro-line">
            {l}
          </p>
        ))}
        <div className="or-intro-actions">
          {n < lines.length && (
            <button type="button" className="or-btn" onClick={() => setN(lines.length)}>
              اعرض الكل
            </button>
          )}
          <button type="button" className="or-btn or-btn-go" onClick={onEnter}>
            افتحوا غرفة العمليات
          </button>
        </div>
      </div>
    </section>
  );
}

const EPILOGUE = [
  ['نور كمال', 'رجعت الجبل بعد شهرين مع عيد، وكمّلت العيّنات. رسالتها عن جرانيت وادي الحَصَى مكتوب في أولها اسم أبوها واسم سالم.'],
  ['سالم أبو عيد', 'رجله اتجبست في شرم. قال للدكتور إن ده تاني مرة في عمره حد يرفض يسيبه في الجبل، والمرة الأولى كان هو.'],
  ['منى', 'الحساب اتقفل بعد بلاغ مباحث الإنترنت. ماحوّلتش ولا جنيه.'],
  ['عيد', 'بقى يعلّم الأدلّة الصغيرين رقم المراجعة.'],
];

function Ending({ view }: { view: RangeView }) {
  const ok = view.ending === 'rescued';
  const last = view.reveals[view.reveals.length - 1];
  const head = ok ? 'لقيناهم' : view.ending === 'lost' ? 'الطيارة رجعت تموّن' : 'دورية تانية سبقتكم';
  const body = ok
    ? last?.text
    : view.ending === 'lost'
      ? 'تلات طلعات في أماكن غلط، والوقود خلص. البلاغ اتسحب من غرفتكم واتسلّم لدورية تانية. نور وسالم اتلقوا، بس مش بإيديكم.'
      : 'دورية تانية وصلت للكهف قبلكم. اللي اشتغلتوه في الملف، والطيارة نزلت بإشارة غيركم.';
  return (
    <section className="or or-ending" aria-labelledby="or-end-h">
      <img className="or-intro-art" src={cover} alt="" />
      <div className="or-ending-card">
        <p className="or-kicker">{ok ? 'وادي الحَصَى · ٦:٤٠ الصبح' : 'غرفة العمليات'}</p>
        <h2 id="or-end-h" className="or-title">
          {head}
        </h2>
        <p>{body}</p>
        {ok && (
          <ul className="or-epilogue">
            {EPILOGUE.map(([who, what]) => (
              <li key={who}>
                <strong>{who}</strong>
                <span>{what}</span>
              </li>
            ))}
          </ul>
        )}
        <details className="or-file-end">
          <summary>
            اللي اتأكد ({arDigits(view.reveals.length)} من {arDigits(CHAPTERS.length)})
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
