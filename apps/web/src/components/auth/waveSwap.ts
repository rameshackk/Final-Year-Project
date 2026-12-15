/**
 * Row-based wave transition for the auth card.
 *
 * The light panel is cut into horizontal rows. Every row owns one white span
 * [L, R] (0..1 of the card width). A transition moves each row on its own
 * clock, started at a per-row offset, so the edge bends like cloth instead of
 * sliding as a hard line. The path is smoothed across rows, so it reads as one
 * continuous shape.
 */

export const ROWS = 12;
const ROW_INDEX = Array.from({ length: ROWS }, (_, i) => i);

/**
 * Start offsets (0..1) for each row: random each call, but smooth from row to
 * row (two sine waves with random phases), so neighbours move together and
 * the edge bends instead of breaking.
 */
export function rowOffsets(): number[] {
  const a = Math.random() * Math.PI * 2;
  const b = Math.random() * Math.PI * 2;
  const raw = ROW_INDEX.map((i) => 0.65 * Math.sin(a + i * 0.62) + 0.35 * Math.sin(b + i * 1.45));
  const lo = Math.min(...raw);
  const hi = Math.max(...raw);
  return raw.map((v) => (hi === lo ? 0.5 : (v - lo) / (hi - lo)));
}

/** Resting edge of the panel at height y (0..1): a soft S-shaped bulge. */
export function restEdge(y: number): number {
  return 0.5 + 0.055 * Math.sin(Math.PI * 2 * (y * 0.85 + 0.08)) + 0.025 * Math.sin(Math.PI * 2 * (y * 1.9 + 0.3));
}

export type Side = 'left' | 'right';
export interface Span {
  l: number;
  r: number;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export function rowY(i: number) {
  return (i + 0.5) / ROWS;
}

/** Resting span for a panel parked on one side. */
export function restSpan(side: Side, y: number): Span {
  const e = restEdge(y);
  return side === 'left' ? { l: 0, r: e } : { l: 1 - e, r: 1 };
}

/** How far through its own move a row is, given global progress t. */
function rowProgress(t: number, offset: number, stagger: number) {
  return clamp01((t - offset * stagger) / (1 - stagger));
}

/**
 * Spans while the panel travels from one side to the other.
 * First the old panel drains toward its outer edge, then the new one floods in
 * from the opposite edge. The two halves overlap a little so it never blinks.
 */
export function swapSpans(from: Side, t: number, offsets: number[]): Span[][] {
  return ROW_INDEX.map((i) => {
    const y = rowY(i);
    const e = restEdge(y);
    const p = rowProgress(t, offsets[i], 0.42);
    const out = easeInOut(clamp01(p / 0.56));
    const inn = easeInOut(clamp01((p - 0.44) / 0.56));
    const spans: Span[] = [];
    if (from === 'left') {
      const r = e * (1 - out);
      if (r > 0.0005) spans.push({ l: 0, r });
      const l = 1 - e * inn;
      if (l < 0.9995) spans.push({ l, r: 1 });
    } else {
      const l = 1 - e * (1 - out);
      if (l < 0.9995) spans.push({ l, r: 1 });
      const r = e * inn;
      if (r > 0.0005) spans.push({ l: 0, r });
    }
    return spans;
  });
}

/** Spans for the opening reveal: a full panel peels back to its resting edge. */
export function introSpans(side: Side, t: number, offsets: number[]): Span[][] {
  return ROW_INDEX.map((i) => {
    const y = rowY(i);
    const e = restEdge(y);
    const p = easeOut(rowProgress(t, offsets[i], 0.38));
    return side === 'left' ? [{ l: 0, r: 1 - (1 - e) * p }] : [{ l: (1 - e) * p, r: 1 }];
  });
}

export function restSpans(side: Side): Span[][] {
  return ROW_INDEX.map((i) => [restSpan(side, rowY(i))]);
}

/**
 * Turn per-row spans into an SVG path in a 1000x1000 box.
 * Left-anchored spans (l = 0) form one blob, right-anchored spans (r = 1)
 * another. Each blob's free edge is a Catmull-Rom curve through the row centres.
 */
export function spansToPath(rows: Span[][]): [string, string] {
  const W = 1000;
  const H = 1000;
  const leftEdge: (number | null)[] = rows.map((s) => s.find((x) => x.l === 0)?.r ?? null);
  // A full-width span belongs to the left blob only; the right blob takes spans that start mid-row.
  const rightEdge: (number | null)[] = rows.map((s) => s.find((x) => x.r === 1 && x.l > 0)?.l ?? null);
  // Drawn as two separate paths so overlapping blobs never cancel each other out.
  return [blob(leftEdge, 'left', W, H), blob(rightEdge, 'right', W, H)];
}

function blob(edge: (number | null)[], side: Side, W: number, H: number): string {
  if (edge.every((v) => v === null)) return '';
  const anchor = side === 'left' ? 0 : W;
  const pts: [number, number][] = edge.map((v, i) => [
    (v === null ? (side === 'left' ? 0 : 1) : v) * W,
    rowY(i) * H,
  ]);
  // Extend to the top and bottom so the shape meets the card's edges.
  pts.unshift([pts[0][0], 0]);
  pts.push([pts[pts.length - 1][0], H]);

  let d = `M${anchor},0 L${f(pts[0][0])},0`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${f(c1x)},${f(c1y)} ${f(c2x)},${f(c2y)} ${f(p2[0])},${f(p2[1])}`;
  }
  d += ` L${anchor},${H} Z`;
  return d;
}

const f = (n: number) => n.toFixed(1);
