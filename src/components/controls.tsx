import {
  Children,
  type CSSProperties,
  forwardRef,
  type ReactNode,
  useImperativeHandle,
  useMemo,
  useState,
} from "react";
import { Input, Picker, Text, Textarea, View } from "@tarojs/components";
import type { InputProps } from "@tarojs/components/types/Input";
import type { TextareaProps } from "@tarojs/components/types/Textarea";
import type { ViewProps } from "@tarojs/components/types/View";
import { Chrome } from "../chrome.js";
import {
  badgeLayers,
  type BadgeVariant,
  buttonLayers,
  type ButtonVariant,
  cardLayers,
  checkboxLayers,
  dividerLayers,
  fieldLayers,
  type Ink,
  type ListMarker,
  markerLayers,
  radioLayers,
  selectLayers,
  toggleLayers,
} from "../layers.js";
import type { DrawablyOptions } from "../theme.js";
import { cx, hostStyle, type SketchHandle, useChecked, useResolved, useSketchSeed } from "./common.js";

export type DrawablyButtonState = "idle" | "loading" | "error" | "success";

export interface DrawablyButtonProps
  extends DrawablyOptions,
    Omit<ViewProps, "id" | "onClick" | "children" | "style"> {
  id?: string;
  variant?: ButtonVariant;
  state?: DrawablyButtonState;
  tone?: "neutral" | "danger";
  disabled?: boolean;
  children?: ReactNode;
  onClick?: () => void;
  style?: CSSProperties;
}

export interface ButtonHandle extends SketchHandle {
  setState(state: DrawablyButtonState): void;
}

export const DrawablyButton = forwardRef<ButtonHandle, DrawablyButtonProps>(
  function DrawablyButton(props, ref) {
    const {
      seed: seedProp,
      roughness,
      boil,
      stroke,
      fill,
      paper,
      width,
      variant = "outline",
      state: stateProp,
      tone,
      disabled,
      children,
      className,
      style,
      onClick,
      id,
      ...rest
    } = props;

    const { seed, resketch } = useSketchSeed(seedProp);
    const r = useResolved({ seed: seedProp, roughness, boil, stroke, fill, paper, width }, seed);
    const [innerState, setInnerState] = useState<DrawablyButtonState>("idle");
    const state = stateProp ?? innerState;

    const ink = useMemo<Ink>(() => {
      const base =
        state === "error"
          ? r.error
          : state === "success"
            ? r.success
            : tone === "danger"
              ? r.error
              : tone === "neutral"
                ? "#6e675f"
                : r.stroke;
      return { stroke: base, fill: base, width: r.width };
    }, [state, tone, r.error, r.success, r.stroke, r.width]);
    const layers = useMemo(() => buttonLayers(variant, ink), [variant, ink]);

    useImperativeHandle(ref, () => ({ resketch, setState: setInnerState }), [resketch]);

    const label = variant === "solid" ? r.paper : ink.stroke;

    return (
      <Chrome
        id={id}
        className={cx(
          "drawably-button",
          `drawably-button--${variant}`,
          tone && `drawably-button--${tone}`,
          disabled && "is-disabled",
          state !== "idle" && `is-${state}`,
          className,
        )}
        style={hostStyle(r, label, style)}
        layers={layers}
        seed={r.seed}
        roughness={r.roughness}
        boil={r.boil}
        hoverClass={disabled ? "none" : "drawably-pressed"}
        role="button"
        ariaRole="button"
        ariaLabel={typeof children === "string" ? children : undefined}
        onClick={
          disabled
            ? undefined
            : () => {
                resketch();
                onClick?.();
              }
        }
        {...rest}
      >
        {children}
      </Chrome>
    );
  },
);

export interface DrawablyCardProps
  extends DrawablyOptions,
    Omit<ViewProps, "id" | "children" | "style"> {
  id?: string;
  children?: ReactNode;
  style?: CSSProperties;
}

