import { expect, it } from "vitest";
import { customNameAvailable } from "@/lib/customize-items";
it("rejects duplicate features despite case and whitespace differences", () => {
  expect(customNameAvailable("  PRIVATE   well ", [{ name: "Private well" }])).toBe(false);
});
it("rejects blank names and permits a new named feature", () => {
  expect(customNameAvailable("   ", [])).toBe(false);
  expect(customNameAvailable("Greenhouse", [{ name: "Private well" }])).toBe(true);
});