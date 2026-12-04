import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { ErrorCode } from '@bv/engine';
import { errorText } from '../lib/socket.ts';

/** Shared wrapper for in-room pages: applies the scenario theme and handles loading / error / offline states. */
export function RoomFrame(props: {
  scenarioId: string | undefined;
  className: string;
  error: ErrorCode | null;
  online: boolean;
  ready: boolean;
  errorAction?: ReactNode;
  children: ReactNode;
}) {
  const { scenarioId, className, error, online, ready, errorAction, children } = props;

  return (
    <div className={`room-frame ${className}`} data-scenario={scenarioId}>
      {!online && (
        <p className="offline-bar" role="status">
          الاتصال اتقطع. بنحاول نرجع تلقائيًا…
        </p>
      )}
      {error ? (
        <main className="container center-page">
          <h1>{errorText[error]}</h1>
          {errorAction ?? (
            <Link to="/" className="btn btn-primary">
              ارجع للقضايا
            </Link>
          )}
        </main>
      ) : !ready ? (
        <main className="container center-page" aria-busy="true">
          <p className="panel-note">بنوصل للروم…</p>
        </main>
      ) : (
        children
      )}
    </div>
  );
}
