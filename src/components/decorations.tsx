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
import { Chrome } from "../chrome.js";
import { arrowGeometry, type ArrowGeometry, arrowLayers, type Rect } from "../arrow.js";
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
        setGeometry(a && b ? arrowGeometry(a, b) : null);
      });
  }, [from, to]);

  useEffect(() => {
    const timer = setTimeout(measure, 0);
    return () => clearTimeout(timer);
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

  const ink = useMemo<Ink>(() => ({ stroke: r.stroke, fill: r.fill, width: r.width }), [r.stroke, r.fill, r.width]);
  const layers = useMemo(() => (geometry ? arrowLayers(geometry, ink) : []), [geometry, ink]);

  if (!geometry) return null;

  return (
    <Chrome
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
      layers={layers}
      seed={r.seed}
      roughness={r.roughness}
      boil={r.boil}
    />
  );
});
