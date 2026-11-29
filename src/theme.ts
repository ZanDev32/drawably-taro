export interface DrawablyOptions {
  /** Omit for a unique sketch per mount; pass a number for a reproducible one. */
  seed?: number;
  /** Wobble of the base sketch. */
  roughness?: number;
  /** Frame-to-frame flicker in px. 0 renders one static sketch. */
  boil?: number;
  /** Pen colour. */
  stroke?: string;
  /** Fill colour. */
  fill?: string;
  /** Surface under the pen. */
  paper?: string;
  /** Stroke width in px. */
  width?: number;
}

export interface Theme {
  stroke: string;
  fill: string;
  paper: string;
  width: number;
  error: string;
  success: string;
  roughness: number;
  boil: number;
  font: string;
  mono: string;
}

export const DEFAULT_THEME: Theme = {
  stroke: "#2724d1",
  fill: "#2724d1",
  paper: "#ffffff",
  width: 2,
  error: "#d12724",
  success: "#188a42",
  roughness: 1,
  boil: 0.3,
  font: "Inter, system-ui, sans-serif",
  mono: "Geist Mono, ui-monospace, monospace",
};

export interface ResolvedOptions {
  seed: number;
  roughness: number;
  boil: number;
  stroke: string;
  fill: string;
  paper: string;
  width: number;
  error: string;
  success: string;
  font: string;
  mono: string;
}

export function resolveOptions(
  o: DrawablyOptions,
  theme: Theme,
  seed: number,
): ResolvedOptions {
  return {
    seed: o.seed ?? seed,
    roughness: o.roughness ?? theme.roughness,
    boil: o.boil ?? theme.boil,
    stroke: o.stroke ?? theme.stroke,
    fill: o.fill ?? theme.fill,
    paper: o.paper ?? theme.paper,
    width: o.width ?? theme.width,
    error: theme.error,
    success: theme.success,
    font: theme.font,
    mono: theme.mono,
  };
}
