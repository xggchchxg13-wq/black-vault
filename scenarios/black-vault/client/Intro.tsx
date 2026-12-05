/** The Handler's opening briefing, told in three short parts. */
import { useState } from 'react';
import arcade from '../assets/arcade.webp';

// The recording is optional: without it the briefing shows its text alone.
const voice = Object.values(
  import.meta.glob<string>('../assets/handler-briefing.mp3', { eager: true, query: '?url', import: 'default' }),
)[0];

// The words of handler-briefing.mp3, one recording that keeps playing while the team turns the pages.
const PARTS = [
  '"صحّيتكم من النوم عارف... مفيش وقت للاعتذار! جاهزين؟ قبل ما تدخلوا، لازم تفهموا إنتوا داخلين على إيه. إحنا الأرشيف. من برّه مخزن ورق حكومي قديم، ومن جوّه جهاز ما حدش يعرف إنه موجود. شغلتنا نزرع رجالة جوّه عصابات التهريب. وأكبرها بتاعة واحد اسمه منصور... بيهرّب آثار وسلاح من المينا."',
  '"سنة ٩٣ بعتنا أربع عملا يتزرعوا وسط رجالة منصور: الورّاق، بيرمّم كتب قديمة. والساعاتي، بتاع الأقفال والتوقيت. والكيميائي، بيزوّر أي ورقة. والصامت، حارسهم. وأنا كنت المسؤول عنهم. سنة ٩٥ العملية الكبيرة اتحرقت، والساعاتي والصامت اتقتلوا في ليلة واحدة. حد من جوّه سرّب! ودلوقتي بقى باين هو مين."',
  '"الورّاق اختفى، وساب وراه جهاز هيبعت أسماء كل عميل عندنا الساعة ستة الصبح. محله قدامكم، وكسرنا لكم القفل. الراجل ده بيحب الألغاز، فما تصدّقوش أي حاجة من أول نظرة. وأي حاجة تلاقوها، تبلّغوني أنا... أنا وبس."',
];

export function Intro({ onEnter }: { onEnter: () => void }) {
  const [at, setAt] = useState(0);
  const last = at === PARTS.length - 1;
  return (
    <div className="bv-game">
      <div className="bv-stage bv-intro">
        <img className="station-bg" src={arcade} alt="ممر في وسط البلد بالليل، ومحل واحد بابه نص مفتوح" />
        <div className="intro-text">
          <p className="intro-time">
            القاهرة، 2:00 بالليل. القائد بيكلمكم ({at + 1} من {PARTS.length})
          </p>
          <p aria-live="polite">{PARTS[at]}</p>
          {voice && <audio className="intro-audio" controls autoPlay src={voice} aria-label="رسالة القائد الصوتية" />}
          <div className="book-controls">
            {at > 0 && (
              <button type="button" className="btn btn-ghost" onClick={() => setAt(at - 1)}>
                اللي فات
              </button>
            )}
            <button type="button" className="btn btn-primary" onClick={last ? onEnter : () => setAt(at + 1)}>
              {last ? 'ادخلوا المحل' : 'كمّل'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
