import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { inspectGitHubCache } from "./github-cache-expectations.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(__dirname, "../data");
const githubCacheDir = resolve(__dirname, "../.cache/github");

const schemas = {
  "profile.json": {
    required: ["name", "headline", "tagline", "location", "contact", "summary", "metrics"],
    types: {
      name: "string",
      headline: "string",
      tagline: "string",
      location: "string",
      contact: "object",
      summary: "string",
      metrics: "object",
    },
  },
  "experience.json": {
    requiredItems: ["id", "company", "role", "start_date", "highlights"],
  },
  "projects.json": {
    requiredNested: ["title", "description"],
    requiredPeriod: true,
  },
  "skills.json": {
    requiredNested: ["categories"],
  },
  "certifications.json": {
    requiredItems: ["title", "issuer"],
  },
  "faq.json": {
    requiredItems: ["id", "category", "keywords", "question", "answer"],
  },
};

let errors = 0;

for (const [file, schema] of Object.entries(schemas)) {
  const path = resolve(dataDir, file);
  if (!existsSync(path)) {
    console.error(`ERROR: ${file} not found`);
    errors++;
    continue;
  }

  const raw = readFileSync(path, "utf-8");
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    console.error(`ERROR: ${file} is not valid JSON`);
    errors++;
    continue;
  }

  if (schema.required) {
    for (const field of schema.required) {
      if (!(field in data)) {
        console.error(`ERROR: ${file} missing required field "${field}"`);
        errors++;
      }
    }
  }

  // Task 0.2.2: Assert profile.json must NOT have deprecated metrics fields
  // Task 0.6.5 added `years_experience`, which sat here for a while with no
  // assert: it had exactly the same justification for existing as the other two
  // ("no assert, and its one consumer had already moved to SiteFacts") — so once
  // that consumer moved, it was a hand-written number with zero readers. A gate
  // that rejects two of three stale-count fields states the rule only half way.
  if (file === "profile.json" && data.metrics) {
    const DEPRECATED_METRICS = ["projects_shipped", "certifications", "years_experience"];
    for (const key of DEPRECATED_METRICS) {
      if (key in data.metrics) {
        console.error(`ERROR: ${file} metrics.${key} is deprecated (use SiteFacts)`);
        errors++;
      }
    }
  }

  if (schema.requiredItems && Array.isArray(data)) {
    for (let i = 0; i < data.length; i++) {
      for (const field of schema.requiredItems) {
        if (!(field in data[i])) {
          console.error(`ERROR: ${file}[${i}] missing required field "${field}"`);
          errors++;
        }
      }
    }
  }

  if (schema.requiredNested) {
    const items = data.projects || data.categories || [];
    if (!Array.isArray(items)) continue;
  }

  if (schema.requiredPeriod) {
    const items = data.projects || [];
    const token = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}$/;
    const dash = /(?:–|—|-)/;
    for (let i = 0; i < items.length; i++) {
      const period = items[i].period;
      if (typeof period !== "string") {
        console.error(`ERROR: projects.json[${i}] period must be a string`);
        errors++;
        continue;
      }
      const parts = period.split(dash).map((s) => s.trim());
      if (parts.length !== 2) {
        console.error(`ERROR: projects.json[${i}] period "${period}" is not "Mon YYYY – Mon YYYY"`);
        errors++;
        continue;
      }
      const [start, end] = parts;
      const endOk = end === "Present" || end === "Now" || token.test(end);
      if (!token.test(start) || !endOk) {
        console.error(`ERROR: projects.json[${i}] period "${period}" has invalid month/year token`);
        errors++;
      }
    }
  }

  // MOTION-18: a project that names a case study is published at
  // `/work/<case_study>`, so the entry must exist and be claimed only once —
  // otherwise two projects would compete for one URL, or the link would 404.
  if (schema.requiredPeriod) {
    const items = data.projects || [];
    const claimed = new Map();
    for (let i = 0; i < items.length; i++) {
      const id = items[i].case_study;
      if (id === undefined) continue;
      if (typeof id !== "string" || !/^[a-z0-9-]+$/.test(id)) {
        console.error(`ERROR: projects.json[${i}] case_study must be a lowercase slug`);
        errors++;
        continue;
      }
      if (!existsSync(resolve(dataDir, "..", "src/content/case-studies", `${id}.mdx`))) {
        console.error(
          `ERROR: projects.json[${i}] case_study "${id}" has no src/content/case-studies/${id}.mdx`,
        );
        errors++;
      }
      if (claimed.has(id)) {
        console.error(
          `ERROR: projects.json[${i}] case_study "${id}" is already claimed by projects.json[${claimed.get(id)}]`,
        );
        errors++;
      }
      claimed.set(id, i);
    }

    // MOTION-19: the home's flagship proof. Ranks are integers 1..n with no gap
    // or repeat, and only a featured project can lead the home.
    const ranks = [];
    for (let i = 0; i < items.length; i++) {
      const rank = items[i].flagship;
      if (rank === undefined) continue;
      if (!Number.isInteger(rank) || rank < 1) {
        console.error(`ERROR: projects.json[${i}] flagship must be a positive integer`);
        errors++;
        continue;
      }
      if (items[i].featured !== true) {
        console.error(`ERROR: projects.json[${i}] flagship ${rank} is not a featured project`);
        errors++;
      }
      ranks.push(rank);

      // MOTION-26: the flagship stage prints `flagship_figure`, so every number
      // in it must already be stated by the project's own description.
      const figure = items[i].flagship_figure;
      if (!figure || typeof figure.value !== "string" || typeof figure.caption !== "string") {
        console.error(
          `ERROR: projects.json[${i}] flagship ${rank} needs flagship_figure { value, caption }`,
        );
        errors++;
      } else {
        const stated = new Set(String(items[i].description).match(/\d+(?:\.\d+)?/g) ?? []);
        const claimed = `${figure.value} ${figure.caption}`.match(/\d+(?:\.\d+)?/g) ?? [];
        for (const n of claimed) {
          if (!stated.has(n)) {
            console.error(
              `ERROR: projects.json[${i}] flagship_figure claims ${n}, which its description never states`,
            );
            errors++;
          }
        }
      }
      if (typeof items[i].discipline !== "string" || items[i].discipline.length === 0) {
        console.error(`ERROR: projects.json[${i}] flagship ${rank} needs a discipline label`);
        errors++;
      }
    }
    const sorted = [...ranks].sort((a, b) => a - b);
    if (sorted.some((rank, index) => rank !== index + 1)) {
      console.error(
        `ERROR: projects.json flagship ranks ${sorted.join(",")} must run 1..${sorted.length} with no gap or repeat`,
      );
      errors++;
    }

    // MOTION-27: the home's three exhibits are operable instruments, so the
    // mapping from project to instrument is data, not a slug list in a
    // component. Each allowed instrument must be claimed exactly once and only
    // by a flagship — otherwise the stage would render a still with no
    // explanation, or two exhibits would draw the same instrument.
    const EXHIBITS = ["tafsir", "red-devil", "ijo"];
    const claims = new Map();
    for (let i = 0; i < items.length; i++) {
      const exhibit = items[i].exhibit;
      if (exhibit === undefined) continue;
      if (!EXHIBITS.includes(exhibit)) {
        console.error(
          `ERROR: projects.json[${i}] exhibit "${exhibit}" is not one of ${EXHIBITS.join(", ")}`,
        );
        errors++;
        continue;
      }
      if (items[i].flagship === undefined) {
        console.error(
          `ERROR: projects.json[${i}] exhibit "${exhibit}" is on a non-flagship project`,
        );
        errors++;
      }
      if (claims.has(exhibit)) {
        console.error(
          `ERROR: projects.json exhibit "${exhibit}" is claimed by [${claims.get(exhibit)}] and [${i}]`,
        );
        errors++;
      }
      claims.set(exhibit, i);
    }
    for (const exhibit of EXHIBITS) {
      if (!claims.has(exhibit)) {
        console.error(`ERROR: projects.json claims no project for the "${exhibit}" exhibit`);
        errors++;
      }
    }

    // MOTION-11: a project image is evidence, not decoration.
    //
    // The generic placeholder made an evidence slot look filled when nothing
    // was captured, so its path is retired: any reappearance means a project
    // lost its evidence in a merge. And every remaining path must resolve to
    // something that is actually published — a file in `public/`, or a
    // build-time endpoint under `src/pages/` that emits the file into `dist/`.
    // Without the second half, a renamed source would ship a 404 thumbnail
    // that no test renders and no build step notices.
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const refs = [];
      if (typeof item.image === "string") refs.push(item.image);
      for (const variant of item.image_variants ?? []) {
        if (typeof variant?.src === "string") refs.push(variant.src);
      }
      for (const image of item.images ?? []) {
        if (typeof image === "string") refs.push(image);
      }

      for (const ref of refs) {
        if (ref.includes("/placeholder/")) {
          console.error(
            `ERROR: projects.json[${i}] references placeholder asset "${ref}" — a project without evidence must have no image`,
          );
          errors++;
          continue;
        }
        if (!ref.startsWith("/images/")) continue;
        const relative = ref.slice(1);
        const inPublic = existsSync(resolve(dataDir, "..", "public", relative));
        const endpoint = resolve(dataDir, "..", "src/pages", `${relative}.ts`);
        if (!inPublic && !existsSync(endpoint)) {
          console.error(
            `ERROR: projects.json[${i}] image "${ref}" is neither in public/ nor produced by src/pages/${relative}.ts`,
          );
          errors++;
        }
      }
    }
  }
}

