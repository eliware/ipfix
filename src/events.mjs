import request from "./request.mjs";

const { joinUrl } = request;

function printEventChunk(chunk, json, printer) {
  const items = chunk
    .split("\n")
    .filter((line) => line.startsWith("data:"))
    .map((line) => JSON.parse(line.slice(5).trim()));
  for (const item of items) {
    const text = json
      ? JSON.stringify(item)
      : `${item.totals?.flows ?? 0} flows, ${item.totals?.bytes ?? 0} bytes`;
    printer.log(text);
  }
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
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split("\n\n");
    buffer = chunks.pop();
    for (const chunk of chunks) printEventChunk(chunk, json, printer);
  }
  buffer += decoder.decode();
  if (buffer) printEventChunk(buffer, json, printer);
}
