import { Client } from "https://deno.land/x/postgres@v0.17.0/mod.ts";
import { drizzle } from "https://esm.sh/drizzle-orm@0.29.0/postgres-js";
import postgres from "https://esm.sh/postgres@3.4.3";
import * as schema from "../shared/schema.ts";

const databaseUrl = Deno.env.get("DATABASE_URL");
if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

const sql = postgres(databaseUrl);
export const db = drizzle(sql, { schema });
