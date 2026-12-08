// Hossam's six dining-car photos, drawn as SVG. The desk shows them as a negative strip that the team
// inverts and flips; the tattoo digits come from the server, so the answer never lives in the client.

const W = 200, H = 138;
const SKIN = { fouad: '#c39470', rushdi: '#c8976f', waiter: '#a8744f' };
const SUIT = { fouad: '#6b4a2e', rushdi: '#7c828a', waiter: '#ece6d6' };
const HAIR = '#9a9a98';

/** Wood panels, a night window with passing lights, curtains, a brass lamp and the car's wall clock. */
function room(id: string, clock: string | null) {
  return `
  <defs>
    <linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b2214"/><stop offset="1" stop-color="#22130b"/></linearGradient>
    <linearGradient id="${id}n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1630"/><stop offset="1" stop-color="#1d2b4c"/></linearGradient>
    <radialGradient id="${id}l" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd38a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd38a" stop-opacity="0"/></radialGradient>
    <filter id="${id}g"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="${id.length}"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .18 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#${id}w)"/>
  ${[18, 62, 138, 182].map((x) => `<rect x="${x - 14}" y="6" width="28" height="74" rx="2" fill="none" stroke="#5a3620" stroke-width="1.5"/>`).join('')}
  <rect x="64" y="10" width="72" height="50" rx="6" fill="url(#${id}n)" stroke="#c89a52" stroke-width="2.5"/>
  <path d="M64 46 Q90 40 136 44" stroke="#0a0f1c" stroke-width="5" fill="none"/>
  ${[[74, 24], [96, 18], [122, 28], [110, 36]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="#f4e7c4"/>`).join('')}
  <circle cx="84" cy="42" r="1.6" fill="#ffcf7a"/><circle cx="118" cy="41" r="1.2" fill="#ffcf7a"/>
  <path d="M58 8 Q66 34 60 62 L68 62 Q72 34 70 8Z" fill="#6e1f1c"/><path d="M142 8 Q134 34 140 62 L132 62 Q128 34 130 8Z" fill="#6e1f1c"/>
  <rect x="56" y="5" width="88" height="5" rx="2" fill="#c89a52"/>
  <circle cx="30" cy="30" r="26" fill="url(#${id}l)"/><path d="M26 24 h8 l-2 8 h-4z" fill="#f6dc9c"/><rect x="29" y="32" width="2" height="8" fill="#c89a52"/>
  ${clock ? `<g transform="translate(170 26)"><circle r="10" fill="#efe6cf" stroke="#c89a52" stroke-width="2"/>${Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="-8" x2="0" y2="-6.5" stroke="#2a1f14" stroke-width="1" transform="rotate(${i * 30})"/>`).join('')}<line x1="0" y1="0" x2="0" y2="-5" stroke="#2a1f14" stroke-width="1.6" transform="rotate(${clock === '10:15' ? 307 : 327})"/><line x1="0" y1="0" x2="0" y2="-7.5" stroke="#2a1f14" stroke-width="1" transform="rotate(${clock === '10:15' ? 90 : 330})"/></g>` : ''}`;
}

