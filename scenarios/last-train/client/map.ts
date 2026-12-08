// The stage 10 road map, drawn like a 1990s survey map: desert, the Nile, the Red Sea Hills and the coast.
// Distances come from the server's road list; only the drawing lives here.

interface Road { a: string; b: string; km: number }

const W = 520, H = 340;
const PLACES: Record<string, [number, number]> = {
  'كيلو ٤٦٨': [78, 118],
  'قنا': [196, 196],
  'سفاجا': [428, 146],
  'الغردقة': [396, 52],
  'القصير': [458, 222],
  'قفط': [238, 258],
  'بير عمبر': [344, 270],
  'مرسى علم': [488, 306],
};
// Where each name sits next to its dot: [dx, dy, anchor]. In this RTL page 'start' runs left of x.
const LABEL: Record<string, [number, number, string]> = {
  'قنا': [-11, 5, 'start'],
  'قفط': [-10, 5, 'start'],
  'بير عمبر': [0, 22, 'middle'],
  'الغردقة': [-10, -12, 'end'],
  'سفاجا': [-10, 22, 'end'],
  'القصير': [-10, 22, 'end'],
  'مرسى علم': [-12, 5, 'start'],
};
// Each road's curve (quadratic control point), keyed "a|b".
const BEND: Record<string, [number, number]> = {
  'كيلو ٤٦٨|قنا': [120, 190],
  'قنا|سفاجا': [320, 130],
  'سفاجا|الغردقة': [420, 96],
  'قنا|قفط': [226, 222],
  'قفط|بير عمبر': [286, 280],
  'بير عمبر|القصير': [404, 262],
  'بير عمبر|سفاجا': [400, 222],
  'القصير|مرسى علم': [486, 262],
};
const TOWNS: [string, number, number][] = [['سوهاج', 46, 82], ['جرجا', 96, 146], ['نجع حمادي', 136, 200], ['الأقصر', 236, 310]];

const halo = 'paint-order="stroke" stroke="#efe3c4" stroke-width="4" stroke-linejoin="round"';

