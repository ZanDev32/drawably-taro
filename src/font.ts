import Taro from "@tarojs/taro";

export interface LoadFontOptions {
  /** URL of DrawablyPen.ttf, served from your own origin. */
  source: string;
  family?: string;
  global?: boolean;
}

// The optional pen font ships in assets/DrawablyPen.ttf. Nothing here loads it
// automatically: host the file yourself and call this once at app start.
export function loadDrawablyFont(options: LoadFontOptions | string): Promise<unknown> {
  const { source, family = "Drawably Pen", global = true } =
    typeof options === "string" ? { source: options } : options;
  return Taro.loadFontFace({ family, source, global });
}
