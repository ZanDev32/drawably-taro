import { mulberry32 } from "./prng.js";

export interface RoughOptions {
  seed: number;
  roughness: number;
  boil?: number;
  boilSeed?: number;
}

export type Pt = [number, number];

// x/y mirror SVG path commands so the same stroke can be replayed on a 2D
// canvas or serialized back to a `d` attribute
export type Cmd =
  | { c: "M"; x: number; y: number }
  | { c: "L"; x: number; y: number }
  | { c: "Q"; cx: number; cy: number; x: number; y: number }
  | { c: "Z" };

export type Stroke = Cmd[];

export interface PathSink {
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  quadraticCurveTo(cx: number, cy: number, x: number, y: number): void;
  closePath(): void;
}

export function sampleLine(x1: number, y1: number, x2: number, y2: number, step = 8): Pt[] {
  const n = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / step));
  return Array.from({ length: n + 1 }, (_, i) => [
    x1 + ((x2 - x1) * i) / n,
    y1 + ((y2 - y1) * i) / n,
  ]);
}

function arcPoints(cx: number, cy: number, r: number, a0: number, a1: number, n = 4): Pt[] {
  return ellipsePoints(cx, cy, r, r, a0, a1, n);
}

export function ellipsePoints(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  a0: number,
  a1: number,
  n: number,
): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
}

function roundedRectPoints(x: number, y: number, w: number, h: number, r: number): Pt[] {
  r = Math.min(r, w / 2, h / 2);
  return [
    ...sampleLine(x + r, y, x + w - r, y),
    ...arcPoints(x + w - r, y + r, r, -Math.PI / 2, 0),
    ...sampleLine(x + w, y + r, x + w, y + h - r),
    ...arcPoints(x + w - r, y + h - r, r, 0, Math.PI / 2),
    ...sampleLine(x + w - r, y + h, x + r, y + h),
    ...arcPoints(x + r, y + h - r, r, Math.PI / 2, Math.PI),
    ...sampleLine(x, y + h - r, x, y + r),
    ...arcPoints(x + r, y + r, r, Math.PI, Math.PI * 1.5),
  ];
}

export function jitter(points: Pt[], rand: () => number, amp: number): Pt[] {
  return points.map(([x, y]) => [x + (rand() * 2 - 1) * amp, y + (rand() * 2 - 1) * amp]);
}

// midpoint-quadratic smoothing matches the original SVG output exactly
function commands(points: Pt[], close: boolean): Stroke {
  const out: Stroke = [{ c: "M", x: points[0][0], y: points[0][1] }];
  for (let i = 1; i < points.length - 1; i++) {
    const [cx, cy] = points[i];
    const mx = (cx + points[i + 1][0]) / 2;
    const my = (cy + points[i + 1][1]) / 2;
    out.push({ c: "Q", cx, cy, x: mx, y: my });
  }
  const [lx, ly] = points[points.length - 1];
  out.push({ c: "L", x: lx, y: ly });
  if (close) out.push({ c: "Z" });
  return out;
}

function boilPass(points: Pt[], o: RoughOptions): Pt[] {
  if (!o.boil || o.boilSeed === undefined) return points;
  return jitter(points, mulberry32(o.boilSeed), o.boil);
}

function doubleStroke(points: Pt[], o: RoughOptions, close: boolean): Stroke {
  const rand = mulberry32(o.seed);
  const amp = 1.5 * o.roughness;
  return [
    ...commands(boilPass(jitter(points, rand, amp), o), close),
    ...commands(boilPass(jitter(points, rand, amp * 1.4), o), close),
  ];
}

export function toPath(stroke: Stroke): string {
  let d = "";
  for (const cmd of stroke) {
    if (cmd.c === "M") d += `M${cmd.x.toFixed(2)} ${cmd.y.toFixed(2)}`;
    else if (cmd.c === "L") d += `L${cmd.x.toFixed(2)} ${cmd.y.toFixed(2)}`;
    else if (cmd.c === "Q") d += `Q${cmd.cx.toFixed(2)} ${cmd.cy.toFixed(2)} ${cmd.x.toFixed(2)} ${cmd.y.toFixed(2)}`;
    else d += "Z";
  }
  return d;
}

