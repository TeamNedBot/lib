<div align="center">
<img src="https://cdn.nedbot.org/icons/blue.png" width="112" alt="NedBot logo">

<h1>@TeamNedBot/packages</h1>
<p><strong>Shared packages for the NedBot ecosystem.</strong></p>

<p>
    <a href="https://discord.gg/pMQh2fdCV5"><img src="https://img.shields.io/badge/Discord-Join%20server-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Discord server"></a>
    <a href="https://github.com/TeamNedBot/packages"><img src="https://img.shields.io/github/stars/TeamNedBot/packages?style=for-the-badge&logo=github&label=Stars" alt="GitHub stars"></a>
    <a href="https://github.com/TeamNedBot/packages/fork"><img src="https://img.shields.io/github/forks/TeamNedBot/packages?style=for-the-badge&logo=github&label=Forks" alt="GitHub forks"></a>
</p>
<p>
    <a href="https://github.com/TeamNedBot/packages/issues"><img src="https://img.shields.io/github/issues/TeamNedBot/packages?style=flat-square&logo=github" alt="GitHub issues"></a>
    <a href="https://github.com/TeamNedBot/packages/blob/master/LICENSE"><img src="https://img.shields.io/github/license/TeamNedBot/packages?style=flat-square" alt="License"></a>
    <a href="https://github.com/TeamNedBot/packages/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/TeamNedBot/packages/ci.yml?branch=master&style=flat-square&logo=githubactions&label=CI" alt="CI status"></a>
    <a href="https://github.com/TeamNedBot/packages/commits/master"><img src="https://img.shields.io/github/last-commit/TeamNedBot/packages?style=flat-square&logo=git" alt="Last commit"></a>
</p>
</div>

---

## Overview

`packages` is the monorepo for shared libraries used across the NedBot ecosystem. It uses npm workspaces to manage independently buildable packages from one repository.

## Packages

| Package                                       | Purpose                                                                                               |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| [`@teamnedbot/constants`](packages/constants) | Shared constants, enums and standardised values                                                       |
| [`@teamnedbot/config`](packages/config)       | Read and validate application configuration from environment variables or another string-based source |
| [`@teamnedbot/utils`](packages/utils)         | General-purpose utilities                                                                             |
| [`@teamnedbot/logger`](packages/logger)       | Logging, child loggers, transports and formatting                                                     |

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
