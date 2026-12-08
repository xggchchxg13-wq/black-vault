import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { catalog } from '@bv/catalog';
import { PLATFORM_NAME } from '../components/Brand.tsx';
import { CodeInput } from '../components/CodeInput.tsx';
import { InstallApp } from '../components/InstallApp.tsx';
import { ScenarioCard } from '../components/ScenarioCard.tsx';
import logo from '../assets/logo.webp';

/** The lobby is the cases themselves: playable ones side by side at full height, coming-soon ones as a slim strip. */
export function Lobby() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');

  function join(e: FormEvent) {
    e.preventDefault();
    if (code.length === 5) navigate(`/join/${code}`);
  }

  return (
    <div className="lobby">
      <header className="topbar topbar-over">
        <h1 className="lobby-brand">
          <img src={logo} alt={PLATFORM_NAME} width={885} height={262} />
        </h1>
        <form className="topbar-code" onSubmit={join} aria-label="ادخل روم بالكود">
          <span className="label" aria-hidden="true">
            معاك كود روم؟
          </span>
          <CodeInput id="lobby-code" size="sm" value={code} onChange={setCode} />
          <button type="submit" className="btn btn-primary btn-sm" disabled={code.length !== 5}>
            ادخل
          </button>
        </form>
        <InstallApp />
      </header>

      <main className="lobby-cases" aria-label="القضايا">
        {catalog.map((s) => (
          <ScenarioCard key={s.id} scenario={s} />
        ))}
      </main>

      <p className="lobby-line">فرق بتتنافس على نفس اللغز في نفس الأوضة، وأول فريق يوصل للآخر يكسب.</p>
    </div>
  );
}
