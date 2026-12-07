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
    id: "parisian",
    name: "The Parisian Collection",
    description: "Pearl, blush, dusty rose and muted plum.",
    primaryColor: "#905568",
    secondaryColor: "#F9F5F4",
    accentColor: "#B87985",
  },
  {
    id: "modern-estate",
    name: "The Modern Estate Collection",
    description: "Limestone, sage, eucalyptus and deep forest.",
    primaryColor: "#405744",
    secondaryColor: "#E8EBE2",
    accentColor: "#72836C",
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
/** Readable presentation tokens for independent stage colors; no saved data changes. */
export function pipelineStageTheme(color: string) {
  HexColor.parse(color);
  const mix = (amount: number) => hex(rgb(color).map((v,i) => v*amount + rgb("#FFFDFC")[i]*(1-amount)));
  return { "--stage-color": color, "--stage-derived-surface": mix(.18), "--stage-derived-end": mix(.04), "--stage-derived-heading": darkEnough(color,5.4), "--stage-derived-motif": darkEnough(color,3) };
}
export function workspaceTheme(colors: BrandColors) {
  const primary = HexColor.parse(colors.primaryColor),
    secondary = HexColor.parse(colors.secondaryColor),
    accent = HexColor.parse(colors.accentColor);
  const estate = primary.toUpperCase() === "#405744" && secondary.toUpperCase() === "#E8EBE2" && accent.toUpperCase() === "#72836C";
  const parisian = primary.toUpperCase() === "#905568" && secondary.toUpperCase() === "#F9F5F4" && accent.toUpperCase() === "#B87985";
  const collection = BRAND_PALETTES.find(p => p.primaryColor.toUpperCase()===primary.toUpperCase() && p.secondaryColor.toUpperCase()===secondary.toUpperCase() && p.accentColor.toUpperCase()===accent.toUpperCase())?.id;
  const surfaces: Record<string,string[]> = {
    myari:["#F1E3CE","#E8D5BF","#E4DBD1"], parisian:["#F9E6D5","#F6DDE0","#ECDCE9"],
    "modern-estate":["#E7EBDD","#D9E5DA","#DDE6E9"], "modern-navy":["#E8E4DB","#DCE5EF","#E0E0EC"],
    "classic-monochrome":["#EDE9E3","#E2E0DD","#D5D4D5"]
  };
  const colorsForStage = surfaces[collection??""];
  const mix = (color:string,amount:number) => hex(rgb(color).map((v,i)=>v*amount+rgb("#FFFDFC")[i]*(1-amount)));
  const stageTokens = Object.fromEntries(["cold","active","past"].flatMap((key,i)=>{
    const source = colorsForStage?.[i] ?? mix([accent,primary,secondary][i],.22);
    const heading=darkEnough(i===0?accent:primary,5.4);
    return [[`--workspace-pipeline-${key}-surface`,mix(source,.9)],[`--workspace-pipeline-${key}-end`,mix(source,.32)],[`--workspace-pipeline-${key}-heading`,heading]];
  }));
  const tint = (color: string, amount: number) => hex(rgb(color).map((v, i) => v * amount + rgb("#F7F6F1")[i] * (1 - amount)));
  return {
    "--workspace-pipeline-hero": parisian ? "#F9F5F4" : "#F7F6F1",
    "--workspace-pipeline-milestone": parisian ? "#F9F5F4" : "#F5F3EC",
    "--workspace-pipeline-ink": darkEnough(primary, 5.2),
    "--workspace-pipeline-background": parisian ? "#FAF7F6" : estate ? "#F7F6F1" : "#FAF8F3",
    "--workspace-pipeline-cold-surface": parisian ? "#F5EAE3" : estate ? "#E8EBE2" : tint(accent, .12),
    "--workspace-pipeline-active-surface": parisian ? "#F3E5E7" : estate ? "#DFE7DF" : tint(primary, .12),
    "--workspace-pipeline-past-surface": parisian ? "#EEE7EF" : estate ? "#E2E9E7" : tint(secondary, .38),
    "--workspace-pipeline-cold-accent": darkEnough(accent, 3),
    "--workspace-pipeline-active-accent": darkEnough(primary, 3),
    "--workspace-pipeline-past-accent": parisian ? "#492332" : darkEnough(primary, 3),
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
    "--workspace-pipeline-card": "#FFFFFF",
    "--workspace-pipeline-button": darkEnough(primary,4.5),
    "--workspace-pipeline-on-button": "#FFFFFF",
    "--workspace-pipeline-financial": darkEnough(primary,7.2),
    "--workspace-pipeline-text": darkEnough(primary,8),
    "--workspace-pipeline-muted": darkEnough(primary,7.2),
    "--workspace-pipeline-line": mix(primary,.16),
    "--workspace-pipeline-focus": darkEnough(primary,4.5),
    "--workspace-pipeline-avatar": mix(primary,.08),
    "--workspace-pipeline-hover": mix(primary,.06),
    "--workspace-pipeline-motif": darkEnough(primary,3),
    "--workspace-pipeline-motif-opacity": collection === "modern-navy" || collection === "classic-monochrome" ? ".06" : ".1",
    ...stageTokens,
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
