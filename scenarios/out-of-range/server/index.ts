// SERVER ONLY. Answers live here; the web app must never import this folder.
// Story bible: design/out-of-range/story.md · answer key: design/out-of-range/solution.md
import type { ActionOutcome, ScenarioServer } from '@bv/engine';
import { arDigits, between, normAnswer, pick, rng, shuffled, type Rng } from '@bv/engine';
import type { Evidence, Landing, Post, RangeView, Reveal, Scene, Sky, SmsCell, Star, Tower, Wave, Zone } from '../shared.ts';

export const CHAPTERS = 6;
const COLS = 'ABCDEFGHIJ';
/** One timing-advance step on this network, in km. */
export const TA_KM = 0.55;
export const SOUND = 343; // m/s at about 20 °C, the evening air on the plateau
/** The monastery on the 10 × 10 km search map (km from the south-west corner). */
export const MONASTERY: [number, number] = [1.6, 2.4];
export const MAX_MISDISPATCH = 3;
const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const r2 = (n: number) => Math.round(n * 100) / 100;

// ---------- 1 · the ransom photo ----------
const CAPTIONS = [
  'جرانيت وردي، وادي الحَصَى. الصخرة دي عندها ٦٠٠ مليون سنة 🪨',
  'أول يوم شغل ميداني في الماستر',
  'عمّو سالم بيقول الجبل بيتكلم للي بيسمع',
  'عيّنة ١٤ · بازلت بفقاعات',
  'الطريق للنبع بعد المطر',
  'مكان بابا المفضل. وحشتني يا بابا',
  'كوم حجارة علّمنا بيه الطريق',
  'شاي على النار والجبل ساكت',
];

function sceneKey(s: Scene) {
  return `${s.ridge}${s.scarf}${s.hand}${s.cairn ? 1 : 0}`;
}

function buildRansom(r: Rng) {
  const truth: Scene = { ridge: pick([0, 1, 2, 3] as const, r), scarf: pick(['plain', 'stripes', 'dots'] as const, r), hand: pick(['rock', 'hammer', 'none'] as const, r), cairn: r() < 0.5 };
  // Every decoy differs from the ransom photo in exactly one thing you can see in it.
  const vary: ((s: Scene) => Scene)[] = [
    (s) => ({ ...s, ridge: pick(([0, 1, 2, 3] as const).filter((x) => x !== s.ridge), r) }),
    (s) => ({ ...s, scarf: pick((['plain', 'stripes', 'dots'] as const).filter((x) => x !== s.scarf), r) }),
    (s) => ({ ...s, hand: pick((['rock', 'hammer', 'none'] as const).filter((x) => x !== s.hand), r) }),
    (s) => ({ ...s, cairn: !s.cairn }),
  ];
  const seen = new Set([sceneKey(truth)]);
  const decoys: Scene[] = [];
  let guard = 0;
  while (decoys.length < 5 && guard++ < 200) {
    const d = vary[decoys.length % 4]!(truth);
    if (seen.has(sceneKey(d))) continue;
    seen.add(sceneKey(d));
    decoys.push(d);
  }
  const days = shuffled(
    ['2025-03-14', '2025-04-02', '2025-06-21', '2025-10-08', '2025-11-30', '2026-02-17', '2026-04-25', '2026-07-03', '2026-09-12'],
    r,
  ).slice(0, 6).sort().reverse();
  const caps = shuffled(CAPTIONS, r);
  const scenes = shuffled([truth, ...decoys], r);
  const archive: Post[] = scenes.map((scene, i) => ({
    id: `p${i}${Math.floor(r() * 1e5).toString(36)}`,
    date: days[i]!,
    likes: between(40, 380, r),
    caption: caps[i]!,
    scene,
  }));
  const answer = archive[scenes.indexOf(truth)]!;
  return { scene: truth, archive, answer: answer.id, answerDate: answer.date };
}

// ---------- 2 · the towers ----------
function cellOf(x: number, y: number) {
  return `${COLS[Math.floor(x)]}${Math.floor(y) + 1}`;
}

