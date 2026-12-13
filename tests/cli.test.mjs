import { afterEach, beforeEach, expect, jest, test } from "@jest/globals";
import run from "../src/cli.mjs";
import config from "../src/config.mjs";

beforeEach(() => jest.spyOn(console, "log").mockImplementation(() => {}));
afterEach(() => jest.restoreAllMocks());

function printer() {
  return { log: jest.fn(), error: jest.fn() };
}

function invoke(options) {
  const runtimeLogger = { debug: jest.fn(), warn: jest.fn(), error: jest.fn() };
  return run({ ...options, logger: { child: () => runtimeLogger, error: jest.fn() } });
}

test("prints help and the package version without starting runtime handlers", async () => {
  const output = printer();
  await invoke({ argv: ["--help"], printer: output });
  expect(output.log.mock.calls[0][0]).toContain("Usage: ipfix");
  await invoke({ argv: ["--version"], printer: output });
  expect(output.log).toHaveBeenLastCalledWith("19.0.0");
  await invoke({ argv: ["summary", "--version"], printer: output });
  await invoke({ argv: ["summary", "--help"], printer: output });
  const log = console.log;
  const originalArgv = process.argv;
  process.argv = [process.execPath, "ipfix"];
  await run();
  process.argv = originalArgv;
  expect(log.mock.calls[0][0]).toContain("Usage: ipfix");
  const originalExitCode = process.exitCode;
  await invoke({ argv: ["--bad"], printer: output });
  expect(process.exitCode).toBe(2);
  process.exitCode = originalExitCode;
});

test("runs a read-only API command and prints JSON metadata", async () => {
  const output = printer();
  const fetchImpl = jest.fn(async () => ({
    ok: true,
    status: 200,
    text: async () => '{"ready":true}',
  }));
  await invoke({
    argv: ["ready", "--json"],
    env: { IPFIX_URL: "https://api.example" },
    fetchImpl,
    printer: output,
  });
  expect(fetchImpl.mock.calls[0][0]).toBe("https://api.example/api/ready");
  expect(output.log.mock.calls[0][0]).toContain('"status": 200');
});

test("reports unknown commands and missing API configuration", async () => {
  const output = printer();
  const exit = jest.fn();
  const fsImpl = {
    readFileSync: () => {
      throw Object.assign(new Error("missing"), { code: "ENOENT" });
    },
  };
  await invoke({ argv: ["summery"], env: {}, printer: output, exit });
  expect(exit).toHaveBeenCalledWith(2);
  expect(output.error.mock.calls[0][0]).toContain('Did you mean "summary"');
  await invoke({ argv: ["ready"], env: {}, homeDir: "fake-home", fsImpl, printer: output, exit });
  expect(output.error.mock.calls[1][0]).toContain("No API URL configured");
});

test("writes local config path and reports command usage errors", async () => {
  const output = printer();
  await invoke({ argv: ["config", "path"], homeDir: "test-home", printer: output });
  expect(output.log.mock.calls[0][0]).toContain(".ipfix");
  const exit = jest.fn();
  await invoke({ argv: ["config", "unknown"], homeDir: "test-home", printer: output, exit });
  expect(exit).toHaveBeenCalledWith(2);
  await invoke({ argv: ["enrich"], env: {}, printer: output, exit });
  expect(exit).toHaveBeenCalledWith(2);
  expect(output.error.mock.calls.at(-1)[0]).toContain("--ip");
  await invoke({
    argv: ["config", "unset"],
    homeDir: "test-home",
    fsImpl: { unlinkSync: jest.fn() },
    printer: output,
    exit,
  });
  expect(output.log.mock.calls.at(-1)[0]).toBe("Configuration removed");
  await invoke({
    argv: ["config"],
    homeDir: "test-home",
    fsImpl: { readFileSync: () => "{}" },
    printer: output,
  });
});

test("checks and saves an API URL during initialization", async () => {
  const output = printer();
  const store = new Map();
  const fsImpl = {
    mkdirSync: jest.fn(),
    writeFileSync: (file, value) => store.set(file, value),
    readFileSync: (file) => store.get(file),
    unlinkSync: (file) => store.delete(file),
  };
  const fetchImpl = jest.fn(async () => ({
    ok: true,
    status: 200,
    text: async () => '{"ready":true}',
  }));
  await invoke({
    argv: ["init", "https://api.example/"],
    env: {},
    homeDir: "test-home",
    fsImpl,
    fetchImpl,
    printer: output,
  });
  expect(fetchImpl.mock.calls[0][0]).toBe("https://api.example/ready");
  expect([...store.values()][0]).toContain("https://api.example");
  expect(output.log.mock.calls[0][0]).toContain("ready");
});