export function tracePath(sink: PathSink, stroke: Stroke): void {
  for (const cmd of stroke) {
    if (cmd.c === "M") sink.moveTo(cmd.x, cmd.y);
    else if (cmd.c === "L") sink.lineTo(cmd.x, cmd.y);
    else if (cmd.c === "Q") sink.quadraticCurveTo(cmd.cx, cmd.cy, cmd.x, cmd.y);
    else sink.closePath();
  }
}

export function roughLine(x1: number, y1: number, x2: number, y2: number, o: RoughOptions): Stroke {
  return doubleStroke(sampleLine(x1, y1, x2, y2), o, false);
}

export function roughCircle(cx: number, cy: number, r: number, o: RoughOptions): Stroke {
  return roughEllipse(cx, cy, r, r, o);
}

export function roughEllipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  o: RoughOptions,
): Stroke {
  // Ramanujan's perimeter approximation, sampled every 8px like the lines
  const h = ((rx - ry) / (rx + ry)) ** 2;
  const perimeter = Math.PI * (rx + ry) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
  const n = Math.max(8, Math.ceil(perimeter / 8));
  return doubleStroke(ellipsePoints(cx, cy, rx, ry, 0, Math.PI * 2, n).slice(0, -1), o, true);
}

const ARROW_HEAD = 12;
const ARROW_HEAD_ANGLE = Math.PI / 6;

export function roughArrow(x1: number, y1: number, x2: number, y2: number, o: RoughOptions): Stroke {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const wing = (da: number): Pt => [
    x2 - ARROW_HEAD * Math.cos(a + da),
    y2 - ARROW_HEAD * Math.sin(a + da),
  ];
  const [lx, ly] = wing(ARROW_HEAD_ANGLE);
  const [rx, ry] = wing(-ARROW_HEAD_ANGLE);
  const rand = mulberry32(o.seed);
  const amp = 1.2 * o.roughness;
  const head = (px: number, py: number) =>
    commands(boilPass(jitter(sampleLine(x2, y2, px, py, 4), rand, amp), o), false);
  return [...roughLine(x1, y1, x2, y2, o), ...head(lx, ly), ...head(rx, ry)];
}

export function roughRoundedRect(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  o: RoughOptions,
): Stroke {
  return doubleStroke(roundedRectPoints(x, y, w, h, r), o, true);
}

export function roughCheckmark(x: number, y: number, w: number, h: number, o: RoughOptions): Stroke {
  const rand = mulberry32(o.seed);
  const pts: Pt[] = [
    ...sampleLine(x, y + h * 0.6, x + w * 0.35, y + h, 4),
    // duplicate vertex keeps the corner sharp under midpoint smoothing
    ...sampleLine(x + w * 0.35, y + h, x + w, y, 4),
  ];
  return commands(boilPass(jitter(pts, rand, 1.2 * o.roughness), o), false);
}

export function scribbleFill(x: number, y: number, w: number, h: number, o: RoughOptions): Stroke {
  const rand = mulberry32(o.seed);
  const gap = 6;
  const pts: Pt[] = [];
  let flip = false;
  for (let t = gap; t < w + h; t += gap) {
    const a: Pt = [x + Math.max(0, t - h), y + Math.min(t, h)];
    const b: Pt = [x + Math.min(t, w), y + Math.max(0, t - w)];
    pts.push(...(flip ? [b, a] : [a, b]));
    flip = !flip;
  }
  if (pts.length < 2) return [];
  return commands(boilPass(jitter(pts, rand, 1.2 * o.roughness), o), false);
}

export function variants(
  gen: (o: RoughOptions) => Stroke,
  o: RoughOptions,
  n = 3,
): Stroke[] {
  return Array.from({ length: n }, (_, i) => gen({ ...o, boilSeed: o.seed + (i + 1) * 7919 }));
}
