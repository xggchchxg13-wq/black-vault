import type { MaskMark, MaskRegion } from '../shared.ts';

/**
 * The funerary mask, drawn in SVG. Marks of age (cracks, chips, a lost bead...) are drawn from the server's evidence.
 * `tone="gold"` is the object on the table; `tone="plate"` is the same drawing in greys for the glass negative.
 * Regions are clickable when `onPick` is given.
 */
export function Mask({
  marks,
  band,
  tone = 'gold',
  picked = [],
  onPick,
  id,
}: {
  marks: MaskMark[];
  band: string;
  tone?: 'gold' | 'plate';
  picked?: MaskRegion[];
  onPick?: (r: MaskRegion) => void;
  id: string;
}) {
  const g = (n: string) => `url(#${id}-${n})`;
  const has = (kind: MaskMark['kind'], side: 'l' | 'r') => marks.some((m) => m.kind === kind && m.region.endsWith(`-${side}`));
  const zone = (r: MaskRegion, d: string, label: string) =>
    onPick ? (
      <path
        key={r}
        d={d}
        className={`gf-zone${picked.includes(r) ? ' is-picked' : ''}`}
        role="checkbox"
        aria-checked={picked.includes(r)}
        aria-label={label}
        tabIndex={0}
        onClick={() => onPick(r)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onPick(r);
          }
        }}
      />
    ) : null;

  // Headdress stripes, drawn once and mirrored for the other side.
  const stripes = Array.from({ length: 9 }, (_, i) => i);
  const lappetStripes = Array.from({ length: 7 }, (_, i) => i);

  return (
    <svg viewBox="0 0 400 500" className={`gf-mask gf-mask-${tone}`} aria-hidden={onPick ? undefined : true}>
      <defs>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--gf-gold-1)" />
          <stop offset="0.45" stopColor="var(--gf-gold-2)" />
          <stop offset="1" stopColor="var(--gf-gold-3)" />
        </linearGradient>
        <radialGradient id={`${id}-face`} cx="0.45" cy="0.38" r="0.7">
          <stop offset="0" stopColor="var(--gf-gold-1)" />
          <stop offset="0.55" stopColor="var(--gf-gold-2)" />
          <stop offset="1" stopColor="var(--gf-gold-3)" />
        </radialGradient>
        <linearGradient id={`${id}-lapis`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--gf-lapis-2)" />
          <stop offset="1" stopColor="var(--gf-lapis)" />
        </linearGradient>
      </defs>

      {/* headdress */}
      <path d="M80 120 Q200 10 320 120 L346 300 L54 300 Z" fill={g('gold')} />
      {stripes.map((i) => {
        const y = 60 + i * 26;
        return <path key={i} d={`M${96 - i * 4} ${y + 40} Q200 ${y - 34 + i * 4} ${304 + i * 4} ${y + 40} L${308 + i * 4} ${y + 52} Q200 ${y - 22 + i * 4} ${92 - i * 4} ${y + 52} Z`} fill={g('lapis')} opacity="0.92" />;
      })}

      {/* lappets: the striped flaps that fall beside the face */}
      {(['l', 'r'] as const).map((side) => {
        const x = side === 'l' ? 54 : 286;
        const broken = has('stripe', side);
        return (
          <g key={side}>
            <rect x={x} y="230" width="60" height="190" rx="8" fill={g('gold')} />
            {lappetStripes.map((i) => (
              <rect key={i} x={x + 4} y={240 + i * 26} width="52" height="12" fill={g('lapis')} opacity={broken && i === 4 ? 0.18 : 0.95} />
            ))}
            {broken && <path d={`M${x + 6} ${346} l14 4 l10 -3 l12 5 l10 -2`} stroke="var(--gf-kohl)" strokeWidth="2" fill="none" />}
          </g>
        );
      })}

      {/* broad collar */}
      <path d="M70 380 Q200 520 330 380 L330 420 Q200 560 70 420 Z" fill={g('gold')} />
      {[0, 1, 2, 3].map((row) => (
        <g key={row}>
          {Array.from({ length: 15 }, (_, i) => {
            const t = (i + 0.5) / 15;
            const x = 80 + t * 240;
            const y = 392 + row * 11 + Math.sin(t * Math.PI) * 58;
            return <circle key={i} cx={x} cy={y} r="4.6" fill={row % 2 ? g('lapis') : 'var(--gf-red)'} stroke="var(--gf-gold-3)" strokeWidth="1" />;
          })}
        </g>
      ))}

      {/* a stone missing from the collar: a large empty socket, readable at a glance on both gold and plate */}
      {(['l', 'r'] as const).map((side) =>
        has('bead', side) ? (
          <g key={side} transform={`translate(${side === 'l' ? 118 : 282} 436)`}>
            <circle r="13" fill="var(--gf-sand)" stroke="var(--gf-kohl)" strokeWidth="2.6" />
            <path d="M-6 -6 L6 6 M6 -6 L-6 6" stroke="var(--gf-kohl)" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        ) : null,
      )}

      {/* inscription band across the chest: reads right to left, signs face the start */}
      <g transform="translate(130 452)">
        <rect x="0" y="0" width="140" height="30" rx="3" fill="var(--gf-gold-3)" opacity="0.35" />
        <Glyphs text={band} />
      </g>

      {/* face */}
      <path d="M120 150 Q200 110 280 150 Q300 250 262 330 Q200 392 138 330 Q100 250 120 150 Z" fill={g('face')} />
      {/* ears */}
      <path d="M112 210 q-22 6 -18 40 q6 26 24 22 Z" fill={g('gold')} />
      <path d="M288 210 q22 6 18 40 q-6 26 -24 22 Z" fill={g('gold')} />

      {/* brows and eyes, inlaid */}
      {(['l', 'r'] as const).map((side) => {
        const s = side === 'l' ? 1 : -1;
        const cx = side === 'l' ? 162 : 238;
        return (
          <g key={side}>
            <path d={`M${cx - 30 * s} 196 Q${cx} 180 ${cx + 30 * s} 192 L${cx + 30 * s} 199 Q${cx} 188 ${cx - 30 * s} 203 Z`} fill={g('lapis')} />
            <path d={`M${cx - 28} 222 Q${cx} 206 ${cx + 28} 222 Q${cx} 236 ${cx - 28} 222 Z`} fill="var(--gf-lamp)" stroke="var(--gf-kohl)" strokeWidth="4" />
            <circle cx={cx} cy="221" r="8" fill="var(--gf-kohl)" />
            <path d={`M${cx + 28 * (side === 'l' ? -1 : 1)} 222 l${-16 * s} 10`} stroke="var(--gf-kohl)" strokeWidth="4" />
            {has('crack', side) && <path d={`M${cx - 36} 176 l12 10 l8 -6 l14 14 l10 -4 l16 12`} stroke="var(--gf-kohl)" strokeWidth="2.4" fill="none" />}
            {has('dent', side) && <ellipse cx={cx + 24 * (side === 'l' ? -1 : 1)} cy="247" rx="11" ry="7" fill="var(--gf-kohl)" opacity="0.5" />}
            {has('chip', side) && <path d={`M${cx - 6} 278 l10 -6 l8 8 l-4 10 l-10 2 Z`} fill="var(--gf-kohl)" opacity="0.7" />}
          </g>
        );
      })}

      {/* nose and mouth */}
      <path d="M196 226 Q192 262 186 272 Q200 280 214 272 Q208 262 204 226" fill="none" stroke="var(--gf-gold-3)" strokeWidth="3" />
      <path d="M176 300 Q200 292 224 300 Q200 316 176 300 Z" fill="var(--gf-red)" opacity="0.55" stroke="var(--gf-gold-3)" strokeWidth="2" />

      {/* plaited beard */}
      <path d="M186 346 L214 346 L220 420 Q200 432 180 420 Z" fill={g('gold')} />
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M184 ${356 + i * 14} Q200 ${364 + i * 14} 216 ${356 + i * 14}`} stroke={g('lapis')} strokeWidth="4" fill="none" />
      ))}

      {/* clickable regions sit on top, invisible until focused or picked */}
      {zone('brow-l', 'M126 168 h76 v40 h-76 Z', 'الحاجب الشمال')}
      {zone('brow-r', 'M198 168 h76 v40 h-76 Z', 'الحاجب اليمين')}
      {zone('eye-l', 'M126 208 h72 v46 h-72 Z', 'العين الشمال')}
      {zone('eye-r', 'M202 208 h72 v46 h-72 Z', 'العين اليمين')}
      {zone('cheek-l', 'M124 256 h62 v50 h-62 Z', 'الخد الشمال')}
      {zone('cheek-r', 'M214 256 h62 v50 h-62 Z', 'الخد اليمين')}
      {zone('lips', 'M168 286 h64 v34 h-64 Z', 'الشفايف')}
      {zone('beard', 'M176 342 h48 v88 h-48 Z', 'الدقن')}
      {zone('lappet-l', 'M50 226 h68 v198 h-68 Z', 'الطرحة الشمال')}
      {zone('lappet-r', 'M282 226 h68 v198 h-68 Z', 'الطرحة اليمين')}
      {zone('band', 'M128 450 h144 v34 h-144 Z', 'الكتابة')}
      {/* The collar zones come after the band: the outer beads dip into its box and must still pick the collar. */}
      {zone('collar-l', 'M70 384 h104 v64 h-26 v18 h-78 Z', 'العقد الشمال')}
      {zone('collar-r', 'M226 384 h104 v82 h-78 v-18 h-26 Z', 'العقد اليمين')}
    </svg>
  );
}

/**
 * A short line of hieroglyph-like signs. Each sign faces right, toward the start of the line,
 * so a mirrored copy is easy to spot: the signs turn to face the wrong way.
 */
function Glyphs({ text }: { text: string }) {
  const signs = text.replace(/[^a-z]/g, '').slice(0, 6).split('');
  return (
    <g fill="var(--gf-kohl)" stroke="var(--gf-kohl)" strokeWidth="1.6" strokeLinecap="round">
      {signs.map((c, i) => {
        const x = 118 - i * 22;
        switch (c) {
          case 'n': // water ripple
            return <path key={i} d={`M${x} 16 l4 -4 l4 4 l4 -4 l4 4`} fill="none" />;
          case 'f': // horned viper, head to the right
            return <path key={i} d={`M${x} 20 q6 -10 12 -2 q2 2 6 -4 l2 2`} fill="none" />;
          case 'r': // mouth
            return <ellipse key={i} cx={x + 9} cy="15" rx="8" ry="3.4" />;
          case 'm': // owl, facing the start of the line
            return <path key={i} d={`M${x + 4} 24 v-10 q2 -6 8 -6 q4 0 5 4 l-4 2 q0 6 -2 10 Z`} />;
          case 't': // bread loaf
            return <path key={i} d={`M${x + 2} 20 q8 -10 16 0 Z`} />;
          default:
            return null;
        }
      })}
    </g>
  );
}
