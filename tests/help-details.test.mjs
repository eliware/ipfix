import { expect, test } from "@jest/globals";
import getCommandHelp from "../src/help-details.mjs";

test("provides command help details", () => {
  expect(getCommandHelp("summary")).toContain("Usage: ipfix summary");
  expect(getCommandHelp("events")).toContain("--hours <number>");
  expect(getCommandHelp("flows")).toContain("--id <value>");
  expect(getCommandHelp("unknown")).toBeNull();
});
