/** Art and voice notes for chapters 4 to 7. Everything here is optional: a missing file falls back or stays silent. */
import shop from '../assets/shop.webp';

const art = import.meta.glob<string>('../assets/{basement,terminal,board,vault,ending-true,ending-dark}.jpg', {
  eager: true,
  query: '?url',
  import: 'default',
});
const voices = import.meta.glob<string>('../assets/{handler-interrupt,handler-dark,handler-obey,director-end,bookbinder-end}.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
});

export function Scene({ name, alt }: { name: string; alt: string }) {
  const src = art[`../assets/${name}.jpg`];
  return <img className={src ? 'scene' : 'scene scene-stand-in'} src={src ?? shop} alt={alt} />;
}

export function VoiceNote({ file, label, onEnded }: { file: string; label: string; onEnded?: () => void }) {
  const src = voices[`../assets/${file}.mp3`];
  if (!src) return null;
  return (
    <figure className="voice">
      <figcaption>{label}</figcaption>
      <audio className="intro-audio" controls autoPlay src={src} aria-label={label} onEnded={onEnded} />
    </figure>
  );
}
