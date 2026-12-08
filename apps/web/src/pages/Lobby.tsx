import { useState, type CSSProperties, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { isPlayable } from '@bv/engine';
import { catalog } from '@bv/catalog';
import { PLATFORM_NAME } from '../components/Brand.tsx';
import { CodeInput } from '../components/CodeInput.tsx';
import { InstallApp } from '../components/InstallApp.tsx';
import { ScenarioCard } from '../components/ScenarioCard.tsx';
import logo from '../assets/logo.webp';

/** The lobby is a bento of the cases: the first playable case as the large tile, the rest stacked beside it. */
export function Lobby() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');

  function join(e: FormEvent) {
    e.preventDefault();
    if (code.length === 5) navigate(`/join/${code}`);
  }

  const featured = catalog.find(isPlayable);
  const rest = catalog.filter((s) => s !== featured);

  return (
    <div className="lobby">
      <header className="topbar">
        <h1 className="lobby-brand">
          <img src={logo} alt={PLATFORM_NAME} width={885} height={262} />
        </h1>
        <form className="code-pill" onSubmit={join} aria-label="ادخل روم بالكود">
          <CodeInput id="lobby-code" size="sm" value={code} onChange={setCode} />
          <button type="submit" className="btn btn-ink btn-sm" disabled={code.length !== 5}>
            ادخل
          </button>
        </form>
        <InstallApp />
      </header>

      <main className="bento" aria-label="القضايا" style={{ '--rows': Math.max(rest.length, 1) } as CSSProperties}>
        {featured && <ScenarioCard scenario={featured} featured />}
        {rest.map((s) => (
          <ScenarioCard key={s.id} scenario={s} />
        ))}
      </main>
    </div>
  );
}
