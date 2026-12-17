import { expect, test } from "@jest/globals";
import version from "../src/version.mjs";
import packageJson from "../package.json" with { type: "json" };

test("matches package metadata", () => {
  expect(version).toBe(packageJson.version);
});
