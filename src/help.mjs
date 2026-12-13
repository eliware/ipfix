export default function writeHelp(write, command) {
  if (command) {
    write(
      `Usage: ipfix ${command} [arguments] [options]

Arguments:
  init <url>                    Check the API and save its URL
  config [show|path|unset]      Show, print, or remove local configuration
  flows get --id <id>           Read one flow
  enrich --ip <address>         Read IP enrichment data
  api <path>                   Send a read-only GET request

Resource options:
  --source <value> --destination <value> --exporter <value>
  --vm <value> --sourceVm <value> --destinationVm <value>
  --mac <value> --protocol <value> --port <value> --asn <value>
  --hours <number> --limit <number> --format <csv|json> --includeTest

Output options:
  --json, -j                   Emit JSON
  --jq, -q <query>             Select JSON fields
  --template, -t <template>    Render a JSON template
  --help, -h                   Show help
  --version, -v                Show the version

Run ipfix --help for the complete command list.`,
    );
    return;
  }
  write(`Usage: ipfix <command> [flags]

Read-only command-line client for querying and exporting network-flow data from the ipfixd API.

Core commands:
  init <url>       Configure and verify an ipfixd API URL
  config           Inspect local CLI configuration
  health           Show collector and database health
  ready            Check API readiness
  summary          Show flow totals and top talkers
  views            Show aggregated flow views
  flows            List or inspect flows
  quality          Show data-quality metrics
  alerts           Show active alerts
  inventory        Show inventory status
  enrich           Look up IP enrichment
  export           Export flow data
  metrics          Show Prometheus metrics
  performance      Show query, rollup, and backup diagnostics
  benchmarks       Show recorded API benchmark results
  events           Stream live events
  api <path>       Make a read-only GET request to an API path

Global flags:
  --help, -h       Show help
  --version, -v    Show version
  --json, -j       Emit JSON output
  --jq, -q <query> Select fields from JSON output
  --template, -t <t>
                   Render a JSON template

Run ipfix <command> --help for command-specific help.`);
}
