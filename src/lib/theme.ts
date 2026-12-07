export type ThemeId = "sky-blue" | "pure-white";

/**
 * Accepts current ThemeId values plus legacy persisted values so existing
 * user sessions migrate cleanly to the pure white-and-cyan brand without
 * ever restoring removed dark or gold themes.
 */
export type ThemeInput =
  ThemeId | "black-gold" | "dark" | "dark-gold" | "light" | "ai-neon" | "system";

export const THEME_STORAGE_KEY = "meetmind-theme-v3";
export const DEFAULT_THEME: ThemeId = "sky-blue";

export interface ThemeMeta {
  id: ThemeId;
  /** Exact user-facing color name */
  label: "White & Cyan" | "Pure White";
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
    label: "White & Cyan",
    descEn: "Pure white surfaces with crisp primary cyan (#079FBE) accents (Default)",
    descAr: "أبيض نقي مع لمسات سماوي سيان واضحة (#079FBE) (الافتراضي)",
    isDarkSurface: false,
    metaThemeColor: "#FFFFFF",
    dotColor: "#079FBE",
    dotBorder: "#078AA8",
    swatches: ["#FFFFFF", "#079FBE", "#E5F6FA"],
  },
  {
    id: "pure-white",
    label: "Pure White",
    descEn: "Minimal white surfaces with subtle cyan-tinted borders",
    descAr: "أبيض نقي هادئ بحدود خفيفة وتباين مريح للقراءة",
    isDarkSurface: false,
    metaThemeColor: "#FFFFFF",
    dotColor: "#FFFFFF",
    dotBorder: "#079FBE",
    swatches: ["#FFFFFF", "#F5FAFC", "#078AA8"],
  },
] as const;

export function normalizeTheme(value: string | null | undefined): ThemeId {
  if (value === "pure-white" || value === "light") return "pure-white";
  return DEFAULT_THEME;
}

export function getThemeMeta(theme: ThemeId): ThemeMeta {
  return THEME_OPTIONS.find((item) => item.id === theme) ?? THEME_OPTIONS[0];
}