function buildTowers(r: Rng) {
  const names = ['برج الدير', 'برج وادي الراحة', 'برج طريق نويبع'];
  for (let attempt = 0; attempt < 400; attempt++) {
    const towers: Tower[] = [
      { id: 'T1', name: names[0]!, x: r2(0.6 + r() * 1.2), y: r2(7.6 + r() * 1.8), ta: 0 },
      { id: 'T2', name: names[1]!, x: r2(8.2 + r() * 1.4), y: r2(8.0 + r() * 1.6), ta: 0 },
      { id: 'T3', name: names[2]!, x: r2(7.4 + r() * 2.0), y: r2(0.5 + r() * 1.4), ta: 0 },
    ];
    const P: [number, number] = [r2(3.3 + r() * 5), r2(3.8 + r() * 4.8)];
    const fx = P[0] - Math.floor(P[0]), fy = P[1] - Math.floor(P[1]);
    if (fx < 0.3 || fx > 0.7 || fy < 0.3 || fy > 0.7) continue;
    for (const t of towers) t.ta = Math.round(dist(P, [t.x, t.y]) / TA_KM);
    // The phone was somewhere within half a step of each ring; exactly one 1 km square may fit all three.
    const fits: string[] = [];
    for (let cx = 0; cx < 10; cx++) for (let cy = 0; cy < 10; cy++) {
      let ok = false;
      for (let i = 0; i <= 10 && !ok; i++) for (let j = 0; j <= 10 && !ok; j++) {
        const q: [number, number] = [cx + i / 10, cy + j / 10];
        ok = towers.every((t) => Math.abs(dist(q, [t.x, t.y]) - t.ta * TA_KM) <= TA_KM / 2);
      }
      if (ok) fits.push(cellOf(cx + 0.5, cy + 0.5));
    }
    if (fits.length === 1 && fits[0] === cellOf(P[0], P[1]) && dist(P, MONASTERY) > 2.2) return { towers, P, answer: fits[0]! };
  }
  throw new Error('towers: no unique layout');
}

// ---------- 3 · the bell ----------
function buildBell(P: [number, number], r: Rng) {
  const metres = dist(P, MONASTERY) * 1000;
  const delay = metres / SOUND;
  const startOffset = Math.round((0.6 + r() * 1.8) * 10) / 10;
  const bellAt = Math.round((delay - startOffset) * 20) / 20;
  const echoAt = Math.round((bellAt + 1.2 + r() * 1.3) * 20) / 20;
  const length = Math.ceil(echoAt + 3.5);
  const env: number[] = [];
  // Speech before the bell and after the echo, wind throughout.
  const spans: [number, number][] = [[0.4, Math.min(bellAt - 1.2, 4.6)], [echoAt + 2.4, length - 0.3]];
  const voice = spans.filter(([a, b]) => b - a > 0.8);
  for (let i = 0; i < length * 20; i++) {
    const t = i / 20;
    let v = 0.05 + r() * 0.04;
    for (const [a, b] of voice) if (t >= a && t <= b) v = Math.max(v, 0.25 + 0.3 * Math.abs(Math.sin(t * 7.3)) * (0.6 + r() * 0.4));
    if (t >= bellAt) v = Math.max(v, Math.exp(-(t - bellAt) / 0.9));
    if (t >= echoAt) v = Math.max(v, 0.42 * Math.exp(-(t - echoAt) / 0.8));
    env.push(Math.round(Math.min(1, v) * 100) / 100);
  }
  const wave: Wave = {
    startOffset,
    length,
    env,
    events: [
      ...voice.map(([a]) => ({ at: a, kind: 'voice' as const })),
      { at: bellAt, kind: 'bell' },
      { at: echoAt, kind: 'echo' },
    ],
    transcript: [
      { at: voice[0]?.[0] ?? 0.4, text: 'ماما… الشبكة بتقطع. إحنا كويسين، والله كويسين.' },
      { at: echoAt + 2.4, text: 'سامعة جرس الدير؟ يبقى إحنا مش بعيد. عمو سالم مش قادر يمشي… هنستنى هنا.' },
    ],
  };
  return { wave, answer: Math.round(delay * SOUND) };
}

// ---------- 4 · Salem's message ----------
function segDist(p: [number, number], a: [number, number], b: [number, number]) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
const lineDist = (p: [number, number], line: [number, number][]) => Math.min(...line.slice(1).map((b, i) => segDist(p, line[i]!, b)));

