/**
 * Build-time design token reader for `/design` (MOTION-22).
 *
 * Server/build-time only — never import from a client island (uses `node:fs`).
 * Every specimen value on `/design` is parsed directly from the shipped
 * stylesheets (`src/styles/theme.css`, `src/styles/global.css`), motion config
 * (`src/lib/motion.ts`), budget script (`scripts/check-performance-budget.mjs`),
 * and `public/` asset directories so the page cannot drift out of sync with
 * what the site actually ships.
 */

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FOOTER_LINKS, NAV_ITEMS } from "./constants";
import { getProjects, getSkills } from "./data";
import { buildSiteFacts } from "./facts";
import { distance, duration, easing, stagger } from "./motion";
import { ROUTES, retiredRoutes } from "./routes";
import { buildCapabilityArchitecture } from "./skills/architecture";

function resolveRepoRoot(): string {
  if (existsSync(join(process.cwd(), "src", "styles", "theme.css"))) {
    return process.cwd();
  }
  return resolve(dirname(fileURLToPath(import.meta.url)), "../..");
}

const ROOT = resolveRepoRoot();

export interface OklchColor {
  /** Lightness in percent (0–100), rounded to 1 decimal place. */
  l: number;
  /** Chroma (0–~0.4), rounded to 3 decimal places. */
  c: number;
  /** Hue angle in degrees (0–360), rounded to 1 decimal place. */
  h: number;
  /** Formatted display string, e.g. `L 94.1% · C 0.124 · H 124.1°`. */
  formatted: string;
}

export type WcagGrade = "AAA" | "AA" | "AA Large" | "Decorative";

export interface ColorSwatch {
  token: string;
  label: string;
  role: "surface" | "text" | "action" | "border" | "data";
  hex: string;
  rgb: string;
  oklch: OklchColor;
  /** Contrast ratio against `contrastAgainst` (1–21), rounded to 2 decimals. */
  contrastRatio: number;
  contrastAgainst: string;
  wcag: WcagGrade;
}

export interface TypeStep {
  token: string;
  label: string;
  rawValue: string;
  minPx: number;
  maxPx: number;
  /** Ratio vs body (`16px`) at max viewport. */
  ratioToBody: number;
  /** Ratio vs the previous smaller step at max viewport (null for base). */
  stepRatio: number | null;
  cssClass: string;
  sample: string;
}

export interface FontFaceSpec {
  family: string;
  src: string;
  weight: string;
  stretch: string;
  bytes: number;
}

export interface SpacingStep {
  token: string;
  label: string;
  value: string;
  px: number;
  baseMultiple: number;
}

export interface LayoutMeasure {
  token: string;
  label: string;
  value: string;
}

export interface CssDurationSpec {
  token: string;
  label: string;
  value: string;
  ms: number;
  purpose: string;
}

export interface CssEasingSpec {
  token: string;
  label: string;
  value: string;
  points: [number, number, number, number];
  purpose: string;
}

export interface JsMotionScale {
  durations: { name: string; seconds: number; ms: number }[];
  staggers: { name: string; seconds: number; ms: number }[];
  distances: { name: string; px: number }[];
  springs: { name: string; stiffness: number; damping: number }[];
}

export interface AssetFamilySpec {
  name: string;
  directory: string;
  files: number;
  bytes: number;
  formats: string[];
  rule: string;
}

export interface PerformanceBudgetSpec {
  bundleJsGzipBytes: number;
  bundleJsGzipKb: number;
  totalFontBytes: number;
  totalFontKb: number;
  navItemCount: number;
  footerLinkCount: number;
  canonicalRouteCount: number;
  retiredRedirectCount: number;
  projectCount: number;
  skillCount: number;
  stageCount: number;
  experimentCount: number;
}

export interface DesignSpec {
  palette: {
    dark: ColorSwatch[];
    light: ColorSwatch[];
  };
  typography: {
    fontSans: string;
    fontMono: string;
    fontFaces: FontFaceSpec[];
    totalFontBytes: number;
    scale: TypeStep[];
    leadings: { token: string; value: string }[];
    trackings: { token: string; value: string }[];
    weights: { token: string; value: string }[];
  };
  spacing: {
    basePx: number;
    steps: SpacingStep[];
    layouts: LayoutMeasure[];
  };
  motion: {
    cssDurations: CssDurationSpec[];
    cssEasings: CssEasingSpec[];
    jsScale: JsMotionScale;
  };
  assets: {
    families: AssetFamilySpec[];
    totalFiles: number;
    totalBytes: number;
  };
  budget: PerformanceBudgetSpec;
}

