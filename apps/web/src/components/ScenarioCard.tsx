import { Link } from 'react-router-dom';
import type { ScenarioMeta } from '@bv/engine';
import { isPlayable } from '@bv/engine';
import { covers } from '@bv/catalog/covers';
import { ArrowIcon, LockIcon } from './Icons.tsx';

interface Props {
  scenario: ScenarioMeta;
  featured?: boolean;
}

/**
 * One component for every lobby card. Availability decides everything:
 * only `available` scenarios render a link; `coming_soon` renders no interactive element at all.
 */
export function ScenarioCard({ scenario, featured = false }: Props) {
  const { soloPath } = scenario;
  const playable = isPlayable(scenario);
  // A single-device version opens the card without a room. The Pages copy lives one folder below the repo root.
  const solo = !playable && soloPath
    ? (import.meta.env.MODE === 'pages' ? '../' : '/') + soloPath
    : undefined;
  const open = playable || !!solo;
  const cover = covers[scenario.id];
  const titleId = `card-${scenario.id}`;

  return (
    <article
      className={`card ${featured ? 'card-featured' : ''} ${open ? 'card-open' : 'card-locked'}`}
      aria-labelledby={titleId}
      data-scenario={playable ? scenario.id : undefined}
    >
      <div className="card-art">
        {cover && <img src={cover} alt="" loading={featured ? 'eager' : 'lazy'} decoding="async" />}
      </div>

      <div className="card-body">
        {playable && <p className="card-state card-state-open">متاحة دلوقتي</p>}
        {solo && <p className="card-state card-state-open">تجربة على جهاز واحد</p>}

        <h2 id={titleId} className="card-title">
          {scenario.title}
        </h2>
        {playable && <p className="card-tagline">{scenario.tagline}</p>}

        {playable && scenario.facts.length > 0 && (
          <ul className="card-facts" aria-label="عن القضية">
            {scenario.facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        )}

        {playable && (
          <Link to={`/play/${scenario.id}`} className="btn btn-primary card-cta">
            <span>العب دلوقتي</span>
            <ArrowIcon />
          </Link>
        )}
        {solo && (
          <a href={solo} className="btn btn-primary card-cta">
            <span>العب دلوقتي</span>
            <ArrowIcon />
          </a>
        )}
      </div>

      {!open && (
        <div className="card-lock" role="img" aria-label="مقفولة">
          <LockIcon size={34} />
        </div>
      )}
    </article>
  );
}
