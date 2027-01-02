# Motion Programme — Status

**Last updated:** 2027-01-02 · History: `archive/STATUS-history.md` (not read at resume).

## Now
- **Last DONE:** MOTION-16 (2026-12-10) — Rating gate (KKM 8.5) **PASS**: independent cold-start subagent scored all 20 criteria (`RESEARCH.md` §7.1 + §8.2) at **8.75 / 10** four-area (Visual 7 · Assets 9 · Motion 10 · Narrative 9; legacy 3-area **8.65 / 10**; up from 3.85 / 5.05 baseline). Evidence bundle in `.opencode/m16-bundle/` (64 screenshots @375/1440/2560, `measure:routes`, `measure:runtime`, 2× MotionScore S-tier 88/100, image/provenance/above-fold probes, `inspect.mjs`, `impeccable detect`).
- **Active / next:** **MOTION-23 `IN_PROGRESS`** — Perception validation (real people: ≥ 5 recruiters + ≥ 5 developers). **M23.1 done** (`docs/motion/MOTION-23-SCRIPT.md` + `RESEARCH.md` §8.1.1 results table); **awaiting M23.2** (owner recruits participants & collects responses). Spec: `SPRINT_PLAN.md` `## MOTION-23`.
- **Order after:** MOTION-10 (programme release) once MOTION-23 passes. Any miss loops as `MOTION-L*`.

## Baseline (measured at MOTION-16 close, post-audit `8ce67eb`)
| Gate | Value |
|---|---|
| Rating gate (`MOTION-16`) | **8.75 / 10 PASS** (V 7 · A 9 · M 10 · N 9; legacy 3-area 8.65 / 10; baseline 3.85 / 5.05) |
| Unit (`gate:full`) | **1,135 / 1,135** (post-audit baseline) |
| `check:types` | 50 errors / 62 warnings (`scripts/astro-baseline.json`, identical) |
| Build | 73 pages · links 1,789 / 0 broken |
| Payload `/` | **103.3 KB initial / 165.8 KB reachable / 30.4 KB HTML** · 7 islands (`3e/4d`) |
| Payload `/work/ai-quranic-tafsir` | **101.5 KB initial / 147.0 KB reachable / 18.6 KB HTML** · 3 islands (`2e/1d`) |
| Payload `/lab` | **132.4 KB initial / 259.1 KB reachable / 19.5 KB HTML** · 4 islands (`4e/0d`) |
| Payload `/data` | **107.1 KB initial / 491.0 KB reachable / 56.5 KB HTML** · 8 islands (`3e/5d`) |
| Payload `/design` | **101.5 KB initial / 143.2 KB reachable / 22.8 KB HTML** · 2 islands (`2e/0d`, 0 page islands) |
| Payload `/about` | **101.5 KB initial / 189.9 KB reachable / 25.8 KB HTML** · 3 islands (`2e/1d`) |
| Runtime `/` (MOTION-16) | `idleFpsAtTop` **0** · `rafCalls` **0 / 1** · scroll listeners **7 / 8** · `rectReads` **0 / 63** |
| Runtime `/work` & `/design` | `idleFpsAtTop` **0** · `rafCalls` **0 / 0** · scroll listeners **4/4** & **3/3** · `rectReads` **0 / 0** |
| Runtime `/work/ai-quranic-tafsir` | `idleFpsAtTop` **0** · `rafCalls` **0 / 0** · scroll listeners **3 / 4** · `rectReads` **0 / 0** |
| Runtime `/lab` · `/data` · `/about` | `idleFpsAtTop` **19** · **74** · **64** (non-gated per `QA_CHECKLIST.md` §0.2) |
| MotionScore `/` (MOTION-16) | **S-tier (88/100 ×2; range 87–88)** — Desktop S (GPU A 127 MB) · Mobile S (GPU B 275 MB) · **0 D/F** |
| Image transfer `/` | **491.4 KB @1440** (hero 437.0 KB ≤ 450 KB) · **117.5 KB @375** (hero 75.9 KB) |
| Detail pages above-fold | **22 / 22** at 1440×900 and **22 / 22** at 375×812 |

## Open blockers / risks
- **5 non-blocking sub-2 rubric notes (in-repo, optional polish):** V1 hard-coded hex in `Hero`/`Contact`/`RepoGlowCard`/`RepoPlanet`; V3 rendered AA warnings (`footer /40` 2.2:1, `kbd` 4.0:1, `/data /70` 4.3:1); V4 `/lab` `content-hidden-at-rest` & `/data` `★`; A4 3 `/images/blog/*.svg` rows missing from `ASSETS.md`; N3 `/` height 9,563 px (10.63 screens @1440×900).
- **CI-first verification:** local `gate:fast`; heavy suite (`gate:full`, `build`, `check:links`, `measure:routes`, 3-shard E2E) verified via GitHub Actions `.github/workflows/gate.yml`.

---
Update **Now** and **Baseline** here (replace, don't append). Narrative and evidence → `SESSION_LOG.md`; results → `archive/QA-results-log.md`.
