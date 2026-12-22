# @teamnedbot/constants

Shared constants, enums and standardised values.

## Installation

This package is part of the [`@teamnedbot` packages monorepo](https://github.com/TeamNedBot/packages).

## Usage

```ts
import { DEPLOYMENTS } from "@teamnedbot/constants";

const deployment = DEPLOYMENTS.PROD;
```

## Exports

### `DEPLOYMENTS`

Identifiers for the known NedBot deployments.

| Property  | Value     | Purpose                      |
| --------- | --------- | ---------------------------- |
| `PROD`    | `prod`    | Production deployment        |
| `PREMIUM` | `premium` | Premium deployment           |
| `BETA`    | `beta`    | Beta deployment              |
| `LOCAL`   | `local`   | Local development deployment |