function buildSms(P: [number, number], r: Rng) {
  const E = Math.min(9, Math.floor(P[0]) + pick([0, 1], r));
  const N = Math.min(9, Math.floor(P[1]) + pick([0, 1], r));
  for (let attempt = 0; attempt < 500; attempt++) {
    const wadi: [number, number][] = [];
    let y = 150 + r() * 700;
    for (let x = 0; x <= 1000; x += 125) {
      wadi.push([x, Math.round(y)]);
      y = Math.max(80, Math.min(920, y + (r() - 0.5) * 300));
    }
    const near: [number, number][] = [];
    for (let u = 1; u <= 9; u++) for (let v = 1; v <= 9; v++) if (lineDist([u * 100, v * 100], wadi) <= 35) near.push([u, v]);
    if (!near.length) continue;
    const [u, v] = pick(near, r);
    const chk = (E + u + N + v) % 10;
    // Every other reading that passes the check digit must land well off the wadi.
    let unique = true;
    for (let u2 = 0; u2 <= 9 && unique; u2++) {
      if (u2 === u) continue;
      const v2 = (((chk - E - N - u2) % 10) + 10) % 10;
      if (lineDist([u2 * 100, v2 * 100], wadi) < 130) unique = false;
    }
    if (!unique) continue;
    const cliffs: [number, number][][] = [];
    for (let k = 0; k < 3; k++) {
      const cx = 100 + r() * 800, cy = 100 + r() * 800;
      if (lineDist([cx, cy], wadi) < 160) continue;
      cliffs.push(Array.from({ length: 5 }, (_, i) => [Math.round(cx + i * 40 - 80), Math.round(cy + Math.sin(i) * 30)] as [number, number]));
    }
    const cell: SmsCell = { e: E, n: N, chk, wadi, cliffs };
    return { cell, raw: `inReach · 21:42 · POS ${E}_ ${N}_ CHK ${chk} · RIGL SALEM MAKSOURA. NOUR MA3AYA. FI KAHF GANB EL WADI`, answer: { e: u, n: v } };
  }
  throw new Error('sms: no unique layout');
}

// ---------- 5 · the sky ----------
/** The Plough, roughly as it sits on the sky (arbitrary units): Alkaid, Mizar, Alioth, Megrez, Phecda, Merak, Dubhe. */
const PLOUGH: [number, number][] = [[0, 0], [1.0, 0.25], [1.85, 0.35], [2.7, 0.45], [2.85, 1.3], [4.0, 1.35], [4.05, 0.45]];

function buildSky(r: Rng) {
  const W = 1000, H = 600, HORIZON = 470;
  for (let attempt = 0; attempt < 500; attempt++) {
    const s = 34 + r() * 12;
    const th = (r() - 0.5) * 1.4 + Math.PI; // bowl up and to the side, like an evening sky low in the north
    const ox = 220 + r() * 300, oy = 300 + r() * 120;
    const rot = ([x, y]: [number, number]): [number, number] => [
      ox + s * (x * Math.cos(th) - y * Math.sin(th)),
      oy + s * (x * Math.sin(th) + y * Math.cos(th)),
    ];
    // Round first: the pointer line must be exact on the positions the players actually see.
    const plough = PLOUGH.map(rot).map(([x, y]) => [Math.round(x), Math.round(y)] as [number, number]);
    const merak = plough[5]!, dubhe = plough[6]!;
    const step: [number, number] = [dubhe[0] - merak[0], dubhe[1] - merak[1]];
    const at = (k: number, turn = 0): [number, number] => {
      const c = Math.cos(turn), sn = Math.sin(turn);
      const v: [number, number] = [step[0] * c - step[1] * sn, step[0] * sn + step[1] * c];
      return [dubhe[0] + k * v[0], dubhe[1] + k * v[1]];
    };
    const polaris = at(5);
    const decoys = [at(3, 0.05), at(7.5, -0.04), at(5, 0.45), at(4.6, -0.5)];
    const inside = ([x, y]: [number, number]) => x > 30 && x < W - 30 && y > 30 && y < HORIZON - 40;
    if (![...plough, polaris].every(inside)) continue;
    const cands = [polaris, ...decoys.filter(inside)];
    if (cands.length < 4) continue;
    // Add two loose bright stars away from the line.
    for (let k = 0; k < 2; k++) cands.push([60 + r() * (W - 120), 50 + r() * (HORIZON - 120)]);
    const all = [...plough, ...cands];
    if (cands.some((c) => all.some((o) => o !== c && dist(o, c) < 28))) continue;
    const stars: Star[] = cands.map(([x, y], i) => ({ id: `s${Math.floor(r() * 1e6).toString(36)}${i}`, x: Math.round(x), y: Math.round(y), mag: i === 0 ? 2.0 : 1.8 + r() * 0.6, pick: true }));
    const answer = stars[0]!.id;
    for (let k = 0; k < 70; k++) {
      const x = r() * W, y = r() * (HORIZON - 10);
      if (all.some((o) => dist(o, [x, y]) < 22)) continue;
      stars.push({ id: `f${k}`, x: Math.round(x), y: Math.round(y), mag: 3.6 + r() * 1.6, pick: false });
    }
    const ridge: [number, number][] = [];
    for (let x = 0; x <= W; x += 50) ridge.push([x, Math.round(HORIZON + Math.sin(x / 90 + r()) * 18 + r() * 30)]);
    const sky: Sky = { stars: shuffled(stars, r), plough, ridge };
    return { sky, answer };
  }
  throw new Error('sky: no layout');
}