/**
 * MOTION-27 — the exhibits' data is generated, not typed.
 *
 * `scripts/build-exhibits.py` reads the owner's artefacts and writes
 * `data/exhibits/*.json`; every file records the path and SHA-256 of each source
 * it read. The gate cannot re-hash files that live outside the repository, so it
 * checks the claim's shape (a non-empty `sources` list with hashes) and the
 * invariants the drawing code depends on: six coefficients, two markets with a
 * 90-row forecast, and four questions with three hits. A hand-edited file that
 * drops the provenance block fails here rather than shipping quietly.
 */
const exhibitsDir = resolve(dataDir, "exhibits");
const EXHIBIT_FILES = {
  "red-devil.json": (data) => {
    const model = data.model ?? {};
    const coefficients = model.coefficients ?? {};
    return Object.keys(coefficients).length === 6 && model.observations > 0;
  },
  "ijo.json": (data) => {
    const markets = data.markets ?? {};
    return (
      ["ihsg", "usdidr"].every((market) => {
        const entry = markets[market];
        return (
          Array.isArray(entry?.forecast) &&
          entry.forecast.length === data.periods &&
          Array.isArray(entry?.history) &&
          entry.history.length > 30
        );
      }) && data.periods === 90
    );
  },
  "tafsir.json": (data) =>
    data.passages === 1896 &&
    Array.isArray(data.questions) &&
    data.questions.length === 4 &&
    data.questions.every((question) => Array.isArray(question.hits) && question.hits.length === 3),
};

