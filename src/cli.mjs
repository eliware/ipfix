import os from "node:os";
import fs from "node:fs";
import { createLogger, redactText } from "@eliware/common";
import VERSION from "../package.json" with { type: "json" };
import writeHelp from "./help.mjs";
import parseArguments from "./arguments.mjs";
import catalog from "./cli/catalog.mjs";
import config from "./config.mjs";
import request from "./request.mjs";
import outputPrinter from "./output.mjs";
import setupRuntime from "./runtime.mjs";
import suggestCommand from "./suggestions.mjs";
import api from "./api.mjs";
import streamEvents from "./events.mjs";

const { activeUrl, configPath, normalizeUrl, readConfig, unsetConfig, writeConfig } = config;
const { commands } = catalog;
const { joinUrl, requestJson } = request;
const { printValue } = outputPrinter;

const logger = createLogger({ format: "json", timestamp: true, keys: ["token", "authorization"] });

function printResult(body, result, output, printer) {
  const value = output.json
    ? body && typeof body === "object" && !Array.isArray(body)
      ? { ...body, _meta: { status: result?.status, durationMs: result?.durationMs } }
      : { data: body, _meta: { status: result?.status, durationMs: result?.durationMs } }
    : body;
  return printValue(value, output, printer);
}

export default async function run({
  argv = process.argv.slice(2),
  env = process.env,
  printer = console,
  homeDir = os.homedir(),
  fsImpl = fs,
  fetchImpl = fetch,
  logger: loggerInstance = logger,
  exit = (code) => {
    process.exitCode = code;
  },
} = {}) {
  const parsed = parseArguments(argv);
  if (parsed.type === "version") return printer.log(VERSION.version);
  if (parsed.type === "help" || parsed.type === "usage")
    return writeHelp(printer.log, parsed.command);
  if (parsed.type === "invalid") {
    printer.error(parsed.message);
    exit(2);
    return;
  }
  const { args, opts } = parsed;
  const json = Boolean(opts.json);
  const output = { json, jq: opts.jq, template: opts.template };
  const resource = args[0];
  const runtime = setupRuntime({
    processObj: process,
    logger: loggerInstance.child({ application: "ipfix" }),
  });
  try {
    if (resource === "init") {
      const url = normalizeUrl(args[1]);
      const result = await requestJson(joinUrl(url, "/ready"), { fetchImpl });
      if (!result.body?.ready && result.body?.status !== "ok" && result.body?.status !== "ready")
        throw new Error("API is not ready");
      const file = writeConfig(url, { homeDir, fsImpl });
      return printResult({ url, config: file, ready: true }, result, output, printer);
    }
    if (resource === "config") {
      const action = args[1] || "show";
      if (action === "path") return printer.log(configPath(homeDir));
      if (action === "unset") {
        unsetConfig({ homeDir, fsImpl });
        return json
          ? printer.log(JSON.stringify({ unset: true }))
          : printer.log("Configuration removed");
      }
      const saved = readConfig({ homeDir, fsImpl });
      const current = activeUrl({ env, homeDir, fsImpl });
      return printValue(
        { ...saved, activeUrl: current.url, source: current.source },
        output,
        printer,
      );
    }
    if (!commands.includes(resource)) {
      const suggestion = suggestCommand(resource);
      throw new Error(
        `Unknown command "${resource}"${suggestion ? `. Did you mean "${suggestion}"` : ""}. Run ipfix --help`,
      );
    }
    if (resource === "api") {
      const path = args[1];
      const result = await api.get(path, { env, homeDir, fsImpl, fetchImpl }, config);
      return printResult(result.body, result, output, printer);
    }
    if (resource === "events")
      return await streamEvents({ env, homeDir, fsImpl, fetchImpl, json, printer, opts, config });
    const apiResource = resource === "enrich" ? "ip-enrichment" : resource;
    let path = api.pathFor(apiResource, args, opts);
    if (resource === "enrich") {
      path += `${path.includes("?") ? "&" : "?"}ip=${encodeURIComponent(opts.ip)}`;
    }
    const result = await api.get(path, { env, homeDir, fsImpl, fetchImpl }, config);
    return printResult(result.body, result, output, printer);
  } catch (error) {
    const message = redactText(error?.message || String(error), {
      keys: ["token", "authorization"],
    });
    const errorOutput = { error: message, command: resource };
    if (error?.status) errorOutput.status = error.status;
    printer.error(json ? JSON.stringify(errorOutput) : message);
    const usageError =
      /^(Unknown command|Unknown config action|Usage:|URL must|Invalid --format|API paths must)/u.test(
        message,
      );
    exit(usageError ? 2 : 1);
  } finally {
    runtime.removeHandlers();
  }
}
