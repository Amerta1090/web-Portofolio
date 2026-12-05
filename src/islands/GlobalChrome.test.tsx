import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import GlobalChrome from "./GlobalChrome";

vi.mock("./AssistantBot", () => ({
  default: () => (
    <button aria-label="Buka assistant detAIministic" type="button">
      FAB
    </button>
  ),
}));

vi.mock("./CommandPalette", () => ({
  default: () => <div data-testid="palette" />,
  PALETTE_OPEN_EVENT: "opencode:palette",
}));

describe("GlobalChrome (composite: AssistantBot + CommandPalette)", () => {
  it("renders assistant FAB and palette in one root", () => {
    render(<GlobalChrome />);
    expect(screen.getByLabelText("Buka assistant detAIministic")).toBeInTheDocument();
    expect(screen.getByTestId("palette")).toBeInTheDocument();
  });
});
