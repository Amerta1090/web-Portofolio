import type { CSSProperties, PointerEvent } from "react";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useFilterStore } from "../lib/useFilterStore";

interface ProjectLink {
  label: string;
  url: string;
}

interface Project {
  title: string;
  period: string;
  description: string;
  links: ProjectLink[];
  skills: string[];
  media?: string[];
  association?: string;
  featured?: boolean;
  category?: string;
  /** Canonical page URL, resolved on the server (`workHref`, MOTION-18). */
  href: string;
}

interface Props {
  projects: Project[];
  baseUrl: string;
}

const CATEGORIES = [
  { value: "", label: "All" },
  { value: "ml", label: "ML" },
  { value: "iot", label: "IoT" },
  { value: "web", label: "Web" },
  { value: "cli", label: "CLI" },
  { value: "devops", label: "DevOps" },
];

const CATEGORY_SPOTLIGHT_RGB: Record<string, string> = {
  ml: "var(--color-data-ml-rgb)",
  web: "var(--color-data-web-rgb)",
  iot: "var(--color-data-iot-rgb)",
  cli: "var(--color-data-cli-rgb)",
  devops: "var(--color-data-devops-rgb)",
};

export default function ProjectFilter({ projects, baseUrl }: Props) {
  const activeCategory = useFilterStore((s) => s.activeCategory);
  const searchQuery = useFilterStore((s) => s.searchQuery);
  const setActiveCategory = useFilterStore((s) => s.setActiveCategory);
  const setSearchQuery = useFilterStore((s) => s.setSearchQuery);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setActiveCategory(params.get("category") || "");
    setSearchQuery(params.get("q") || "");
  }, [setActiveCategory, setSearchQuery]);

  const updateUrl = useCallback(
    (category: string, query: string) => {
      const params = new URLSearchParams();
      if (category) params.set("category", category);
      if (query) params.set("q", query);
      const newUrl = params.toString() ? `${baseUrl}?${params.toString()}` : baseUrl;
      window.history.replaceState(window.history.state, "", newUrl);
    },
    [baseUrl],
  );

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      const matchCategory = !activeCategory || p.category === activeCategory;
      const matchSearch =
        !searchQuery ||
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.skills.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchCategory && matchSearch;
    });
  }, [projects, activeCategory, searchQuery]);

  const handleCategoryChange = (cat: string) => {
    setActiveCategory(cat);
    updateUrl(cat, searchQuery);
    searchRef.current?.focus();
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    setSearchQuery(q);
    updateUrl(activeCategory, q);
  };

  const handleCardPointerMove = useCallback((e: PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== "mouse") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--spotlight-x", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--spotlight-y", `${e.clientY - rect.top}px`);
  }, []);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-6">
        {CATEGORIES.map((cat) => (
          <button
            type="button"
            key={cat.value}
            onClick={() => handleCategoryChange(cat.value)}
            className={`px-4 py-2 text-sm rounded-lg font-medium transition-all duration-200 ${
              activeCategory === cat.value
                ? "bg-brand text-bg-primary"
                : "bg-bg-tertiary text-text-secondary hover:text-text-primary hover:bg-bg-tertiary/80"
            }`}
          >
            {cat.label}
          </button>
        ))}
        <div className="ml-auto w-full sm:w-auto mt-2 sm:mt-0">
          <input
            ref={searchRef}
            type="text"
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder="Search projects..."
            className="w-full sm:w-56 px-4 py-2 bg-bg-secondary border border-border rounded-lg text-text-primary placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all duration-200 text-sm"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-text-secondary text-lg mb-2">No projects found</p>
          <p className="text-text-secondary text-sm">Try adjusting your filters or search query.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((project) => {
            const spotlightRgb = project.category
              ? CATEGORY_SPOTLIGHT_RGB[project.category]
              : undefined;
            return (
              <a
                key={project.title}
                href={project.href}
                onPointerMove={handleCardPointerMove}
                style={
                  spotlightRgb ? ({ "--spotlight-rgb": spotlightRgb } as CSSProperties) : undefined
                }
                className="spotlight-card block no-underline hover:no-underline bg-bg-secondary border border-border rounded-xl hover:-translate-y-0.5 transition-all duration-200 p-6 group"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="text-lg font-semibold text-text-primary line-clamp-2 group-hover:underline decoration-1 underline-offset-4">
                    {project.title}
                  </h3>
                  {project.category && (
                    <span className="inline-flex items-center px-2 py-0.5 text-xs bg-brand/10 text-brand rounded-full shrink-0">
                      {project.category.toUpperCase()}
                    </span>
                  )}
                </div>
                <p className="text-text-secondary text-base line-clamp-3 mb-3">
                  {project.description}
                </p>
                {project.period && (
                  <p className="text-xs text-text-secondary mb-3">{project.period}</p>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {project.skills.slice(0, 3).map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center px-2.5 py-0.5 text-xs bg-bg-tertiary text-text-secondary rounded-full"
                    >
                      {skill}
                    </span>
                  ))}
                  {project.skills.length > 3 && (
                    <span className="inline-flex items-center px-2.5 py-0.5 text-xs bg-bg-tertiary text-text-secondary rounded-full">
                      +{project.skills.length - 3}
                    </span>
                  )}
                </div>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
