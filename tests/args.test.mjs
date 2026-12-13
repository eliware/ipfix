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

test.each([
  ["ipfix.bash", (text, option) => text.includes(`--${option}`)],
  ["ipfix.fish", (text, option) => text.includes(`-l ${option}`)],
  ["ipfix.ps1", (text, option) => text.includes(`'--${option}'`)],
  ["_ipfix", (text, option) => text.includes(`'--${option}=`) || text.includes(`'--${option}[`)],
])("offers supported command and option completions in %s", (file, hasOption) => {
  const text = parser.completions[file];
  for (const command of parser.commands) expect(text).toContain(command);
  for (const option of new Set([...parser.booleanOptions, ...parser.valueOptions])) {
    expect(hasOption(text, option)).toBe(true);
  }
});

test.each(["ipfix.bash", "ipfix.fish", "ipfix.ps1", "_ipfix"])(
  "offers config and flow subcommands in %s",
  (file) => {
    const text = parser.completions[file];
    for (const value of ["show", "path", "unset", "get"]) expect(text).toContain(value);
  },
);
