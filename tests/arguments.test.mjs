import { expect, test } from "@jest/globals";
import parseArguments from "../src/arguments.mjs";

test.each([
  [[], { type: "usage" }],
  [["--help"], { type: "help", command: undefined }],
  [["--version"], { type: "version" }],
  [["--json", "--version"], { type: "version" }],
  [["--json", "--help"], { type: "help", command: undefined }],
  [["--json", "summary"], { type: "command", args: ["summary"], opts: { json: true } }],
  [["--json"], { type: "invalid", message: "Choose a command. Run ipfix --help for commands." }],
  [["summary", "--version"], { type: "version" }],
  [["summary", "--help"], { type: "help", command: "summary" }],
  [["flwo"], { type: "command", args: ["flwo"], opts: {} }],
])("classifies arguments %j", (args, expected) => {
  expect(parseArguments(args)).toEqual(expected);
});

test.each([
  [["init"], "Usage: ipfix init <url>"],
  [["init", "https://api.example", "extra"], "Usage: ipfix init <url>"],
  [["config", "wat"], "Unknown config action: wat. Choose show, path, or unset."],
  [["config", "show", "extra"], "Usage: ipfix config [show|path|unset]"],
  [["config", "unset", "extra"], "Usage: ipfix config [show|path|unset]"],
  [["config", "show", "extra", "another"], "Usage: ipfix config [show|path|unset]"],
  [["api"], "Usage: ipfix api <path>"],
  [["api", "//other.example"], "API paths must be relative"],
  [["api", "https://other.example"], "API paths must be relative"],
  [["api", "/api/summary#fragment"], "API paths must stay within the configured API base URL"],
  [["api", "/../other"], "API paths must stay within the configured API base URL"],
  [["api", "/api/%2e%2e/ready"], "API paths must stay within the configured API base URL"],
  [["api", "/api/%252e%252e/ready"], "API paths must stay within the configured API base URL"],
  [["api", "/api/%2e%2e%2fready"], "API paths must stay within the configured API base URL"],
  [["api", "/api/.%2e/ready"], "API paths must stay within the configured API base URL"],
  [["api", "/api/%2E%2e/ready"], "API paths must stay within the configured API base URL"],
  [["api", "/api/%2f%2fother"], "API paths must stay within the configured API base URL"],
  [["api", "/api/%zz"], "API paths must stay within the configured API base URL"],
  [["events", "--hours", "nope"], "Invalid --hours value: nope. Use a positive number."],
  [["events", "--hours", "0"], "Invalid --hours value: 0. Use a positive number."],
  [
    ["events", "--hours", `${"9".repeat(400)}`],
    `Invalid --hours value: ${"9".repeat(400)}. Use a positive number.`,
  ],
  [["api", "/api/summary", "extra"], "Usage: ipfix api <path>"],
  [["flows", "get"], "Usage: ipfix flows get <id>"],
  [["flows", "get", "1", "--id", "2"], "Provide the flow ID once."],
  [["flows", "get", "1", "2"], "Usage: ipfix flows [get <id>]"],
  [["flows", "--id", "1"], "Use --id with flows get."],
  [["enrich"], "Usage: ipfix enrich --ip <address>"],
  [["enrich", "extra", "--ip", "1.2.3.4"], "Usage: ipfix enrich --ip <address>"],
  [["health", "extra"], "Usage: ipfix health [options]"],
  [["flows", "--ip", "1.2.3.4"], "Option --ip does not apply to flows."],
  [["export", "--format", "yaml"], "Invalid --format value: yaml. Choose csv or json."],
  [["ready", "extra", "more"], "Usage: ipfix ready [options]"],
  [["--unknown"], "Unknown option: --unknown"],
])("reports invalid command input %j", (args, message) => {
  expect(parseArguments(args)).toEqual({ type: "invalid", message });
});

test.each([
  [["init", "https://api.example"], "command"],
  [["config"], "command"],
  [["config", "unset"], "command"],
  [["flows", "get", "1"], "command"],
  [["flows", "get", "--id", "1"], "command"],
  [["enrich", "--ip", "1.2.3.4"], "command"],
  [["export", "--format", "csv"], "command"],
  [["events", "--hours", "1"], "command"],
  [["api", "/api/summary"], "command"],
])("accepts valid command input %j", (args, type) => {
  expect(parseArguments(args).type).toBe(type);
});

test.each([
  ["init", "https://api.example", "extra"],
  ["flows", "get", "1", "2"],
  ["summary", "extra"],
])("rejects extra command arguments %j", (...args) => {
  expect(parseArguments(args).type).toBe("invalid");
});