for (const [file, check] of Object.entries(EXHIBIT_FILES)) {
  const path = resolve(exhibitsDir, file);
  if (!existsSync(path)) {
    console.error(`ERROR: data/exhibits/${file} not found — run scripts/build-exhibits.py`);
    errors++;
    continue;
  }
  let data;
  try {
    data = JSON.parse(readFileSync(path, "utf-8"));
  } catch {
    console.error(`ERROR: data/exhibits/${file} is not valid JSON`);
    errors++;
    continue;
  }
  const sources = Array.isArray(data.sources) ? data.sources : [];
  const hashed = sources.filter(
    (source) => typeof source?.path === "string" && /^[0-9a-f]{64}$/.test(source?.sha256 ?? ""),
  );
  if (hashed.length === 0 || hashed.length !== sources.length) {
    console.error(
      `ERROR: data/exhibits/${file} must record a path + sha256 for every source (generated, not hand-copied)`,
    );
    errors++;
  }
  if (!check(data)) {
    console.error(`ERROR: data/exhibits/${file} does not hold the shape the exhibit draws`);
    errors++;
  }
}

/**
 * M0.2.3 — `testimonials.json` must not be populated.
 *
 * The task tests were fabricated identities of real politicians (PRD §3.1 C1),
 * so the JSON-LD on every page published them as `Review`s. Until Task 0.3
 * deletes the file, the gate keeps the data honest: absent or empty passes, and
 * any entry fails the build. Note this check lives *outside* the loop above on
 * purpose — `testimonials.json` is not in `schemas`, so an in-loop branch would
 * never run and would look like it was guarding something.
 */
const testimonialsPath = resolve(dataDir, "testimonials.json");
if (existsSync(testimonialsPath)) {
  const testimonials = JSON.parse(readFileSync(testimonialsPath, "utf-8"));
  if (!Array.isArray(testimonials)) {
    console.error("ERROR: testimonials.json must be an array if present");
    errors++;
  } else if (testimonials.length > 0) {
    console.error(
      `ERROR: testimonials.json holds ${testimonials.length} fabricated entr(y|ies) — it must be empty or absent`,
    );
    errors++;
  }
}

/**
 * M0.2.4 — `ml-metrics.ts` must not generate numbers with `Math.random()`.
 *
 * The project pages rendered loss curves, confusion matrices and accuracy
 * figures produced by random weights (PRD §3.1 C2). Determinism is a standing
 * rule, and this is the file where it was broken, so the gate lives with the
 * validator rather than in a test — a random number in a shipped page is a
 * build failure, not a failing assertion someone might skip.
 *
 * Absent file passes: Task 0.4 removes it, and `getMLMetrics` was already the
 * only reason it existed.
 */