// ---------- 6 · the landing zone ----------
const ellipse = (cx: number, cy: number, rx: number, ry: number): [number, number][] =>
  Array.from({ length: 37 }, (_, i) => [Math.round(cx + rx * Math.cos((i / 36) * 2 * Math.PI)), Math.round(cy + ry * Math.sin((i / 36) * 2 * Math.PI))]);

function buildLanding(r: Rng) {
  for (let attempt = 0; attempt < 800; attempt++) {
    const ridge: [number, number][] = [];
    for (let x = -1100; x <= 1100; x += 220) ridge.push([x, Math.round(-70 + (r() - 0.5) * 60)]);
    const side = r() < 0.5 ? 1 : -1;
    const ang = (lo: number, hi: number) => (lo + r() * (hi - lo)) * (Math.PI / 180);
    const polar = (d: number, a: number): [number, number] => [Math.round(d * Math.cos(a)), Math.round(d * Math.sin(a))];
    const good = polar(280 + r() * 220, ang(30, 150));
    const slope = polar(220 + r() * 250, ang(20, 160));
    const far = polar(850 + r() * 120, side > 0 ? ang(10, 40) : ang(140, 170));
    const south = polar(260 + r() * 220, ang(-150, -30));
    const z = [good, slope, far, south];
    if (z.some(([, y]) => Math.abs(y) > 640) || z.some(([x]) => Math.abs(x) > 1040)) continue;
    // Ridge side: the north zones must sit clearly north of the ridge, the south one clearly south of it.
    const ridgeY = (x: number) => {
      for (let i = 1; i < ridge.length; i++) if (x <= ridge[i]![0]) {
        const [a, b] = [ridge[i - 1]!, ridge[i]!];
        return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
      }
      return ridge[ridge.length - 1]![1];
    };
    if ([good, slope, far].some(([x, y]) => y - ridgeY(x) < 90) || south[1] - ridgeY(south[0]) > -90) continue;
    if (z.some((a, i) => z.some((b, j) => i !== j && dist(a, b) < 180))) continue;
    // Hills drawn as rings of contours, clear of every zone except the slope trap, which gets two lines through it.
    const contours: [number, number][][] = [];
    let ok = true;
    for (let h = 0; h < 3 && ok; h++) {
      let placed = false;
      for (let t = 0; t < 40 && !placed; t++) {
        const c: [number, number] = [Math.round(-900 + r() * 1800), Math.round(-560 + r() * 1120)];
        const rx = 70 + r() * 90, ry = 50 + r() * 70;
        const rings = [0, 45, 90].map((k) => ellipse(c[0], c[1], rx + k, ry + k));
        if (z.every((p) => rings.every((ring) => lineDist(p, ring) > 70)) && dist(c, [0, 0]) > rx + 160) {
          contours.push(...rings);
          placed = true;
        }
      }
      ok = placed;
    }
    if (!ok) continue;
    for (const off of [-28, 26]) {
      const line: [number, number][] = [];
      for (let k = -4; k <= 4; k++) line.push([Math.round(slope[0] + k * 70), Math.round(slope[1] + off + k * 22 + Math.sin(k) * 10)]);
      contours.push(line);
    }
    if ([good, far, south].some((p) => contours.slice(-2).some((l) => lineDist(p, l) < 70))) continue;
    const ids = shuffled(['A', 'B', 'C', 'D'] as const, r);
    const zones: Zone[] = [good, slope, far, south].map(([x, y], i) => ({ id: ids[i]!, x, y }));
    const landing: Landing = { ridge, contours, zones: [...zones].sort((a, b) => a.id.localeCompare(b.id)), caveOpens: 'north' };
    return { landing, answer: ids[0]!, traps: { slope: ids[1]!, far: ids[2]!, south: ids[3]! } };
  }
  throw new Error('landing: no layout');
}

