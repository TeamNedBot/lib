# @teamnedbot/http-client

Shared HTTP client, retries, timeouts and error handling.

This package is part of the [`@teamnedbot` packages monorepo](https://github.com/TeamNedBot/lib).

## Installation

```bash
npm install @teamnedbot/http-client
```

## Usage

```ts
import { HTTPClient } from "@teamnedbot/http-client";
import { Logger } from "@teamnedbot/logger";

const http = new HTTPClient({
    logger: new Logger(),
    userAgent: "NedBot/1.0",
    timeout: 10_000,
});

const response = await http.get<{ status: string }>(
    "https://example.com/api/status",
    {
        query: { deployment: "prod" },
    },
);

console.log(response.status, response.data);
```

## Configuration

| Option             | Description                                                      | Default                                  |
| ------------------ | ---------------------------------------------------------------- | ---------------------------------------- |
| `logger`           | Required logger used for request messages                        | —                                        |
| `userAgent`        | User-Agent header sent with every request                        | —                                        |
| `timeout`          | Request timeout in milliseconds; `0` disables it                 | `0`                                      |
| `retries`          | Number of retries for eligible requests                          | `0`                                      |
| `retryDelay`       | Base retry delay in milliseconds; increases linearly per attempt | `500`                                    |
| `retryStatusCodes` | HTTP statuses that trigger a retry                               | `408`, `429`, `500`, `502`, `503`, `504` |

## Methods

- `request(method, url, data?, config?)`
- `get(url, config?)`
- `post(url, data?, config?)`
- `put(url, data?, config?)`
- `patch(url, data?, config?)`
- `delete(url, config?)`
- `head(url, config?)`
- `options(url, config?)`

Request configuration supports `headers`, `params`, `query`, `timeout`, `signal`, `retries`, `retryDelay` and `retryStatusCodes`. `query` is an alias for `params`; explicit `params` takes precedence.

Responses include `data`, `status`, `statusText`, `headers` and the final response `url`. JSON response bodies are parsed automatically. HTTP error statuses are returned normally rather than thrown.

Retries are limited to `GET`, `HEAD`, `OPTIONS`, `PUT` and `DELETE` to avoid automatically repeating non-idempotent `POST` and `PATCH` requests. Network errors and configured status codes are retried for eligible methods.
