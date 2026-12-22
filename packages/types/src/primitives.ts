export type Awaitable<T> = T | PromiseLike<T>;

export type Nullable<T> = T | null;

export type Nullish<T> = T | null | undefined;

export type UnknownRecord = Record<string, unknown>;

export type JSONObject = { [key: string]: JSONValue };

export type JSONPrimitive = string | number | boolean | null;

export type JSONValue = JSONPrimitive | JSONObject | JSONValue[];

export type ValueOf<T> = T[keyof T];

export type ArrayElement<T extends readonly unknown[]> = T[number];

export type Prettify<T> = {
    [K in keyof T]: T[K];
} & {};