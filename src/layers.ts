import {
  roughCheckmark,
  roughCircle,
  roughEllipse,
  roughLine,
  roughRoundedRect,
  scribbleFill,
} from "./rough.js";
import type { SketchLayer } from "./sketch.js";

export const INSET = 3;

export interface Ink {
  stroke: string;
  fill: string;
  width: number;
}

const outline =
  (r: number): SketchLayer["gen"] =>
  (w, h, o) =>
    roughRoundedRect(INSET, INSET, w - 2 * INSET, h - 2 * INSET, r, o);

const outlineLayer = (r: number, ink: Ink): SketchLayer => ({
  paint: { stroke: ink.stroke, lineWidth: ink.width },
  gen: outline(r),
});

const filledLayer = (r: number, ink: Ink): SketchLayer => ({
  paint: { stroke: ink.stroke, fill: ink.fill, lineWidth: 4 },
  gen: outline(r),
});

export type ButtonVariant = "outline" | "solid" | "scribble";

export function buttonLayers(variant: ButtonVariant, ink: Ink): SketchLayer[] {
  const layers: SketchLayer[] = [];
  if (variant === "solid") layers.push(filledLayer(8, ink));
  if (variant === "scribble")
    layers.push({
      // the hatch would sit on top of the label in the same pen colour; a
      // half-opacity wash keeps the scribble and the word readable
      paint: { stroke: ink.stroke, lineWidth: 1.5, opacity: 0.5 },
      gen: (w, h, o) => scribbleFill(INSET + 2, INSET + 2, w - 2 * INSET - 4, h - 2 * INSET - 4, o),
    });
  layers.push(outlineLayer(8, ink));
  return layers;
}

export function cardLayers(ink: Ink): SketchLayer[] {
  return [outlineLayer(10, ink)];
}

export function dividerLayers(ink: Ink): SketchLayer[] {
  return [
    {
      paint: { stroke: ink.stroke, lineWidth: ink.width },
      gen: (w, h, o) => roughLine(INSET, h / 2, w - INSET, h / 2, o),
    },
  ];
}

export type BadgeVariant = "outline" | "scribble";

export function badgeLayers(variant: BadgeVariant, ink: Ink): SketchLayer[] {
  const layers: SketchLayer[] = [];
  if (variant === "scribble")
    layers.push({
      paint: { stroke: ink.stroke, lineWidth: 1.5, opacity: 0.5 },
      gen: (w, h, o) => scribbleFill(INSET + 1, INSET + 1, w - 2 * INSET - 2, h - 2 * INSET - 2, o),
    });
  layers.push(outlineLayer(2, ink));
  return layers;
}

export function checkboxLayers(checked: boolean, ink: Ink): SketchLayer[] {
  const layers = [outlineLayer(5, ink)];
  if (checked)
    layers.push({
      paint: { stroke: ink.stroke, lineWidth: ink.width },
      gen: (w, h, o) => roughCheckmark(w * 0.24, h * 0.2, w * 0.52, h * 0.5, o),
    });
  return layers;
}

export function radioLayers(checked: boolean, ink: Ink): SketchLayer[] {
  const layers: SketchLayer[] = [
    {
      paint: { stroke: ink.stroke, lineWidth: ink.width },
      gen: (w, h, o) => roughCircle(w / 2, h / 2, Math.min(w, h) / 2 - INSET, o),
    },
  ];
  if (checked)
    layers.push({
      paint: { stroke: ink.stroke, fill: ink.fill },
      gen: (w, h, o) => roughCircle(w / 2, h / 2, Math.min(w, h) * 0.18, o),
    });
  return layers;
}

export function toggleLayers(checked: boolean, ink: Ink): SketchLayer[] {
  return [
    {
      paint: { stroke: ink.stroke, lineWidth: ink.width },
      gen: (w, h, o) => outline((h - 2 * INSET) / 2)(w, h, o),
    },
    {
      paint: { stroke: ink.stroke, fill: ink.fill, lineWidth: 4 },
      // travel is derived from the box, so a resized toggle keeps its endpoints
      gen: (w, h, o) =>
        roughCircle(checked ? w - h / 2 : h / 2, h / 2, h / 2 - INSET - 3, o),
    },
  ];
}

export function fieldLayers(ink: Ink): SketchLayer[] {
  return [outlineLayer(6, ink)];
}

// chevron sits in the right-hand gutter the field CSS reserves; at this size
// full roughness turns the V into noise, so it takes a fraction
export const CHEVRON_W = 12;
export const CHEVRON_H = 6;
export const CHEVRON_RIGHT = 12;
const CHEVRON_ROUGHNESS = 0.4;

export function selectLayers(ink: Ink): SketchLayer[] {
  return [
    ...fieldLayers(ink),
    {
      paint: { stroke: ink.stroke, lineWidth: ink.width },
      gen: (w, h, o) => {
        const x = w - CHEVRON_RIGHT - CHEVRON_W;
        const y = h / 2 - CHEVRON_H / 2;
        const co = { ...o, roughness: o.roughness * CHEVRON_ROUGHNESS };
        return [
          ...roughLine(x, y, x + CHEVRON_W / 2, y + CHEVRON_H, co),
          ...roughLine(x + CHEVRON_W / 2, y + CHEVRON_H, x + CHEVRON_W, y, { ...co, seed: o.seed + 1 }),
        ];
      },
    },
  ];
}

export type ListMarker = "dash" | "check";

export const MARKER_W = 10;

// marker geometry lives in the row's own gutter box; rows hand it their full
// height so the mark sits on the centre line whatever the line-height
export function markerLayers(marker: ListMarker, ink: Ink): SketchLayer[] {
  return [
    {
      paint: { stroke: ink.stroke, lineWidth: ink.width },
      gen: (_w, h, o) =>
        marker === "check"
          ? roughCheckmark(0, h / 2 - MARKER_W / 2, MARKER_W, MARKER_W, o)
          : roughLine(0, h / 2, MARKER_W, h / 2, o),
    },
  ];
}

export function underlineLayers(ink: Ink): SketchLayer[] {
  return [
    {
      paint: { stroke: ink.stroke, lineWidth: ink.width },
      gen: (w, h, o) => roughLine(0, h + 2, w, h + 2, o),
    },
  ];
}

export function highlightLayers(ink: Ink): SketchLayer[] {
  return [
    {
      paint: { stroke: ink.fill, lineWidth: 6, opacity: 0.3, composite: "multiply" },
      gen: (w, h, o) => scribbleFill(0, 0, w, h, o),
    },
  ];
}

// circle overshoots the text box the way a hand loops around a word rather
// than tracing its edges (tuned on 16 to 48px Inter)
const CIRCLE_PAD_X = 1.15;
const CIRCLE_PAD_Y = 1.4;
const CIRCLE_PAD = 4;

export function circleLayers(ink: Ink): SketchLayer[] {
  return [
    {
      paint: { stroke: ink.stroke, lineWidth: ink.width },
      gen: (w, h, o) =>
        roughEllipse(
          w / 2,
          h / 2,
          (w / 2) * CIRCLE_PAD_X + CIRCLE_PAD,
          (h / 2) * CIRCLE_PAD_Y + CIRCLE_PAD,
          o,
        ),
    },
  ];
}
