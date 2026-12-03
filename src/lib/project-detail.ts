/**
 * Pure derivation helpers for `/work/[slug]` detail pages (MOTION-15).
 *
 * Every figure, timeline position, stack node, and structured highlight item
 * returned here is derived strictly from `data/projects.json` — never invented.
 */

import type { Project, ProjectImageVariant } from "../types/projects";
import { projectCategoryLabel } from "./project-categories";

const MONTHS: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

export interface ParsedPeriod {
  raw: string;
  startIndex: number | null;
  endIndex: number | null;
  isPresent: boolean;
  durationMonths: number | null;
  durationLabel: string;
}

export interface TimelinePlacement {
  period: ParsedPeriod;
  /** Fraction [0, 1] along the portfolio span where this project begins. */
  startFrac: number;
  /** Fraction [0, 1] along the portfolio span where this project ends. */
  endFrac: number;
  /** Earliest and latest years across the portfolio dataset for axis ticks. */
  axisYears: number[];
  spanStartIndex: number;
  spanEndIndex: number;
}

export interface ProjectImageEvidence {
  src: string;
  alt: string;
  variants: ProjectImageVariant[];
  isSvg: boolean;
}

export interface ProjectEvidenceModel {
  /**
   * `"image"` when the project owns a served visual asset (SVG or raster with
   * responsive WebP variants). `"figure"` when no served image exists (including
   * unserved legacy PNGs without variants) — renders a data-derived SVG plate.
   */
  kind: "image" | "figure";
  image: ProjectImageEvidence | null;
  timeline: TimelinePlacement;
  categoryKey: string;
  categoryLabel: string;
  /** CSS custom property name for the lime-free data triad colour. */
  categoryColorVar: string;
  skills: string[];
  provenance: string;
  artefactsSummary: string;
  headlineFigure: { value: string; caption: string } | null;
}

export interface ProjectHighlightItem {
  label?: string;
  body: string;
}

export interface ParsedProjectHighlights {
  /** Opening prose before any labelled block, or the entire text when unstructured. */
  lead: string;
  /** Optional section heading extracted verbatim from the source text (e.g. "Key Features"). */
  sectionLabel?: string;
  /** Structured items extracted from explicit labelled parts; empty for plain prose. */
  items: ProjectHighlightItem[];
  /** Optional trailing labelled note (e.g. "Components Used: ..."). */
  trailingLabelled?: ProjectHighlightItem;
  /** Optional closing prose after a semicolon-delimited highlight list. */
  closing?: string;
  /** True only when explicit labelled structure existed in the source text. */
  structured: boolean;
}

function parseMonthYear(token: string): number | null {
  const match = token.trim().match(/^([A-Za-z]{3})\s+(\d{4})$/);
  if (!match) return null;
  const month = MONTHS[match[1].toLowerCase()];
  const year = Number.parseInt(match[2], 10);
  if (month === undefined || Number.isNaN(year)) return null;
  return year * 12 + month;
}

/** Parse a `projects.json` period string like `"Sep 2024 – Jan 2025"` or `"Jun 2026 – Present"`. */
export function parseProjectPeriod(raw: string, presentIndex?: number): ParsedPeriod {
  const trimmed = raw.trim();
  const parts = trimmed.split(/\s*[–—-]\s*/);
  const startIndex = parts[0] ? parseMonthYear(parts[0]) : null;
  const endPart = parts[1]?.trim() ?? "";
  const isPresent = /^present$/i.test(endPart);
  const endIndex = isPresent
    ? (presentIndex ?? startIndex)
    : endPart
      ? parseMonthYear(endPart)
      : startIndex;

  let durationMonths: number | null = null;
  if (startIndex !== null && endIndex !== null && endIndex >= startIndex) {
    durationMonths = endIndex - startIndex + 1;
  }

  let durationLabel = trimmed;
  if (isPresent) {
    durationLabel = "Active";
  } else if (durationMonths !== null) {
    durationLabel = durationMonths === 1 ? "1 mo" : `${durationMonths} mo`;
  }

  return {
    raw: trimmed,
    startIndex,
    endIndex,
    isPresent,
    durationMonths,
    durationLabel,
  };
}

