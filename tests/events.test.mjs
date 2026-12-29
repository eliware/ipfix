import { expect, jest, test } from "@jest/globals";
import streamEvents from "../src/events.mjs";

test("prints streamed event values in JSON and human-readable forms", async () => {
  const encoder = new TextEncoder();
  const chunks = [
    { done: false, value: encoder.encode('data: {"totals":{"flows":2,"bytes":7}}\n\n') },
    { done: true },
  ];
  const fetchImpl = jest.fn(async () => ({
    ok: true,
    body: { getReader: () => ({ read: async () => chunks.shift() }) },
  }));
  const printer = { log: jest.fn() };
  await streamEvents({
    env: { IPFIX_URL: "https://api.example" },
    fetchImpl,
    json: true,
    printer,
    opts: {},
    config: { activeUrl: ({ env }) => ({ url: env.IPFIX_URL }) },
  });
  expect(printer.log).toHaveBeenCalledWith('{"totals":{"flows":2,"bytes":7}}');
});

test("reports missing configuration, failed responses, and unavailable streams", async () => {
  const config = { activeUrl: ({ env }) => ({ url: env.IPFIX_URL }) };
  const args = { env: {}, fetchImpl: jest.fn(), printer: { log: jest.fn() }, opts: {}, config };
  await expect(streamEvents(args)).rejects.toThrow("No API URL configured");
  args.env.IPFIX_URL = "https://api.example";
  args.fetchImpl.mockResolvedValue({ ok: false, status: 502 });
  await expect(streamEvents(args)).rejects.toThrow("HTTP 502");
  args.fetchImpl.mockResolvedValue({ ok: true });
  await expect(streamEvents(args)).rejects.toThrow("Streaming events are unavailable");
});

test("aborts event requests when response headers exceed the request timeout", async () => {
  jest.useFakeTimers();
  const fetchImpl = jest.fn(
    (_url, { signal }) =>
      new Promise((resolve, reject) =>
        signal.addEventListener("abort", () => reject(new Error("aborted"))),
      ),
  );
  const pending = streamEvents({
    env: { IPFIX_URL: "https://api.example" },
    fetchImpl,
    json: true,
    printer: { log: jest.fn() },
    opts: {},
    config: { activeUrl: ({ env }) => ({ url: env.IPFIX_URL }) },
  });
  const assertion = expect(pending).rejects.toThrow("aborted");
  await jest.advanceTimersByTimeAsync(15000);
  await assertion;
  jest.useRealTimers();
});

test("cancels an event stream when it stays idle past the timeout", async () => {
  jest.useFakeTimers();
  const cancel = jest.fn();
  const reader = { read: () => new Promise(() => {}), cancel };
  const pending = streamEvents({
    env: { IPFIX_URL: "https://api.example" },
    fetchImpl: async () => ({ ok: true, body: { getReader: () => reader } }),
    json: true,
    printer: { log: jest.fn() },
    opts: {},
    config: { activeUrl: ({ env }) => ({ url: env.IPFIX_URL }) },
  });
  const assertion = expect(pending).rejects.toThrow("Event stream timed out");
  await jest.advanceTimersByTimeAsync(15000);
  await assertion;
  expect(cancel).toHaveBeenCalled();
  jest.useRealTimers();
});

test("prints human-readable event totals", async () => {
  const encoder = new TextEncoder();
  const values = [
    { done: false, value: encoder.encode('data: {"totals":{}}\n\n') },
    { done: true },
  ];
  const printer = { log: jest.fn() };
  await streamEvents({
    env: { IPFIX_URL: "https://api.example" },
    fetchImpl: async () => ({
      ok: true,
      body: { getReader: () => ({ read: async () => values.shift() }) },
    }),
    json: false,
    printer,
    opts: { hours: 2 },
    config: { activeUrl: ({ env }) => ({ url: env.IPFIX_URL }) },
  });
  expect(printer.log).toHaveBeenCalledWith("0 flows, 0 bytes");
});

test("prints the final event when the stream closes without a blank line", async () => {
  const encoded = new TextEncoder().encode('data: {"x":"€"}');
  const values = [
    { done: false, value: encoded.subarray(0, encoded.length - 1) },
    { done: false, value: encoded.subarray(encoded.length - 1) },
    { done: true },
  ];
  const printer = { log: jest.fn() };
  await streamEvents({
    env: { IPFIX_URL: "https://api.example" },
    fetchImpl: async () => ({
      ok: true,
      body: { getReader: () => ({ read: async () => values.shift() }) },
    }),
    json: true,
    printer,
    opts: {},
    config: { activeUrl: ({ env }) => ({ url: env.IPFIX_URL }) },
  });
  expect(printer.log).toHaveBeenCalledWith('{"x":"€"}');
});

test("joins multiple data lines into one event", async () => {
  const values = [
    { done: false, value: new TextEncoder().encode('data: {"x":\ndata: 1}\n\n') },
    { done: true },
  ];
  const printer = { log: jest.fn() };
  await streamEvents({
    env: { IPFIX_URL: "https://api.example" },
    fetchImpl: async () => ({
      ok: true,
      body: { getReader: () => ({ read: async () => values.shift() }) },
    }),
    json: true,
    printer,
    opts: {},
    config: { activeUrl: ({ env }) => ({ url: env.IPFIX_URL }) },
  });
  expect(printer.log).toHaveBeenCalledWith('{"x":1}');
});

test.each(["\r\n\r\n", "\r\r"])(
  "parses events with alternate line endings %j",
  async (separator) => {
    const line = separator === "\r\r" ? "\r" : "\r\n";
    const values = [
      { done: false, value: new TextEncoder().encode(`data: {"x":1}${line}${line}`) },
      { done: true },
    ];
    const printer = { log: jest.fn() };
    await streamEvents({
      env: { IPFIX_URL: "https://api.example" },
      fetchImpl: async () => ({
        ok: true,
        body: { getReader: () => ({ read: async () => values.shift() }) },
      }),
      json: true,
      printer,
      opts: {},
      config: { activeUrl: ({ env }) => ({ url: env.IPFIX_URL }) },
    });
    expect(printer.log).toHaveBeenCalledWith('{"x":1}');
  },
);

test("ignores events without data", async () => {
  const values = [
    { done: false, value: new TextEncoder().encode("event: ping\n\n") },
    { done: true },
  ];
  const printer = { log: jest.fn() };
  await streamEvents({
    env: { IPFIX_URL: "https://api.example" },
    fetchImpl: async () => ({
      ok: true,
      body: { getReader: () => ({ read: async () => values.shift() }) },
    }),
    json: true,
    printer,
    opts: {},
    config: { activeUrl: ({ env }) => ({ url: env.IPFIX_URL }) },
  });
  expect(printer.log).not.toHaveBeenCalled();
});

test("cancels the reader after an invalid event", async () => {
  const cancel = jest.fn().mockRejectedValue(new Error("cancel failed"));
  const reader = {
    read: async () => ({ done: false, value: new TextEncoder().encode("data: invalid\n\n") }),
    cancel,
  };
  await expect(
    streamEvents({
      env: { IPFIX_URL: "https://api.example" },
      fetchImpl: async () => ({ ok: true, body: { getReader: () => reader } }),
      json: true,
      printer: { log: jest.fn() },
      opts: {},
      config: { activeUrl: ({ env }) => ({ url: env.IPFIX_URL }) },
    }),
  ).rejects.toThrow(SyntaxError);
  expect(cancel).toHaveBeenCalled();
});
