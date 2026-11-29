import { type CSSProperties, useCallback, useMemo, useRef, useState } from "react";
import { randomSeed } from "../prng.js";
import { type DrawablyOptions, type ResolvedOptions, resolveOptions } from "../theme.js";
import { useTheme } from "../provider.js";

export interface SketchHandle {
  resketch(seed?: number): void;
}

export function useSketchSeed(explicit?: number) {
  const mount = useRef<number | undefined>(undefined);
  if (mount.current === undefined) mount.current = randomSeed();
  const [revision, setRevision] = useState(0);
  const [pinned, setPinned] = useState<number | undefined>(undefined);

  // precedence: the prop, then an imperative resketch seed, then this mount's
  // own sketch advanced once per resketch
  const seed = explicit ?? pinned ?? (mount.current ?? 0) + revision * 7919;
  const resketch = useCallback((next?: number) => {
    setPinned(next);
    setRevision((n) => n + 1);
  }, []);
  return { seed, resketch };
}

export function useResolved(options: DrawablyOptions, seed: number): ResolvedOptions {
  const theme = useTheme();
  const { roughness, boil, stroke, fill, paper, width } = options;
  return useMemo(
    () => resolveOptions({ roughness, boil, stroke, fill, paper, width }, theme, seed),
    [roughness, boil, stroke, fill, paper, width, theme, seed],
  );
}

// color is optional: only controls whose text is part of the sketch chrome
// (buttons, badges, chips) take the pen colour; fields and surfaces keep the
// page's own ink, as the original CSS did
export function hostStyle(r: ResolvedOptions, color?: string, extra?: CSSProperties): CSSProperties {
  const own: CSSProperties = { fontFamily: r.font };
  if (color) own.color = color;
  return extra ? { ...own, ...extra } : own;
}

export function cx(...parts: (string | false | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

export function useChecked(
  controlled: boolean | undefined,
  initial: boolean | undefined,
  onChange?: (value: boolean) => void,
) {
  const [inner, setInner] = useState(initial ?? false);
  const checked = controlled ?? inner;
  const set = (value: boolean) => {
    if (controlled === undefined) setInner(value);
    onChange?.(value);
  };
  const toggle = () => set(!checked);
  return { checked, toggle, set };
}
