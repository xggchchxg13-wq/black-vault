/** 2D art for the basement map. One map cell is one SVG unit. */
import type { Point } from '../shared.ts';

export type Facing = 'U' | 'D' | 'L' | 'R';

export function Tile({ x, y, wall, face, lit }: { x: number; y: number; wall: boolean; face: boolean; lit: boolean }) {
  const odd = (x * 7 + y * 3) % 5;
  return (
    <g transform={`translate(${x} ${y})`} className={lit ? undefined : 'dim'}>
      <rect className={wall ? 'wall' : 'floor'} width="1.02" height="1.02" />
      {!wall && <rect className="slab" x="0.05" y="0.05" width="0.9" height="0.9" rx="0.06" />}
      {!wall && odd === 0 && <path className="crack" d="M0.2 0.7 0.34 0.62 0.4 0.72 0.55 0.66" />}
      {!wall && odd === 3 && <path className="crack" d="M0.68 0.22h0.08M0.74 0.34h0.04" />}
      {/* A wall with floor below it shows its brick front. */}
      {wall && face && (
        <>
          <rect className="brick" y="0.34" width="1.02" height="0.68" />
          <path className="mortar" d="M0 0.34H1M0 0.57H1M0 0.8H1M0.5 0.34V0.57M0.25 0.57V0.8M0.75 0.57V0.8M0.5 0.8V1" />
        </>
      )}
      {wall && !face && <path className="mortar" d="M0.08 0.08H0.92" />}
    </g>
  );
}

export function PaperSheet({ x, y }: Point) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path className="paper-item" d="M0.28 0.24H0.6L0.74 0.38V0.8H0.28Z" />
      <path className="paper-fold" d="M0.6 0.24V0.38H0.74Z" />
      <path className="paper-text" d="M0.35 0.47H0.66M0.35 0.57H0.66M0.35 0.67H0.54" />
    </g>
  );
}

export function IronDoor({ x, y }: Point) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path className="door" d="M0.12 0.98V0.34Q0.5 -0.1 0.88 0.34V0.98Z" />
      <path className="door-band" d="M0.12 0.46H0.88M0.12 0.76H0.88" />
      <circle className="door-knob" cx="0.7" cy="0.61" r="0.07" />
    </g>
  );
}

/** The team's agent: hat, long coat and a lantern. `step` restarts the walk cycle on every move. */
export function Walker({ at, facing, step }: { at: Point; facing: Facing; step: number }) {
  const side = facing === 'L' || facing === 'R';
  const back = facing === 'U';
  const walk = step > 0 ? ' walking' : '';
  return (
    <g className="walker" style={{ transform: `translate(${at.x + 0.5}px, ${at.y + 0.5}px)` }}>
      <circle className="glow" r="1.5" />
      <ellipse className="shadow" cy="0.43" rx="0.3" ry="0.09" />
      <g transform={facing === 'L' ? 'scale(-1.3 1.3)' : 'scale(1.3)'}>
        <g key={step} className={`figure${walk}`}>
          {[-1, 1].map((leg) => (
            <g key={leg} transform={`translate(${leg * (side ? 0.03 : 0.1)} 0.17)`}>
              <g className={leg < 0 ? 'leg leg-a' : 'leg leg-b'}>
                <path className="trouser" d="M0 0V0.19" />
                <path className="shoe" d={side ? 'M-0.03 0.22H0.1' : 'M-0.04 0.22H0.04'} />
              </g>
            </g>
          ))}
          <path className="coat" d={side ? 'M-0.13 -0.14H0.11L0.17 0.24H-0.19Z' : 'M-0.17 -0.14H0.17L0.23 0.24H-0.23Z'} />
          {!back && !side && <path className="shirt" d="M-0.07 -0.14H0.07L0 0.04Z" />}
          {!side && <path className="seam" d={back ? 'M0 -0.1V0.24M-0.18 0.08H0.18' : 'M0 0.04V0.24'} />}
          <circle className={back ? 'hair' : 'skin'} cx="0" cy="-0.26" r="0.14" />
          {!back && (
            <>
              {!side && <circle className="eye" cx="-0.05" cy="-0.24" r="0.022" />}
              <circle className="eye" cx={side ? 0.08 : 0.05} cy="-0.24" r="0.022" />
            </>
          )}
          <path className="hat" d="M-0.13 -0.33Q-0.12 -0.53 0 -0.51Q0.12 -0.53 0.13 -0.33Z" />
          <path className="hat-band" d="M-0.13 -0.35H0.13" />
          <path className="brim" d={side ? 'M-0.18 -0.32H0.24' : 'M-0.22 -0.32H0.22'} />
          <g transform={`translate(${side ? 0.1 : 0.22} -0.06)`}>
            <path className="arm" d={side ? 'M-0.09 -0.03 0.11 0.08' : 'M-0.06 -0.04 0.04 0.12'} />
            <g transform={side ? 'translate(0.13 0.08)' : 'translate(0.05 0.13)'}>
              <path className="lantern-frame" d="M-0.04 0.02Q0 -0.05 0.04 0.02" />
              <rect className="lantern" x="-0.055" y="0.02" width="0.11" height="0.13" rx="0.02" />
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}
