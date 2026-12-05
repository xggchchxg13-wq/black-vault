// One-click play night: builds the game, starts it on this computer and prints the links.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const PORT = process.env.PORT ?? '4400';
const env = { ...process.env, PORT };

function run(command) {
  if (spawnSync(command, { cwd: root, shell: true, stdio: 'inherit' }).status !== 0) {
    console.error(`\nFailed: ${command}`);
    process.exit(1);
  }
}

if (!existsSync(`${root}/node_modules`)) run('npm install');
console.log('Preparing the game...');
run('npm run build');

const server = spawn('npm start', { cwd: root, shell: true, env, stdio: ['inherit', 'pipe', 'inherit'] });
server.on('exit', (code) => process.exit(code ?? 0));

let ready = false;
server.stdout.on('data', (chunk) => {
  process.stdout.write(chunk);
  // npm prints its own header first; wait for the server's line.
  if (ready || !String(chunk).includes('game server on')) return;
  ready = true;
  const lan = Object.entries(networkInterfaces()).filter(([name]) => !/vethernet|virtual|wsl/i.test(name)).flatMap(([name, list]) =>
    list.filter((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254')).map((a) => `  http://${a.address}:${PORT}   (${name})`),
  );
  console.log(`
==================================================
 The game is running. Keep this window open.

 This computer:
  http://localhost:${PORT}
  http://localhost:${PORT}/solo   (solo test)

 Other devices on the same Wi-Fi:
${lan.join('\n') || '  No network found. Connect to Wi-Fi and start again.'}
==================================================
`);
  if (process.platform === 'win32' && !process.env.NO_OPEN) spawn(`start "" http://localhost:${PORT}`, { shell: true });
  tunnel();
});

// Optional: a public link for players outside the house, if cloudflared is installed.
function tunnel() {
  const local = `${root}/tools/cloudflared.exe`;
  const bin = existsSync(local) ? `"${local}"` : 'cloudflared';
  if (spawnSync(`${bin} --version`, { shell: true, stdio: 'ignore' }).status !== 0) return;
  const child = spawn(`${bin} tunnel --url http://localhost:${PORT}`, { shell: true });
  let shown = false;
  child.stderr.on('data', (chunk) => {
    const url = String(chunk).match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/)?.[0];
    if (!url || shown) return;
    shown = true;
    console.log(`\n Link for players anywhere (changes every start):\n  ${url}\n`);
  });
}