export function DrawablyCard(props: DrawablyCardProps) {
  const { seed: seedProp, roughness, boil, stroke, fill, paper, width, children, className, style, id, ...rest } = props;
  const { seed } = useSketchSeed(seedProp);
  const r = useResolved({ seed: seedProp, roughness, boil, stroke, fill, paper, width }, seed);
  const ink = useMemo<Ink>(() => ({ stroke: r.stroke, fill: r.fill, width: r.width }), [r.stroke, r.fill, r.width]);
  const layers = useMemo(() => cardLayers(ink), [ink]);

  return (
    <Chrome
      id={id}
      className={cx("drawably-card", className)}
      style={hostStyle(r, undefined, style)}
      layers={layers}
      seed={r.seed}
      roughness={r.roughness}
      boil={r.boil}
      {...rest}
    >
      {children}
    </Chrome>
  );
}

export interface DrawablyDividerProps
  extends DrawablyOptions,
    Omit<ViewProps, "id" | "style"> {
  id?: string;
  style?: CSSProperties;
}

export function DrawablyDivider(props: DrawablyDividerProps) {
  const { seed: seedProp, roughness, boil, stroke, fill, paper, width, className, style, id, ...rest } = props;
  const { seed } = useSketchSeed(seedProp);
  const r = useResolved({ seed: seedProp, roughness, boil, stroke, fill, paper, width }, seed);
  const ink = useMemo<Ink>(() => ({ stroke: r.stroke, fill: r.fill, width: r.width }), [r.stroke, r.fill, r.width]);
  const layers = useMemo(() => dividerLayers(ink), [ink]);

  return (
    <Chrome
      id={id}
      className={cx("drawably-divider", className)}
      style={hostStyle(r, undefined, style)}
      layers={layers}
      seed={r.seed}
      roughness={r.roughness}
      boil={r.boil}
      {...rest}
    />
  );
}

export interface DrawablyBadgeProps
  extends DrawablyOptions,
    Omit<ViewProps, "id" | "children" | "style"> {
  id?: string;
  variant?: BadgeVariant;
  children?: ReactNode;
  style?: CSSProperties;
}

export function DrawablyBadge(props: DrawablyBadgeProps) {
  const {
    seed: seedProp,
    roughness,
    boil,
    stroke,
    fill,
    paper,
    width,
    variant = "outline",
    children,
    className,
    style,
    id,
    ...rest
  } = props;
  const { seed } = useSketchSeed(seedProp);
  const r = useResolved({ seed: seedProp, roughness, boil, stroke, fill, paper, width }, seed);
  const ink = useMemo<Ink>(() => ({ stroke: r.stroke, fill: r.fill, width: r.width }), [r.stroke, r.fill, r.width]);
  const layers = useMemo(() => badgeLayers(variant, ink), [variant, ink]);

  return (
    <Chrome
      id={id}
      inline
      className={cx("drawably-badge", `drawably-badge--${variant}`, className)}
      style={hostStyle(r, ink.stroke, { fontFamily: r.mono, ...style })}
      layers={layers}
      seed={r.seed}
      roughness={r.roughness}
      boil={r.boil}
      {...rest}
    >
      {children}
    </Chrome>
  );
}

export interface DrawablyInputProps extends DrawablyOptions, Omit<InputProps, "onInput" | "style"> {
  /** Taro's input event, passed through unchanged. */
  onInput?: InputProps["onInput"];
  /** Convenience callback with the current text. */
  onValueChange?: (value: string) => void;
  style?: CSSProperties;
}

