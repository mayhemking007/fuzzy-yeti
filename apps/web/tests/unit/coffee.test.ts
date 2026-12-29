import { expect, it } from "vitest";
import { coffeeProfile } from "../../src/coffee";
it("accepts only public HTTPS coffee profiles", () => {
  for (const value of [
    undefined,
    "",
    "  ",
    "bad",
    "http://buymeacoffee.com/name",
    "https://buymeacoffee.com.evil.test/x",
    "https://buymeacoffee.com@evil.test/x",
    "https://buymeacoffee.com/",
    "https://buymeacoffee.com/x?y",
    "https://buymeacoffee.com/x/y",
  ])
    expect(coffeeProfile(value)).toBeUndefined();
  for (const url of [
    "https://buymeacoffee.com/example",
    "https://www.buymeacoffee.com/example/",
  ])
    expect(coffeeProfile(" " + url + " ")).toBe(url);
});