// ---------- state ----------
export interface TeamState {
  step: number;
  wrong: number;
  misdispatch: number;
  ransom: ReturnType<typeof buildRansom>;
  towers: ReturnType<typeof buildTowers>;
  bell: ReturnType<typeof buildBell>;
  sms: ReturnType<typeof buildSms>;
  sky: ReturnType<typeof buildSky>;
  landing: ReturnType<typeof buildLanding>;
  ending: 'rescued' | 'late' | 'lost' | null;
}

function createTeam({ teamIndex, seed }: { teamIndex: number; seed: number }): TeamState {
  const r = rng(seed + (teamIndex + 1) * 7919);
  const towers = buildTowers(r);
  return {
    step: 0,
    wrong: 0,
    misdispatch: 0,
    ransom: buildRansom(r),
    towers,
    bell: buildBell(towers.P, r),
    sms: buildSms(towers.P, r),
    sky: buildSky(r),
    landing: buildLanding(r),
    ending: null,
  };
}

function evidence(s: TeamState): Evidence {
  switch (s.step) {
    case 0:
      return {
        ransom: {
          scene: s.ransom.scene,
          handle: '@sinai.hostage.news',
          posted: '2026-12-09 · 21:14',
          text: 'البنت دي معانا من النهارده الصبح. اللي عايزها يحوّل ٥٠٠ ألف على المحفظة اللي في البايو قبل الضهر. لو بلّغتوا البوليس مش هتشوفوها.',
          archive: s.ransom.archive,
        },
      };
    case 1: return { towers: { towers: s.towers.towers, taMetres: TA_KM * 1000, monastery: MONASTERY } };
    case 2: return { bell: { ...s.bell.wave, monastery: MONASTERY } };
    case 3: return { sms: { ...s.sms.cell, raw: s.sms.raw } };
    case 4: return { sky: s.sky.sky };
    case 5: return { landing: s.landing.landing };
    default: return {};
  }
}

function reveals(s: TeamState): Reveal[] {
  const d = s.ransom.answerDate.split('-').map(Number);
  const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const date = `${arDigits(d[2]!)} ${months[d[1]! - 1]} ${arDigits(d[0]!)}`;
  const km = arDigits((s.bell.answer / 1000).toFixed(1));
  const { e, n } = s.sms.answer;
  const grid = arDigits(`${s.sms.cell.e}${e} ${s.sms.cell.n}${n}`);
  const all: Reveal[] = [
    { title: 'الصورة قديمة', text: `صورة «الفدية» هي نفس الصورة اللي نور نزّلتها يوم ${date}، بعد ما حد شال ألوانها وقصّها. الحساب اتعمل امبارح بالليل، وعنده ٣ متابعين. ده نصب: محدش خاطف نور. لكن ده معناه حاجة أصعب: هي لسه في الجبل، والليلة كانت تحت الصفر.` },
    { title: `آخر إشارة: ${s.towers.answer}`, text: `التلات حلقات بتتقابل في مربع ${s.towers.answer}. ده المكان اللي تليفون نور لقط فيه شبكة لآخر مرة، الساعة ٥ العصر، ثواني بس.` },
    { title: `${km} كيلو من الدير`, text: `الجرس اتضرب ٥:٠٠:٠٠ بالظبط، ووصل لتليفون نور بعدها بكام ثانية. الصوت بيمشي ٣٤٣ متر في الثانية: يعني كانت على بعد ${km} كيلو من الدير، ودي نفس مسافة مربع ${s.towers.answer}. والصدى اللي بعده جاي من جرف قريب، مش جرس تاني.` },
    { title: `الكهف عند ${grid}`, text: `رسالة سالم كانت ناقصة رقمين. رقم المراجعة اللي عيد علّمه لأبوه يخلّي عشر قراءات ممكنة، وواحدة بس منهم على الوادي: ${grid}. «رِجل سالم مكسورة. نور معايا. في كهف جنب الوادي.»` },
    { title: 'الكهف بيبص للشمال', text: 'نور صوّرت السما من بُق الكهف. النجمتين اللي في طرف المغرفة بيشاوروا على النجم القطبي، والنجم القطبي دايمًا فوق الشمال بالظبط. الكاميرا كانت شايفاه فوق خط الجبل: يعني الكهف فاتح ناحية الشمال، والجبل اللي ورا الكهف هو اللي حاجب الشبكة.' },
    { title: 'الطيارة نزلت', text: 'الهليكوبتر نزلت في المكان الصح، ونور كانت واقفة على الصخرة بتلوّح ببطانية الطوارئ البرتقاني. سالم اتنقل لمستشفى شرم. ونور رفضت تطلع في أول طلعة: «لما يركب هو الأول».' },
  ];
  return all.slice(0, Math.min(s.step, CHAPTERS));
}

