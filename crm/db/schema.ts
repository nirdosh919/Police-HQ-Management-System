import {
  sqliteTable,
  text,
  integer,
  primaryKey,
} from "drizzle-orm/sqlite-core";

// One immutable stream per signed-in workspace. A unique revision also protects
// against lost updates from a second browser or concurrent request.
export const changes = sqliteTable(
  "changes",
  {
    owner: text("owner").notNull(),
    revision: integer("revision").notNull(),
    happened: text("happened").notNull(),
    payload: text("payload").notNull(),
  },
  (t) => [primaryKey({ columns: [t.owner, t.revision] })],
);
