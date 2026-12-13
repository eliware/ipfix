import { expect, jest, test } from "@jest/globals";
import writeHelp from "../src/help.mjs";

test("writes the complete IPFIX command help", () => {
  const write = jest.fn();
  writeHelp(write);
  expect(write).toHaveBeenCalledTimes(1);
  expect(write.mock.calls[0][0]).toContain("Usage: ipfix <command> [flags]");
  expect(write.mock.calls[0][0]).toContain("--template, -t <t>");
  expect(write.mock.calls[0][0]).toContain("events           Stream live events");
});

test("writes command-specific help", () => {
  const write = jest.fn();
  writeHelp(write, "flows");
  expect(write).toHaveBeenCalledWith(
    expect.stringContaining("Usage: ipfix flows [arguments] [options]"),
  );
  expect(write.mock.calls[0][0]).toContain("--source <value>");
});