// ── CSS parsing helpers ────────────────────────────────────────────────────

export function stripCssComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "");
}

export function parseCssBlocks(source: string): Map<string, string> {
  const blocks = new Map<string, string>();
  const clean = stripCssComments(source);
  const re = /(^|\n)([^\n{}@][^\n{}]*)\{([\s\S]*?)\n\}/g;
  let match = re.exec(clean);
  while (match) {
    const selector = match[2].trim();
    const existing = blocks.get(selector);
    blocks.set(selector, existing ? `${existing}\n${match[3]}` : match[3]);
    match = re.exec(clean);
  }
  return blocks;
}

export function parseCssDeclarations(block: string): Map<string, string> {
  const out = new Map<string, string>();
  const re = /--([a-z0-9-]+):\s*([^;]+);/g;
  let match = re.exec(block);
  while (match) {
    out.set(match[1], match[2].trim());
    match = re.exec(block);
  }
  return out;
}

// ── Colour math (sRGB → OKLCH & WCAG 2.1 contrast) ─────────────────────────

export function parseHex(hex: string): [number, number, number] {
  const value = hex.trim();
  if (!/^#[0-9a-f]{6}$/i.test(value)) {
    throw new Error(`Expected 6-digit hex colour, received: ${hex}`);
  }
  return [
    Number.parseInt(value.slice(1, 3), 16),
    Number.parseInt(value.slice(3, 5), 16),
    Number.parseInt(value.slice(5, 7), 16),
  ];
}

function srgbChannelToLinear(channel255: number): number {
  const s = channel255 / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** WCAG 2.1 relative luminance (uses the spec's 0.03928 / 0.04045 threshold). */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex);
  const linear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** WCAG 2.1 contrast ratio rounded to 2 decimal places. */
export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  return Math.round(ratio * 100) / 100;
}

export function wcagGrade(ratio: number): WcagGrade {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA Large";
  return "Decorative";
}

/**
 * Convert 6-digit sRGB hex to OKLCH (Bjorn Ottosson's Oklab matrices).
 */
export function hexToOklch(hex: string): OklchColor {
  const [r8, g8, b8] = parseHex(hex);
  const r = srgbChannelToLinear(r8);
  const g = srgbChannelToLinear(g8);
  const b = srgbChannelToLinear(b8);

  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bOk = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const C = Math.sqrt(a * a + bOk * bOk);
  let H = (Math.atan2(bOk, a) * 180) / Math.PI;
  if (H < 0) H += 360;

  const lPct = Math.round(L * 1000) / 10;
  const cRounded = Math.round(C * 1000) / 1000;
  const hRounded = cRounded < 0.0005 ? 0 : Math.round(H * 10) / 10;

  return {
    l: lPct,
    c: cRounded,
    h: hRounded,
    formatted: `L ${lPct.toFixed(1)}% · C ${cRounded.toFixed(3)} · H ${hRounded.toFixed(1)}°`,
  };
}

// ── Unit parsers ───────────────────────────────────────────────────────────

function cssLengthToPx(raw: string, rootPx = 16): number {
  const trimmed = raw.trim();
  if (trimmed.endsWith("rem")) return Math.round(Number.parseFloat(trimmed) * rootPx * 100) / 100;
  if (trimmed.endsWith("px")) return Number.parseFloat(trimmed);
  return Number.parseFloat(trimmed);
}

function parseClampBounds(raw: string, rootPx = 16): { minPx: number; maxPx: number } {
  const match = raw.match(/clamp\(\s*([^,]+),\s*[^,]+,\s*([^)]+)\)/);
  if (!match) {
    const px = cssLengthToPx(raw, rootPx);
    return { minPx: px, maxPx: px };
  }
  return {
    minPx: cssLengthToPx(match[1], rootPx),
    maxPx: cssLengthToPx(match[2], rootPx),
  };
}

