// Runs the game server and the web dev server together. Ctrl+C stops both.
import { spawn } from 'node:child_process';

const procs = [
  ['server', 'npm run dev -w @bv/server'],
  ['web', 'npm run dev -w @bv/web'],
].map(([name, cmd]) => {
  const p = spawn(cmd, { stdio: ['ignore', 'pipe', 'pipe'], shell: true });
  const tag = `[${name}] `;
  p.stdout.on('data', (d) => process.stdout.write(String(d).replace(/^/gm, tag)));
  p.stderr.on('data', (d) => process.stderr.write(String(d).replace(/^/gm, tag)));
  p.on('exit', (code) => {
    console.log(`${tag}exited with ${code}`);
    procs.forEach((o) => o !== p && o.kill());
    process.exit(code ?? 0);
  });
  return p;
});

process.on('SIGINT', () => procs.forEach((p) => p.kill()));
