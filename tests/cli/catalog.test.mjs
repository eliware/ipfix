import { expect, test } from "@jest/globals";
import catalog from "../../src/cli/catalog.mjs";

test("lists public commands and argument options", () => {
  expect(catalog.commands).toContain("summary");
  expect(catalog.booleanOptions).toEqual(new Set(["help", "version", "json", "includeTest"]));
  expect(catalog.valueOptions).toContain("source");
  expect(catalog.filterOptions).toContain("format");
});
