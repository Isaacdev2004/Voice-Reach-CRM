import { z } from "zod";
export const HexColor = z
  .string()
  .regex(
    /^#[0-9a-fA-F]{6}$/,
    "Use a six-digit HEX color, for example #28445B.",
  );
export const MYARI_COLORS = {
  primaryColor: "#A77B58",
  secondaryColor: "#F8F5EF",
  accentColor: "#9A7B4F",
};
export const BRAND_PALETTES = [
  {
    id: "myari",
    name: "The Signature Collection",
    description: "Warm ivory, champagne and bronze.",
    ...MYARI_COLORS,
  },
  {
    id: "coastal",
    name: "Coastal Ink",
    description: "Ocean ink, soft limestone and muted copper.",
    primaryColor: "#29465B",
    secondaryColor: "#EDF2F4",
    accentColor: "#976B4E",
  },
  {
    id: "plum",
    name: "Atelier Plum",
    description: "Refined plum, porcelain and antique gold.",
    primaryColor: "#63455C",
    secondaryColor: "#F5EFF3",
    accentColor: "#8A6C38",
  },
  {
    id: "slate",
    name: "Modern Slate",
    description: "Deep graphite, pale stone and soft blue.",
    primaryColor: "#394953",
    secondaryColor: "#F0F2F1",
    accentColor: "#57788B",
  },
  {
    id: "emerald-luxury",
    name: "The Botanical Collection",
    description: "Deep emerald, soft ivory and warm gold.",
    primaryColor: "#214E42",
    secondaryColor: "#EEF3EF",
    accentColor: "#9B7A49",
  },
  {
    id: "modern-navy",
    name: "The Kensington Collection",
    description: "Tailored navy, pale stone and muted brass.",
    primaryColor: "#243E5A",
    secondaryColor: "#EEF1F5",
    accentColor: "#957A54",
  },
  {
    id: "rose-champagne",
    name: "The Rosé Collection",
    description: "Soft rose, warm porcelain and champagne bronze.",
    primaryColor: "#8A5666",
    secondaryColor: "#FCF3F1",
    accentColor: "#A77B58",
  },
  {
    id: "classic-monochrome",
    name: "The Noir Collection",
    description: "Refined graphite, ivory and slate.",
    primaryColor: "#2D3034",
    secondaryColor: "#F4F4F2",
    accentColor: "#61676F",
  },
] as const;
export type BrandColors = typeof MYARI_COLORS;
const rgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(HexColor.parse(hex).slice(i, i + 2), 16));
const hex = (values: number[]) =>
  "#" +
  values
    .map((n) =>
      Math.max(0, Math.min(255, Math.round(n)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")
    .toUpperCase();
export function luminance(color: string) {
  const c = rgb(color).map((v) => {
    const n = v / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  return c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
}
export function contrast(a: string, b: string) {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function readableText(background: string) {
  return contrast(background, "#FFFFFF") >= contrast(background, "#000000")
    ? "#FFFFFF"
    : "#000000";
}
function darkEnough(color: string, minimum: number) {
  const source = rgb(color);
  for (let step = 0; step <= 100; step++) {
    const c = hex(source.map((v) => v * (1 - step / 100)));
    if (contrast(c, "#FFFFFF") >= minimum && contrast(c, "#FFFEF9") >= minimum)
      return c;
  }
  return "#1A1A1A";
}
export function workspaceTheme(colors: BrandColors) {
  const primary = HexColor.parse(colors.primaryColor),
    secondary = HexColor.parse(colors.secondaryColor),
    accent = HexColor.parse(colors.accentColor);
  return {
    "--workspace-primary": primary,
    "--workspace-on-primary": readableText(primary),
    "--workspace-secondary": secondary,
    "--workspace-soft": hex(
      rgb(secondary).map((v, i) => v * 0.18 + rgb("#FFFEF9")[i] * 0.82),
    ),
    "--workspace-accent": accent,
    "--workspace-accent-ink": darkEnough(accent, 4.5),
    "--workspace-chart": darkEnough(accent, 3),
    "--workspace-primary-ink": darkEnough(primary, 4.5),
    "--workspace-focus": darkEnough(primary, 3),
  };
}
/** Marketing artwork shares the saved Brand Kit palette, independently of workspace opt-in. */
export function materialTheme(colors: BrandColors) {
  const theme = workspaceTheme(colors);
  return {
    primary: colors.primaryColor,
    secondary: colors.secondaryColor,
    accent: colors.accentColor,
    ink: readableText(colors.secondaryColor),
    accentInk: theme["--workspace-accent-ink"],
    onPrimary: theme["--workspace-on-primary"],
  };
}
