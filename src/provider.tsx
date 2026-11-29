import { createContext, type ReactNode, useContext, useMemo } from "react";
import { DEFAULT_THEME, type Theme } from "./theme.js";

const ThemeContext = createContext<Theme>(DEFAULT_THEME);

export interface DrawablyProviderProps {
  theme?: Partial<Theme>;
  children?: ReactNode;
}

// The canvas cannot read CSS custom properties, so the theme has to reach the
// components as values. Set it once here instead of on every control.
export function DrawablyProvider({ theme, children }: DrawablyProviderProps) {
  const parent = useContext(ThemeContext);
  const value = useMemo(() => ({ ...parent, ...theme }), [parent, theme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
