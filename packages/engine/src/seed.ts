/**
 * Seeded randomness for scenario variants. Server halves use these so every team in a room gets
 * different answers, and a team's puzzle can be rebuilt from (seed, teamIndex).
 */
export type Rng = () => number;

/** mulberry32: a small, fast, seeded generator. */
export function rng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled<T>(items: readonly T[], r: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export const pick = <T>(items: readonly T[], r: Rng): T => items[Math.floor(r() * items.length)]!;

/** An integer in [lo, hi]. */
export const between = (lo: number, hi: number, r: Rng) => lo + Math.floor(r() * (hi - lo + 1));

/**
 * One value per team from a pool: the pool is shuffled once per room, then indexed by team,
 * so no two teams in a room share a value while the pool is at least as long as the team count.
 */
export const perTeam = <T>(pool: readonly T[], seed: number, salt: number, teamIndex: number): T =>
  shuffled(pool, rng(seed ^ Math.imul(salt, 0x9e3779b1)))[teamIndex % pool.length]!;

/** Arabic-Indic digits to Latin, trimmed, lower case, spaces and common punctuation removed, alef/yaa/taa folded. */
export function normAnswer(v: unknown): string {
  return String(typeof v === 'string' || typeof v === 'number' ? v : '')
    .slice(0, 80)
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[\s‏‎:.,\-/·_'"]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase();
}

/** Latin digits to Arabic-Indic, for in-fiction documents. */
export const arDigits = (v: string | number) => String(v).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]!);