export function roadMap(roads: Road[], start: string): string {
  const mtn = Array.from({ length: 46 }, (_, i) => {
    const x = 250 + ((i * 37) % 150) + (i % 3) * 6, y = 20 + ((i * 53) % 290);
    if (x > 380 + y * 0.12) return '';
    return `<path d="M${x - 7} ${y + 5} L${x} ${y - 5} L${x + 7} ${y + 5}" fill="none" stroke="#9c7a4c" stroke-width="1.2"/><path d="M${x} ${y - 5} L${x + 3} ${y + 5}" stroke="#b99868" stroke-width=".8"/>`;
  }).join('');
  const roadPaths = roads.map((r) => {
    const a = PLACES[r.a], b = PLACES[r.b], c = BEND[`${r.a}|${r.b}`] ?? BEND[`${r.b}|${r.a}`];
    if (!a || !b || !c) return '';
    const d = `M${a[0]} ${a[1]} Q${c[0]} ${c[1]} ${b[0]} ${b[1]}`;
    // label at the curve's midpoint
    const mx = 0.25 * a[0] + 0.5 * c[0] + 0.25 * b[0], my = 0.25 * a[1] + 0.5 * c[1] + 0.25 * b[1];
    return `<path d="${d}" fill="none" stroke="#5a2a1a" stroke-width="6" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#e8b04a" stroke-width="3.4" stroke-linecap="round"/>
      <g transform="translate(${mx} ${my})"><rect x="-23" y="-10" width="46" height="19" rx="4" fill="#fffaf0" stroke="#5a2a1a" stroke-width="1.4"/><text y="4.5" text-anchor="middle" font-size="12.5" font-weight="700" fill="#5a2a1a">${r.km} كم</text></g>`;
  }).join('');
  const cities = Object.entries(PLACES).map(([n, [x, y]]) => n === start
    ? `<g transform="translate(${x} ${y})"><circle r="10" fill="#b8442f" opacity=".2"/><path d="M-6 -6 L6 6 M6 -6 L-6 6" stroke="#b8442f" stroke-width="3" stroke-linecap="round"/></g><text x="${x}" y="${y - 14}" text-anchor="middle" font-size="14" font-weight="800" fill="#b8442f" ${halo}>${n}</text><text x="${x}" y="${y - 31}" text-anchor="middle" font-size="10" fill="#7a3a2a" ${halo}>مكان النزول</text>`
    : `<circle cx="${x}" cy="${y}" r="6" fill="#fffaf0" stroke="#2a1f14" stroke-width="2.2"/><circle cx="${x}" cy="${y}" r="2.4" fill="#2a1f14"/><text x="${x + (LABEL[n]?.[0] ?? 0)}" y="${y + (LABEL[n]?.[1] ?? 22)}" text-anchor="${LABEL[n]?.[2] ?? 'middle'}" font-size="${n === 'بير عمبر' ? 12 : 15}" font-weight="800" fill="#2a1f14" ${halo}>${n}</text>`).join('');
  const ports = ['سفاجا', 'الغردقة', 'القصير', 'مرسى علم'].map((n) => { const [x, y] = PLACES[n]!; return `<g transform="translate(${x + 14} ${y - 2})" stroke="#2a4a68" stroke-width="1.6" fill="none" stroke-linecap="round"><circle cy="-6" r="1.6"/><path d="M0 -4.4 v9 M-3.5 -2 h7 M-5 2.5 q5 5 10 0"/></g>`; }).join('');
  const towns = TOWNS.map(([n, x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#2a1f14"/><text x="${x - 6}" y="${y + 4}" text-anchor="start" font-size="10" fill="#4a3a28" ${halo}>${n}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="map" role="img" aria-label="خريطة الطرق من كيلو ٤٦٨ للبحر الأحمر">
  <defs>
    <pattern id="mapSand" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#ead9b0"/><circle cx="2" cy="3" r=".7" fill="#c9ad7a"/><circle cx="6.5" cy="7" r=".55" fill="#d4bb8b"/></pattern>
    <pattern id="mapWave" width="16" height="8" patternUnits="userSpaceOnUse"><rect width="16" height="8" fill="#a9cbd6"/><path d="M0 5 q4 -3 8 0 t8 0" stroke="#8fb6c4" stroke-width=".8" fill="none"/></pattern>
    <linearGradient id="mapGreen" x1="0" x2="1"><stop offset="0" stop-color="#b9c98c" stop-opacity="0"/><stop offset=".5" stop-color="#a8bd78"/><stop offset="1" stop-color="#b9c98c" stop-opacity="0"/></linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#mapSand)"/>
  ${[80, 180, 280, 380, 480].map((x, i) => `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="#b49a6a" stroke-width=".5" stroke-dasharray="2 4"/><text x="${x + 3}" y="${H - 4}" font-size="8" fill="#8a7450">${'٣٢٫٠|٣٢٫٥|٣٣٫٠|٣٣٫٥|٣٤٫٠'.split('|')[i]}° شرق</text>`).join('')}
  ${[90, 190, 290].map((y, i) => `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#b49a6a" stroke-width=".5" stroke-dasharray="2 4"/><text x="3" y="${y - 3}" font-size="8" fill="#8a7450">${'٢٧٫٠|٢٦٫٥|٢٦٫٠'.split('|')[i]}° شمال</text>`).join('')}
  <path d="M28 0 Q52 70 70 104 Q100 160 160 196 Q196 214 214 210 Q226 236 232 300 L240 ${H}" fill="none" stroke="url(#mapGreen)" stroke-width="30"/>
  <path d="M28 0 Q52 70 70 104 Q100 160 160 196 Q196 214 214 210 Q226 236 232 300 L240 ${H}" fill="none" stroke="#4f86a8" stroke-width="4"/>
  <text font-size="12" font-style="italic" fill="#2f5f80" ${halo}><textPath href="#mapNile" startOffset="18%">نهر النيل</textPath></text>
  <path id="mapNile" d="M44 6 Q66 74 84 106 Q112 156 170 190" fill="none"/>
  ${mtn}
  <text x="330" y="214" font-size="11" fill="#7a5a32" letter-spacing="2" ${halo}>جبال البحر الأحمر</text>
  <path d="M372 0 Q392 40 404 70 Q418 110 434 150 Q450 196 468 232 Q484 270 506 ${H} L${W} ${H} L${W} 0Z" fill="url(#mapWave)" stroke="#5f8fa4" stroke-width="1.5"/>
  <text x="486" y="110" font-size="14" font-style="italic" fill="#2f5f80" transform="rotate(68 486 110)" letter-spacing="3">البحر الأحمر</text>
  ${roadPaths}${towns}${ports}${cities}
  <g transform="translate(206 46)"><circle r="20" fill="#f6ecd2" stroke="#5a4630" stroke-width="1"/><path d="M0 -18 L5 0 L0 18 L-5 0Z" fill="#5a4630"/><path d="M0 -18 L5 0 L-5 0Z" fill="#b8442f"/><text y="-23" text-anchor="middle" font-size="10" font-weight="700" fill="#5a4630">ش</text></g>
  <g transform="translate(262 316)"><rect x="-4" y="-14" width="120" height="26" fill="#f6ecd2" stroke="#5a4630" stroke-width=".8"/><rect x="0" y="0" width="28" height="5" fill="#2a1f14"/><rect x="28" y="0" width="28" height="5" fill="#fffaf0" stroke="#2a1f14" stroke-width=".8"/><rect x="56" y="0" width="28" height="5" fill="#2a1f14"/><text x="0" y="-4" font-size="8" fill="#2a1f14">٠</text><text x="56" y="-4" font-size="8" fill="#2a1f14" text-anchor="middle">٥٠</text><text x="84" y="-4" font-size="8" fill="#2a1f14" text-anchor="middle">١٠٠ كم</text></g>
  <g transform="translate(10 270)"><rect width="168" height="60" fill="#f6ecd2" stroke="#5a4630" stroke-width="1.2"/><rect x="3" y="3" width="162" height="54" fill="none" stroke="#5a4630" stroke-width=".5"/>
    <text x="84" y="20" text-anchor="middle" font-size="11" font-weight="800" fill="#2a1f14">مصلحة المساحة المصرية</text>
    <text x="84" y="35" text-anchor="middle" font-size="9.5" fill="#4a3a28">طرق الصعيد والبحر الأحمر</text>
    <text x="84" y="50" text-anchor="middle" font-size="8.5" fill="#6b5a44">طبعة ١٩٩٧ · المسافات بالطريق</text></g>
  <line x1="${W / 2}" y1="0" x2="${W / 2}" y2="${H}" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/><line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" stroke="#7a6040" stroke-opacity=".18" stroke-width="1.5"/>
  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" fill="none" stroke="#5a4630" stroke-width="2"/>
</svg>`;
}
