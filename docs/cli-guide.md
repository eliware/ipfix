# ipfix CLI guide

The `ipfix` CLI reads data from an `ipfixd` HTTP API.
The CLI supports Enterprise Linux (EL) only.
API requests use `GET` and do not modify daemon data.

## Setup

Set `IPFIX_URL` to the API base URL, or save a URL with `ipfix init <url>`.
`IPFIX_URL` has no default.
The CLI checks it first, then `~/.ipfix/config.json`.
Commands that query the API require a URL from one of these sources.

The `init` command checks `/ready` before it writes the config file.
It accepts a response with `ready: true`, `status: "ok"`, or `status: "ready"`.
On POSIX systems, `init` creates the config directory with mode `0700`.
It creates the config file with mode `0600`.

The `config` command defaults to `show`.
Run `config path` to print the config path.
Run `config unset` to remove the saved file.
The `show` action displays the saved URL and the active URL.
It replaces URL usernames and passwords with `REDACTED` in formatted output.
The CLI keeps the stored URL unchanged and uses it unless `IPFIX_URL` overrides it.

## Commands

| Command                            | Purpose                                     | Arguments and defaults                                                                                      |
| ---------------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `ipfix init <url>`                 | Check readiness and save the API URL.       | Requires an absolute HTTP or HTTPS URL without credentials. Replaces the saved URL after `/ready` succeeds. |
| `ipfix config [show\|path\|unset]` | Show or remove local config.                | Defaults to `show`.                                                                                         |
| `ipfix health`                     | Show collector and database health.         | Accepts resource filters.                                                                                   |
| `ipfix ready`                      | Check API readiness at `/ready`.            | Accepts resource filters.                                                                                   |
| `ipfix summary`                    | Show flow totals and top talkers.           | Accepts resource filters.                                                                                   |
| `ipfix views`                      | Show aggregated flow views.                 | Accepts resource filters.                                                                                   |
| `ipfix flows`                      | List flows.                                 | Accepts resource filters.                                                                                   |
| `ipfix flows get <id>`             | Read one flow.                              | Use the positional ID or `--id <id>`. Do not provide both.                                                  |
| `ipfix quality`                    | Show data-quality metrics.                  | Accepts resource filters.                                                                                   |
| `ipfix alerts`                     | Show active alerts.                         | Accepts resource filters.                                                                                   |
| `ipfix inventory`                  | Show inventory status.                      | Accepts resource filters.                                                                                   |
| `ipfix enrich --ip <address>`      | Read IP enrichment data.                    | Requires an IP address.                                                                                     |
| `ipfix export`                     | Export flow data.                           | Accepts resource filters.                                                                                   |
| `ipfix metrics`                    | Print Prometheus metrics.                   | Accepts resource filters.                                                                                   |
| `ipfix performance`                | Show query, rollup, and backup diagnostics. | Accepts resource filters.                                                                                   |
| `ipfix benchmarks`                 | Show recorded API benchmark results.        | Accepts resource filters.                                                                                   |
| `ipfix events`                     | Stream server-sent events.                  | Runs until the process stops. `--hours` sets the history window.                                            |
| `ipfix api <path>`                 | Send a read-only GET request.               | Requires one relative API path. Do not add a `--` delimiter.                                                |

## Options

Run `ipfix --help` for commands. Run `ipfix <command> --help` for arguments and options for that command.