function view(s: TeamState): RangeView {
  return { step: s.step, reveals: reveals(s), evidence: s.step < CHAPTERS ? evidence(s) : {}, wrong: s.wrong, misdispatch: s.misdispatch, ending: s.ending };
}

const DEVICE: Record<string, string> = { ransom: 'phone', tower: 'map', bell: 'recorder', sms: 'messenger', sky: 'gallery', dispatch: 'radio' };
const DEVICE_LABEL: Record<string, string> = { phone: 'تليفون الأم', map: 'خريطة الأبراج', recorder: 'الرسالة الصوتية', messenger: 'جهاز عيد', gallery: 'صورة السما', radio: 'جهاز الطيارة' };
const STEP_OF: Record<string, number> = { ransom: 0, tower: 1, bell: 2, sms: 3, sky: 4, dispatch: 5 };
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const stale: ActionOutcome = { correct: false, note: 'الخطوة دي اتقفلت خلاص.' };
const DISPATCH_PENALTY = 3 * 60_000;

function act(s: TeamState, raw: unknown): ActionOutcome {
  const a = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const type = String(a.type);
  const step = own(STEP_OF, type) ? STEP_OF[type] : undefined;
  if (step === undefined || s.ending || step !== s.step) return stale;

  let miss: string | null = null;
  switch (type) {
    case 'ransom': {
      const post = String(a.post ?? '');
      const hit = s.ransom.archive.find((p) => p.id === post);
      if (!hit) miss = 'اختاروا بوست من أرشيف نور.';
      else if (post !== s.ransom.answer) miss = 'قرّبتوا، بس فيه حاجة واحدة مختلفة بين الصورتين. قارنوا الجبل، والطرحة، واللي في إيدها، وكوم الحجارة.';
      break;
    }
    case 'tower': {
      const cell = normAnswer(a.cell).toUpperCase();
      if (!/^[A-J](10|[1-9])$/.test(cell)) miss = 'اكتبوا المربع زي ما هو على الخريطة: حرف ورقم، زي E6.';
      else if (cell !== s.towers.answer) miss = 'التلات حلقات مش بتتقابل هنا. اتأكدوا إن نص القطر = TA × ٥٥٠ متر لكل برج.';
      break;
    }
    case 'bell': {
      const m = Number(normAnswer(a.metres));
      if (!Number.isFinite(m) || m <= 0) miss = 'اكتبوا المسافة بالمتر.';
      else if (Math.abs(m - s.bell.answer) > 150) {
        const echo = s.bell.wave.events.find((e) => e.kind === 'echo')!;
        const viaEcho = (echo.at + s.bell.wave.startOffset) * SOUND;
        miss = Math.abs(m - viaEcho) <= 200
          ? 'دي مسافة الصدى، مش الجرس. أول ضربة هي اللي جاية من الدير على طول.'
          : 'المسافة دي مش راكبة. التسجيل ما بداش ٥:٠٠:٠٠ بالظبط: زوّدوا وقت البداية على مكان الضربة.';
      }
      break;
    }
    case 'sms': {
      const e = Number(a.e), n = Number(a.n);
      if (!Number.isInteger(e) || !Number.isInteger(n) || e < 0 || e > 9 || n < 0 || n > 9) miss = 'كل خانة ناقصة رقم واحد من ٠ لـ ٩.';
      else if ((s.sms.cell.e + e + s.sms.cell.n + n) % 10 !== s.sms.cell.chk) miss = 'الرقمين دول مش بيعدّوا رقم المراجعة. اجمعوا الأربع أرقام وخدوا آخر رقم في المجموع.';
      else if (e !== s.sms.answer.e || n !== s.sms.answer.n) miss = 'الرقمين بيعدّوا المراجعة، بس النقطة دي مش على الوادي. سالم قال «جنب الوادي».';
      break;
    }
    case 'sky': {
      const star = String(a.star ?? '');
      if (!s.sky.sky.stars.some((x) => x.id === star && x.pick)) miss = 'اختاروا نجمة من اللي بتنوّر.';
      else if (star !== s.sky.answer) miss = 'مش هي. مدّوا الخط من النجمتين اللي في آخر المغرفة، حوالي خمس أضعاف المسافة اللي بينهم.';
      break;
    }
    case 'dispatch': {
      const zone = String(a.zone ?? '');
      const t = s.landing.traps;
      if (!['A', 'B', 'C', 'D'].includes(zone)) return { correct: false, note: 'اختاروا مكان نزول من الأربعة.' };
      if (zone === s.landing.answer) break;
      s.misdispatch += 1;
      const why = zone === t.slope ? 'الطيار: «المكان مايل، فيه خطوط كنتور جوا الدايرة. مش هنزل هنا.»'
        : zone === t.far ? 'الطيار: «نزلت، بس ده بعيد قوي عن الكهف. نقّالة على الصخر كده هتاخد ساعة.»'
        : 'الطيار: «ده ورا الجبل. الكهف فاتح من الناحية التانية.»';
      if (s.misdispatch >= MAX_MISDISPATCH) {
        s.ending = 'lost';
        return { correct: false, note: `${why} والطيارة لازم ترجع تموّن. البلاغ اتسحب منكم.`, lost: true };
      }
      return {
        correct: false,
        note: `${why} الطلعة دي خدت ٣ دقايق من وقتكم. فاضل ${arDigits(MAX_MISDISPATCH - s.misdispatch)} قبل ما الطيارة ترجع.`,
        lock: { device: 'radio', label: DEVICE_LABEL.radio!, ms: 45_000 },
      };
    }
  }

  if (miss) {
    s.wrong += 1;
    const out: ActionOutcome = { correct: false, note: miss };
    if (s.wrong >= 2) {
      const device = DEVICE[type]!;
      out.lock = { device, label: DEVICE_LABEL[device]!, ms: Math.min(30_000 * (s.wrong - 1), 120_000) };
    }
    return out;
  }

  s.step += 1;
  s.wrong = 0;
  const out: ActionOutcome = { correct: true, chapterCompleted: true, pager: PAGER[s.step - 1] };
  if (s.step === CHAPTERS) {
    s.ending = 'rescued';
    if (s.misdispatch) out.penaltyMs = s.misdispatch * DISPATCH_PENALTY;
  }
  return out;
}

