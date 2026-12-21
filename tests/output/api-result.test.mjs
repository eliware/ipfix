import { expect, jest, test } from "@jest/globals";
import printResult from "../../src/output/api-result.mjs";

test("formats API results with optional metadata", () => {
  const printer = { log: jest.fn() };
  const result = { status: 200, durationMs: 3 };
  printResult({ ok: true }, result, { json: true }, printer);
  expect(JSON.parse(printer.log.mock.calls.at(-1)[0])).toEqual({
    ok: true,
    _meta: result,
  });
  for (const body of [null, [1], "ready"]) {
    printResult(body, result, { json: true }, printer);
    expect(JSON.parse(printer.log.mock.calls.at(-1)[0])).toEqual({ data: body, _meta: result });
  }
  printResult("ready", result, {}, printer);
  expect(printer.log).toHaveBeenLastCalledWith("ready");
});