function parseDurationMs(raw: string): number {
  const trimmed = raw.trim();
  if (trimmed.endsWith("ms")) return Number.parseFloat(trimmed);
  if (trimmed.endsWith("s")) return Number.parseFloat(trimmed) * 1000;
  return Number.parseFloat(trimmed);
}

export function parseCubicBezier(raw: string): [number, number, number, number] {
  const match = raw.match(
    /cubic-bezier\(\s*([\d.-]+)\s*,\s*([\d.-]+)\s*,\s*([\d.-]+)\s*,\s*([\d.-]+)\s*\)/,
  );
  if (!match) throw new Error(`Expected cubic-bezier(...), received: ${raw}`);
  return [
    Number.parseFloat(match[1]),
    Number.parseFloat(match[2]),
    Number.parseFloat(match[3]),
    Number.parseFloat(match[4]),
  ];
}

// ── Token metadata tables (names + editorial roles only; NEVER values) ─────

const PALETTE_TOKENS: readonly {
  token: string;
  label: string;
  role: ColorSwatch["role"];
  against?: string;
}[] = [
  { token: "color-surface-primary", label: "Surface primary", role: "surface" },
  { token: "color-surface-secondary", label: "Surface secondary", role: "surface" },
  { token: "color-surface-tertiary", label: "Surface tertiary", role: "surface" },
  { token: "color-text-primary", label: "Text primary", role: "text" },
  { token: "color-text-secondary", label: "Text secondary", role: "text" },
  { token: "color-brand", label: "Action / brand", role: "action" },
  { token: "color-brand-muted", label: "Action hover", role: "action" },
  { token: "color-on-brand", label: "On brand", role: "action", against: "color-brand" },
  { token: "color-border", label: "Border hairline", role: "border" },
  { token: "color-border-strong", label: "Border control (≥ 3:1)", role: "border" },
  { token: "color-danger", label: "Danger", role: "action" },
  { token: "color-data-ml", label: "Data · ML / AI", role: "data" },
  { token: "color-data-web", label: "Data · Web / Full-Stack", role: "data" },
  { token: "color-data-iot", label: "Data · IoT / Hardware", role: "data" },
  { token: "color-data-cli", label: "Data · CLI / Tools", role: "data" },
  { token: "color-data-devops", label: "Data · DevOps / Data", role: "data" },
  { token: "color-data-other", label: "Data · Other", role: "data" },
];

const TYPE_TOKENS: readonly {
  token: string;
  label: string;
  cssClass: string;
  sample: string;
}[] = [
  {
    token: "text-display",
    label: "Display",
    cssClass: "text-display font-display",
    sample: "Systems that ship.",
  },
  {
    token: "text-title",
    label: "Title (case study)",
    cssClass: "font-bold tracking-tight",
    sample: "AI Quranic Tafsir Assistant",
  },
  {
    token: "text-h1",
    label: "Heading 1",
    cssClass: "text-h1 font-bold",
    sample: "From sensor to deployment",
  },
  {
    token: "text-h2",
    label: "Heading 2",
    cssClass: "text-h2 font-bold",
    sample: "Applied design theory",
  },
  {
    token: "text-h3",
    label: "Heading 3",
    cssClass: "text-h3 font-semibold",
    sample: "Evidence over ornament",
  },
  {
    token: "text-h4",
    label: "Heading 4",
    cssClass: "text-h4 font-semibold",
    sample: "Signal Loom capability map",
  },
];

const SPACING_TOKENS: readonly { token: string; label: string }[] = [
  { token: "space-xs", label: "XS" },
  { token: "space-sm", label: "SM" },
  { token: "space-md", label: "MD" },
  { token: "space-lg", label: "LG" },
  { token: "space-xl", label: "XL" },
  { token: "space-2xl", label: "2XL" },
];

const LAYOUT_TOKENS: readonly { token: string; label: string }[] = [
  { token: "container-narrow", label: "Narrow reading container" },
  { token: "text-max-width", label: "Prose max width" },
  { token: "content-max-width", label: "Default content container" },
  { token: "container-wide", label: "Wide container" },
  { token: "section-padding-y", label: "Section rhythm (mobile)" },
  { token: "section-padding-y-md", label: "Section rhythm (tablet)" },
  { token: "section-padding-y-lg", label: "Section rhythm (desktop)" },
];

