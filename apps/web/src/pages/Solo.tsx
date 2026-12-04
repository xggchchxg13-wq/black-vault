// TEMPORARY: solo test mode. One player, no host, with skip buttons. Reachable only by typing /solo.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { errorText, request } from '../lib/socket.ts';
import { writeToken } from '../lib/storage.ts';

export function Solo() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  async function start() {
    const r = await request('solo:create', { scenarioId: 'black-vault' });
    if (!r.ok) return setError(errorText[r.error]);
    writeToken('team', r.code, r.deviceToken);
    navigate(`/team/${r.code}`);
  }

  return (
    <main className="container center-page">
      <h1>تجربة فردية</h1>
      <p className="panel-note">لعبة لواحد من غير مضيف، وفيها تعدية خطوات ونط بين الفصول.</p>
      <button type="button" className="btn btn-primary" onClick={start}>
        ابدأ التجربة
      </button>
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
