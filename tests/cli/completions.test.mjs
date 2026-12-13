import { expect, test } from "@jest/globals";
import catalog from "../../src/cli/catalog.mjs";
import completions from "../../src/cli/completions.mjs";

test.each([
  ["ipfix.bash", (text, option) => text.includes(`--${option}`)],
  ["ipfix.fish", (text, option) => text.includes(`-l ${option}`)],
  ["ipfix.ps1", (text, option) => text.includes(`'--${option}'`)],
  ["_ipfix", (text, option) => text.includes(`'--${option}=`) || text.includes(`'--${option}[`)],
])("offers supported commands and options in %s", (file, hasOption) => {
  const text = completions[file];
  for (const command of catalog.commands) expect(text).toContain(command);
  for (const option of new Set([...catalog.booleanOptions, ...catalog.valueOptions])) {
    expect(hasOption(text, option)).toBe(true);
  }
});

test.each(Object.keys(completions))("offers config and flow actions in %s", (file) => {
  for (const value of ["show", "path", "unset", "get"]) {
    expect(completions[file]).toContain(value);
  }
});