/** A man seen from the chest up behind the table. */
function man(x: number, y: number, who: 'fouad' | 'rushdi' | 'waiter', o: { armUp?: boolean; point?: boolean; turn?: number } = {}) {
  const suit = SUIT[who], skin = SKIN[who], t = o.turn ?? 0;
  const lapel = who === 'waiter' ? '#d9d1bc' : who === 'fouad' ? '#5a3c24' : '#6a7078';
  const tie = who === 'fouad' ? '#1f2a44' : who === 'rushdi' ? '#6b1f1f' : '#1a1a1a';
  const armUp = o.armUp ? `<path d="M${x + 20} ${y + 24} Q${x + 34} ${y + 8} ${x + 30} ${y - 14}" stroke="${suit}" stroke-width="9" fill="none" stroke-linecap="round"/><ellipse cx="${x + 30}" cy="${y - 18}" rx="4.5" ry="5.5" fill="${skin}"/>` : '';
  const point = o.point ? `<path d="M${x + 18} ${y + 28} Q${x + 34} ${y + 30} ${x + 46} ${y + 22}" stroke="${suit}" stroke-width="8" fill="none" stroke-linecap="round"/><ellipse cx="${x + 49}" cy="${y + 21}" rx="4.5" ry="3.5" fill="${skin}"/><line x1="${x + 52}" y1="${y + 20}" x2="${x + 58}" y2="${y + 18}" stroke="${skin}" stroke-width="2" stroke-linecap="round"/>` : '';
  const head = who === 'waiter'
    ? `<ellipse cx="${x}" cy="${y - 2}" rx="10" ry="12" fill="${skin}"/><path d="M${x - 10} ${y - 6} Q${x} ${y - 18} ${x + 10} ${y - 6} L${x + 9} ${y - 10} Q${x} ${y - 16} ${x - 9} ${y - 10}Z" fill="#1a1410"/><circle cx="${x - 4}" cy="${y - 1}" r="1" fill="#1c120c"/><circle cx="${x + 4}" cy="${y - 1}" r="1" fill="#1c120c"/><path d="M${x - 3} ${y + 5} Q${x} ${y + 6.5} ${x + 3} ${y + 5}" stroke="#6a3a2a" stroke-width="1" fill="none"/>`
    : `<ellipse cx="${x - 10.5 + t}" cy="${y}" rx="2.4" ry="3.4" fill="${skin}"/><ellipse cx="${x + 10.5 + t}" cy="${y}" rx="2.4" ry="3.4" fill="${skin}"/>
       <ellipse cx="${x + t}" cy="${y - 1}" rx="10.5" ry="12.5" fill="${skin}"/>
       <path d="M${x - 10.5 + t} ${y - 3} Q${x - 10 + t} ${y - 15} ${x + t} ${y - 14} Q${x + 10 + t} ${y - 15} ${x + 10.5 + t} ${y - 3} Q${x + 7 + t} ${y - 9} ${x + t} ${y - 9} Q${x - 7 + t} ${y - 9} ${x - 10.5 + t} ${y - 3}Z" fill="${HAIR}"/>
       <line x1="${x - 7 + t}" y1="${y - 5}" x2="${x - 2.5 + t}" y2="${y - 5.5}" stroke="#6d6a66" stroke-width="1"/><line x1="${x + 2.5 + t}" y1="${y - 5.5}" x2="${x + 7 + t}" y2="${y - 5}" stroke="#6d6a66" stroke-width="1"/>
       <circle cx="${x - 4.5 + t}" cy="${y - 1.5}" r="3.4" fill="none" stroke="#b9b9b9" stroke-width="1"/><circle cx="${x + 4.5 + t}" cy="${y - 1.5}" r="3.4" fill="none" stroke="#b9b9b9" stroke-width="1"/><line x1="${x - 1.1 + t}" y1="${y - 1.8}" x2="${x + 1.1 + t}" y2="${y - 1.8}" stroke="#b9b9b9" stroke-width="1"/>
       <circle cx="${x - 4.5 + t}" cy="${y - 1.3}" r="1" fill="#1c120c"/><circle cx="${x + 4.5 + t}" cy="${y - 1.3}" r="1" fill="#1c120c"/>
       <path d="M${x - 5 + t} ${y + 5} Q${x + t} ${y + 2.5} ${x + 5 + t} ${y + 5} Q${x + t} ${y + 6.5} ${x - 5 + t} ${y + 5}Z" fill="#8f8f8c"/>
       <path d="M${x - 2.5 + t} ${y + 8} Q${x + t} ${y + 9} ${x + 2.5 + t} ${y + 8}" stroke="#7a4a3c" stroke-width="1" fill="none"/>`;
  return `<g>
    <rect x="${x - 5}" y="${y + 10}" width="10" height="7" fill="${skin}"/>
    <path d="M${x - 26} ${H} L${x - 25} ${y + 26} Q${x - 23} ${y + 15} ${x - 9} ${y + 13} L${x + 9} ${y + 13} Q${x + 23} ${y + 15} ${x + 25} ${y + 26} L${x + 26} ${H}Z" fill="${suit}"/>
    <path d="M${x - 7} ${y + 13} L${x} ${y + 30} L${x + 7} ${y + 13}Z" fill="#ece6d6"/>
    ${who === 'waiter' ? `<path d="M${x - 4} ${y + 15} L${x} ${y + 18} L${x + 4} ${y + 15} L${x + 4} ${y + 21} L${x} ${y + 18} L${x - 4} ${y + 21}Z" fill="${tie}"/>` : `<path d="M${x - 2} ${y + 15} L${x + 2} ${y + 15} L${x + 3} ${y + 32} L${x} ${y + 35} L${x - 3} ${y + 32}Z" fill="${tie}"/>`}
    <path d="M${x - 9} ${y + 13} L${x - 2} ${y + 34} L${x - 12} ${y + 22}Z" fill="${lapel}"/><path d="M${x + 9} ${y + 13} L${x + 2} ${y + 34} L${x + 12} ${y + 22}Z" fill="${lapel}"/>
    ${head}${armUp}${point}
  </g>`;
}

