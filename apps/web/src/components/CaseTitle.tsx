import type { ElementType } from 'react';

/** A case title in the right voice: Latin titles in the condensed display face, Arabic ones in the bold body face. */
export function CaseTitle({ title, as: Tag = 'h2', id, className = '' }: { title: string; as?: ElementType; id?: string; className?: string }) {
  const latin = /^[\x20-\x7E]+$/.test(title);
  return (
    <Tag id={id} className={`${latin ? 'title-lat' : 'title-ar'} ${className}`.trim()}>
      {title}
    </Tag>
  );
}

/** "genre · teams · devices" line for a case. */
export function CaseFacts({ facts }: { facts: string[] }) {
  return (
    <ul className="meta">
      {facts.map((f) => (
        <li key={f}>{f}</li>
      ))}
    </ul>
  );
}
