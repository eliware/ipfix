import { expect, test } from "@jest/globals";
import defaults from "../../src/cli/defaults.mjs";

test("provides the current home directory and filesystem", () => {
  expect(typeof defaults.homeDir()).toBe("string");
  expect(typeof defaults.fsImpl.readFileSync).toBe("function");
});