function chair(x: number) {
  return `<rect x="${x - 22}" y="60" width="44" height="54" rx="10" fill="#4a1414" stroke="#2a0a0a" stroke-width="1.5"/><path d="M${x - 16} 66 v42 M${x} 66 v42 M${x + 16} 66 v42" stroke="#3a0e0e" stroke-width="1"/>`;
}

/** Tablecloth with folds, cups and a sugar bowl. */
function table(cups: { x: number; tipped?: boolean }[], extra = '') {
  return `<path d="M0 104 L${W} 104 L${W} ${H} L0 ${H}Z" fill="#e9e2cf"/><rect x="0" y="102" width="${W}" height="4" fill="#d6cdb5"/>
    ${[30, 80, 130, 175].map((x) => `<path d="M${x} 106 L${x - 3} ${H}" stroke="#cfc5ab" stroke-width="1.2"/>`).join('')}
    ${cups.map(({ x, tipped }) => tipped
      ? `<ellipse cx="${x}" cy="110" rx="11" ry="3" fill="#cfc5ab"/><path d="M${x - 9} 103 l14 2 l-2 8 l-12 -2z" fill="#f6f2e8" stroke="#a89c80" stroke-width=".8"/><path d="M${x + 5} 108 q10 3 18 2" stroke="#8a5a2c" stroke-width="2.5" fill="none" opacity=".7"/>`
      : `<ellipse cx="${x}" cy="110" rx="11" ry="3" fill="#cfc5ab"/><path d="M${x - 6} 100 h12 l-1.5 9 h-9z" fill="#f6f2e8" stroke="#a89c80" stroke-width=".8"/><ellipse cx="${x}" cy="100" rx="6" ry="1.4" fill="#7a4a24"/><path d="M${x + 6} 102 q4 1 0 5" stroke="#a89c80" stroke-width="1.2" fill="none"/>`).join('')}
    <path d="M94 101 h12 l-1 7 h-10z" fill="#d8d0bb"/><ellipse cx="100" cy="100.5" rx="7" ry="2" fill="#c89a52"/>${extra}`;
}

