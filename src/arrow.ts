import { roughArrow } from "./rough.js";
import type { SketchLayer } from "./sketch.js";
import type { Ink } from "./layers.js";

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ArrowGeometry {
  /** overlay box in the same coordinate space as the inputs */
  left: number;
  top: number;
  width: number;
  height: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

// breathing room between an anchor's box edge and the arrow's end
const ARROW_GAP = 6;

export function arrowGeometry(a: Rect, b: Rect): ArrowGeometry {
  const left = Math.min(a.left, b.left);
  const top = Math.min(a.top, b.top);
  const width = Math.max(a.left + a.width, b.left + b.width) - left;
  const height = Math.max(a.top + a.height, b.top + b.height) - top;

  const ax = a.left - left + a.width / 2;
  const ay = a.top - top + a.height / 2;
  const bx = b.left - left + b.width / 2;
  const by = b.top - top + b.height / 2;
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  // distance along the centre line from a box's centre to its edge; `|| 0`
  // turns the 0/0 of a zero-size box into "no inset"
  const exit = (r: Rect) =>
    Math.min(r.width / 2 / Math.abs(ux) || 0, r.height / 2 / Math.abs(uy) || 0);
  const t0 = Math.min(exit(a) + ARROW_GAP, len / 2);
  const t1 = Math.min(exit(b) + ARROW_GAP, len / 2);

  return {
    left,
    top,
    width,
    height,
    x1: ax + ux * t0,
    y1: ay + uy * t0,
    x2: bx - ux * t1,
    y2: by - uy * t1,
  };
}

export function arrowLayers(g: ArrowGeometry, ink: Ink): SketchLayer[] {
  return [
    {
      paint: { stroke: ink.stroke, lineWidth: ink.width },
      gen: (_w, _h, o) => roughArrow(g.x1, g.y1, g.x2, g.y2, o),
    },
  ];
}
