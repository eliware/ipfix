# AGENTS.md

## Project

See README.md for repository purpose, ownership, and scope.

## Scope and boundaries

Keep requirements in their authoritative specifications.

## Layout

Use README.md and specs/README.md to find maintained files.

## Development

Give each source and test module one cohesive purpose.

## Validation

Use Node.js 26 or later and native ESM for maintained JavaScript modules.
Run npm test for aggregate validation.
Run npm run lint for lint checks.
Run npm run audit for dependency checks.
Run npm run format to format files.
Run npm run format:check to check formatting.

Run npm run pack to validate package contents.

## Security

Keep credentials, secret values, private data, and runtime state out of Git.

## Changes

Keep each source and test module focused on one responsibility.
Update RELEASE_NOTES.md for each user-visible change.

## Application

Run focused tests first during development.
Run one test file with `npm test -- tests/path/to/example.test.mjs`.
Run multiple test files with `npm test -- tests/path/to/first.test.mjs tests/path/to/second.test.mjs`.
Prevent repeated full-suite runs during development.
Run the full `npm test` suite for final validation before a commit.

## CLI

Keep `--help` and `--version` read-only.
Document each command, argument, default, error, and exit code.
Keep API access read-only.
Use @eliware/common for logging, redaction, process errors, and signal cleanup.
Keep shell completions aligned with the public command and option names.