const PAGER: string[][] = [
  ['منى (أم نور): الحساب ده كلّمني الساعة ٩ ونص بالليل، بعد ما صحاب نور نزّلوا بوست إنها مختفية. أنا كنت هحوّل.'],
  ['الرائد هشام فتحي، غرفة عمليات سانت كاترين: عندنا عربيتين على طريق الوادي. محتاجين نقطة أدق قبل ما الطيارة تقوم.'],
  ['عيد (ابن سالم): أبويا عمره ما يسيب حد في الجبل. ولو اتأخر، يبقى حد مش قادر يمشي.'],
  ['عيد: أنا اللي علّمت أبويا يكتب رقم المراجعة في آخر الرسالة، علشان صوابعه بتغلط في البرد.'],
  ['منى: سالم كان دليل كمال جوزي عشرين سنة. سنة ٢٠١٩ شاله على ضهره من الجبل لما قلبه وقف. كمال مات في العيادة، وسالم ما سابوش لحظة.'],
  [],
];

const PROGRESS: { label: string; hints: string[] }[] = [
  { label: '١: صورة الفدية', hints: ['الصورة متشالة ألوانها ومقصوصة. قارنوا الأشكال مش الألوان.', 'فيه أربع حاجات تتشاف: شكل الجبل ورا، نقشة الطرحة، اللي في إيدها، وكوم الحجارة.', 'كل بوست في الأرشيف مختلف عن صورة الفدية في حاجة واحدة بس، ماعدا واحد.'] },
  { label: '٢: الأبراج', hints: ['كل برج بيقول المسافة بوحدات TA. الوحدة = ٥٥٠ متر.', 'ارسموا حلقة حوالين كل برج بنص قطر TA × ٠٫٥٥ كيلو.', 'المربع اللي التلات حلقات بيتقابلوا فيه هو الإجابة. المربع كيلو في كيلو.'] },
  { label: '٣: الجرس', hints: ['الجرس بيضرب ٥:٠٠:٠٠ بالظبط. التسجيل بدأ بعدها بشوية: البداية مكتوبة فوق الموجة.', 'وقت الوصول = وقت بداية التسجيل + مكان أول ضربة على الموجة. ده وقت سفر الصوت.', 'المسافة = الوقت × ٣٤٣ متر. الضربة التانية الأضعف صدى، سيبوها.'] },
  { label: '٤: رسالة سالم', hints: ['الرسالة فيها رقمين ناقصين. رقم المراجعة CHK = آخر رقم في مجموع الأربع أرقام.', 'جرّبوا كل رقم من ٠ لـ ٩ في الخانة الأولى؛ التانية بتتحسب من المراجعة. هيطلع عشر نقط.', 'ارسموا العشر نقط على مربع الخريطة. واحدة بس على الوادي.'] },
  { label: '٥: صورة السما', hints: ['دوّروا على المغرفة: سبع نجوم، أربعة منهم مربع.', 'النجمتين اللي في طرف المربع البعيد عن اليد بيشاوروا على النجم القطبي.', 'امشوا على نفس الخط حوالي خمس أضعاف المسافة بين النجمتين.'] },
  { label: '٦: البلاغ للطيارة', hints: ['كارت الطيار فيه تلات شروط. كل مكان غلط بيكسر شرط واحد.', 'الكنتور = خط ارتفاع. لو خط بيعدّي جوا الدايرة، الأرض مايلة.', 'الكهف فاتح للشمال (من صورة السما). المكان لازم يبقى شمال خط الجبل، وقريب: ٦٠٠ متر بحد أقصى.'] },
];

