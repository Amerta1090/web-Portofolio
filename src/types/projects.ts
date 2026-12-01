export interface ProjectImageVariant {
  /** Path to a generated WebP variant. */
  src: string;
  /** Intrinsic width in pixels; the height is implied by the 16:9 card box. */
  width: number;
}

export interface Project {
  title: string;
  /**
   * Id of the `caseStudies` entry that documents this project. When set, the
   * project's canonical page is `/work/<case_study>` (MOTION-18), so the case
   * study and the project are one page, not two.
   */
  case_study?: string;
  period: string;
  description: string;
  links: ProjectLink[];
  skills: string[];
  media?: string[];
  association?: string;
  featured?: boolean;
  /**
   * Rank (1 = lead) among the home's flagship proof — the three systems the
   * owner-approved brief picked by evidence strength (`docs/motion/STORYBOARD.md`).
   * `validate-data` keeps the ranks contiguous from 1 and only on featured projects.
   */
  flagship?: number;
  /** Short discipline label shown beside a flagship in the home's index. */
  discipline?: string;
  /**
   * The one figure the home's flagship stage prints (MOTION-26). `validate-data`
   * requires every number in it to appear in `description`, so the stage cannot
   * print a figure the project's own write-up does not state.
   */
  flagship_figure?: { value: string; caption: string };
  /**
   * MOTION-27: which operable instrument the home's flagship stage draws in
   * place of the still. Only the three exhibits the sprint built are allowed,
   * and `validate-data` requires each to be claimed exactly once.
   */
  exhibit?: "tafsir" | "red-devil" | "ijo";
  category?: "ml" | "iot" | "web" | "cli" | "devops";
  screenshots?: string[];
  readme_summary?: string;
  /** Primary project image — card thumbnail & detail hero */
  image?: string;
  /**
   * Alt text for `image` when the title alone would not describe what the
   * picture shows. A diagram needs this: "AI Quranic Tafsir Assistant…" does
   * not say that the image is a retrieval system map. Absent → the card uses
   * the project title.
   */
  image_alt?: string;
  /**
   * Responsive WebP variants for the card thumbnail, generated from `image`.
   * Only populated when the variants actually exist in `public/`; the card
   * renders the original `image` as the fallback for browsers without WebP.
   */
  image_variants?: ProjectImageVariant[];
  /** Gallery images for detail page lightbox */
  images?: string[];
}

export interface ProjectLink {
  label: string;
  url: string;
}
