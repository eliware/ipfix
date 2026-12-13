import { expect, test } from "@jest/globals";
import parser from "../src/args.mjs";

test("parses short flags and values", () => {
  expect(parser.parseArgs(["-j", "-q", ".totals", "-t", "{{name}}"])).toEqual({
    args: [],
    opts: { json: true, jq: ".totals", template: "{{name}}" },
  });
});

test("parses long flags and a positional command", () => {
  expect(parser.parseArgs(["flows", "--source", "192.0.2.1", "--json"])).toEqual({
    args: ["flows"],
    opts: { source: "192.0.2.1", json: true },
  });
});

test("handles inline values and missing optional values", () => {
  expect(parser.parseArgs(["--jq=.ready", "-q", "--json"])).toEqual({
    args: [],
    opts: { jq: true, json: true },
  });
  expect(parser.parseArgs(["--template={{name}}"])).toEqual({
    args: [],
    opts: { template: "{{name}}" },
  });
  expect(parser.parseArgs(["-z"])).toEqual({ args: [], opts: { z: true } });
});
