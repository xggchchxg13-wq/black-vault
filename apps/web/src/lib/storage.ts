// Tokens let a host or team device survive refreshes and drops. Storage can be unavailable (private mode), so every access is guarded.
const key = (kind: 'host' | 'team', code: string) => `bv.${kind}.${code}`;

export function readToken(kind: 'host' | 'team', code: string): string | null {
  try {
    return localStorage.getItem(key(kind, code));
  } catch {
    return null;
  }
}

export function writeToken(kind: 'host' | 'team', code: string, token: string) {
  try {
    localStorage.setItem(key(kind, code), token);
  } catch {
    /* session will just not survive a refresh */
  }
}

export function clearToken(kind: 'host' | 'team', code: string) {
  try {
    localStorage.removeItem(key(kind, code));
  } catch {
    /* ignore */
  }
}