| Option                        | Meaning                                                      | Default                                                    |
| ----------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------- |
| `--help`, `-h`                | Print help.                                                  | None.                                                      |
| `--version`, `-v`             | Print the package version.                                   | None.                                                      |
| `--json`, `-j`                | Print JSON results.                                          | Human-readable output.                                     |
| `--jq`, `-q <path>`           | Select a dot path, such as `.totals.flows` or `.flows[].id`. | The full response. This option does not support jq syntax. |
| `--template`, `-t <template>` | Format values such as `{{totals.flows}}` from the response.  | No template. A missing value becomes an empty string.      |
| `--source <value>`            | Filter by source address.                                    | API default.                                               |
| `--destination <value>`       | Filter by destination address.                               | API default.                                               |
| `--exporter <value>`          | Filter by exporter.                                          | API default.                                               |
| `--vm <value>`                | Filter by VM.                                                | API default.                                               |
| `--sourceVm <value>`          | Filter by source VM.                                         | API default.                                               |
| `--destinationVm <value>`     | Filter by destination VM.                                    | API default.                                               |
| `--mac <value>`               | Filter by MAC address.                                       | API default.                                               |
| `--protocol <value>`          | Filter by protocol.                                          | API default.                                               |
| `--port <number>`             | Filter by port.                                              | API default.                                               |
| `--asn <number>`              | Filter by autonomous system number.                          | API default.                                               |
| `--hours <number>`            | Set the time window.                                         | API default.                                               |
| `--limit <number>`            | Limit the result count.                                      | API default.                                               |
| `--format <csv\|json>`        | Select the export format.                                    | API default.                                               |
| `--includeTest`               | Include test data.                                           | Off.                                                       |
| `--id <id>`                   | Select one flow with `flows get`.                            | None.                                                      |
| `--ip <address>`              | Select an address with `enrich`.                             | Required by `enrich`.                                      |

Boolean flags have no values.
Put options before or after the command.
Specify a value after any option that needs one.
The CLI rejects unknown options and missing values.
The CLI rejects unsupported formats and unexpected arguments.
The CLI rejects absolute API URLs and paths that start with `//`.

The `enrich` command accepts resource filters such as `--hours`.
For example, `ipfix enrich --ip 192.0.2.10 --hours 2` requests enrichment for a two-hour window.

Each ordinary HTTP request waits no longer than 15 seconds for a response.
The `events` command waits no longer than 15 seconds for response headers.
After it receives headers, it reads the event stream until the server closes it or you stop the process.
The CLI has no idle timeout after response headers. The stream can stay open while the server sends no events.
The API chooses defaults for omitted filters.

## Output

Without `--json`, the CLI prints summaries for recognized response shapes.
Other responses print as formatted JSON.
JSON API results include `_meta.status` and `_meta.durationMs`.
Primitive results appear under `data` with `_meta` metadata.
Use `--jq` to select a dot path.
Use `[]` after an array field to select values from its items.

The dot path does not support full jq expressions.

Use `--template` to format a short response string.
Use `--json` for stable output in scripts.
When you select a string with `--jq`, `--json` includes the JSON quotes.
`events --json` prints one JSON object on each event line.
Metrics responses use Prometheus text from the API.
Errors go to stderr.

JSON errors include `error` and `command` fields.
HTTP errors also include `status`.
The CLI writes errors to stderr and keeps results on stdout.

## Examples

```text
ipfix init https://collector.example.invalid
ipfix config show
ipfix summary --json --jq .totals
ipfix flows --source 192.0.2.10 --hours 1 --limit 20
ipfix flows get 12345 --json
ipfix enrich --ip 8.8.8.8 --json
ipfix export --format csv --hours 1 > flows.csv
ipfix api /api/summary --json
ipfix events --json
```

The API path must be relative, such as `/api/summary`.
The CLI rejects unexpected arguments after the path.

## Shell completions

Load `completions/ipfix.bash` in Bash, `completions/ipfix.fish` in Fish, `completions/ipfix.ps1` in PowerShell, or `completions/_ipfix` in Zsh.
Completions include commands, config actions, flow actions, output options, and resource filters.
The format option suggests `csv` and `json`.

## Errors and exit codes

| Exit code | Meaning                                                  | Example                                                    |
| --------- | -------------------------------------------------------- | ---------------------------------------------------------- |
| `0`       | The command or informational option succeeded.           | `ipfix --help`                                             |
| `1`       | A config or API request failed.                          | Missing API URL or an HTTP error.                          |
| `2`       | The command, argument, URL, or config action is invalid. | `ipfix init invalid-url` or `ipfix config invalid-action`. |

Run `ipfix init <url>` or set `IPFIX_URL` when the CLI reports a missing API URL.
Check that `/ready` returns an accepted readiness response when setup fails.
Use `--json` to read structured error output.
Stop an event stream with Ctrl-C or a process timeout.
