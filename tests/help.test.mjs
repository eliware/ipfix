import { expect, jest, test } from "@jest/globals";
import writeHelp from "../src/help.mjs";

test("writes the complete IPFIX command help", () => {
  const write = jest.fn();
  writeHelp(write);
  expect(write).toHaveBeenCalledTimes(1);
  expect(write.mock.calls[0][0]).toContain("Usage: ipfix <command> [options]");
  expect(write.mock.calls[0][0]).toContain("--template, -t <template>");
  expect(write.mock.calls[0][0]).toContain("events           Stream live events");
});

test("writes command-specific help", () => {
  const write = jest.fn();
  writeHelp(write, "flows");
  expect(write).toHaveBeenCalledWith(expect.stringContaining("Usage: ipfix flows [filters]"));
  expect(write.mock.calls[0][0]).toContain("--source <value>");
});

test.each([
  "init",
  "config",
  "health",
  "ready",
  "summary",
  "views",
  "flows",
  "quality",
  "alerts",
  "inventory",
  "enrich",
  "export",
  "metrics",
  "performance",
  "benchmarks",
  "events",
  "api",
])("shows focused help for %s", (command) => {
  const write = jest.fn();
  writeHelp(write, command);
  expect(write.mock.calls[0][0]).toContain(`Usage: ipfix ${command}`);
});

test("reports unknown command help clearly", () => {
  const write = jest.fn();
  writeHelp(write, "unknown");
  expect(write.mock.calls[0][0]).toContain("Unknown command: unknown");
});
