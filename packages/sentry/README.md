# @teamnedbot/sentry

Node.js error reporting and tracing through the official Sentry SDK.

## Installation

This package is part of the [`@teamnedbot/lib` monorepo](https://github.com/TeamNedBot/lib).

## Usage

Initialise Sentry as early as possible in the application startup sequence:

```ts
import { Sentry } from "@teamnedbot/sentry";
import { Logger } from "@teamnedbot/logger";

const logger = new Logger({
    source: "NedBot",
});

const sentry = new Sentry({
    logger,
    dsn: config.sentry.dsn,
    environment: config.nodeEnv,
    release: `nedbot@${VERSION}`,
    sdk: {
        tracesSampleRate: 0.1,
    },
});

sentry.init();
```

The application controls whether Sentry should be enabled and supplies its DSN, environment, release and logger. The package does not set or override logger context.

## Capturing exceptions

```ts
sentry.capture(error, {
    source: "Gateway",
    context: "Interaction Handler",
    tags: {
        deployment: "prod",
    },
});
```

## Capturing messages

```ts
sentry.captureMessage("Gateway connection recovered", "info", {
    tags: {
        deployment: "prod",
    },
});
```

## Shutdown

Flush queued events before the application exits:

```ts
await sentry.close();
```

`close()` flushes pending events and disables the SDK. `flush()` can be used when the application needs to send pending events while keeping Sentry active.

## SDK configuration

Pass additional `@sentry/node` options through `sdk`. The package exposes the SDK's Node options except for `dsn`, `environment` and `release`, which are configured at the package level.

The Sentry SDK is process-global. Initialise it once per Node.js process and close it during shutdown.