export function DrawablyInput(props: DrawablyInputProps) {
  const {
    seed: seedProp,
    roughness,
    boil,
    stroke,
    fill,
    paper,
    width,
    onInput,
    onValueChange,
    className,
    style,
    value,
    id,
    ...rest
  } = props;
  const { seed } = useSketchSeed(seedProp);
  const r = useResolved({ seed: seedProp, roughness, boil, stroke, fill, paper, width }, seed);
  const ink = useMemo<Ink>(() => ({ stroke: r.stroke, fill: r.fill, width: r.width }), [r.stroke, r.fill, r.width]);
  const layers = useMemo(() => fieldLayers(ink), [ink]);

  return (
    <Chrome
      id={id}
      className={cx("drawably-field", "drawably-inputbox", className)}
      style={hostStyle(r, undefined, style)}
      layers={layers}
      seed={r.seed}
      roughness={r.roughness}
      boil={r.boil}
    >
      <Input
        {...rest}
        value={value}
        className="drawably-field__control"
        style={{ fontFamily: r.font }}
        onInput={(event) => {
          onInput?.(event);
          onValueChange?.(event.detail.value);
        }}
      />
    </Chrome>
  );
}

export interface DrawablyTextareaProps
  extends DrawablyOptions,
    Omit<TextareaProps, "onInput" | "style"> {
  /** Taro's textarea input event, passed through unchanged. */
  onInput?: TextareaProps["onInput"];
  /** Convenience callback with the current text. */
  onValueChange?: (value: string) => void;
  style?: CSSProperties;
}

export function DrawablyTextarea(props: DrawablyTextareaProps) {
  const {
    seed: seedProp,
    roughness,
    boil,
    stroke,
    fill,
    paper,
    width,
    onInput,
    onValueChange,
    className,
    style,
    value,
    id,
    ...rest
  } = props;
  const { seed } = useSketchSeed(seedProp);
  const r = useResolved({ seed: seedProp, roughness, boil, stroke, fill, paper, width }, seed);
  const ink = useMemo<Ink>(() => ({ stroke: r.stroke, fill: r.fill, width: r.width }), [r.stroke, r.fill, r.width]);
  const layers = useMemo(() => fieldLayers(ink), [ink]);

  return (
    <Chrome
      id={id}
      className={cx("drawably-field", "drawably-textarea", className)}
      style={hostStyle(r, undefined, style)}
      layers={layers}
      seed={r.seed}
      roughness={r.roughness}
      boil={r.boil}
    >
      <Textarea
        {...rest}
        value={value}
        className="drawably-field__control"
        style={{ fontFamily: r.font }}
        onInput={(event) => {
          onInput?.(event);
          onValueChange?.(event.detail.value);
        }}
      />
    </Chrome>
  );
}

interface ToggleProps extends DrawablyOptions {
  id?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  label?: string;
  onChange?: (checked: boolean) => void;
  className?: string;
  style?: CSSProperties;
}

interface StatefulBoxProps extends ToggleProps {
  kind: "checkbox" | "radio" | "toggle";
  build: (checked: boolean, ink: Ink) => ReturnType<typeof checkboxLayers>;
}

const StatefulBox = forwardRef<SketchHandle, StatefulBoxProps>(function StatefulBox(props, ref) {
  const {
    kind,
    build,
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
    label,
    onChange,
    className,
    style,
    id,
  } = props;
  const { seed, resketch } = useSketchSeed(seedProp);
  const r = useResolved({ seed: seedProp, roughness, boil, stroke, fill, paper, width }, seed);
  const { checked, toggle } = useChecked(controlled, defaultChecked, onChange);
  const ink = useMemo<Ink>(() => ({ stroke: r.stroke, fill: r.fill, width: r.width }), [r.stroke, r.fill, r.width]);
  const layers = useMemo(() => build(checked, ink), [build, checked, ink]);
  useImperativeHandle(ref, () => ({ resketch }), [resketch]);

  return (
    <Chrome
      id={id}
      className={cx(`drawably-${kind}`, checked && "is-checked", disabled && "is-disabled", className)}
      style={hostStyle(r, ink.stroke, style)}
      layers={layers}
      seed={r.seed}
      roughness={r.roughness}
      boil={r.boil}
      role={kind === "toggle" ? "switch" : kind === "radio" ? "radio" : "checkbox"}
      ariaRole={kind === "toggle" ? "switch" : kind}
      ariaChecked={checked}
      ariaLabel={label}
      onClick={
        disabled
          ? undefined
          : () => {
              toggle();
              resketch();
            }
      }
    />
  );
});

