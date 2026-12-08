import { Link } from 'react-router-dom';
import type { ScenarioMeta } from '@bv/engine';
import { isPlayable } from '@bv/engine';
import { covers } from '@bv/catalog/covers';
import { ArrowIcon, LockIcon } from './Icons.tsx';
import { CaseFacts, CaseTitle } from './CaseTitle.tsx';

/**
 * One lobby panel per case. Availability decides everything:
 * only `available` scenarios render a link; `coming_soon` renders no interactive element at all.
 */
export function ScenarioCard({ scenario }: { scenario: ScenarioMeta }) {
  const playable = isPlayable(scenario);
  const cover = covers[scenario.id];
  const titleId = `case-${scenario.id}`;
  const { title } = scenario;

  if (!playable) {
    return (
      <article className="case case-locked" aria-labelledby={titleId}>
        <div className="case-art" aria-hidden="true">
          {cover && <img src={cover} alt="" loading="lazy" decoding="async" />}
        </div>
        <p className="case-lock">
          <LockIcon size={20} />
          قريبًا
        </p>
        <h2 id={titleId} className="case-locked-title">
          {title}
        </h2>
      </article>
    );
  }

  return (
    <article className="case case-open" aria-labelledby={titleId} data-scenario={scenario.id}>
      <div className="case-art" aria-hidden="true">
        {cover && <img src={cover} alt="" decoding="async" />}
      </div>
      <div className="case-body">
        <CaseFacts facts={scenario.facts} />
        <CaseTitle id={titleId} title={scenario.title} />
        <p className="tagline">{scenario.tagline}</p>
        <Link to={`/play/${scenario.id}`} className="btn btn-primary btn-lg case-cta">
          <span>العب {scenario.title}</span>
          <ArrowIcon />
        </Link>
      </div>
    </article>
  );
}