/** Frame 3: the accountant's forearm over his notebook, pen in his left hand, sleeve rolled up. */
function closeUp(id: string, tattoo: string) {
  return `<defs><filter id="${id}g"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="3"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .18 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>
    <rect width="${W}" height="${H}" fill="#e9e2cf"/>
    ${[20, 60, 110, 160].map((x) => `<path d="M${x} 0 L${x - 6} ${H}" stroke="#d6cdb5" stroke-width="1.5"/>`).join('')}
    <g transform="rotate(-6 70 80)"><rect x="18" y="40" width="108" height="78" rx="3" fill="#141414"/><rect x="24" y="44" width="96" height="70" fill="#f4efe2"/>
      ${Array.from({ length: 8 }, (_, i) => `<line x1="28" y1="${52 + i * 8}" x2="116" y2="${52 + i * 8}" stroke="#b9c6d6" stroke-width=".7"/>`).join('')}
      ${['٤٨٧٬٢٠٠', '١٢٠٬٥٠٠', '٩٣٬٠٠٠', '٢٢٠٬٠٠٠'].map((n, i) => `<text x="92" y="${58 + i * 8}" font-size="6.5" text-anchor="middle" fill="#1d2b4a" font-family="serif">${n}</text>`).join('')}
      <text x="48" y="58" font-size="6" text-anchor="middle" fill="#1d2b4a" font-family="serif">مساكن السد</text><line x1="72" y1="92" x2="112" y2="92" stroke="#1d2b4a" stroke-width="1"/></g>
    <path d="M${W} 54 Q164 58 130 80 L112 94 L118 112 Q150 108 ${W} 106Z" fill="${SKIN.rushdi}"/><path d="M${W} 100 Q160 104 122 110" stroke="#a87650" stroke-width="2" fill="none" opacity=".5"/>
    <path d="M${W} 50 L182 52 L180 108 L${W} 110Z" fill="#ece6d6"/><path d="M${W} 46 L190 48 L188 112 L${W} 114Z" fill="${SUIT.rushdi}"/>
    <ellipse cx="114" cy="102" rx="11" ry="8" fill="${SKIN.rushdi}"/><path d="M108 96 q-6 -2 -8 4" stroke="${SKIN.rushdi}" stroke-width="5" stroke-linecap="round" fill="none"/>
    <line x1="104" y1="104" x2="86" y2="88" stroke="#1a1a1a" stroke-width="3" stroke-linecap="round"/><line x1="86" y1="88" x2="83" y2="85" stroke="#c89a52" stroke-width="2"/>
    <g transform="translate(152 86) rotate(-16)" opacity=".82">
      <g stroke="#2b3a5c" stroke-width="1.8" fill="none" stroke-linecap="round"><circle cx="0" cy="-16" r="2.2"/><path d="M0 -13.8 v14 M-6 -10 h12 M-9 -3 q9 9 18 0"/><path d="M-9 -3 l-1.5 -2.5 M9 -3 l1.5 -2.5"/></g>
      <text x="0" y="13.5" font-size="12.5" font-weight="700" text-anchor="middle" fill="#2b3a5c" font-family="serif">${tattoo}</text>
    </g>
    <rect width="${W}" height="${H}" filter="url(#${id}g)"/>`;
}

export function filmFrame(no: number, tattoo: string): string {
  const id = `film${no}`;
  let body = '';
  switch (no) {
    case 1: body = room(id, '10:15') + chair(60) + chair(140) + man(60, 70, 'fouad', { turn: 2 }) + man(140, 70, 'rushdi', { turn: -2 }) + table([{ x: 64 }, { x: 136 }]); break;
    case 2: body = room(id, null) + chair(60) + chair(140) + man(60, 70, 'fouad', { armUp: true }) + man(140, 70, 'rushdi', { turn: -2 }) + man(192, 64, 'waiter') + table([{ x: 136 }]); break;
    case 3: return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="صورة ٣">${closeUp(id, tattoo)}</svg>`;
    case 4: body = room(id, null) + chair(56) + chair(146) + man(56, 70, 'fouad', { point: true, turn: 3 }) + man(146, 72, 'rushdi', { turn: -1 }) + table([{ x: 60 }, { x: 140 }]); break;
    case 5: body = room(id, null) + chair(60) + man(60, 70, 'fouad', { turn: 3 }) + man(142, 40, 'rushdi', { turn: -3 }) + table([{ x: 64 }, { x: 132, tipped: true }]); break;
    default: body = room(id, '10:55') + chair(60) + chair(140) + table([{ x: 64 }, { x: 132, tipped: true }], `<rect x="150" y="98" width="22" height="5" fill="#f4efe2" stroke="#a89c80" stroke-width=".6" transform="rotate(8 160 100)"/>`);
  }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="صورة ${no}">${body}<rect width="${W}" height="${H}" filter="url(#${id}g)"/></svg>`;
}