/**
 * Determine whether a project has a served visual asset from MOTION-11.
 * SVGs (e.g. `/images/evidence/tafsir-system-map.svg`) are served directly;
 * rasters are served only when responsive WebP variants exist (unserved legacy
 * PNGs like `sudoku-premium.png` have no variants and stay unserved).
 */
export function hasServedProjectImage(project: Project): boolean {
  if (!project.image) return false;
  if (project.image.endsWith(".svg")) return true;
  return Array.isArray(project.image_variants) && project.image_variants.length > 0;
}

const DATA_COLOR_VARS: Record<string, string> = {
  ml: "--color-data-ml",
  web: "--color-data-web",
  iot: "--color-data-iot",
  cli: "--color-data-cli",
  devops: "--color-data-devops",
};

/** Compute portfolio-wide timeline placement and evidence model for a project. */
export function buildProjectEvidence(
  project: Project,
  allProjects: Project[],
): ProjectEvidenceModel {
  // Derive deterministic portfolio span from all projects' explicit dates.
  const explicitIndices: number[] = [];
  for (const item of allProjects) {
    const parsed = parseProjectPeriod(item.period);
    if (parsed.startIndex !== null) explicitIndices.push(parsed.startIndex);
    if (parsed.endIndex !== null && !parsed.isPresent) explicitIndices.push(parsed.endIndex);
  }

  const spanStartIndex = explicitIndices.length > 0 ? Math.min(...explicitIndices) : 2024 * 12;
  const spanEndIndex = explicitIndices.length > 0 ? Math.max(...explicitIndices) : 2026 * 12 + 5;
  const spanLength = Math.max(1, spanEndIndex - spanStartIndex);

  const period = parseProjectPeriod(project.period, spanEndIndex);
  const startFrac =
    period.startIndex !== null
      ? Math.max(0, Math.min(1, (period.startIndex - spanStartIndex) / spanLength))
      : 0;
  const endFrac =
    period.endIndex !== null
      ? Math.max(startFrac, Math.min(1, (period.endIndex - spanStartIndex) / spanLength))
      : startFrac;

  const firstYear = Math.floor(spanStartIndex / 12);
  const lastYear = Math.floor(spanEndIndex / 12);
  const axisYears: number[] = [];
  for (let y = firstYear; y <= lastYear; y++) {
    if (y * 12 >= spanStartIndex && y * 12 <= spanEndIndex) {
      axisYears.push(y);
    }
  }

  const servedImage = hasServedProjectImage(project);
  const image: ProjectImageEvidence | null =
    servedImage && project.image
      ? {
          src: project.image,
          alt: project.image_alt ?? project.title,
          variants: project.image_variants ?? [],
          isSvg: project.image.endsWith(".svg"),
        }
      : null;

  const categoryKey = project.category ?? "other";
  const categoryLabel = project.category ? projectCategoryLabel(project.category) : "Project";
  const categoryColorVar = DATA_COLOR_VARS[categoryKey] ?? "--color-data-other";

  const provenance = project.association ?? "Independent build";
  const artefactsSummary =
    project.links && project.links.length > 0
      ? project.links.map((l) => l.label).join(" · ")
      : "No public repository";

  return {
    kind: image ? "image" : "figure",
    image,
    timeline: {
      period,
      startFrac,
      endFrac,
      axisYears,
      spanStartIndex,
      spanEndIndex,
    },
    categoryKey,
    categoryLabel,
    categoryColorVar,
    skills: project.skills,
    provenance,
    artefactsSummary,
    headlineFigure: project.flagship_figure ?? null,
  };
}

/**
 * Split a project description into structured highlights ONLY when the source
 * text already contains explicit labelled parts:
 * 1. Numbered labelled lists after a heading (`Key Features: 1. Foo: ... 2. Bar: ...`),
 *    with optional trailing labelled note (`Components Used: ...`).
 * 2. Semicolon-separated list after `Key highlights: ...` with optional closing sentence.
 * 3. Multiple sentence-level labelled parts (`Logic & Parsing: ... System Integration: ...`).
 *
 * Plain prose without explicit labels is returned untouched as `lead` with `structured: false`.
 */
