# @teamnedbot/utils

General-purpose shared utilities.

## Installation

This package is part of the [`@teamnedbot` packages monorepo](https://github.com/TeamNedBot/packages).

## Usage

```ts
import {
    Snowflake,
    Stopwatch,
    formatBytes,
    camelCase,
} from "@teamnedbot/utils";

const snowflakes = new Snowflake({ epoch: 1735689600000, workerId: 0 });
const id = snowflakes.generate();
const date = snowflakes.deconstruct(id);

const stopwatch = new Stopwatch().start();
const elapsed = stopwatch.stop();

const size = formatBytes(1024);
const name = camelCase("nedbot utilities");
```

A snowflake worker ID must be unique among generators that share the same epoch. Worker IDs range from `0` to `1023`. The generator uses a 41-bit timestamp, 10-bit worker ID and 12-bit sequence.

## Exports

- `Snowflake` generates and deconstructs snowflake IDs using a configured epoch and worker ID.
- `Stopwatch` measures elapsed time.
- `formatBytes` formats byte counts using binary units.
- String helpers convert between common naming conventions, capitalise the first letter, replace the final comma in a list, and truncate strings.
