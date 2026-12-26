import { expect, jest, test } from "@jest/globals";
import config from "../src/config.mjs";

function createFileSystem() {
  const files = new Map();
  return {
    mkdirSync: jest.fn(),
    readFileSync: (file) => {
      if (!files.has(file)) throw Object.assign(new Error("missing"), { code: "ENOENT" });
      return files.get(file);
    },
    writeFileSync: (file, value) => files.set(file, value),
    unlinkSync: (file) => {
      if (!files.delete(file)) throw Object.assign(new Error("missing"), { code: "ENOENT" });
    },
  };
}

test("normalizes supported URLs and rejects invalid schemes", () => {
  expect(config.normalizeUrl("https://collector.example/")).toBe("https://collector.example");
  expect(config.normalizeUrl("http://collector.example")).toBe("http://collector.example");
  expect(() => config.normalizeUrl("no-url")).toThrow("absolute http:// or https:// URL");
  expect(() => config.normalizeUrl("file:///tmp/api")).toThrow("http:// or https://");
  expect(() => config.normalizeUrl("https://user:password@collector.example")).toThrow(
    "URL must not contain credentials",
  );
});

test("reports file system errors other than missing files", () => {
  const fsImpl = {
    readFileSync: () => {
      throw new Error("permission denied");
    },
  };
  expect(() => config.readConfig({ homeDir: "test-home", fsImpl })).toThrow("permission denied");
  const removeFileSystem = {
    unlinkSync: () => {
      throw new Error("permission denied");
    },
  };
  expect(() => config.unsetConfig({ homeDir: "test-home", fsImpl: removeFileSystem })).toThrow(
    "permission denied",
  );
});

test("writes, reads, selects, and removes local configuration", () => {
  const homeDir = "test-home";
  const fsImpl = createFileSystem();
  expect(config.activeUrl({ env: {}, homeDir, fsImpl }).url).toBeNull();
  config.writeConfig("https://collector.example", { homeDir, fsImpl });
  expect(config.readConfig({ homeDir, fsImpl }).url).toBe("https://collector.example");
  expect(
    config.activeUrl({ env: { IPFIX_URL: "https://override.example" }, homeDir, fsImpl }),
  ).toEqual({
    url: "https://override.example",
    source: "environment",
  });
  expect(config.configPath(homeDir)).toContain("config.json");
  config.unsetConfig({ homeDir, fsImpl });
  config.unsetConfig({ homeDir, fsImpl });
  expect(config.readConfig({ homeDir, fsImpl })).toEqual({});
});