function answers(s: TeamState) {
  const post = s.ransom.archive.find((x) => x.id === s.ransom.answer)!;
  const star = s.sky.sky.stars.find((x) => x.id === s.sky.answer)!;
  return [
    `بوست يوم ${post.date}: «${post.caption}»`,
    `المربع ${s.towers.answer}`,
    `${s.bell.answer} متر (مقبول ± ١٥٠)`,
    `الرقمين الناقصين: ${s.sms.answer.e} (شرق) و ${s.sms.answer.n} (شمال)`,
    `النجم القطبي: على بعد ${Math.round(star.x / 10)}% من شمال الصورة و ${Math.round(star.y / 6)}% من فوقها`,
    `مكان النزول ${s.landing.answer}`,
  ].map((text, i) => ({ stepId: `c${i}`, label: PROGRESS[i]!.label, text }));
}

export const outOfRange: ScenarioServer<TeamState> = {
  answers,
  id: 'out-of-range',
  openingPager: ['غرفة عمليات سانت كاترين: نور كمال وسالم أبو عيد مارجعوش من امبارح. الطيارة جاهزة أول ما النور يطلع. محتاجين مكانهم.'],
  createTeam,
  view,
  act,
  progress: (s) => (s.step >= CHAPTERS ? { stepId: 'done', label: 'اتلقوا', hints: [] } : { stepId: `c${s.step}`, ...PROGRESS[s.step]! }),
  timeUp(s) {
    if (!s.ending) s.ending = 'late';
  },
  deviceOf: (raw) => {
    const t = raw && typeof raw === 'object' ? String((raw as { type?: unknown }).type) : '';
    return own(DEVICE, t) ? DEVICE[t]! : null;
  },
};

/** For tests: the answers, never sent to a client. */
export const answersOf = (s: TeamState) => ({
  ransom: s.ransom.answer,
  tower: s.towers.answer,
  bell: s.bell.answer,
  sms: s.sms.answer,
  sky: s.sky.answer,
  dispatch: s.landing.answer,
  traps: s.landing.traps,
});
