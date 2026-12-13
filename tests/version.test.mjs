import { expect, test } from "@jest/globals";
import version from "../src/version.mjs";

test("matches package metadata", () => {
  expect(version).toBe("19.0.0");
});
