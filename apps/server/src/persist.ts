import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { RoomStore } from './rooms.ts';

const FILE = fileURLToPath(new URL('../data/rooms.json', import.meta.url));

/** Snapshot rooms to disk shortly after changes, and reload them at startup, so a restart never ends a game. */
export function createSaveFile(store: RoomStore) {
  if (existsSync(FILE)) {
    try {
      store.restore(readFileSync(FILE, 'utf8'));
    } catch (err) {
      console.error('could not restore saved rooms:', err);
    }
  }

  let timer: NodeJS.Timeout | null = null;
  const write = () => {
    timer = null;
    try {
      mkdirSync(dirname(FILE), { recursive: true });
      writeFileSync(`${FILE}.tmp`, store.serialize());
      renameSync(`${FILE}.tmp`, FILE);
    } catch (err) {
      console.error('could not save rooms:', err);
    }
  };

  return {
    schedule() {
      timer ??= setTimeout(write, 400);
    },
  };
}
