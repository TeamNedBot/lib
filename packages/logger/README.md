# @teamnedbot/logger

Logging, child loggers, transports and formatting.

This package is part of the [`@teamnedbot` packages monorepo](https://github.com/TeamNedBot/packages).

## Installation

```bash
npm install @teamnedbot/logger
```

## Usage

```ts
import { Logger } from "@teamnedbot/logger";

const logger = new Logger({ level: "debug" });
const child = logger.child({ source: "API", context: "Auth Service" });

child.info("Service started");
child.error(new Error("Request failed"));
```

## API

- `Logger` creates a logger with a configurable log level, timestamp format and metadata.
- `Logger.child()` creates a logger that inherits its parent's settings.
- `error()`, `warn()`, `info()`, `debug()` and `verbose()` write messages at their respective levels.

The default timestamp format is `YYYY-MM-DD HH:mm:ss` and uses local time. Supported format tokens are `YYYY`, `MM`, `DD`, `HH`, `mm` and `ss`.
