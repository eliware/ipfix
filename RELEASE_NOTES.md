# Release Notes

## 19.0.0 — 2026-12-12

### Added

- Restructure the CLI on the current shared baseline and integrate the read-only `ipfixd` client.
- Add shared logging, redaction, process error handling, and signal cleanup.

### Changed

- Update package metadata, validation scripts, specifications, and documentation for `@eliware/ipfix`.
- Preserve the existing commands, filters, JSON output, exports, events, and shell completions.
- Add shared CI, npm publishing, and Knit deployment workflows for the rebuilt package.
- Refine command help, option checks, JSON errors, and shell completions.
- Document CLI findings, command defaults, options, and exit codes.
- Apply the 15-second request timeout to initialization and hide URL credentials in CLI output.
- Apply the 15-second request timeout while event streams connect.

## 0.1.2 — 2026-08-13

### Changed

- Replace environment-specific examples with sanitized test fixtures.
- Add cross-platform CI validation for Linux and Windows.
- Prevent npm publishing without a `v*` version tag.
