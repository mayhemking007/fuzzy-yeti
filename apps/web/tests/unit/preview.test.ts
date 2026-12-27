import { it, expect } from "vitest";
import {
  presets,
  categories,
  fit,
  viewport,
  presetDefaults,
} from "../../src/preview/presets";
import { previewFor } from "../../src/preview/session";
it("covers five families with separate defaults", () => {
  expect(
    categories.map((c) => presets.filter((p) => p.category === c).length),
  ).toEqual([3, 3, 2, 2, 2]);
  for (const model of presets) {
    const d = presetDefaults(model);
    expect(d.grayscale).toBe(["Kobo", "Kindle"].includes(model.category));
    expect(viewport(model, d.landscape)).toEqual({
      width: model.width,
      height: model.height,
    });
    expect(viewport(model, !d.landscape)).toEqual({
      width: model.height,
      height: model.width,
    });
  }
});
it("fits either dimension while preserving the reference size", () => {
  expect(fit(600, 800, 300, 800)).toBe(0.5);
  expect(fit(800, 600, 1200, 150)).toBe(0.25);
  for (const p of presets)
    for (const [w, h] of [
      [320, 380],
      [1440, 820],
    ]) {
      const scale = fit(p.width, p.height, w, h);
      expect(p.width * scale).toBeLessThanOrEqual(w + 0.001);
      expect(p.height * scale).toBeLessThanOrEqual(h + 0.001);
    }
});
it("retains preview state only for the same active file", () => {
  const file = new File(["test"], "title.epub");
  previewFor(file).mark = { block: 4, part: 0.5, end: 0 };
  expect(previewFor(file).mark?.block).toBe(4);
  expect(previewFor(new File(["test"], file.name)).mark).toBeUndefined();
});
