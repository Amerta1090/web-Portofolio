import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useFilterStore } from "../lib/useFilterStore";
import ProjectFilter from "./ProjectFilter";

const PROJECTS = [
  {
    title: "AI Tafsir Engine",
    period: "2026",
    description: "Semantic retrieval over Quranic exegesis.",
    links: [],
    skills: ["Python", "RAG", "PyTorch"],
    category: "ml",
    href: "/work/ai-tafsir",
  },
  {
    title: "Edge Telemetry Node",
    period: "2025",
    description: "Low-power MQTT sensor hub.",
    links: [],
    skills: ["C++", "MQTT"],
    category: "iot",
    href: "/work/edge-telemetry",
  },
];

describe("ProjectFilter spotlight cards", () => {
  beforeEach(() => {
    useFilterStore.setState({ activeCategory: "", searchQuery: "" });
    window.history.replaceState(null, "", "/work");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("maps category spotlight token and updates coordinates on mouse pointermove", () => {
    render(<ProjectFilter projects={PROJECTS} baseUrl="/work" />);
    const card = screen.getByRole("link", { name: /AI Tafsir Engine/i });

    expect(card.className).toContain("spotlight-card");
    expect(card.style.getPropertyValue("--spotlight-rgb")).toBe("var(--color-data-ml-rgb)");

    vi.spyOn(card, "getBoundingClientRect").mockReturnValue({
      left: 100,
      top: 50,
      width: 300,
      height: 200,
      right: 400,
      bottom: 250,
      x: 100,
      y: 50,
      toJSON: () => ({}),
    });

    fireEvent.pointerMove(card, { pointerType: "mouse", clientX: 180, clientY: 120 });

    expect(card.style.getPropertyValue("--spotlight-x")).toBe("80px");
    expect(card.style.getPropertyValue("--spotlight-y")).toBe("70px");
  });

  it("skips spotlight coordinate updates for touch pointers and reduced motion", () => {
    render(<ProjectFilter projects={PROJECTS} baseUrl="/work" />);
    const card = screen.getByRole("link", { name: /Edge Telemetry Node/i });

    fireEvent.pointerMove(card, { pointerType: "touch", clientX: 50, clientY: 50 });
    expect(card.style.getPropertyValue("--spotlight-x")).toBe("");

    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));

    fireEvent.pointerMove(card, { pointerType: "mouse", clientX: 80, clientY: 80 });
    expect(card.style.getPropertyValue("--spotlight-x")).toBe("");
  });

  it("filters projects by category", () => {
    render(<ProjectFilter projects={PROJECTS} baseUrl="/work" />);
    fireEvent.click(screen.getByRole("button", { name: "IoT" }));

    expect(screen.queryByRole("link", { name: /AI Tafsir Engine/i })).toBeNull();
    expect(screen.getByRole("link", { name: /Edge Telemetry Node/i })).toBeTruthy();
  });
});
