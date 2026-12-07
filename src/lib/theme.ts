export type ThemeId = "sky-blue" | "black-white";

/**
 * Accepts current ThemeId values plus legacy persisted values so existing
 * user sessions migrate cleanly to White & Sky Blue without ever restoring
 * removed gold themes.
 */
export type ThemeInput =
  ThemeId | "pure-white" | "black-gold" | "dark" | "dark-gold" | "light" | "ai-neon" | "system";

export const THEME_STORAGE_KEY = "meetmind-theme-v4";
export const DEFAULT_THEME: ThemeId = "sky-blue";

export interface ThemeMeta {
  id: ThemeId;
  /** Exact user-facing color name */
  label: "White & Sky Blue" | "Black & White";
  descEn: string;
  descAr: string;
  isDarkSurface: boolean;
  metaThemeColor: string;
  /** Primary preview dot + supporting palette dots */
  dotColor: string;
  dotBorder: string;
  swatches: readonly [string, string, string];
}

export const THEME_OPTIONS: readonly ThemeMeta[] = [
  {
    id: "sky-blue",
    label: "White & Sky Blue",
    descEn: "Bright white surfaces with signature sky blue (#57AED1) accents (Default)",
    descAr: "واجهات بيضاء ناصعة مع لمسات الأزرق السماوي (#57AED1) (الافتراضي)",
    isDarkSurface: false,
    metaThemeColor: "#FFFFFF",
    dotColor: "#57AED1",
    dotBorder: "#368BB0",
    swatches: ["#FFFFFF", "#57AED1", "#E5F3F9"],
  },
  {
    id: "black-white",
    label: "Black & White",
    descEn: "High-contrast monochrome obsidian surfaces with crisp pure white accents",
    descAr: "تصميم أحادي اللون داكن عالي التباين مع لمسات بيضاء نقية",
    isDarkSurface: true,
    metaThemeColor: "#090B0E",
    dotColor: "#090B0E",
    dotBorder: "#FFFFFF",
    swatches: ["#090B0E", "#171D23", "#FFFFFF"],
  },
] as const;

export function normalizeTheme(value: string | null | undefined): ThemeId {
  if (value === "black-white") return "black-white";
  return DEFAULT_THEME;
}

export function getThemeMeta(theme: ThemeId): ThemeMeta {
  return THEME_OPTIONS.find((item) => item.id === theme) ?? THEME_OPTIONS[0];
}
