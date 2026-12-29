import { afterEach, beforeEach, expect, jest, test } from "@jest/globals";
import run from "../src/cli.mjs";
beforeEach(() => jest.spyOn(console, "log").mockImplementation(() => {}));
afterEach(() => {
  jest.restoreAllMocks();
  process.exitCode = 0;
});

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
  expect(output.log).toHaveBeenLastCalledWith("27.0.0");
  await invoke({ argv: ["summary", "--version"], printer: output });
  await invoke({ argv: ["summary", "--help"], printer: output });
  await invoke({ argv: ["--json", "--help", "summary"], printer: output });
  await invoke({ argv: ["-v"], printer: output });
  await invoke({ argv: ["-h"], printer: output });
  await invoke({ argv: ["-z"], printer: output, exit: jest.fn() });
  await invoke({ argv: ["--json", "--help"], printer: output });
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

test("keeps JSON result data on stdout and errors on stderr", async () => {
  const output = printer();
  const log = { debug: jest.fn(), warn: jest.fn(), error: jest.fn() };
  const logger = { child: () => log, error: jest.fn() };
  const fetchImpl = jest.fn(async () => ({
    ok: false,
    status: 503,
    text: async () => '{"error":"unavailable"}',
  }));
  await run({
    argv: ["health", "--json"],
    env: { IPFIX_URL: "https://api.example" },
    fetchImpl,
    printer: output,
    logger,
    exit: jest.fn(),
  });
  expect(output.log).not.toHaveBeenCalled();
  expect(output.error.mock.calls[0][0]).toContain('"error"');
  expect(output.error.mock.calls[0][0]).toContain('"status":503');
  expect(logger.error).not.toHaveBeenCalled();
});

test("adds JSON metadata to API passthrough results", async () => {
  const output = printer();
  await invoke({
    argv: ["api", "/api/summary", "--json"],
    env: { IPFIX_URL: "https://api.example" },
    fetchImpl: async () => ({ ok: true, status: 200, text: async () => '{"totals":{}}' }),
    printer: output,
  });
  expect(output.log.mock.calls[0][0]).toContain('"_meta"');
});

test("rejects unknown options and unsupported formats before requests", async () => {
  const output = printer();
  const exit = jest.fn();
  const fetchImpl = jest.fn();
  await invoke({ argv: ["summary", "--limti", "10"], printer: output, fetchImpl, exit });
  expect(output.error.mock.calls[0][0]).toContain("Unknown option: --limti");
  await invoke({ argv: ["export", "--format", "yaml"], printer: output, fetchImpl, exit });
  expect(output.error.mock.calls[1][0]).toContain("Choose csv or json");
  expect(exit).toHaveBeenNthCalledWith(1, 2);
  expect(exit).toHaveBeenNthCalledWith(2, 2);
  expect(fetchImpl).not.toHaveBeenCalled();
});

test("returns the usage exit code for invalid event windows", async () => {
  const output = printer();
  const exit = jest.fn();
  await invoke({ argv: ["events", "--hours", "0"], printer: output, exit });
  expect(output.error).toHaveBeenCalledWith("Invalid --hours value: 0. Use a positive number.");
  expect(exit).toHaveBeenCalledWith(2);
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
  expect(exit).toHaveBeenLastCalledWith(2);
});

test("runs config path, show, and unset actions", async () => {
  const output = printer();
  await invoke({ argv: ["config", "path"], homeDir: "home", printer: output });
  await invoke({
    argv: ["config"],
    homeDir: "home",
    fsImpl: { readFileSync: () => "{}" },
    printer: output,
  });
  await invoke({
    argv: ["config", "unset"],
    homeDir: "home",
    fsImpl: { unlinkSync: jest.fn() },
    printer: output,
  });
  await invoke({
    argv: ["config", "unset", "--json"],
    homeDir: "home",
    fsImpl: { unlinkSync: jest.fn() },
    printer: output,
  });
  expect(output.log).toHaveBeenCalledTimes(4);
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
    text: async () => '{"status":"ready"}',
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
  expect(fetchImpl.mock.calls.map(([url]) => url)).toContain("https://api.example/ready");
  await invoke({
    argv: ["health", "--json"],
    env: { IPFIX_URL: "https://api.example" },
    fetchImpl,
    printer: output,
  });
  expect(output.log.mock.calls.at(-1)[0]).toContain('"data": "ok"');
});

test("reports HTTP errors from enrichment requests", async () => {
  const output = printer();
  await invoke({
    argv: ["enrich", "--ip", "192.0.2.1"],
    env: { IPFIX_URL: "https://api.example" },
    fetchImpl: async () => ({ ok: false, status: 503, text: async () => "offline" }),
    printer: output,
  });
  expect(output.error.mock.calls[0][0]).toContain("HTTP 503");
});

test("streams event lines through the CLI", async () => {
  const chunks = [
    { done: false, value: new TextEncoder().encode('data: {"x":1}\n\n') },
    { done: true },
  ];
  const output = printer();
  await invoke({
    argv: ["events", "--json"],
    env: { IPFIX_URL: "https://api.example" },
    fetchImpl: async () => ({
      ok: true,
      body: { getReader: () => ({ read: async () => chunks.shift() }) },
    }),
    printer: output,
  });
  expect(output.log.mock.calls[0][0]).toContain('"x":1');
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
  await invoke({
    argv: ["api", "/api/summary", "--json"],
    env,
    fetchImpl: async () => ({ ok: true, status: 200, text: async () => '{"totals":{}}' }),
    printer: output,
  });
  expect(output.log.mock.calls.at(-1)[0]).toContain('"_meta"');
  await invoke({ argv: ["enrich", "--ip", "::1", "--hours", "2"], env, fetchImpl });
  expect(fetchImpl.mock.calls[0][0]).toBe("https://api.example/api/summary");
  expect(fetchImpl.mock.calls[1][0]).toContain("hours=2&ip=%3A%3A1");
  await invoke({ argv: ["api"], env, fetchImpl, printer: output, exit });
  expect(exit).toHaveBeenCalledWith(2);
  await invoke({ argv: ["api", "/api/summary", "extra"], env, fetchImpl, printer: output, exit });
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