const mlMetricsPath = resolve(__dirname, "../src/lib/ml-metrics.ts");
if (existsSync(mlMetricsPath)) {
  const source = readFileSync(mlMetricsPath, "utf-8");
  if (source.includes("Math.random")) {
    console.error("ERROR: src/lib/ml-metrics.ts must not contain Math.random");
    errors++;
  }
}

/**
 * M0.2.5 — counts written in prose must equal the real dataset.
 *
 * `profile.json` used to assert 18 projects and 54 certifications while the
 * datasets held 22 and 62. Those two fields are now rejected outright above, so
 * the remaining drift vector is a count typed into a sentence:
 * `faq.json` claimed "Total 18 project ter.Shipping" (and the since-deleted
 * `capability-grammars.json` claimed "22 public projects"). Nothing re-derives those numbers, so nothing
 * warned when they stopped matching.
 *
 * The fix is to count the datasets and check every `<n> project(s)` /
 * `<n> certification(s)` phrase found in `data/*.json` against it. Reading the
 * claim out of the prose is what makes this a gate rather than a lint: delete a
 * project from `projects.json` and the build fails on the sentence that still
 * says 22.
 */
const realCounts = {
  projects: JSON.parse(readFileSync(resolve(dataDir, "projects.json"), "utf-8")).projects.length,
  certifications: JSON.parse(readFileSync(resolve(dataDir, "certifications.json"), "utf-8")).length,
};

/**
 * Both languages on purpose. The prose in these files is mixed, and the first
 * version of this gate only matched English — so it flagged `18 project` in
 * `faq.json` while missing `54 sertifikasi` two entries above it, which was the
 * same stale figure in the same file. A gate that only reads half the language
 * is worse than none, because it looks like coverage.
 */
const COUNT_CLAIMS = [
  { pattern: /\b(\d+)\s+(?:public\s+)?projects?\b/gi, key: "projects" },
  { pattern: /\b(\d+)\s+proyek\b/gi, key: "projects" },
  { pattern: /\b(\d+)\s+certifications?\b/gi, key: "certifications" },
  { pattern: /\b(\d+)\s+sertifikasi\b/gi, key: "certifications" },
];

for (const file of readdirSync(dataDir).filter((f) => f.endsWith(".json"))) {
  const source = readFileSync(resolve(dataDir, file), "utf-8");
  for (const { pattern, key } of COUNT_CLAIMS) {
    const actual = realCounts[key];
    const singular = key === "certifications" ? "certification" : "project";
    // Reported once per pattern per file with every offending number listed: the
    // same stale figure is usually typed into several answers, and three copies
    // of one problem should not read as three problems.
    const stale = [...source.matchAll(pattern)]
      .map((m) => Number(m[1]))
      .filter((claimed) => claimed !== actual);
    if (stale.length > 0) {
      console.error(
        `ERROR: ${file} claims ${stale.length} stale ${singular} count(s) ${stale.join(", ")} — the dataset holds ${actual}`,
      );
      errors++;
    }
  }
}

/**
 * M0.8.2 — a GitHub cache that exists but holds nothing is a claim the build
 * cannot back up, and it used to pass: `fetch-data.mjs` wrote `[]` for a
 * non-array payload and printed `✓`, so a broken pipeline produced a site that
 * rendered zero repositories and looked otherwise healthy.
 *
 * The gate is conditional on the cache existing. `.cache/` is gitignored, so
 * `build:fast`, CI and a fresh clone have no cache — failing there would make
 * `build:fast` unusable (M0.8.3). Missing is tolerated; present-but-empty is
 * not. `SiteFacts` already refuses to turn degenerate GitHub data into a number,
 * but `GitHubUniverse.astro` reads `getCachedGitHubData()` directly and is not
 * covered by that.
 */
const githubCache = inspectGitHubCache(githubCacheDir);
if (githubCache.status === "absent") {
  console.log("GitHub cache: absent — skipping (build:fast / fresh clone)");
} else if (githubCache.status === "degenerate") {
  for (const violation of githubCache.violations) {
    console.error(`ERROR: ${violation}`);
    errors++;
  }
} else {
  console.log("GitHub cache: non-degenerate");
}

if (errors > 0) {
  console.error(`\nFAILED: ${errors} validation error(s) found`);
  process.exit(1);
} else {
  console.log("OK: All data files validated");
}

if (errors > 0) {
  console.error(`\nFAILED: ${errors} validation error(s) found`);
  process.exit(1);
} else {
  console.log("OK: All data files validated");
}
