import catalog from "./cli/catalog.mjs";

const aliases = { h: "help", v: "version", j: "json", q: "jq", t: "template" };
const { booleanOptions, valueOptions } = catalog;

function parseArgs(argv) {
  const args = [];
  const opts = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("-")) {
      args.push(token);
      continue;
    }
    const short = token.startsWith("-") && !token.startsWith("--");
    const equals = token.indexOf("=");
    const rawName = short ? token.slice(1) : token.slice(2, equals === -1 ? undefined : equals);
    const name = short ? aliases[rawName] : rawName;
    const displayName = short ? `-${rawName}` : `--${rawName}`;
    if (!name || (short && rawName.length !== 1)) {
      return { args, opts, error: `Unknown option: ${displayName}` };
    }
    if (!booleanOptions.has(name) && !valueOptions.has(name)) {
      return { args, opts, error: `Unknown option: ${displayName}` };
    }
    if (booleanOptions.has(name)) {
      if (equals !== -1) return { args, opts, error: `${displayName} does not take a value.` };
      opts[name] = true;
      continue;
    }
    let value;
    if (equals !== -1) {
      value = token.slice(equals + 1);
    } else {
      const next = argv[index + 1];
      if (!next || next.startsWith("-")) {
        return { args, opts, error: `${displayName} requires a value.` };
      }
      value = next;
      index += 1;
    }
    if (!value) return { args, opts, error: `${displayName} requires a value.` };
    opts[name] = value;
  }
  return { args, opts };
}

export default { parseArgs };
