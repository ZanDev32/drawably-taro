import {
  Children,
  type CSSProperties,
  type ReactNode,
  useMemo,
  useState,
} from "react";
import { Text, View } from "@tarojs/components";
import { Chrome } from "../chrome.js";
import {
  badgeLayers,
  cardLayers,
  checkboxLayers,
  dividerLayers,
  highlightLayers,
  type Ink,
  underlineLayers,
} from "../layers.js";
import { nextId } from "../ids.js";
import type { DrawablyOptions, Theme } from "../theme.js";
import { useTheme } from "../provider.js";
import { DrawablyBadge, DrawablyButton, DrawablyList } from "./controls.js";
import { DrawablyArrow } from "./decorations.js";
import { cx, hostStyle, useChecked, useResolved, useSketchSeed } from "./common.js";

interface BaseProps extends DrawablyOptions {
  className?: string;
  style?: CSSProperties;
}

const UNDERLINE_WIDTH = 1.5;

export interface DrawablyChipProps extends BaseProps {
  id?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
  children?: ReactNode;
}

export function DrawablyChip(props: DrawablyChipProps) {
  const {
    seed: seedProp,
    roughness,
    boil,
    stroke,
    fill,
    paper,
    width,
    checked: controlled,
    defaultChecked,
    disabled,
    onChange,
    children,
    className,
    style,
    id,
  } = props;
  const { seed, resketch } = useSketchSeed(seedProp);
  const r = useResolved({ seed: seedProp, roughness, boil, stroke, fill, paper, width }, seed);
  const ink = useMemo<Ink>(() => ({ stroke: r.stroke, fill: r.fill, width: r.width }), [r.stroke, r.fill, r.width]);
  const layers = useMemo(() => badgeLayers("outline", ink), [ink]);
  const { checked, toggle } = useChecked(controlled, defaultChecked, onChange);
  const boxLayers = useMemo(() => checkboxLayers(checked, ink), [checked, ink]);

  return (
    <Chrome
      id={id}
      inline
      className={cx("drawably-chip", disabled && "is-disabled", checked && "is-checked", className)}
      style={hostStyle(r, r.stroke, style)}
      layers={layers}
      seed={r.seed}
      roughness={r.roughness}
      boil={r.boil}
      role="checkbox"
      ariaRole="checkbox"
      ariaChecked={checked}
      onClick={
        disabled
          ? undefined
          : () => {
              toggle();
              resketch();
            }
      }
    >
      <Chrome
        className="drawably-chip__box"
        layers={boxLayers}
        seed={r.seed + 1}
        roughness={r.roughness}
        boil={r.boil}
        ariaHidden
      />
      <Text className="drawably-chip__label">{children}</Text>
    </Chrome>
  );
}

export interface DrawablyTabsProps extends BaseProps {
  id?: string;
  items: ReactNode[];
  active?: number;
  onChange?: (index: number) => void;
}

function Tab(props: {
  index: number;
  active: boolean;
  item: ReactNode;
  seed: number;
  roughness: number;
  boil: number;
  ink: Ink;
  onSelect: (index: number) => void;
}) {
  const { index, active, item, seed, roughness, boil, ink, onSelect } = props;
  const layers = useMemo(() => (active ? underlineLayers({ ...ink, width: UNDERLINE_WIDTH }) : []), [active, ink]);
  const content =
    typeof item === "string" || typeof item === "number" ? <Text>{item}</Text> : item;

  if (!active) {
    return (
      <View
        className="drawably-tab"
        onClick={() => onSelect(index)}
        role="tab"
        ariaRole="tab"
        ariaSelected={false}
      >
        <View className="drawably-content">{content}</View>
      </View>
    );
  }

  return (
    <Chrome
      inline
      className="drawably-tab is-active"
      layers={layers}
      seed={seed}
      roughness={roughness}
      boil={boil}
      onClick={() => onSelect(index)}
      role="tab"
      ariaRole="tab"
      ariaSelected
    >
      {content}
    </Chrome>
  );
}

