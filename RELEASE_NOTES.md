# Release Notes

## 27.0.0 — 2026-12-29

### Added

- Add Enterprise Linux to package keywords.

### Changed

- Update the shared runtime and test dependencies to version 27.0.0.
- Limit documented platform support to Enterprise Linux.
- Use notification-only Knit workflows for pushes and version tags.
- Use lowercase @eliware package names in reader-facing guidance.

### Fixed

- Keep API requests on the configured base URL and reject encoded path traversal.
- Process complete server-sent events at stream end and support CR, LF, and CRLF line endings.
- Cancel event streams after malformed JSON or 15 seconds without new data.
- Return exit code 2 for invalid event-window values.
- Apply dot-path selection to template input.
- Redact credentials from URLs inside text and saved configuration output.
- Document the current package validation commands and CLI behavior.

## 24.0.0 — 2026-12-21

### Changed

- Update the shared runtime and test dependencies to version 24.0.0.

## 21.0.0 — 2026-12-19

### Changed

- Update the shared runtime dependency to version 21.0.0.

### Fixed

- Include resource filters in IP enrichment requests.
- Reject absolute API paths during argument validation.
- Encode selected strings when the CLI requests JSON output.

## 20.1.0 — 2026-12-17

### Changed

- Update the shared runtime dependency to version 20.1.0.

### Fixed

- Reject unexpected positional arguments for `ipfix enrich`.

## 19.2.0 — 2026-12-16

### Changed

- Update the shared test dependency and its scoped dependency overrides.

## 19.0.0 — 2026-12-13

### Added

- Add command-specific help and shell completions for commands, filters, config actions, flow lookup, and output options.
- Add configuration commands, flow lookup, IP enrichment, event streaming, and read-only API access.
- Support JSON output, dot-path selection, templates, and resource filters.
- Include the command name in structured JSON errors.

### Breaking changes

- Require Node.js 26 or later. Upgrade Node.js before installing this release.
- Reject unknown options and unexpected arguments. Remove them from scripts before upgrading.

### Changed

- Reject options that do not apply to a command, missing values, and unsupported formats.
- Send errors to stderr and keep command results on stdout.

### Fixed

- Apply the 15-second timeout to readiness checks and event stream connections.
- Replace URL usernames and passwords with `REDACTED` in formatted CLI output.
- Request `/ready` for readiness checks and accept the daemon's `status: ready` response during initialization.

## 0.1.2 — 2026-08-13

### Changed

- Replace environment-specific examples with sanitized test fixtures.
- Add cross-platform CI validation for Linux and Windows.
- Prevent npm publishing without a `v*` version tag.
