import outputPrinter from "../output.mjs";

const { printValue } = outputPrinter;

export default function printResult(body, result, output, printer) {
  const value = output.json
    ? body && typeof body === "object" && !Array.isArray(body)
      ? { ...body, _meta: { status: result?.status, durationMs: result?.durationMs } }
      : { data: body, _meta: { status: result?.status, durationMs: result?.durationMs } }
    : body;
  return printValue(value, output, printer);
}
