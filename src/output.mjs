function selectJson(value, expression) {
  if (!expression || expression === ".") return value;
  return expression
    .replace(/^\./, "")
    .split(".")
    .filter(Boolean)
    .reduce((current, part) => {
      if (part.endsWith("[]"))
        return (current?.[part.slice(0, -2)] || []).flatMap((item) => item || []);
      if (Array.isArray(current)) return current.map((item) => item?.[part]);
      return current?.[part];
    }, value);
}

function renderTemplate(value, template) {
  return template.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_, key) => {
    const selected = selectJson(value, key.trim().startsWith(".") ? key.trim() : `.${key.trim()}`);
    return selected == null ? "" : String(selected);
  });
}

function redactUrlCredentials(value) {
  if (typeof value === "string") {
    try {
      const url = new URL(value);
      if (!url.username && !url.password) return value;
      url.username = "REDACTED";
      url.password = "REDACTED";
      return url.toString();
    } catch {
      return value;
    }
  }
  if (Array.isArray(value)) return value.map(redactUrlCredentials);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, redactUrlCredentials(item)]),
    );
  return value;
}

function formatValue(value, { json, jq, template }) {
  const selected = redactUrlCredentials(selectJson(value, jq));
  if (template) return renderTemplate(selected, template);
  if (json) return JSON.stringify(selected, null, 2);
  if (typeof selected !== "object" || selected === null)
    return typeof selected === "string" ? selected : JSON.stringify(selected, null, 2);
  if (selected.totals && selected.topTalkers)
    return [
      `Flows: ${selected.totals.flows ?? 0}`,
      `Bytes: ${selected.totals.bytes ?? 0}`,
      `Packets: ${selected.totals.packets ?? 0}`,
      `Window: ${selected.totals.first ?? "—"} → ${selected.totals.last ?? "—"}`,
      "",
      "Top talkers:",
      ...selected.topTalkers
        .slice(0, 10)
        .map(
          (row) =>
            `${row.source ?? "?"} → ${row.destination ?? "?"}  ${row.bytes ?? 0} bytes  ${row.packets ?? 0} packets`,
        ),
    ].join("\n");
  if (Array.isArray(selected.flows))
    return [
      "ID       SOURCE → DESTINATION                 BYTES     PROTOCOL",
      ...selected.flows.map(
        (row) =>
          `${String(row.id ?? "").padEnd(8)} ${row.source_vm || row.source_ip || "?"} → ${row.destination_vm || row.destination_ip || "?"}  ${String(row.bytes ?? 0).padEnd(9)} ${row.protocol ?? "?"}`,
      ),
    ].join("\n");
  if (selected.status || selected.ready !== undefined)
    return [
      `Status: ${selected.status ?? (selected.ready ? "ready" : "not ready")}`,
      ...(selected.integrity ? [`Database: ${selected.integrity}`] : []),
      ...(selected.flows !== undefined ? [`Flows: ${selected.flows}`] : []),
    ].join("\n");
  return JSON.stringify(selected, null, 2);
}

function printValue(value, opts, printer = console) {
  printer.log(formatValue(value, opts));
}

export default { formatValue, printValue, renderTemplate, selectJson };
