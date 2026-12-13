import argumentParser from "./args.mjs";

export default function parseArguments(argv) {
  const { args, opts } = argumentParser.parseArgs(argv);
  if (!argv.length) return { type: "usage" };
  if ((opts.help || opts.h) && !args.length) return { type: "help" };
  if ((opts.version || opts.v) && argv.length === 1) return { type: "version" };
  if (!args.length) return { type: "unknown", argument: argv[0] };
  return { type: "command", args, opts };
}
