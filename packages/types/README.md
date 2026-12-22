# @teamnedbot/types

Shared TypeScript utility types for packages and applications.

## Installation

This package is part of the [`@teamnedbot/lib` monorepo](https://github.com/TeamNedBot/lib).

## Usage

```ts
import type { Awaitable, JSONValue, Nullable } from "@teamnedbot/types";

function loadSettings(): Awaitable<Nullable<JSONValue>> {
    return null;
}
```

## Exports

| Type              | Description                                                            |
| ----------------- | ---------------------------------------------------------------------- |
| `Awaitable<T>`    | A value that may be returned directly or through a promise-like object |
| `Nullable<T>`     | A value that may also be `null`                                        |
| `Nullish<T>`      | A value that may also be `null` or `undefined`                         |
| `UnknownRecord`   | An object with string keys and values of unknown type                  |
| `JSONObject`      | A JSON object whose values are valid JSON values                       |
| `JSONPrimitive`   | A JSON scalar: string, number, boolean or null                         |
| `JSONValue`       | Any valid JSON value                                                   |
| `ValueOf<T>`      | The union of the value types of an object type                         |
| `ArrayElement<T>` | The element type of an array or tuple type                             |
| `Prettify<T>`     | A mapped type that displays an intersection as a flattened object type |

All exports are type-only. This package has no runtime dependencies or runtime API.
