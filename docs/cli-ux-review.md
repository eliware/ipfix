# CLI UX notes

This inspection checked command discovery, options, output, errors, configuration, examples, and shell completions.

## Findings

1. Boolean flags could consume a command that followed them. For example, `ipfix --json summary` failed to select the `summary` command.
2. Unknown options were accepted and ignored. A misspelled filter could produce an unfiltered request.
3. Every command displayed the same help text. The output listed options that did not apply to the selected command.
4. Error logs could appear on stdout with JSON results. Scripts could receive diagnostics beside result data.
5. Shell completions listed commands and some global options. They omitted filters, flow lookup, config actions, and format values.
6. The `--jq` option selected a dot path. Its name could suggest support for the full jq language.

## Changes

- Parse boolean flags without consuming command names. Accept options before or after the command.
- Reject unknown options, missing values, unexpected arguments, unsupported formats, and options that do not apply to a command.
- Show command-specific syntax, arguments, filters, defaults, and output options.
- Send errors to stderr. Keep stdout for results. Include an HTTP status in structured JSON errors.
- Add filters, actions, format values, and option values to Bash, Fish, PowerShell, and Zsh completions.
- Document that `--jq` supports dot paths and array selection, not jq programs.
- Keep the current human-readable summary and flow layouts. They show the fields that the API response provides.

## Verification

Run `npm test` to check help, arguments, outputs, errors, and shell files.
Install the package tarball in a temporary consumer to verify its executable and a read-only API request.

Run `npm run pack` in the repository to create the tarball.
Run `npm install <tarball-path>` in a temporary consumer directory.
Run `npx ipfix --version` to verify the executable.
Run `npx ipfix ready --json` with `IPFIX_URL` set to a test daemon URL.
