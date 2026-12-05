export const LANG_COLORS: Record<string, string> = {
  "Jupyter Notebook": "#DA5B0B",
  Java: "#B07219",
  TypeScript: "#3178C6",
  Kotlin: "#A97BFF",
  HTML: "#E34F26",
  Python: "#3572A5",
  JavaScript: "#F7DF1E",
  Astro: "#FF5A03",
  CSS: "#563D7C",
  Makefile: "#427819",
  Go: "#00ADD8",
  Rust: "#DEA584",
  Swift: "#F05138",
  Ruby: "#CC342D",
  "C++": "#F34B7D",
  C: "#555555",
  "C#": "#178600",
  PHP: "#4F5D95",
  Scala: "#C22D40",
  Shell: "#89E051",
};

export function getLangColor(lang: string | null | undefined, fallback = "#6b7280"): string {
  if (!lang) return fallback;
  return LANG_COLORS[lang] ?? fallback;
}
