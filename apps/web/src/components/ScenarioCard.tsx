import { Link } from 'react-router-dom';
import type { ScenarioMeta } from '@bv/engine';
import { isPlayable } from '@bv/engine';
import { covers } from '@bv/catalog/covers';
import { CaseFacts, CaseTitle } from './CaseTitle.tsx';

/**
 * One lobby tile per case, all the same size and build. Availability decides everything:
 * only `available` scenarios render a link; `coming_soon` renders no interactive element at all.
 */
export function ScenarioCard({ scenario }: { scenario: ScenarioMeta }) {
  const cover = covers[scenario.id];
  const titleId = `case-${scenario.id}`;
  const { title } = scenario;
  const art = cover && <img className="tile-art" src={cover} alt="" decoding="async" />;

  if (!isPlayable(scenario)) {
    return (
      <article className="tile tile-locked" aria-labelledby={titleId}>
        {art}
        <p className="meta">قريبًا</p>
        <CaseTitle id={titleId} title={title} className="tile-title" />
      </article>
    );
  }

  return (
    <article className="tile" aria-labelledby={titleId} data-scenario={scenario.id}>
      {art}
      <CaseFacts facts={scenario.facts.slice(0, 2)} />
      <CaseTitle id={titleId} title={scenario.title} className="tile-title" />
      <p className="tagline tile-tagline">{scenario.tagline}</p>
      <Link to={`/play/${scenario.id}`} className="btn btn-primary tile-cta">
        العب
        <span className="visually-hidden"> {scenario.title}</span>
      </Link>
    </article>
  );
}
