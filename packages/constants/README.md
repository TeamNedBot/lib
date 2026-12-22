# @teamnedbot/constants

Shared constants, enums and standardised values.

## Installation

```bash
npm install @teamnedbot/constants
```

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
