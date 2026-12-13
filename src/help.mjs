import getCommandHelp from "./help-details.mjs";

function writeHelp(write, command) {
  if (command) {
    write(getCommandHelp(command) || `Unknown command: ${command}\nRun ipfix --help for commands.`);
    return;
  }
  write(`Usage: ipfix <command> [options]

Read-only client for the ipfixd API. Run ipfix <command> --help for command options.

Commands:
  init <url>       Check readiness and save the API URL
  config           Show or manage local configuration
  health           Show collector and database health
  ready            Check API readiness
  summary          Show flow totals and top talkers
  views            Show aggregated flow views
  flows            List flows or read one flow
  quality          Show data-quality metrics
  alerts           Show active alerts
  inventory        Show inventory status
  enrich           Look up IP enrichment data
  export           Export flow data
  metrics          Print Prometheus metrics
  performance      Show query and backup diagnostics
  benchmarks       Show recorded API benchmark results
  events           Stream live events
  api <path>       Send a read-only GET request

Global options:
  --help, -h                 Show help
  --version, -v              Print the version
  --json, -j                 Print JSON
  --jq, -q <path>            Select a dot path, such as .totals.flows
  --template, -t <template>  Render {{path}} values from the response

Examples:
  ipfix summary --json --jq .totals
  ipfix flows --source 192.0.2.10 --hours 1 --limit 20
  ipfix flows get 12345 --json
  ipfix export --format csv --hours 1 > flows.csv
  ipfix events --json`);
}

export default writeHelp;
