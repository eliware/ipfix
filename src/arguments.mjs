import catalog from "./cli/catalog.mjs";
import argumentParser from "./args.mjs";

const { commands, filterOptions } = catalog;
const { parseArgs } = argumentParser;
const globalOptions = ["help", "version", "json", "jq", "template"];

function invalid(message) {
  return { type: "invalid", message };
}

function allowedOptions(command) {
  if (command === "init" || command === "config" || command === "api") return globalOptions;
  if (command === "flows") return [...globalOptions, ...filterOptions, "id"];
  if (command === "enrich") return [...globalOptions, ...filterOptions, "ip"];
  if (command === "events") return [...globalOptions, "hours"];
  return [...globalOptions, ...filterOptions];
}

function validateCommand(args, opts) {
  const [command, action, value] = args;
  if (opts.format && !["csv", "json"].includes(opts.format)) {
    return `Invalid --format value: ${opts.format}. Choose csv or json.`;
  }
  if (command === "init" && args.length !== 2) return "Usage: ipfix init <url>";
  if (command === "config") {
    if (args.length > 2 || (action === "unset" && value !== undefined))
      return "Usage: ipfix config [show|path|unset]";
    if (action && !["show", "path", "unset"].includes(action)) {
      return `Unknown config action: ${action}. Choose show, path, or unset.`;
    }
  }
  if (command === "api" && args.length !== 2) return "Usage: ipfix api <path>";
  if (command === "api" && (/^[a-z][a-z\d+.-]*:/i.test(action) || action.startsWith("//")))
    return "API paths must be relative";
  if (command === "api" && hasInvalidApiPath(action))
    return "API paths must stay within the configured API base URL";
  if (
    command === "events" &&
    opts.hours !== undefined &&
    (!/^\d+(?:\.\d+)?$/.test(opts.hours) ||
      !Number.isFinite(Number(opts.hours)) ||
      Number(opts.hours) <= 0)
  )
    return `Invalid --hours value: ${opts.hours}. Use a positive number.`;
  if (command === "flows") {
    if (args.length > 3 || (action && action !== "get")) return "Usage: ipfix flows [get <id>]";
    if (action === "get" && !(opts.id || value)) return "Usage: ipfix flows get <id>";
    if (action !== "get" && opts.id) return "Use --id with flows get.";
    if (action === "get" && opts.id && value) return "Provide the flow ID once.";
  }
  if (command === "enrich" && !opts.ip) return "Usage: ipfix enrich --ip <address>";
  if (command === "enrich" && args.length > 1) return "Usage: ipfix enrich --ip <address>";
  if (
    [
      "health",
      "ready",
      "summary",
      "views",
      "quality",
      "alerts",
      "inventory",
      "export",
      "metrics",
      "performance",
      "benchmarks",
      "events",
    ].includes(command) &&
    args.length > 1
  ) {
    return `Usage: ipfix ${command} [options]`;
  }
  return null;
}

function hasInvalidApiPath(action) {
  if (action.includes("#")) return true;
  if (/%(?:2f|5c)/iu.test(action)) return true;
  let path;
  try {
    path = decodeURIComponent(action.split(/[?#]/, 1)[0]);
  } catch {
    return true;
  }
  return (
    path.includes("%") ||
    path.startsWith("//") ||
    path.includes("\\") ||
    path.split("/").some((part) => part === "." || part === "..") ||
    /(?:^|\/)(?:\.|%2e){2}(?:\/|$)/iu.test(action.split(/[?#]/, 1)[0])
  );
}

export default function parseArguments(argv) {
  const { args, opts, error } = parseArgs(argv);
  if (error) return invalid(error);
  if (!argv.length) return { type: "usage" };
  if (opts.help || opts.version) {
    if (opts.version) return { type: "version" };
    return { type: "help", command: args[0] };
  }
  if (!args.length) return invalid("Choose a command. Run ipfix --help for commands.");
  const command = args[0];
  if (!commands.includes(command)) return { type: "command", args, opts };
  const allowed = new Set(allowedOptions(command));
  const unsupported = Object.keys(opts).find((option) => !allowed.has(option));
  if (unsupported) return invalid(`Option --${unsupported} does not apply to ${command}.`);
  const message = validateCommand(args, opts);
  if (message) return invalid(message);
  return { type: "command", args, opts };
}
