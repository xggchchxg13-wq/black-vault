/** How a run ends: the film clips if they exist, then the verdict. */
import { useState } from 'react';
import type { BlackVaultView } from '../shared.ts';
import { Scene, VoiceNote } from './media.tsx';

// Optional clips, played in file-name order: ending-true-1.mp4, ending-true-2.mp4, and so on.
const clips = import.meta.glob<string>('../assets/ending-{true,dark,obey}-*.mp4', { eager: true, query: '?url', import: 'default' });

const ENDINGS = {
  director: { film: 'true', title: 'الخزنة اتفتحت للي يستاهل.', voice: 'director-end', label: 'مكالمة من مدير الأرشيف' },
  handler: { film: 'dark', title: 'خسرتوا. سلّمتوا المفتاح للخاين.', voice: 'handler-dark', label: 'رسالة من القائد' },
  obeyed: { film: 'obey', title: 'خسرتوا. سمعتوا كلام الخاين.', voice: 'handler-obey', label: 'رسالة من القائد' },
};

export function Ending({ data }: { data: NonNullable<BlackVaultView['ending']> }) {
  const end = ENDINGS[data.to];
  const good = data.to === 'director';
  const film = Object.keys(clips)
    .filter((path) => path.startsWith(`../assets/ending-${end.film}-`))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .map((path) => clips[path]!);
  const [at, setAt] = useState(0);
  // The bookbinder's farewell follows the director's call (or the film, which carries the director's voice).
  const [directorDone, setDirectorDone] = useState(false);

  if (at < film.length) {
    return (
      <div className="desk">
        <video key={film[at]} className="film" src={film[at]} autoPlay controls playsInline onEnded={() => setAt(at + 1)} />
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAt(film.length)}>
          عدّي المشهد
        </button>
      </div>
    );
  }
  return (
    <div className="desk">
      <Scene name={good ? 'ending-true' : 'ending-dark'} alt={good ? 'فجر على القاهرة' : 'مكتب فاضي ومروحة شغالة في الضلمة'} />
      <section className={good ? 'ending' : 'ending ending-dark'}>
        <h2>{end.title}</h2>
        {data.lines.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </section>
      {/* The films carry their own voices; the recording only fills in when there is no film. */}
      {!film.length && <VoiceNote file={end.voice} label={end.label} onEnded={() => setDirectorDone(true)} />}
      {good && (film.length > 0 || directorDone) && <VoiceNote file="bookbinder-end" label="رسالة متسجّلة من الورّاق" />}
    </div>
  );
}