export function DrawablyTabs(props: DrawablyTabsProps) {
  const {
    seed: seedProp,
    roughness,
    boil,
    stroke,
    fill,
    paper,
    width,
    items,
    active: controlled,
    onChange,
    className,
    style,
    id,
  } = props;
  const { seed } = useSketchSeed(seedProp);
  const r = useResolved({ seed: seedProp, roughness, boil, stroke, fill, paper, width }, seed);
  const ink = useMemo<Ink>(() => ({ stroke: r.stroke, fill: r.fill, width: r.width }), [r.stroke, r.fill, r.width]);
  const [inner, setInner] = useState(0);
  const active = controlled ?? inner;
  const select = (index: number) => {
    if (controlled === undefined) setInner(index);
    onChange?.(index);
  };

  return (
    <View id={id} className={cx("drawably-tabs", className)} style={style} role="tablist" ariaRole="tablist">
      {items.map((item, index) => (
        <Tab
          key={index}
          index={index}
          active={index === active}
          item={item}
          seed={r.seed + index}
          roughness={r.roughness}
          boil={r.boil}
          ink={ink}
          onSelect={select}
        />
      ))}
    </View>
  );
}

export interface DrawablyTooltipProps extends BaseProps {
  /** id of the element the tooltip points at, with or without the leading # */
  to: string;
  children?: ReactNode;
}

export function DrawablyTooltip(props: DrawablyTooltipProps) {
  const { to, seed: seedProp, roughness, boil, stroke, fill, paper, width, children, className, style } = props;
  const { seed } = useSketchSeed(seedProp);
  const r = useResolved({ seed: seedProp, roughness, boil, stroke, fill, paper, width }, seed);
  const ink = useMemo<Ink>(() => ({ stroke: r.stroke, fill: r.fill, width: r.width }), [r.stroke, r.fill, r.width]);
  const layers = useMemo(() => cardLayers(ink), [ink]);
  const tipId = useMemo(() => nextId("drawably-tip"), []);

  return (
    <>
      <Chrome
        id={tipId}
        inline
        className={cx("drawably-tooltip", className)}
        style={hostStyle(r, undefined, style)}
        layers={layers}
        seed={r.seed}
        roughness={r.roughness}
        boil={r.boil}
        role="tooltip"
        ariaRole="tooltip"
      >
        {children}
      </Chrome>
      <DrawablyArrow
        from={tipId}
        to={to}
        seed={r.seed + 1}
        roughness={r.roughness}
        boil={r.boil}
        stroke={r.stroke}
        fill={r.fill}
        paper={r.paper}
        width={r.width}
      />
    </>
  );
}

export interface DrawablyAlertProps extends BaseProps {
  id?: string;
  tag?: ReactNode;
  children?: ReactNode;
}

export function DrawablyAlert(props: DrawablyAlertProps) {
  const { seed: seedProp, roughness, boil, stroke, fill, paper, width, tag, children, className, style, id } = props;
  const { seed } = useSketchSeed(seedProp);
  const r = useResolved({ seed: seedProp, roughness, boil, stroke, fill, paper, width }, seed);
  const ink = useMemo<Ink>(() => ({ stroke: r.stroke, fill: r.fill, width: r.width }), [r.stroke, r.fill, r.width]);
  const layers = useMemo(() => cardLayers(ink), [ink]);
  const tagLayers = useMemo(() => badgeLayers("outline", ink), [ink]);

  return (
    <Chrome
      id={id}
      className={cx("drawably-alert", className)}
      style={hostStyle(r, undefined, style)}
      layers={layers}
      seed={r.seed}
      roughness={r.roughness}
      boil={r.boil}
      role="status"
      ariaRole="status"
    >
      {tag !== undefined && (
        <Chrome
          inline
          className="drawably-alert__tag"
          style={{ fontFamily: r.mono, color: ink.stroke }}
          layers={tagLayers}
          seed={r.seed + 1}
          roughness={r.roughness}
          boil={r.boil}
        >
          {typeof tag === "string" || typeof tag === "number" ? <Text>{tag}</Text> : tag}
        </Chrome>
      )}
      <View className="drawably-alert__body">
        {typeof children === "string" || typeof children === "number" ? <Text>{children}</Text> : children}
      </View>
    </Chrome>
  );
}