export const DrawablyCheckbox = forwardRef<SketchHandle, ToggleProps>(function DrawablyCheckbox(props, ref) {
  return <StatefulBox {...props} ref={ref} kind="checkbox" build={checkboxLayers} />;
});

export const DrawablyRadio = forwardRef<SketchHandle, ToggleProps>(function DrawablyRadio(props, ref) {
  return <StatefulBox {...props} ref={ref} kind="radio" build={radioLayers} />;
});

export const DrawablyToggle = forwardRef<SketchHandle, ToggleProps>(function DrawablyToggle(props, ref) {
  return <StatefulBox {...props} ref={ref} kind="toggle" build={toggleLayers} />;
});

export interface DrawablySelectProps extends DrawablyOptions {
  id?: string;
  options: string[];
  value?: number;
  placeholder?: string;
  disabled?: boolean;
  onChange?: (index: number, label: string) => void;
  className?: string;
  style?: CSSProperties;
}

export function DrawablySelect(props: DrawablySelectProps) {
  const {
    seed: seedProp,
    roughness,
    boil,
    stroke,
    fill,
    paper,
    width,
    options,
    value,
    placeholder = "Select",
    disabled,
    onChange,
    className,
    style,
    id,
  } = props;
  const { seed } = useSketchSeed(seedProp);
  const r = useResolved({ seed: seedProp, roughness, boil, stroke, fill, paper, width }, seed);
  const ink = useMemo<Ink>(() => ({ stroke: r.stroke, fill: r.fill, width: r.width }), [r.stroke, r.fill, r.width]);
  const layers = useMemo(() => selectLayers(ink), [ink]);
  const current = value !== undefined && value >= 0 && value < options.length ? options[value] : undefined;

  return (
    <Chrome
      id={id}
      className={cx("drawably-field", "drawably-select", disabled && "is-disabled", className)}
      style={hostStyle(r, undefined, style)}
      layers={layers}
      seed={r.seed}
      roughness={r.roughness}
      boil={r.boil}
    >
      <Picker
        mode="selector"
        range={options}
        value={Math.max(0, value ?? 0)}
        disabled={disabled}
        onChange={(event) => {
          const index = Number(event.detail.value);
          onChange?.(index, options[index]);
        }}
      >
        <View
          className={cx("drawably-select__value", current === undefined && "is-placeholder")}
          style={{ fontFamily: r.font }}
        >
          <Text>{current ?? placeholder}</Text>
        </View>
      </Picker>
    </Chrome>
  );
}

export interface DrawablyListProps extends DrawablyOptions {
  id?: string;
  marker?: ListMarker;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export function DrawablyList(props: DrawablyListProps) {
  const { seed: seedProp, roughness, boil, stroke, fill, paper, width, marker = "dash", children, className, style } =
    props;
  const { seed } = useSketchSeed(seedProp);
  const r = useResolved({ seed: seedProp, roughness, boil, stroke, fill, paper, width }, seed);
  const ink = useMemo<Ink>(() => ({ stroke: r.stroke, fill: r.fill, width: r.width }), [r.stroke, r.fill, r.width]);
  const rowLayers = useMemo(() => markerLayers(marker, ink), [marker, ink]);
  const rows = Children.toArray(children);

  return (
    <View
      id={props.id}
      className={cx("drawably-list", className)}
      style={style}
      role="list"
      ariaRole="list"
    >
      {rows.map((row, index) => (
        <Chrome
          key={index}
          className="drawably-list__item"
          layers={rowLayers}
          seed={r.seed + index}
          roughness={r.roughness}
          boil={r.boil}
          role="listitem"
          ariaRole="listitem"
        >
          {typeof row === "string" || typeof row === "number" ? <Text>{row}</Text> : row}
        </Chrome>
      ))}
    </View>
  );
}
