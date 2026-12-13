const apiOptions = `Output options:
  --json, -j                 Print JSON
  --jq, -q <path>            Select a dot path, such as .totals.flows
  --template, -t <template>  Render {{path}} values from the response
  --help, -h                 Show help
  --version, -v              Print the version`;

const filters = `Filters:
  --source <value> --destination <value> --exporter <value>
  --vm <value> --sourceVm <value> --destinationVm <value>
  --mac <value> --protocol <value> --port <number> --asn <number>
  --hours <number> --limit <number> --format <csv|json> --includeTest
  Filter defaults come from the API. --includeTest defaults to off.`;

const apiCommand = (usage, description, options = filters) =>
  `${usage}\n\n${description}\n\n${options}\n\n${apiOptions}`;

const details = {
  init: apiCommand(
    "Usage: ipfix init <url>",
    "Check /ready and save the URL in ~/.ipfix/config.json. This replaces the saved URL.",
    apiOptions,
  ),
  config: apiCommand(
    "Usage: ipfix config [show|path|unset]",
    "The default action is show. The path action prints the config path. The unset action removes the config file.",
    apiOptions,
  ),
  health: apiCommand("Usage: ipfix health [filters]", "Show collector and database health."),
  ready: apiCommand("Usage: ipfix ready [filters]", "Check API readiness."),
  summary: apiCommand("Usage: ipfix summary [filters]", "Show flow totals and top talkers."),
  views: apiCommand("Usage: ipfix views [filters]", "Show aggregated flow views."),
  flows: apiCommand(
    "Usage: ipfix flows [filters]\n       ipfix flows get <id> [--json]\n       ipfix flows get --id <id> [--json]",
    "List flows or read one flow by ID.",
    `${filters}\n  --id <value>  Select a flow ID with get.`,
  ),
  quality: apiCommand("Usage: ipfix quality [filters]", "Show data-quality metrics."),
  alerts: apiCommand("Usage: ipfix alerts [filters]", "Show active alerts."),
  inventory: apiCommand("Usage: ipfix inventory [filters]", "Show inventory status."),
  enrich: apiCommand(
    "Usage: ipfix enrich --ip <address> [filters]",
    "Look up IP enrichment data.",
    `${filters}\n  --ip <address>  Address to look up.`,
  ),
  export: apiCommand("Usage: ipfix export [filters]", "Export flow records as CSV or JSON."),
  metrics: apiCommand("Usage: ipfix metrics [filters]", "Print Prometheus metrics."),
  performance: apiCommand(
    "Usage: ipfix performance [filters]",
    "Show query, rollup, and backup diagnostics.",
  ),
  benchmarks: apiCommand(
    "Usage: ipfix benchmarks [filters]",
    "Show recorded API benchmark results.",
  ),
  events: `Usage: ipfix events [--hours <number>] [--json]

Stream live server-sent events until the process stops.

Options:
  --hours <number>  Set the history window. The API chooses the default.
  --json, -j        Print one JSON object per line
  --help, -h        Show help
  --version, -v     Print the version`,
  api: apiCommand(
    "Usage: ipfix api <path> [output options]",
    "Send a read-only GET request to one relative API path.",
    apiOptions,
  ),
};

export default function getCommandHelp(command) {
  return details[command] || null;
}
