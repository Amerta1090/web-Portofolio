import { describe, expect, it } from "vitest";
import { symmetricEig } from "./svd";

describe("svd symmetricEig", () => {
  it("diagonalizes symmetric matrices with equal diagonal entries", () => {
    const { eigenvalues } = symmetricEig([
      [1, 2],
      [2, 1],
    ]);
    // symmetricEig returns absolute eigenvalues sorted descending: |3| = 3, |-1| = 1
    expect(eigenvalues[0]).toBeCloseTo(3, 5);
    expect(eigenvalues[1]).toBeCloseTo(1, 5);
  });
});
