import { Link } from 'react-router-dom';
import { catalog } from '@bv/catalog';
import { Brand, PLATFORM_NAME } from '../components/Brand.tsx';
import { ScenarioCard } from '../components/ScenarioCard.tsx';

export function Lobby() {
  const [featured, ...rest] = catalog;

  return (
    <div className="lobby">
      <header className="topbar container">
        <Brand />
        <Link to="/join" className="btn btn-ghost btn-sm">
          معاك كود؟ ادخل الروم
        </Link>
      </header>

      <main className="container">
        <section className="lobby-intro" aria-labelledby="lobby-title">
          <h1 id="lobby-title">اختار قضيتك.</h1>
          <p>فرق بتتنافس على نفس اللغز في نفس الأوضة، وأول فريق يوصل للآخر يكسب.</p>
        </section>

        {featured && <ScenarioCard scenario={featured} featured />}

        <section className="lobby-more" aria-label="قضايا جاية">
          {rest.map((s) => (
            <ScenarioCard key={s.id} scenario={s} />
          ))}
        </section>
      </main>

      <footer className="lobby-footer container">
        <span dir="ltr">{PLATFORM_NAME}</span>
        <span>قضايا جديدة بتنزل قريب.</span>
      </footer>
    </div>
  );
}
