/**
 * Shaded-relief backdrops for the two ground maps, painted from the same data the team solves with.
 * Decoration only: the lines and points drawn over it are what the puzzle is read from.
 */
import { useLayoutEffect, useRef, useState } from 'react';

type Pt = [number, number];
export interface Ground {
  /** map units */
  x0: number;
  y0: number;
  w: number;
  h: number;
  /** height in the same units as x and y */
  height: (x: number, y: number) => number;
  /** 0..1: how much of the dry stream bed's sand shows here */
  bed?: (x: number, y: number) => number;
}

const hash = (i: number, j: number) => {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y);
  const fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
/** Ridged fractal noise, about 0..1: reads as broken rock. Each octave is turned so the lattice never shows. */
export function rocky(x: number, y: number) {
  let sum = 0, amp = 0.5;
  for (let o = 0; o < 4; o++) {
    sum += amp * (1 - Math.abs(2 * noise(x, y) - 1));
    amp *= 0.48;
    [x, y] = [1.62 * x - 1.21 * y + 5.3, 1.21 * x + 1.62 * y + 1.7]; // x2, rotated about 37°
  }
  return sum;
}

export function lineDistance(x: number, y: number, line: Pt[]) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1]!, [bx, by] = line[i]!;
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return best;
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.trim().slice(i, i + 2), 16));

/** Paints the relief once and returns it as an image URL; `ref` goes on an element inside the scenario's theme. */
export function useRelief(ground: () => Ground, key: string, cols: number) {
  const ref = useRef<SVGSVGElement>(null);
  const [url, setUrl] = useState('');
  useLayoutEffect(() => {
    const g = ground();
    const rows = Math.round((cols * g.h) / g.w);
    const canvas = document.createElement('canvas');
    canvas.width = cols;
    canvas.height = rows;
    const ctx = canvas.getContext('2d');
    if (!ctx || !ref.current) return;
    const css = getComputedStyle(ref.current);
    const [low, mid, high, sand] = ['low', 'mid', 'high', 'sand'].map((n) => rgb(css.getPropertyValue(`--or-terrain-${n}`)));
    const step = g.w / cols;
    const hs = new Float32Array((cols + 1) * (rows + 1));
    let min = Infinity, max = -Infinity;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const v = g.height(g.x0 + i * step, g.y0 + g.h - j * step);
        hs[j * (cols + 1) + i] = v;
        min = Math.min(min, v);
        max = Math.max(max, v);
      }
    const img = ctx.createImageData(cols, rows);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const at = j * (cols + 1) + i;
        const h = hs[at]!;
        const dx = (hs[at + 1]! - h) / step;
        const dy = (h - hs[at + cols + 1]!) / step; // northward
        // light from the north-west
        const lit = (0.55 * dx - 0.55 * dy + 0.63) / Math.hypot(dx, dy, 1);
        const shade = Math.max(0.3, Math.min(1.5, 0.35 + 1.05 * lit));
        const t = (h - min) / (max - min || 1);
        const [a, b, k] = t < 0.5 ? [low!, mid!, t * 2] : [mid!, high!, t * 2 - 1];
        const bed = g.bed ? g.bed(g.x0 + i * step, g.y0 + g.h - j * step) : 0;
        const grain = 0.97 + 0.06 * hash(i, j);
        for (let c = 0; c < 3; c++) {
          const base = a[c]! + (b[c]! - a[c]!) * k;
          img.data[(j * cols + i) * 4 + c] = (base + (sand![c]! - base) * bed) * (bed ? 1 + (shade - 1) * (1 - bed) : shade) * grain;
        }
        img.data[(j * cols + i) * 4 + 3] = 255;
      }
    ctx.putImageData(img, 0, 0);
    setUrl(canvas.toDataURL('image/jpeg', 0.88));
    // the data behind `ground` is fixed for a given key
  }, [key, cols]);
  return { ref, url };
}
