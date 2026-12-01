# Motion Programme — Status

**Last updated:** 2026-12-01 · History: `archive/STATUS-history.md` (not read at resume).

## Now
- **Last DONE:** MOTION-27 (2026-12-01) — the three flagship exhibits run the owner's artefacts (Red Devil Poisson GLM, IJO PLIS saved Prophet models, Tafsir BM25), replacing the stills on `/`.
- **Active / next:** **MOTION-28 `READY`** — build the approved design III (journey, lab, contact + panel). Spec: `SPRINT_PLAN.md` `## MOTION-28`.
- **Order after:** 13 → 15 → 22 → 09 → 16 (rubric ≥ 8.5) → 23 (real recruiters + developers) → 10. Misses loop as `MOTION-L*`.

## Baseline (measured at MOTION-27 close)
| Gate | Value |
|---|---|
| Unit | 1,146 / 1,146 |
| `check:types` | 89 errors / 66 warnings (`scripts/astro-baseline.json`) |
| Build | 72 pages · links 1,474 / 0 broken |
| `/` payload (initial / reachable / html gz) | 189.7 / 495.5 / 30.2 KB · 10 islands |
| Exhibits, reachable `/` and gzip chunk each | Red Devil +2.3 KB · IJO +9.2 KB · Tafsir +4.2 KB (`+16.0` total reachable) |
| `/` scroll listeners after scroll | 9–10 (unchanged; the exhibits add none) |
| `/` image transfer | 502.3 KB @1440 / 141.2 KB @375 (MOTION-24 probe, unchanged) |
| MotionScore `/` | B 54–60 (range, not a gate) · 0 D/F |
| Rubric (`RESEARCH.md` §7) | last scored 8.5 (MOTION-20 jurors, mock) |

## Open risks (owner sprint)
- `replaceState(null|{}, …)` in CareerSpine jump, CaseStudyReactor, GalleryGrid close, ProjectFilter can drop Astro's history state → back() keeps old DOM (MOTION-09).
- Legacy `[data-reveal] > *` starts at `opacity: 0`; after a ClientRouter swap it can hide above-the-fold text (MOTION-13).
- 7 lab experiments open blank (MOTION-13 scope); the two hosted demo URLs that 404'd were removed/labelled in MOTION-27.
- IJO Prophet still emits negative weekend prices — now filtered and stated by the chart, not hidden.
- No image-budget gate: `measure:routes` counts JS only; any image change re-runs `.opencode/probe-images.mjs` at 1440 and 375.
- `prefers-reduced-data` cannot be emulated in Chromium; source guard only (MOTION-09).
- Permanent: Firefox has no scroll-driven animations — every reveal stays inside `@supports` and never hides content outside it.
- Documented, not fixed: `/resume` @320 overflow (print surface); `check-budget` red (DEV-1, use `measure:routes`).

## At sprint close
Update **Now** and **Baseline** here (replace, don't append). Narrative and evidence → `SESSION_LOG.md`; results → `archive/QA-results-log.md`.