const CSS_DURATION_META: readonly { token: string; label: string; purpose: string }[] = [
  { token: "dur-fast", label: "Fast", purpose: "Micro-interactions, hover, focus rings" },
  { token: "dur-base", label: "Base", purpose: "Card lift, nav highlight, theme swap" },
  { token: "dur-slow", label: "Slow", purpose: "Page turns, stagger reveals, modals" },
  { token: "dur-loop", label: "Loop", purpose: "Ambient shimmer (disabled in reduced motion)" },
];

const CSS_EASING_META: readonly { token: string; label: string; purpose: string }[] = [
  { token: "ease-out", label: "Ease out", purpose: "Natural deceleration for entering elements" },
  { token: "ease-in", label: "Ease in", purpose: "Gentle acceleration for exiting elements" },
  { token: "ease-in-out", label: "Ease in-out", purpose: "Smooth both ways for continuous motion" },
  {
    token: "ease-out-back",
    label: "Ease out back",
    purpose: "Controlled overshoot for interactive toggles",
  },
];

// ── File-system helpers for fonts & assets ─────────────────────────────────

function parseFontFaces(globalCss: string): FontFaceSpec[] {
  const clean = stripCssComments(globalCss);
  const faces: FontFaceSpec[] = [];
  const re = /@font-face\s*\{([\s\S]*?)\}/g;
  let match = re.exec(clean);
  while (match) {
    const body = match[1];
    const family = body.match(/font-family:\s*"([^"]+)"/)?.[1];
    const src = body.match(/src:\s*url\("([^"]+)"\)/)?.[1];
    const weight = body.match(/font-weight:\s*([^;]+);/)?.[1]?.trim() ?? "400";
    const stretch = body.match(/font-stretch:\s*([^;]+);/)?.[1]?.trim() ?? "100%";
    if (family && src) {
      const filePath = join(ROOT, "public", src.replace(/^\//, ""));
      const bytes = statSync(filePath).size;
      faces.push({ family, src, weight, stretch, bytes });
    }
    match = re.exec(clean);
  }
  return faces;
}

function scanDirectory(
  relDir: string,
  allowedExts?: readonly string[],
): { files: number; bytes: number; formats: string[] } {
  const absDir = join(ROOT, relDir);
  let files = 0;
  let bytes = 0;
  const exts = new Set<string>();
  const allowSet = allowedExts ? new Set(allowedExts.map((e) => e.toUpperCase())) : null;

  function walk(dir: string): void {
    let entries: string[];
    try {
      entries = readdirSync(dir);
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = join(dir, entry);
      const stat = statSync(full);
      if (stat.isDirectory()) {
        walk(full);
      } else {
        const ext = extname(entry).replace(/^\./, "").toUpperCase();
        if (allowSet && !allowSet.has(ext)) continue;
        files += 1;
        bytes += stat.size;
        if (ext) exts.add(ext);
      }
    }
  }

  walk(absDir);
  return { files, bytes, formats: [...exts].sort() };
}

function readBundleBudgetBytes(): number {
  const budgetScript = readFileSync(join(ROOT, "scripts", "check-performance-budget.mjs"), "utf-8");
  const match = budgetScript.match(/bundleJsGzip:\s*([\d_]+)/);
  if (!match) {
    throw new Error("Could not parse bundleJsGzip from scripts/check-performance-budget.mjs");
  }
  return Number.parseInt(match[1].replace(/_/g, ""), 10);
}

// ── Main builder ───────────────────────────────────────────────────────────

function buildPalette(decls: Map<string, string>): ColorSwatch[] {
  const surfacePrimary = decls.get("color-surface-primary");
  if (!surfacePrimary) throw new Error("theme.css missing --color-surface-primary");

  return PALETTE_TOKENS.map(({ token, label, role, against }) => {
    const hex = decls.get(token);
    const rgb = decls.get(`${token}-rgb`);
    if (!hex || !rgb) throw new Error(`theme.css missing --${token} or --${token}-rgb`);

    const againstToken = against ?? "color-surface-primary";
    const againstHex = decls.get(againstToken) ?? surfacePrimary;
    const ratio = contrastRatio(hex, againstHex);

    return {
      token: `--${token}`,
      label,
      role,
      hex,
      rgb,
      oklch: hexToOklch(hex),
      contrastRatio: ratio,
      contrastAgainst: `--${againstToken}`,
      wcag: wcagGrade(ratio),
    };
  });
}

let cachedSpec: DesignSpec | null = null;

export function buildDesignSpec(): DesignSpec {
  if (cachedSpec) return cachedSpec;

  const themeCss = readFileSync(join(ROOT, "src", "styles", "theme.css"), "utf-8");
  const globalCss = readFileSync(join(ROOT, "src", "styles", "global.css"), "utf-8");

  const themeBlocks = parseCssBlocks(themeCss);
  const lightDecls = parseCssDeclarations(themeBlocks.get(".light") ?? "");
  const darkDecls = parseCssDeclarations(themeBlocks.get(".dark") ?? "");

  const globalBlocks = parseCssBlocks(globalCss);
  const rootDecls = parseCssDeclarations(globalBlocks.get(":root") ?? "");

  // Typography
  const fontFaces = parseFontFaces(globalCss);
  const totalFontBytes = fontFaces.reduce((sum, f) => sum + f.bytes, 0);
  const bodyPx = 16;

  // Build scale from largest to smallest, then compute step ratios bottom-up
  const rawSteps = TYPE_TOKENS.map((item) => {
    const rawValue = rootDecls.get(item.token);
    if (!rawValue) throw new Error(`global.css missing --${item.token}`);
    const { minPx, maxPx } = parseClampBounds(rawValue, bodyPx);
    return {
      ...item,
      token: `--${item.token}`,
      rawValue,
      minPx,
      maxPx,
      ratioToBody: Math.round((maxPx / bodyPx) * 100) / 100,
    };
  });

  const scale: TypeStep[] = rawSteps.map((step, index) => {
    const nextSmaller = rawSteps[index + 1];
    const smallerMaxPx = nextSmaller ? nextSmaller.maxPx : bodyPx;
    return {
      ...step,
      stepRatio: Math.round((step.maxPx / smallerMaxPx) * 100) / 100,
    };
  });

  const leadings = ["leading-tight", "leading-snug", "leading-normal", "leading-relaxed"].map(
    (token) => ({
      token: `--${token}`,
      value: rootDecls.get(token) ?? "",
    }),
  );

  const trackings = ["tracking-tight", "tracking-display", "tracking-normal", "tracking-wide"].map(
    (token) => ({
      token: `--${token}`,
      value: rootDecls.get(token) ?? "",
    }),
  );

  const weights = [
    "font-weight-normal",
    "font-weight-medium",
    "font-weight-semibold",
    "font-weight-bold",
  ].map((token) => ({
    token: `--${token}`,
    value: rootDecls.get(token) ?? "",
  }));

  // Spacing & layout
  const baseSpaceRaw = rootDecls.get("space-xs") ?? "4px";
  const basePx = cssLengthToPx(baseSpaceRaw);

  const spacingSteps: SpacingStep[] = SPACING_TOKENS.map(({ token, label }) => {
    const value = rootDecls.get(token);
    if (!value) throw new Error(`global.css missing --${token}`);
    const px = cssLengthToPx(value);
    return {
      token: `--${token}`,
      label,
      value,
      px,
      baseMultiple: Math.round((px / basePx) * 10) / 10,
    };
  });

  const layouts: LayoutMeasure[] = LAYOUT_TOKENS.map(({ token, label }) => {
    const value = rootDecls.get(token);
    if (!value) throw new Error(`global.css missing --${token}`);
    return { token: `--${token}`, label, value };
  });

  // Motion
  const cssDurations: CssDurationSpec[] = CSS_DURATION_META.map(({ token, label, purpose }) => {
    const value = rootDecls.get(token);
    if (!value) throw new Error(`global.css missing --${token}`);
    return {
      token: `--${token}`,
      label,
      value,
      ms: parseDurationMs(value),
      purpose,
    };
  });

  const cssEasings: CssEasingSpec[] = CSS_EASING_META.map(({ token, label, purpose }) => {
    const value = rootDecls.get(token);
    if (!value) throw new Error(`global.css missing --${token}`);
    return {
      token: `--${token}`,
      label,
      value,
      points: parseCubicBezier(value),
      purpose,
    };
  });

  const jsScale: JsMotionScale = {
    durations: Object.entries(duration).map(([name, seconds]) => ({
      name,
      seconds,
      ms: Math.round(seconds * 1000),
    })),
    staggers: Object.entries(stagger).map(([name, seconds]) => ({
      name,
      seconds,
      ms: Math.round(seconds * 1000),
    })),
    distances: Object.entries(distance).map(([name, px]) => ({ name, px })),
    springs: Object.entries(easing)
      .filter(([, val]) => !Array.isArray(val))
      .map(([name, val]) => {
        const spring = val as { stiffness: number; damping: number };
        return { name, stiffness: spring.stiffness, damping: spring.damping };
      }),
  };

  // Asset families (measured directly from public/)
  const familyDefs: {
    name: string;
    directory: string;
    rule: string;
    allowedExts?: readonly string[];
  }[] = [
    {
      name: "Self-hosted fonts",
      directory: "public/fonts",
      allowedExts: ["WOFF2"],
      rule: "One family (Archivo): variable weight + wide numeral instance; system monospace exception.",
    },
    {
      name: "Hero photography",
      directory: "public/images/hero",
      rule: "Owned photograph in responsive WebP widths plus JPEG fallback.",
    },
    {
      name: "Project evidence",
      directory: "public/images/projects",
      rule: "Real system outputs and responsive WebP sets; no stock placeholders.",
    },
    {
      name: "Lab thumbnails",
      directory: "public/images/experiments",
      rule: "Static lazy thumbnails for the Creative Lab contact sheet.",
    },
    {
      name: "Issuer marks",
      directory: "public/images/logos",
      rule: "Compact certification issuer marks used only on the Career Spine.",
    },
    {
      name: "Profile portrait",
      directory: "public/images/profile",
      rule: "Single WebP portrait rendered inside the hero avatar.",
    },
  ];

  const families: AssetFamilySpec[] = familyDefs.map((def) => {
    const scan = scanDirectory(def.directory, def.allowedExts);
    return { name: def.name, directory: def.directory, rule: def.rule, ...scan };
  });

  const totalAssetFiles = families.reduce((sum, f) => sum + f.files, 0);
  const totalAssetBytes = families.reduce((sum, f) => sum + f.bytes, 0);

  // Performance budget & site facts
  const bundleJsGzipBytes = readBundleBudgetBytes();
  const projects = getProjects();
  const architecture = buildCapabilityArchitecture(getSkills(), projects);
  const facts = buildSiteFacts();

  cachedSpec = {
    palette: {
      dark: buildPalette(darkDecls),
      light: buildPalette(lightDecls),
    },
    typography: {
      fontSans: rootDecls.get("font-sans") ?? "",
      fontMono: rootDecls.get("font-mono") ?? "",
      fontFaces,
      totalFontBytes,
      scale,
      leadings,
      trackings,
      weights,
    },
    spacing: {
      basePx,
      steps: spacingSteps,
      layouts,
    },
    motion: {
      cssDurations,
      cssEasings,
      jsScale,
    },
    assets: {
      families,
      totalFiles: totalAssetFiles,
      totalBytes: totalAssetBytes,
    },
    budget: {
      bundleJsGzipBytes,
      bundleJsGzipKb: Math.round((bundleJsGzipBytes / 1024) * 10) / 10,
      totalFontBytes,
      totalFontKb: Math.round((totalFontBytes / 1024) * 10) / 10,
      navItemCount: NAV_ITEMS.length,
      footerLinkCount: FOOTER_LINKS.length,
      canonicalRouteCount: Object.keys(ROUTES).length,
      retiredRedirectCount: retiredRoutes(projects).length,
      projectCount: facts.projects.count,
      skillCount: architecture.totalSkills,
      stageCount: architecture.stages.length,
      experimentCount: facts.lab.count,
    },
  };

  return cachedSpec;
}

export function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}
