import { describe, expect, it } from "vitest";
import { computeCovariance, generateClusters } from "./pca-tsne";

describe("pca-tsne math", () => {
  it("generates deterministic clusters for the same seed", () => {
    const cfg = { count: 2, dims: 3, pointsPerCluster: 5 };
    expect(generateClusters(cfg, 99)).toEqual(generateClusters(cfg, 99));
  });

  it("guards computeCovariance against n <= 1 without NaN", () => {
    expect(computeCovariance([])).toEqual([]);
    expect(computeCovariance([[1, 2]])).toEqual([
      [0, 0],
      [0, 0],
    ]);
  });
});
