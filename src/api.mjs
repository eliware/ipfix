import request from "./request.mjs";

const { joinUrl, requestJson } = request;

function pathFor(resource, args, opts) {
  const query = new URLSearchParams();
  const map = {
    source: "source",
    destination: "destination",
    exporter: "exporter",
    vm: "vm",
    sourceVm: "sourceVm",
    destinationVm: "destinationVm",
    mac: "mac",
    protocol: "protocol",
    port: "port",
    asn: "asn",
    hours: "hours",
    limit: "limit",
    format: "format",
    includeTest: "includeTest",
  };
  for (const [key, name] of Object.entries(map)) {
    if (opts[key] !== undefined) query.set(name, opts[key] === true ? "1" : opts[key]);
  }
  if (resource === "flows" && args[1] === "get") {
    return `/api/flow/${encodeURIComponent(opts.id || args[2] || "")}`;
  }
  if (resource === "ready") return "/ready";
  const base =
    resource === "export"
      ? "/api/export"
      : resource === "metrics"
        ? "/metrics"
        : `/api/${resource}`;
  return query.size ? `${base}?${query}` : base;
}

async function get(path, { env, homeDir, fsImpl, timeoutMs, fetchImpl }, config) {
  const { url } = config.activeUrl({ env, homeDir, fsImpl });
  if (!url) throw new Error("No API URL configured. Run: ipfix init <url>");
  return requestJson(joinUrl(url, path), { timeoutMs: timeoutMs ?? 15000, fetchImpl });
}

export default { get, pathFor };
