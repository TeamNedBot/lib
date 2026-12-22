# @teamnedbot/postgresql

PostgreSQL connection-pool management with Drizzle ORM integration.

This package owns a `pg.Pool` and exposes a typed Drizzle database instance. Each application defines and owns its own Drizzle schemas and tables, then passes them into this package. Application-specific migrations, stores, structures and caching behaviour remain with the consuming application or framework.

## Installation

```bash
npm install @teamnedbot/postgresql
```

## Usage

```ts
import { PostgreSQL } from "@teamnedbot/postgresql";
import { Logger } from "@teamnedbot/logger";
import { fileURLToPath } from "node:url";
import { SchemaLoader } from "./utils/SchemaLoader.js";

const logger = new Logger({ context: "Database Service" });

const directory = fileURLToPath(new URL("./schemas/", import.meta.url));
const { schema, tables } = await new SchemaLoader(
    ned,
    logger,
    directory,
).load();

const database = new PostgreSQL({
    logger,
    onError: (error) => ned.reportError(error),
    connection: {
        host: process.env.POSTGRES_HOST,
        port: Number(process.env.POSTGRES_PORT ?? 5432),
        user: process.env.POSTGRES_USERNAME,
        password: process.env.POSTGRES_PASSWORD,
        database: process.env.POSTGRES_DATABASE,
        ssl:
            process.env.POSTGRES_SSL === "true"
                ? { rejectUnauthorized: false }
                : false,
        application_name: "NedBot API",
        keepAlive: true,
        keepAliveInitialDelayMillis: 10000,
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000,
    },
    schema,
});

await database.connect();

const result = await database.db.select().from(schema.users);

await database.disconnect();
```

## Application schemas

Schema files belong to the consuming application. Keep each table definition in its own file; the schemas directory should contain only those definition files, not an `index.ts` barrel file. The application’s `SchemaLoader` discovers and loads the files, combines their exports into a schema object, and passes that object to `PostgreSQL`.

```text
services/
└── DatabaseService/
    ├── index.ts
    ├── utils/
    │   └── SchemaLoader.ts
    └── schemas/
        ├── guilds.ts
        ├── users.ts
        └── members.ts
```

Each schema module exports its table definition (or a factory returning an object of table definitions). `SchemaLoader` is responsible for discovering the modules, validating and combining the tables, and returning the schema object. The service then passes that object to this package when constructing `PostgreSQL`.

## Transactions

```ts
await database.transaction(async (transaction) => {
    await transaction.insert(schema.users).values({
        id: "123",
        username: "example",
    });
});
```

## Multiple databases

Create one instance per database. Each instance owns its own pool and Drizzle client. Each application can pass its own schema definitions to the corresponding instance.

```ts
const apiDatabase = new PostgreSQL({
    logger,
    onError: (error) => ned.reportError(error),
    connection: apiConnection,
    schema: apiSchema,
});

const botDatabase = new PostgreSQL({
    logger,
    onError: (error) => ned.reportError(error),
    connection: botConnection,
    schema: botSchema,
});
```

## API

- `pool` - underlying `pg.Pool`
- `db` - Drizzle `NodePgDatabase`
- `connect()` - verifies connectivity
- `transaction(callback)` - executes a Drizzle transaction
- `status()` - reports pool state and counts
- `disconnect()` - closes the pool
- `onError` - required callback for asynchronous pool errors; the application decides how to report them

The caller is responsible for calling `disconnect()` during application shutdown.

Pool errors that occur asynchronously are passed to `onError`. Connection and query operations continue to reject their promises when they fail. The application owns error reporting; this package does not log errors.
