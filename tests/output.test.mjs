import { expect, jest, test } from "@jest/globals";
import output from "../src/output.mjs";

test("selects nested values and renders templates", () => {
  const value = { totals: { flows: 3 }, list: [{ id: 4 }] };
  expect(output.selectJson(value, ".totals.flows")).toBe(3);
  expect(output.selectJson(value, ".list[].id")).toEqual([4]);
  expect(output.selectJson({ list: [null] }, ".list[].id")).toEqual([]);
  expect(output.selectJson({}, ".missing[].id")).toEqual([]);
  expect(output.selectJson(value, "")).toBe(value);
  expect(output.renderTemplate(value, "{{totals.flows}}={{missing}} ")).toBe("3= ");
  expect(output.renderTemplate(value, "{{.totals.flows}}")).toBe("3");
});

test("formats JSON, flow summaries, flow lists, status, and fallback values", () => {
  expect(output.formatValue({ ok: true }, { json: true })).toContain('"ok": true');
  expect(output.formatValue("ready", {})).toBe("ready");
  expect(output.formatValue("ready", { json: true })).toBe('"ready"');
  expect(output.formatValue({ totals: {}, topTalkers: [] }, {})).toContain("Top talkers:");
  expect(output.formatValue({ totals: {}, topTalkers: [{}] }, {})).toContain("? → ?  0 bytes");
  expect(
    output.formatValue(
      {
        totals: { flows: 2, bytes: 3, packets: 4 },
        topTalkers: [{ source: "a", destination: "b", bytes: 3, packets: 4 }],
      },
      {},
    ),
  ).toContain("a → b");
  expect(output.formatValue({ flows: [{ id: 1 }] }, {})).toContain("ID       SOURCE");
  expect(output.formatValue({ flows: [{}] }, {})).toContain("? → ?");
  expect(
    output.formatValue(
      { flows: [{ source_vm: "a", destination_vm: "b", bytes: 8, protocol: "tcp" }] },
      {},
    ),
  ).toContain("a → b");
  expect(output.formatValue({ ready: true }, {})).toBe("Status: ready");
  expect(output.formatValue({ ready: false }, {})).toBe("Status: not ready");
  expect(output.formatValue({ status: "ok", integrity: "good", flows: 1 }, {})).toContain(
    "Database: good",
  );
  expect(output.formatValue({ name: "x" }, { template: "{{name}}" })).toBe("x");
  expect(output.formatValue({ name: "x" }, { jq: ".name" })).toBe("x");
  expect(output.formatValue(null, {})).toBe("null");
  expect(output.formatValue({ name: "x" }, {})).toContain('"name"');
});

test("prints through the supplied printer", () => {
  const printer = { log: jest.fn() };
  output.printValue({ ok: true }, { json: true }, printer);
  expect(printer.log).toHaveBeenCalledWith('{\n  "ok": true\n}');
});

test("formats config values without exposing URL credentials", () => {
  const displayed = output.formatValue(
    {
      url: "https://saved:secret@api.example",
      activeUrl: "https://user:sentinel@api.example",
      source: "environment",
    },
    { json: true },
  );
  expect(displayed).not.toContain("sentinel");
  expect(displayed).not.toContain("secret");
  expect(displayed).toContain("REDACTED");
  expect(output.formatValue({ url: "https://api.example" }, { json: true })).toContain(
    "https://api.example",
  );
});

test("uses the default printer", () => {
  const log = jest.spyOn(console, "log").mockImplementation(() => {});
  output.printValue("ready", {});
  expect(log).toHaveBeenCalledWith("ready");
  log.mockRestore();
});