export function parseProjectHighlights(description: string): ParsedProjectHighlights {
  const text = description.trim();
  if (!text) {
    return { lead: "", items: [], structured: false };
  }

  // Pattern 1: "Key Features: 1. Label: body 2. Label: body ..." (optional trailing "Components Used: ...")
  const numberedHeadingMatch = text.match(
    /^(.*?)\s+(Key\s+(?:Features|Contributions)):\s+(1\.\s+[\s\S]+)$/,
  );
  if (numberedHeadingMatch) {
    const [, lead, sectionLabel, rest] = numberedHeadingMatch;
    let listPart = rest;
    let trailingLabelled: ProjectHighlightItem | undefined;

    const trailingMatch = rest.match(/^(.*?\.)\s+(Components\s+Used):\s+([\s\S]+)$/);
    if (trailingMatch) {
      listPart = trailingMatch[1];
      trailingLabelled = {
        label: trailingMatch[2].trim(),
        body: trailingMatch[3].trim(),
      };
    }

    const rawItems = listPart.split(/(?:^|\s+)\d+\.\s+/).filter((s) => s.trim().length > 0);
    const items: ProjectHighlightItem[] = rawItems.map((chunk) => {
      const m = chunk.match(/^([^:]{2,60}):\s+([\s\S]+)$/);
      if (m) {
        return { label: m[1].trim(), body: m[2].trim() };
      }
      return { body: chunk.trim() };
    });

    if (items.length >= 2) {
      return {
        lead: lead.trim(),
        sectionLabel: sectionLabel.trim(),
        items,
        trailingLabelled,
        structured: true,
      };
    }
  }

  // Pattern 2: "Key highlights: item1; item2; ... . Closing sentence."
  const semiMatch = text.match(/^(.*?)\s+(Key\s+highlights):\s+([\s\S]+)$/i);
  if (semiMatch?.[3].includes(";")) {
    const [, lead, sectionLabel, rest] = semiMatch;
    const segments = rest.split(/;\s+/);
    const lastSeg = segments[segments.length - 1] ?? "";
    // Check if the final segment contains a closing sentence after a period.
    let closing: string | undefined;
    const periodSplit = lastSeg.match(/^([^.]+\.)\s+([\s\S]+)$/);
    if (periodSplit) {
      segments[segments.length - 1] = periodSplit[1];
      closing = periodSplit[2].trim();
    }
    const items: ProjectHighlightItem[] = segments
      .map((s) => s.trim().replace(/\.$/, ""))
      .filter(Boolean)
      .map((body) => ({ body }));

    if (items.length >= 2) {
      return {
        lead: lead.trim(),
        sectionLabel: sectionLabel.trim(),
        items,
        closing,
        structured: true,
      };
    }
  }

  // Pattern 3: Multiple inline labelled parts (e.g. "Logic & Parsing: ... System Integration: ... Efficiency Gain: ...")
  const labelRegex = /(?:^|\.\s+)([A-Z][A-Za-z0-9 &/-]{2,32}):\s+/g;
  const matches: Array<{ label: string; start: number; bodyStart: number }> = [];
  let m: RegExpExecArray | null = labelRegex.exec(text);
  while (m !== null) {
    const prefixLen = m[0].startsWith(".") ? 2 : 0;
    matches.push({
      label: m[1].trim(),
      start: m.index + prefixLen,
      bodyStart: m.index + m[0].length,
    });
    m = labelRegex.exec(text);
  }

  if (matches.length >= 2) {
    const lead = text.slice(0, matches[0].start).trim();
    const items: ProjectHighlightItem[] = matches.map((cur, idx) => {
      const next = matches[idx + 1];
      const bodyEnd = next ? next.start : text.length;
      return {
        label: cur.label,
        body: text.slice(cur.bodyStart, bodyEnd).trim(),
      };
    });
    return {
      lead,
      items,
      structured: true,
    };
  }

  return {
    lead: text,
    items: [],
    structured: false,
  };
}
