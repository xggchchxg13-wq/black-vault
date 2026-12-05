import { Link } from 'react-router-dom';
import { catalog } from '@bv/catalog';
import { PLATFORM_NAME } from '../components/Brand.tsx';
import { InstallApp } from '../components/InstallApp.tsx';
import { ScenarioCard } from '../components/ScenarioCard.tsx';
import logo from '../assets/logo.webp';

export function Lobby() {
  const [featured, ...rest] = catalog;

  return (
    <div className="lobby">
      <header className="topbar topbar-lobby container">
        <img className="lobby-logo" src={logo} alt={PLATFORM_NAME} width={885} height={262} />
        <Link to="/join" className="btn btn-ghost btn-sm">
          معاك كود؟ ادخل الروم
        </Link>
        <InstallApp />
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
