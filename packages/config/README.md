# @teamnedbot/config

Read and validate application configuration from environment variables or another string-based source.

## Installation

This package is part of the [`@teamnedbot` packages monorepo](https://github.com/TeamNedBot/packages).

## Usage

```ts
import { Config } from "@teamnedbot/config";

const config = new Config(process.env);

const port = config.getPositiveInteger("PORT", 3000);
const debug = config.getBoolean("DEBUG", false);
const databaseUrl = config.getRequiredString("DATABASE_URL");
```

The package does not load `.env` files or define application-specific settings. Load environment variables in the application entry point, then pass the source to `Config`.

## Methods

| Method                                  | Description                                             |
| --------------------------------------- | ------------------------------------------------------- |
| `has(key)`                              | Checks whether a value is present                       |
| `getString(key, fallback?)`             | Reads a string                                          |
| `getRequiredString(key)`                | Reads a required, non-empty string                      |
| `getBoolean(key, fallback?)`            | Reads `true`/`false`, `1`/`0`, `yes`/`no` or `on`/`off` |
| `getNumber(key, fallback?)`             | Reads a finite number                                   |
| `getInteger(key, fallback?)`            | Reads a safe integer                                    |
| `getPositiveInteger(key, fallback?)`    | Reads an integer greater than zero                      |
| `getNonNegativeInteger(key, fallback?)` | Reads an integer greater than or equal to zero          |
| `getArray(key, fallback?, separator?)`  | Splits a value and trims empty entries                  |
| `getEnum(key, values, fallback?)`       | Restricts a value to a supplied list                    |

Invalid values throw `ConfigError`, which includes the environment variable name in its `key` property.
