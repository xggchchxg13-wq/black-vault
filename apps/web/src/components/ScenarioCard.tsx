import { Link } from 'react-router-dom';
import type { ScenarioMeta } from '@bv/engine';
import { isPlayable } from '@bv/engine';
import { covers } from '@bv/catalog/covers';
import { ArrowIcon } from './Icons.tsx';
import { CaseFacts, CaseTitle } from './CaseTitle.tsx';

/**
 * One lobby tile per case. Availability decides everything:
 * only `available` scenarios render a link; `coming_soon` renders no interactive element at all.
 * The featured tile (the first case) carries the tagline and the one primary button; the rest are whole-tile links.
 */
export function ScenarioCard({ scenario, featured = false }: { scenario: ScenarioMeta; featured?: boolean }) {
  const playable = isPlayable(scenario);
  const cover = covers[scenario.id];
  const titleId = `case-${scenario.id}`;
  const { title } = scenario;
  const art = cover && <img className="tile-art" src={cover} alt="" loading={featured ? undefined : 'lazy'} decoding="async" />;

  if (!playable) {
    return (
      <article className="tile tile-locked" aria-labelledby={titleId}>
        {art}
        <p className="meta">قريبًا</p>
        <CaseTitle id={titleId} title={title} className="tile-title" />
      </article>
    );
  }

  const facts = scenario.facts.slice(0, 2);

  if (featured) {
    return (
      <article className="tile tile-feature" aria-labelledby={titleId} data-scenario={scenario.id}>
        {art}
        <CaseFacts facts={facts} />
        <CaseTitle id={titleId} title={title} />
        <p className="tagline">{scenario.tagline}</p>
        <Link to={`/play/${scenario.id}`} className="btn btn-primary btn-lg tile-cta">
          العب
          <span className="visually-hidden"> {title}</span>
        </Link>
      </article>
    );
  }

  return (
    <article className="tile" aria-labelledby={titleId} data-scenario={scenario.id}>
      {art}
      <CaseFacts facts={facts} />
      <CaseTitle id={titleId} title={title} className="tile-title" />
      <Link to={`/play/${scenario.id}`} className="tile-link" aria-label={`العب ${title}`}>
        <span className="tile-go" aria-hidden="true">
          <ArrowIcon />
        </span>
      </Link>
    </article>
  );
}
