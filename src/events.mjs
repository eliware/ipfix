import request from "./request.mjs";

const { joinUrl } = request;

function printEventChunk(chunk, json, printer) {
  const data = chunk
    .split(/\r\n|\r|\n/u)
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trim())
    .join("\n");
  if (!data) return;
  const item = JSON.parse(data);
  const text = json
    ? JSON.stringify(item)
    : `${item.totals?.flows ?? 0} flows, ${item.totals?.bytes ?? 0} bytes`;
  printer.log(text);
}

export default async function streamEvents({
  env,
  homeDir,
  fsImpl,
  fetchImpl,
  json,
  printer,
  opts,
  config,
}) {
  const { url } = config.activeUrl({ env, homeDir, fsImpl });
  if (!url) throw new Error("No API URL configured. Run: ipfix init <url>");
  const suffix = opts.hours ? `?hours=${encodeURIComponent(opts.hours)}` : "";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  let response;
  try {
    response = await fetchImpl(joinUrl(url, `/api/events${suffix}`), {
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
  if (!response.ok) throw new Error(`API request failed with HTTP ${response.status}`);
  if (!response.body?.getReader)
    throw new Error("Streaming events are unavailable in this runtime");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      let idleTimeout;
      const read = reader.read();
      const result = await Promise.race([
        read,
        new Promise((_, reject) => {
          idleTimeout = setTimeout(() => {
            controller.abort();
            void reader.cancel();
            reject(new Error("Event stream timed out after 15 seconds"));
          }, 15000);
        }),
      ]).finally(() => clearTimeout(idleTimeout));
      const { done, value } = result;
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const chunks = buffer.split(/\r\n\r\n|\r\r|\n\n/u);
      buffer = chunks.pop();
      for (const chunk of chunks) printEventChunk(chunk, json, printer);
    }
    buffer += decoder.decode();
    if (buffer) printEventChunk(buffer, json, printer);
  } catch (error) {
    controller.abort();
    try {
      await reader.cancel();
    } catch {}
    throw error;
  }
}
