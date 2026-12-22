# @teamnedbot/scheduler

Redis-backed distributed scheduling for delayed and recurring jobs.

## Installation

```bash
npm install @teamnedbot/scheduler
```

## Usage

The scheduler uses an existing connected `@teamnedbot/redis` instance. Every process that should be able to execute a job must register the same handler name before starting its scheduler.

```ts
import { Redis } from "@teamnedbot/redis";
import { Scheduler } from "@teamnedbot/scheduler";

const redis = new Redis({
    logger,
    onError: (error) => ned.reportError(error),
    url: config.getRequiredString("REDIS_URL"),
});

await redis.connect();

const scheduler = new Scheduler({
    redis,
    logger,
    onError: (error) => ned.reportError(error),
    namespace: "nedbot:prod",
    concurrency: 5,
});

scheduler.register("send-reminder", async (data, context) => {
    await reminderService.send(data);
});

await scheduler.start();

const jobId = await scheduler.schedule(
    "send-reminder",
    {
        userId: "123456789012345678",
    },
    {
        delay: 60_000,
        maxRetries: 3,
        retryDelay: 5_000,
    },
);
```

## Scheduling jobs

Schedule a one-off job for a specific time:

```ts
await scheduler.schedule("send-reminder", data, {
    runAt: new Date("2027-01-01T12:00:00Z"),
});
```

Schedule a recurring interval (minimum one second):

```ts
await scheduler.schedule("refresh-cache", null, {
    interval: 60_000,
});
```

Schedule a recurring cron expression:

```ts
await scheduler.schedule("daily-report", null, {
    cron: "0 9 * * *",
    timezone: "Europe/London",
});
```

Cron jobs are initially scheduled for their next matching time. Interval jobs schedule their next run after the previous execution finishes, avoiding overlapping executions of the same recurring job.

## API

- `register(name, handler)` registers the local handler for a job name.
- `unregister(name)` removes a local handler.
- `schedule(name, data, options)` persists a one-off or recurring job in Redis and returns its ID.
- `cancel(id)` removes a pending job. It does not interrupt a handler that is already executing.
- `start()` begins polling Redis for due jobs.
- `stop()` stops polling and waits for currently executing handlers to finish.

`JobSchedule` supports `id`, `runAt`, `delay`, `interval`, `cron`, `timezone`, `maxRetries` and `retryDelay`. `runAt` accepts a `Date` or Unix timestamp in milliseconds. `interval` is in milliseconds. Cron expressions use the standard five-field format supported by Croner.

## Distributed execution

Jobs are stored in Redis under the configured namespace. A Redis Lua script atomically claims due jobs, and a processing lease prevents other scheduler instances from claiming the same job while it is running. The lease is renewed while a handler executes. If a worker exits unexpectedly, another instance can reclaim the job after its lease expires.

All participating instances must use the same Redis database and namespace, and register compatible handlers for the same job names. Use a distinct namespace for each independent environment or application.

The scheduler provides at-least-once execution. A process can fail after performing a side effect but before acknowledging completion, so handlers should be idempotent where possible. Jobs should contain serialisable data; pass identifiers and reload application records inside handlers rather than attempting to store functions or class instances.

## Error handling and logging

The application owns error reporting. The scheduler never logs errors itself; asynchronous scheduler and handler errors are forwarded through the required `onError` callback. Pass the application's `reportError()` method to log and report errors to Sentry when configured. Errors from `schedule()`, `start()` and `stop()` also reject to their caller.

The supplied logger is used directly for lifecycle information and does not receive a package-specific context.

## Lifecycle

Connect Redis before starting the scheduler. Stop the scheduler before disconnecting Redis during application shutdown. Each process may run a scheduler instance; Redis coordinates job claims across them.
