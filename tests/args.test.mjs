import { expect, test } from "@jest/globals";
import parser from "../src/args.mjs";

test("parses short flags and values before the command", () => {
  expect(parser.parseArgs(["-j", "summary", "-q", ".totals", "-t", "{{name}}"])).toEqual({
    args: ["summary"],
    opts: { json: true, jq: ".totals", template: "{{name}}" },
  });
});

test("parses filters and boolean flags after the command", () => {
  expect(parser.parseArgs(["flows", "--source", "192.0.2.1", "--json"])).toEqual({
    args: ["flows"],
    opts: { source: "192.0.2.1", json: true },
  });
});

test("accepts inline values and aliases", () => {
  expect(parser.parseArgs(["--jq=.ready", "--template={{name}}", "-v"])).toEqual({
    args: [],
    opts: { jq: ".ready", template: "{{name}}", version: true },
  });
});

test.each([
  [["-q", "--json"], "-q requires a value."],
  [["--json=1"], "--json does not take a value."],
  [["--source="], "--source requires a value."],
  [["--source"], "--source requires a value."],
  [["--json=true"], "--json does not take a value."],
  [["--unknown"], "Unknown option: --unknown"],
  [["-z"], "Unknown option: -z"],
  [["-zz"], "Unknown option: -zz"],
])("rejects invalid option syntax %j", (argv, error) => {
  expect(parser.parseArgs(argv).error).toBe(error);
});
