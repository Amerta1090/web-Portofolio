import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import CommandPalette from "./CommandPalette";

async function openWithKey() {
  fireEvent.keyDown(window, { key: "k", ctrlKey: true });
  await screen.findByRole("dialog", { name: "Command palette" });
}

function getOptions() {
  const list = screen.getByRole("list", { name: "Hasil pencarian" });
  return within(list).getAllByRole("button");
}

describe("CommandPalette", () => {
  beforeAll(async () => {
    await import("./CommandPaletteDialog");
  });

  let scrollSpy: ReturnType<typeof vi.fn>;
  let assignSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    cleanup();
    scrollSpy = vi.fn();
    assignSpy = vi.fn();
    Element.prototype.scrollIntoView =
      scrollSpy as unknown as typeof Element.prototype.scrollIntoView;
    Object.defineProperty(window, "location", {
      configurable: true,
      writable: true,
      value: {
        assign: assignSpy,
        href: "",
        replace: vi.fn(),
        reload: vi.fn(),
        toString: () => "http://localhost",
        pathname: "/",
        search: "",
        hash: "",
        origin: "http://localhost",
      },
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("does not render the overlay by default", async () => {
    render(<CommandPalette />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens the overlay via Ctrl+K", async () => {
    render(<CommandPalette />);
    await openWithKey();
    expect(screen.getByRole("dialog", { name: "Command palette" })).toBeTruthy();
  });

  it("shows a hint when the query is empty", async () => {
    render(<CommandPalette />);
    await openWithKey();
    expect(
      screen.getByText(/Ketik untuk mencari skill, proyek, eksperimen lab, atau halaman/),
    ).toBeTruthy();
  });

  it("returns results when typing a query", async () => {
    render(<CommandPalette />);
    await openWithKey();
    const input = screen.getByRole("searchbox");
    fireEvent.change(input, { target: { value: "galaxy" } });
    expect(screen.getByRole("list", { name: "Hasil pencarian" })).toBeTruthy();
    expect(getOptions().length).toBeGreaterThan(0);
  });

  it("shows an empty state when nothing matches", async () => {
    render(<CommandPalette />);
    await openWithKey();
    const input = screen.getByRole("searchbox");
    fireEvent.change(input, { target: { value: "zzzzqqqqx" } });
    expect(screen.getByText("Tidak ada hasil yang cocok.")).toBeTruthy();
  });

  it("supports ArrowDown/ArrowUp selection", async () => {
    render(<CommandPalette />);
    await openWithKey();
    const input = screen.getByRole("searchbox");
    fireEvent.change(input, { target: { value: "machine" } });

    const options = getOptions();
    expect(options.length).toBeGreaterThan(1);

    expect(options[0].getAttribute("aria-current")).toBe("true");
    fireEvent.keyDown(window, { key: "ArrowDown" });
    expect(options[1].getAttribute("aria-current")).toBe("true");
    fireEvent.keyDown(window, { key: "ArrowUp" });
    expect(options[0].getAttribute("aria-current")).toBe("true");
  });

  it("activates a single lab result via Enter (navigates)", async () => {
    render(<CommandPalette />);
    await openWithKey();
    const input = screen.getByRole("searchbox");
    fireEvent.change(input, { target: { value: "galaxy" } });
    const option = getOptions()[0];
    expect(option).toBeTruthy();
    fireEvent.keyDown(window, { key: "Enter" });
    expect(assignSpy).toHaveBeenCalledWith("/lab#galaxy-formation");
  });

  it("navigates to the About page for skill items (MOTION-19)", async () => {
    render(<CommandPalette />);
    await openWithKey();
    const input = screen.getByRole("searchbox");
    fireEvent.change(input, { target: { value: "docker" } });
    const option = getOptions()[0];
    expect(option).toBeTruthy();
    fireEvent.keyDown(window, { key: "Enter" });
    // MOTION-19: skills live on `/about#skills`; the home no longer has the
    // section, so the palette must navigate there instead of scrolling.
    expect(assignSpy).toHaveBeenCalledWith("/about#skills");
    expect(scrollSpy).not.toHaveBeenCalled();
  });

  it("scrolls to a home anchor for page items", async () => {
    const anchor = document.createElement("div");
    anchor.id = "contact";
    document.body.appendChild(anchor);

    render(<CommandPalette />);
    await openWithKey();
    const input = screen.getByRole("searchbox");
    fireEvent.change(input, { target: { value: "contact" } });
    const option = getOptions()[0];
    expect(option).toBeTruthy();
    fireEvent.keyDown(window, { key: "Enter" });
    expect(scrollSpy).toHaveBeenCalled();
    // anchor scroll closes the palette
    expect(screen.queryByRole("dialog")).toBeNull();
    anchor.remove();
  });

  it("activates a result on click", async () => {
    render(<CommandPalette />);
    await openWithKey();
    const input = screen.getByRole("searchbox");
    fireEvent.change(input, { target: { value: "galaxy" } });
    const option = getOptions()[0];
    fireEvent.click(option);
    expect(assignSpy).toHaveBeenCalledWith("/lab#galaxy-formation");
  });

  it("clears the query with the clear button", async () => {
    render(<CommandPalette />);
    await openWithKey();
    const input = screen.getByRole("searchbox");
    fireEvent.change(input, { target: { value: "galaxy" } });
    fireEvent.click(screen.getByLabelText("Bersihkan pencarian"));
    expect(input.getAttribute("value")).toBe("");
  });

  it("closes the overlay on Escape and restores prior focus", async () => {
    const button = document.createElement("button");
    document.body.appendChild(button);
    button.focus();
    const focusSpy = vi.spyOn(button, "focus");

    render(<CommandPalette />);
    await openWithKey();
    expect(screen.getByRole("dialog")).toBeTruthy();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    // reduce scroll-into-view noise from earlier tests
    expect(focusSpy).toHaveBeenCalled();
  });

  it("categorizes results with type badges", async () => {
    render(<CommandPalette />);
    await openWithKey();
    const input = screen.getByRole("searchbox");
    fireEvent.change(input, { target: { value: "galaxy" } });
    const listbox = screen.getByRole("list", { name: "Hasil pencarian" });
    expect(within(listbox).getByText("Lab")).toBeTruthy();
  });

  it("traps Tab focus within the dialog", async () => {
    render(<CommandPalette />);
    await openWithKey();
    const input = screen.getByRole("searchbox");
    fireEvent.change(input, { target: { value: "galaxy" } });
    const clearBtn = screen.getByLabelText("Bersihkan pencarian");
    clearBtn.focus();
    expect(document.activeElement).toBe(clearBtn);
    // Tab from the last focusable wraps back to the first (input).
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(input);
  });

  it("filters results by category segment", async () => {
    render(<CommandPalette />);
    await openWithKey();
    const input = screen.getByRole("searchbox");
    // "python" spans skills, certifications, experience, and projects.
    fireEvent.change(input, { target: { value: "python" } });
    const allCount = getOptions().length;
    expect(allCount).toBeGreaterThan(1);

    fireEvent.click(screen.getByRole("button", { name: "Proyek" }));
    const filtered = getOptions();
    expect(filtered.length).toBeLessThan(allCount);
    expect(filtered.length).toBeGreaterThan(0);
  });
});
