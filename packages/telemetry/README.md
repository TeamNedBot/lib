# @teamnedbot/telemetry

OpenTelemetry metrics and distributed tracing for Node.js applications.

## Installation

```bash
npm install @teamnedbot/telemetry
```

## Usage

Create one telemetry instance for each application process. Supply the application's logger and a stable service name.

```ts
import { Logger } from "@teamnedbot/logger";
import { Telemetry } from "@teamnedbot/telemetry";

const logger = new Logger({ source: "NedBot API" });
const telemetry = new Telemetry({
    logger,
    serviceName: "nedbot-api",
    serviceVersion: "2.0.0",
    environment: "production",
    endpoint: "https://otel-collector.example.com",
});

await telemetry.start();

const tracer = telemetry.getTracer();
const meter = telemetry.getMeter();
const requestCounter = meter.createCounter("http.server.requests");

requestCounter.add(1, { method: "GET", route: "/health", status_code: 200 });

await tracer.startActiveSpan("health-check", async (span) => {
    try {
        // Perform the operation being measured
    } finally {
        span.end();
    }
});

// During application shutdown:
await telemetry.shutdown();
```

## Configuration

| Option                 | Type                     | Description                                                                                                                                                |
| ---------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `logger`               | `Logger`                 | Required application logger. The package uses it directly and does not change its source or context.                                                       |
| `serviceName`          | `string`                 | Required OpenTelemetry service name.                                                                                                                       |
| `serviceVersion`       | `string`                 | Optional service version resource attribute.                                                                                                               |
| `environment`          | `string`                 | Optional deployment environment resource attribute.                                                                                                        |
| `endpoint`             | `string`                 | Base OTLP/HTTP endpoint. The package appends `/v1/traces` and `/v1/metrics`.                                                                               |
| `traceEndpoint`        | `string`                 | Optional full traces endpoint, overriding `endpoint`.                                                                                                      |
| `metricsEndpoint`      | `string`                 | Optional full metrics endpoint, overriding `endpoint`.                                                                                                     |
| `headers`              | `Record<string, string>` | Optional headers sent to both OTLP exporters, commonly used for authentication.                                                                            |
| `metricExportInterval` | `number`                 | Optional metric export interval in milliseconds.                                                                                                           |
| `enabled`              | `boolean`                | Set to `false` to disable telemetry without starting the SDK. Defaults to enabled.                                                                         |
| `sdk`                  | `NodeSDKConfiguration`   | Additional Node SDK configuration, including instrumentation and sampling configuration. Package-managed resource and exporters cannot be overridden here. |

When no endpoint is supplied, the OpenTelemetry exporters use their standard environment-variable configuration and default endpoint. See the [OpenTelemetry exporter documentation](https://opentelemetry.io/docs/languages/js/exporters/) for details.

## Lifecycle

- Call `start()` once during application startup, before loading modules that need automatic instrumentation.
- Use `getTracer()` to create spans and `getMeter()` to record metrics.
- Call `flush()` when pending telemetry must be exported before continuing.
- Call `shutdown()` during graceful application shutdown to flush and close the SDK.
- Call `start()` before using telemetry if `enabled` is not `false`.

The package does not install automatic instrumentation packages. Applications can add the instrumentation libraries they need and pass their instrumentation instances through `sdk.instrumentations`. Instrumentation must be initialised before the libraries it instruments are loaded. ESM applications may require the OpenTelemetry instrumentation loader hook for automatic instrumentation.

## Export and backend

The package exports traces and metrics over OTLP/HTTP. It is backend-neutral and can send data to an OpenTelemetry Collector or a compatible managed provider, including Grafana Cloud. The collector or backend is responsible for routing and storing the data.

OpenTelemetry's JavaScript logs SDK is still under development, so this package does not replace the application's logger or provide a separate telemetry logging pipeline. Continue using `@teamnedbot/logger` for application logs.
