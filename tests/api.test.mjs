import { expect, jest, test } from "@jest/globals";
import api from "../src/api.mjs";

test("builds resource paths with filters and special routes", () => {
  expect(api.pathFor("flows", ["flows", "get"], { id: "a/b" })).toBe("/api/flow/a%2Fb");
  expect(api.pathFor("flows", ["flows", "get", "42"], {})).toBe("/api/flow/42");
  expect(api.pathFor("flows", ["flows", "get"], {})).toBe("/api/flow/");
  expect(api.pathFor("export", [], { format: "csv", hours: 2 })).toBe(
    "/api/export?hours=2&format=csv",
  );
  expect(api.pathFor("metrics", [], {})).toBe("/metrics");
  expect(api.pathFor("ready", ["ready"], {})).toBe("/ready");
  expect(api.pathFor("summary", [], { includeTest: true })).toBe("/api/summary?includeTest=1");
  expect(api.pathFor("flows", ["flows"], { source: "1.2.3.4", destination: "2.3.4.5" })).toContain(
    "source=1.2.3.4",
  );
  const filters = {
    source: "a",
    destination: "b",
    exporter: "c",
    vm: "d",
    sourceVm: "e",
    destinationVm: "f",
    mac: "00:11",
    protocol: "tcp",
    port: 443,
    asn: 64512,
    hours: 1,
    limit: 5,
    format: "json",
    includeTest: true,
  };
  const filterPath = api.pathFor("flows", ["flows"], filters);
  for (const name of Object.keys(filters)) expect(filterPath).toContain(`${name}=`);
});

test("requires an API URL before requesting", async () => {
  await expect(
    api.get("/ready", { env: {}, fetchImpl: jest.fn() }, { activeUrl: () => ({ url: null }) }),
  ).rejects.toThrow("No API URL configured");
});

test("requests a relative route with API configuration", async () => {
  const fetchImpl = jest.fn(async () => ({ ok: true, status: 200, text: async () => "{}" }));
  const result = await api.get(
    "/ready",
    { env: { IPFIX_URL: "https://api.example" }, fetchImpl },
    {
      activeUrl: ({ env }) => ({ url: env.IPFIX_URL }),
    },
  );
  expect(result.body).toEqual({});
  expect(fetchImpl.mock.calls[0][0]).toBe("https://api.example/ready");
  await api.get(
    "/ready",
    { env: { IPFIX_URL: "https://api.example" }, timeoutMs: 500, fetchImpl },
    {
      activeUrl: ({ env }) => ({ url: env.IPFIX_URL }),
    },
  );
});
