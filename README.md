<div align="center">
<img src="https://cdn.nedbot.org/icons/blue.png" width="112" alt="NedBot logo">

<h1>@TeamNedBot/lib</h1>
<p><strong>Shared packages for the NedBot ecosystem.</strong></p>

<p>
    <a href="https://discord.gg/pMQh2fdCV5"><img src="https://img.shields.io/badge/Discord-Join%20server-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Discord server"></a>
    <a href="https://github.com/TeamNedBot/lib"><img src="https://img.shields.io/github/stars/TeamNedBot/lib?style=for-the-badge&logo=github&label=Stars" alt="GitHub stars"></a>
    <a href="https://github.com/TeamNedBot/lib/fork"><img src="https://img.shields.io/github/forks/TeamNedBot/lib?style=for-the-badge&logo=github&label=Forks" alt="GitHub forks"></a>
</p>
<p>
    <a href="https://github.com/TeamNedBot/lib/issues"><img src="https://img.shields.io/github/issues/TeamNedBot/lib?style=flat-square&logo=github" alt="GitHub issues"></a>
    <a href="https://github.com/TeamNedBot/lib/blob/master/LICENSE"><img src="https://img.shields.io/github/license/TeamNedBot/lib?style=flat-square" alt="License"></a>
    <a href="https://github.com/TeamNedBot/lib/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/TeamNedBot/lib/ci.yml?branch=master&style=flat-square&logo=githubactions&label=CI" alt="CI status"></a>
    <a href="https://github.com/TeamNedBot/lib/commits/master"><img src="https://img.shields.io/github/last-commit/TeamNedBot/lib?style=flat-square&logo=git" alt="Last commit"></a>
</p>
</div>

---

## Overview

`lib` is the monorepo for shared libraries used across the NedBot ecosystem. It uses npm workspaces to manage independently buildable packages from one repository.

## Installation

Each package is published publicly to the npm registry. Individual package manifests are publishable and configure public access. The root monorepo package remains private and is not published.

Install packages from an application with `npm install @teamnedbot/<package>`, using the package name shown below. Package dependencies are installed automatically by npm.

## Packages

| Package                                           | Purpose                                                                                               |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| [`@teamnedbot/types`](packages/types)             | Shared TypeScript utility types for packages and applications                                         |
| [`@teamnedbot/constants`](packages/constants)     | Shared constants, enums and standardised values                                                       |
| [`@teamnedbot/config`](packages/config)           | Read and validate application configuration from environment variables or another string-based source |
| [`@teamnedbot/utils`](packages/utils)             | General-purpose utilities                                                                             |
| [`@teamnedbot/logger`](packages/logger)           | Structured logging, child loggers and terminal formatting                                             |
| [`@teamnedbot/http-client`](packages/http-client) | Shared HTTP client, retries, timeouts and error handling                                              |
| [`@teamnedbot/postgresql`](packages/postgresql)   | PostgreSQL connection-pool management with Drizzle ORM integration                                    |
| [`@teamnedbot/redis`](packages/redis)             | Redis connection management and shared Redis utilities                                                |
| [`@teamnedbot/sentry`](packages/sentry)           | Node.js error reporting and tracing through the official Sentry SDK                                   |
| [`@teamnedbot/telemetry`](packages/telemetry)     | OpenTelemetry metrics and distributed tracing for Node.js applications                                |
| [`@teamnedbot/scheduler`](packages/scheduler)     | Redis-backed distributed scheduling for delayed and recurring jobs                                    |

## Requirements

- Node.js 22 or later
- npm (lockfile version managed by the Node.js 22 npm release)

## Development

Install the repository dependencies from the root:

```bash
npm ci
```

Run linting across the repository:

```bash
npm run lint
npm run lint:strict
```

Build all TypeScript workspace packages:

```bash
npm run build
```

Run the package tests:

```bash
npm test
```

Clean generated build output:

```bash
npm run clean
```
