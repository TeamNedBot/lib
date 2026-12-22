# @teamnedbot/redis

Redis connection management and shared Redis utilities.

## Installation

```bash
npm install @teamnedbot/redis
```

## Usage

```ts
import { Redis } from "@teamnedbot/redis";

const redis = new Redis({
    logger,
    socket: {
        host: "127.0.0.1",
        port: 6379,
    },
    database: 0,
});

await redis.connect();

const client = redis.require();
await client.set("example", "value");

const status = await redis.status();

await redis.disconnect();
```

A Redis URL can be supplied instead of individual connection settings:

```ts
const redis = new Redis({
    logger,
    url: "redis://localhost:6379/0",
});
```

The application owns the logger and its source/context. This package uses the supplied logger directly and does not create a package-specific context.

## Pub/Sub

Subscriptions use a dedicated duplicate connection so the main client remains available for regular commands:

```ts
await redis.subscribe("events", async (message) => {
    // Handle message
});

await redis.publish("events", JSON.stringify({ type: "ready" }));
```

## Lifecycle

- `connect()` opens the client. Concurrent calls share the same connection attempt.
- `connected` indicates whether the client is ready.
- `require()` returns the connected client or throws when unavailable.
- `status()` returns connection state and ping latency.
- `disconnect()` closes both the main and subscriber connections.
- `client` and `subscriber` expose the underlying node-redis clients when direct access is needed.

The application is responsible for deciding whether Redis is optional, when to connect, and how connection failures affect startup.
