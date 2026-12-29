# [![eliware.org](https://eliware.org/logos/brand.png)](https://discord.gg/M6aTR9eTwN)

## @eliware/ipfix [![npm](https://img.shields.io/npm/v/@eliware/ipfix)](https://www.npmjs.com/package/@eliware/ipfix) [![License](https://img.shields.io/github/license/eliware/ipfix)](https://github.com/eliware/ipfix/blob/main/LICENSE) [![CI](https://github.com/eliware/ipfix/actions/workflows/ci.yaml/badge.svg)](https://github.com/eliware/ipfix/actions/workflows/ci.yaml)

Read-only command-line client for querying and exporting network-flow data from the `ipfixd` API.

## Table of Contents

- [Features](#features)
- [Requirements](#requirements)
- [Setup](#setup)
- [Usage](#usage)
- [Development](#development)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [Security](#security)
- [Configuration](#configuration)
- [Commands](#commands)
- [Exit codes](#exit-codes)
- [Support](#support)
- [Links](#links)
- [License](#license)

## Features

The CLI reads health, readiness, flow, inventory, metrics, and diagnostic data from `ipfixd`.
It supports filters, JSON output, exports, and server-sent event streams.
Package keywords are `api-client`, `cli`, `csv`, `enterprise-linux`, `flow-data`, `ipfix`, `json`, and `network-telemetry`.

## Requirements

Use Node.js 26 or later. Run `npm test` to validate the repository.

## Setup

Install the published package with `npm install --global @eliware/ipfix`. Configure the daemon URL with `ipfix init https://collector.example.invalid`.

## Usage

Run `ipfix --help` for commands and options. Read the [CLI guide](docs/cli-guide.md), [documentation index](docs/README.md), and [release notes](RELEASE_NOTES.md).

## Development

Read [AGENTS.md](AGENTS.md) and the [specifications index](specs/README.md) before changing files. Keep issue records in the repository that owns them.

## Testing

Run `npm test` to run the aggregate test suite. Run `npm run lint`, `npm run audit`, `npm run format`, `npm run format:check`, and `npm run pack` separately.

## Troubleshooting

If the CLI reports missing configuration, run `ipfix init <url>` or set `IPFIX_URL`. If a request fails, check daemon readiness and use `--json` to inspect its error output.

## Security

Keep credentials, secret values, private data, and runtime state out of Git. The CLI makes read-only API requests except for writing or removing local configuration.

## Configuration

The CLI reads `IPFIX_URL` or the URL in `~/.ipfix/config.json`. `IPFIX_URL` has no default and is required for API commands. The `ipfix init <url>` command accepts an absolute HTTP or HTTPS URL without credentials, checks `/ready`, and writes the URL to that file. It creates the config directory with mode `0700` and the file with mode `0600` on POSIX systems.

## Commands

Run `ipfix --help` for the complete command list. See the [CLI guide](docs/cli-guide.md) for command examples and output details.

## Exit codes

The CLI returns `0` when a command succeeds. It returns `1` when an API request or configuration operation fails. It returns `2` when a command, argument, URL, or config action is invalid.

## Support

For help, questions, or to chat with the author and community, visit:

[![Discord](https://eliware.org/logos/discord_96.png)](https://discord.gg/M6aTR9eTwN)[![eliware.org](https://eliware.org/logos/eliware_96.png)](https://discord.gg/M6aTR9eTwN)

**[eliware.org on Discord](https://discord.gg/M6aTR9eTwN)**

## Links

- [Home Page](https://eliware.org)
- [GitHub Org](https://github.com/eliware)
- [GitHub Repo](https://github.com/eliware/ipfix)
- [Bug Reports](https://github.com/eliware/ipfix/issues)
- [npm](https://www.npmjs.com/package/@eliware/ipfix)
- [Discord](https://discord.gg/M6aTR9eTwN)

## License

[MIT © eliware](LICENSE)
