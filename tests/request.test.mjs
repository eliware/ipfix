import { expect, jest, test } from "@jest/globals";
import request from "../src/request.mjs";

test("joins only relative API paths", () => {
  expect(request.joinUrl("https://api.example/", "/ready")).toBe("https://api.example/ready");
  expect(request.joinUrl("https://api.example/base", "/api/summary")).toBe(
    "https://api.example/base/api/summary",
  );
  expect(() => request.joinUrl("https://api.example", "https://other.example")).toThrow("relative");
  expect(() => request.joinUrl("https://api.example", "//other.example")).toThrow("relative");
});

test("reads JSON and text responses and clears request timers", async () => {
  const fetchImpl = jest
    .fn()
    .mockResolvedValue({ ok: true, status: 200, text: async () => '{"ok":true}' });
  await expect(request.requestJson("https://api.example", { fetchImpl })).resolves.toMatchObject({
    body: { ok: true },
    status: 200,
  });
  fetchImpl.mockResolvedValue({ ok: true, status: 204, text: async () => "plain" });
  await expect(request.requestJson("https://api.example", { fetchImpl })).resolves.toMatchObject({
    body: "plain",
  });
  fetchImpl.mockResolvedValue({ ok: true, status: 204, text: async () => "" });
  await expect(request.requestJson("https://api.example", { fetchImpl })).resolves.toMatchObject({
    body: null,
  });
});

test.each([undefined, 0])("aborts a request after timeout %s", async (timeoutMs) => {
  jest.useFakeTimers();
  const fetchImpl = jest.fn(
    (_url, { signal }) =>
      new Promise((resolve, reject) =>
        signal.addEventListener("abort", () => reject(new Error("aborted"))),
      ),
  );
  const options = timeoutMs === undefined ? { fetchImpl } : { fetchImpl, timeoutMs };
  const pending = request.requestJson("https://api.example", options);
  const assertion = expect(pending).rejects.toThrow("aborted");
  await jest.advanceTimersByTimeAsync(timeoutMs ?? 15000);
  await assertion;
  jest.useRealTimers();
});

test("includes parsed error bodies for failed responses", async () => {
  const fetchImpl = async () => ({
    ok: false,
    status: 503,
    text: async () => '{"error":"offline"}',
  });
  await expect(request.requestJson("https://api.example", { fetchImpl })).rejects.toMatchObject({
    status: 503,
    body: { error: "offline" },
  });
});