export interface DrawablyStepsProps extends BaseProps {
  id?: string;
  children?: ReactNode;
}

export function DrawablySteps(props: DrawablyStepsProps) {
  const { className, ...rest } = props;
  return <DrawablyList {...rest} marker="check" className={cx("drawably-steps", className)} />;
}

export interface DrawablyKbdProps extends BaseProps {
  id?: string;
  children?: ReactNode;
}

// keys are drawn with a steadier hand than prose
const KBD_ROUGHNESS = 0.6;

export function DrawablyKbd(props: DrawablyKbdProps) {
  const { roughness, ...rest } = props;
  const theme: Theme = useTheme();
  return (
    <DrawablyBadge
      {...rest}
      className={cx("drawably-kbd", props.className)}
      roughness={(roughness ?? theme.roughness) * KBD_ROUGHNESS}
    />
  );
}

export interface DrawablyQuoteProps extends BaseProps {
  id?: string;
  footer?: ReactNode;
  children?: ReactNode;
}

export function DrawablyQuote(props: DrawablyQuoteProps) {
  const { seed: seedProp, roughness, boil, stroke, fill, paper, width, footer, children, className, style } = props;
  const { seed } = useSketchSeed(seedProp);
  const r = useResolved({ seed: seedProp, roughness, boil, stroke, fill, paper, width }, seed);
  const ink = useMemo<Ink>(
    () => ({ stroke: r.stroke, fill: r.fill, width: r.width }),
    [r.stroke, r.fill, r.width],
  );
  const lineLayers = useMemo(() => highlightLayers(ink), [ink]);
  const footLayers = useMemo(() => dividerLayers(ink), [ink]);

  return (
    <View id={props.id} className={cx("drawably-quote", className)} style={style}>
      <Chrome
        inline
        className="drawably-quote__line"
        layers={lineLayers}
        seed={r.seed}
        roughness={r.roughness}
        boil={r.boil}
      >
        {typeof children === "string" || typeof children === "number" ? <Text>{children}</Text> : children}
      </Chrome>
      {footer !== undefined && (
        <Chrome
          className="drawably-quote__footer"
          layers={footLayers}
          seed={r.seed + 1}
          roughness={r.roughness}
          boil={r.boil}
        >
          {typeof footer === "string" || typeof footer === "number" ? <Text>{footer}</Text> : footer}
        </Chrome>
      )}
    </View>
  );
}

export interface DrawablyPagerProps extends BaseProps {
  id?: string;
  active?: number;
  onChange?: (index: number) => void;
  children?: ReactNode;
}

export function DrawablyPager(props: DrawablyPagerProps) {
  const {
    seed: seedProp,
    roughness,
    boil,
    stroke,
    fill,
    paper,
    width,
    active: controlled,
    onChange,
    children,
    className,
    style,
    id,
  } = props;
  const { seed } = useSketchSeed(seedProp);
  const [inner, setInner] = useState(0);
  const active = controlled ?? inner;
  const pages = Children.toArray(children);

  return (
    <View id={id} className={cx("drawably-pager", className)} style={style}>
      {pages.map((page, index) => (
        <DrawablyButton
          key={index}
          variant={index === active ? "solid" : "outline"}
          seed={seed + index}
          roughness={roughness}
          boil={boil}
          stroke={stroke}
          fill={fill}
          paper={paper}
          width={width}
          onClick={() => {
            if (controlled === undefined) setInner(index);
            onChange?.(index);
          }}
        >
          {page}
        </DrawablyButton>
      ))}
    </View>
  );
}
