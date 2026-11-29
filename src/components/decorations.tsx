import type { CSSProperties, ReactNode } from "react";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useState,
} from "react";
import Taro from "@tarojs/taro";
import { View } from "@tarojs/components";
import { Chrome } from "../chrome.js";
import { arrowGeometry, type ArrowGeometry, type Rect } from "../arrow.js";
import { circleLayers, highlightLayers, type Ink, underlineLayers } from "../layers.js";
import type { DrawablyOptions } from "../theme.js";
import { cx, hostStyle, type SketchHandle, useResolved, useSketchSeed } from "./common.js";

// text decorations sit on body copy, where the 2px control stroke reads heavy
const DECORATION_WIDTH = 1.5;

interface DecorationProps extends DrawablyOptions {
  id?: string;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

function decoration(
  cls: string,
  build: (ink: Ink) => ReturnType<typeof underlineLayers>,
  widthFromOptions: boolean,
) {
  return function Decoration(props: DecorationProps) {
    const { seed: seedProp, roughness, boil, stroke, fill, paper, width, children, className, style } = props;
    const { seed } = useSketchSeed(seedProp);
    const r = useResolved({ seed: seedProp, roughness, boil, stroke, fill, paper, width }, seed);
    const ink = useMemo<Ink>(
      () => ({
        stroke: r.stroke,
        fill: r.fill,
        width: widthFromOptions ? (width ?? DECORATION_WIDTH) : r.width,
      }),
      [r.stroke, r.fill, r.width, width, widthFromOptions],
    );
    const layers = useMemo(() => build(ink), [build, ink]);

    return (
      <Chrome
        id={props.id}
        inline
        className={cx(cls, className)}
        style={hostStyle(r, undefined, style)}
        layers={layers}
        seed={r.seed}
        roughness={r.roughness}
        boil={r.boil}
      >
        {children}
      </Chrome>
    );
  };
}

export const DrawablyUnderline = decoration("drawably-underline", underlineLayers, true);
export const DrawablyHighlight = decoration("drawably-highlight", highlightLayers, false);
export const DrawablyCircle = decoration("drawably-circle", circleLayers, true);

export interface DrawablyArrowProps extends DrawablyOptions {
  /** id of the element the arrow starts at, with or without the leading # */
  from: string;
  /** id of the element the arrow points at */
  to: string;
  className?: string;
  style?: CSSProperties;
}

function rectOf(value: unknown): Rect | null {
  if (!value || typeof value !== "object") return null;
  if (!("left" in value) || !("top" in value) || !("width" in value) || !("height" in value)) return null;
  return {
    left: Number(value.left),
    top: Number(value.top),
    width: Number(value.width),
    height: Number(value.height),
  };
}

// Annotations live in a fixed overlay in viewport coordinates. Anchors inside
// a scrolling container are re-measured on scroll in H5; mini programs only
// re-measure on resize, so keep arrows out of scrolling regions there.
export const DrawablyArrow = forwardRef<SketchHandle, DrawablyArrowProps>(function DrawablyArrow(props, ref) {
  const { from, to, seed: seedProp, roughness, boil, stroke, fill, paper, width, className, style } = props;
  const { seed, resketch } = useSketchSeed(seedProp);
  const r = useResolved({ seed: seedProp, roughness, boil, stroke, fill, paper, width }, seed);
  const [geometry, setGeometry] = useState<ArrowGeometry | null>(null);

  const measure = useCallback(() => {
    Taro.createSelectorQuery()
      .select(`#${from.replace(/^#/, "")}`)
      .boundingClientRect()
      .select(`#${to.replace(/^#/, "")}`)
      .boundingClientRect()
      .exec((res) => {
        const a = rectOf(res?.[0]);
        const b = rectOf(res?.[1]);
        if (a && b) setGeometry(arrowGeometry(a, b));
      });
  }, [from, to]);

  useEffect(() => {
    // anchors below the fold are not laid out on the first query
    let alive = true;
    let tries = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const attempt = () => {
      if (!alive) return;
      measure();
      if (tries++ < 20) timer = setTimeout(attempt, 100);
    };
    attempt();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [measure, seed, roughness, boil]);

  useEffect(() => {
    const onResize = () => measure();
    if (typeof Taro.onWindowResize === "function") Taro.onWindowResize(onResize);
    const onScroll = () => measure();
    if (typeof window !== "undefined") window.addEventListener("scroll", onScroll, true);
    return () => {
      if (typeof Taro.offWindowResize === "function") Taro.offWindowResize(onResize);
      if (typeof window !== "undefined") window.removeEventListener("scroll", onScroll, true);
    };
  }, [measure]);

  useImperativeHandle(ref, () => ({ resketch }), [resketch]);

  if (!geometry) return null;

  // A mini program canvas composites above webview text, and an arrow has no
  // text to protect, so the annotation is drawn as positioned CSS strokes.
  // Two slightly offset shafts keep the doubled-pen look.
  const dx = geometry.x2 - geometry.x1;
  const dy = geometry.y2 - geometry.y1;
  const length = Math.hypot(dx, dy) || 1;
  const angle = Math.atan2(dy, dx);
  const thickness = r.width;
  const head = 12;
  const headAngle = Math.PI / 6;
  const jitter = ((seed % 5) - 2) * 0.0015;

  const line = (x: number, y: number, len: number, a: number, thickness: number, opacity: number) => (
    <View
      style={{
        position: "absolute",
        left: `${x}px`,
        top: `${y - thickness / 2}px`,
        width: `${len}px`,
        height: `${thickness}px`,
        borderRadius: `${thickness}px`,
        background: r.stroke,
        opacity,
        transformOrigin: "0 50%",
        transform: `rotate(${a + jitter}rad)`,
      }}
    />
  );

  const off = 0.7;
  const nx = Math.sin(angle) * off;
  const ny = -Math.cos(angle) * off;

  return (
    <View
      ariaHidden
      className={cx("drawably-arrow", className)}
      style={{
        position: "fixed",
        left: `${geometry.left}px`,
        top: `${geometry.top}px`,
        width: `${geometry.width}px`,
        height: `${geometry.height}px`,
        zIndex: 1,
        ...style,
      }}
    >
      {line(geometry.x1 + nx, geometry.y1 + ny, length, angle, thickness, 1)}
      {line(geometry.x1 - nx, geometry.y1 - ny, length, angle, thickness, 0.75)}
      {line(geometry.x2, geometry.y2, head, angle + Math.PI - headAngle, thickness, 1)}
      {line(geometry.x2, geometry.y2, head, angle + Math.PI + headAngle, thickness, 1)}
    </View>
  );
});