test("rejects invalid initialization URLs and unavailable APIs", async () => {
  const output = printer();
  const exit = jest.fn();
  await invoke({ argv: ["init"], env: {}, printer: output, exit });
  expect(exit).toHaveBeenCalledWith(2);
  await invoke({ argv: ["init", "file:///tmp/api"], env: {}, printer: output, exit });
  expect(exit).toHaveBeenCalledWith(2);
  const fetchImpl = jest.fn(async () => ({
    ok: true,
    status: 200,
    text: async () => '{"ready":false}',
  }));
  await invoke({
    argv: ["init", "https://api.example"],
    env: {},
    fetchImpl,
    printer: output,
    exit,
  });
  expect(exit).toHaveBeenLastCalledWith(1);
  fetchImpl.mockResolvedValue({ ok: true, status: 200, text: async () => '{"status":"ok"}' });
  const savedFs = { mkdirSync: jest.fn(), writeFileSync: jest.fn() };
  await invoke({
    argv: ["init", "https://api.example"],
    env: {},
    homeDir: "test-home",
    fsImpl: savedFs,
    fetchImpl,
    printer: output,
  });
  expect(savedFs.writeFileSync).toHaveBeenCalledTimes(1);
});

test("prints config values and removes local configuration", async () => {
  const output = printer();
  const file = config.configPath("test-home");
  const store = new Map([[file, '{"url":"https://saved.example"}']]);
  const fsImpl = {
    readFileSync: (key) => store.get(key),
    unlinkSync: (key) => store.delete(key),
  };
  await invoke({
    argv: ["config", "show", "--json"],
    env: {},
    homeDir: "test-home",
    fsImpl,
    printer: output,
  });
  expect(output.log.mock.calls[0][0]).toContain("https://saved.example");
  await invoke({
    argv: ["config", "unset", "--json"],
    env: {},
    homeDir: "test-home",
    fsImpl,
    printer: output,
  });
  expect(output.log.mock.calls[1][0]).toBe('{"unset":true}');
});

test("runs each API resource with its configured route", async () => {
  const output = printer();
  const fetchImpl = jest.fn(async () => ({ ok: true, status: 200, text: async () => '"ok"' }));
  const resources = [
    "health",
    "ready",
    "summary",
    "views",
    "flows",
    "quality",
    "alerts",
    "inventory",
    "export",
    "metrics",
    "performance",
    "benchmarks",
  ];
  for (const command of resources)
    await invoke({
      argv: [command],
      env: { IPFIX_URL: "https://api.example" },
      fetchImpl,
      printer: output,
    });
  expect(fetchImpl).toHaveBeenCalledTimes(resources.length);
  expect(fetchImpl.mock.calls.map(([url]) => url)).toContain("https://api.example/metrics");
  await invoke({
    argv: ["health", "--json"],
    env: { IPFIX_URL: "https://api.example" },
    fetchImpl,
    printer: output,
  });
  expect(output.log.mock.calls.at(-1)[0]).toContain('"data": "ok"');
});

test("handles API passthrough and IP enrichment", async () => {
  const output = printer();
  const fetchImpl = jest.fn(async () => ({
    ok: true,
    status: 200,
    text: async () => '{"ok":true}',
  }));
  const env = { IPFIX_URL: "https://api.example" };
  const exit = jest.fn();
  await invoke({ argv: ["api", "/api/summary"], env, fetchImpl, printer: output });
  await invoke({ argv: ["enrich", "--ip", "2001:db8::1"], env, fetchImpl, printer: output });
  expect(fetchImpl.mock.calls[0][0]).toBe("https://api.example/api/summary");
  expect(fetchImpl.mock.calls[1][0]).toContain("ip=2001%3Adb8%3A%3A1");
  await invoke({ argv: ["api"], env, fetchImpl, printer: output, exit });
  expect(exit).toHaveBeenCalledWith(2);
  await invoke({ argv: ["api", "--json"], env, fetchImpl, printer: output, exit });
  expect(output.error.mock.calls.at(-1)[0]).toContain('"error"');
  await invoke({ argv: ["not-a-command"], env, fetchImpl, printer: output, exit });
  expect(output.error.mock.calls.at(-1)[0]).toContain("Unknown command");
  await invoke({
    argv: ["health"],
    env,
    fetchImpl: async () => {
      throw "offline";
    },
    printer: output,
    exit,
  });
  expect(exit).toHaveBeenLastCalledWith(1);
});

test("streams events through the CLI entry point", async () => {
  const encoder = new TextEncoder();
  const chunks = [
    { done: false, value: encoder.encode('data: {"totals":{"flows":1,"bytes":2}}\n\n') },
    { done: true },
  ];
  const output = printer();
  const fetchImpl = jest.fn(async () => ({
    ok: true,
    body: { getReader: () => ({ read: async () => chunks.shift() }) },
  }));
  await invoke({
    argv: ["events", "--json"],
    env: { IPFIX_URL: "https://api.example" },
    fetchImpl,
    printer: output,
  });
  expect(output.log).toHaveBeenCalledWith('{"totals":{"flows":1,"bytes":2}}');
});
