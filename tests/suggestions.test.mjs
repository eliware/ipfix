import { expect, test } from "@jest/globals";
import suggestCommand from "../src/suggestions.mjs";

test("suggests a nearby command and ignores distant names", () => {
  expect(suggestCommand("healt")).toBe("health");
  expect(suggestCommand("unrelated")).toBeNull();
  expect(suggestCommand("health")).toBeNull();
});
