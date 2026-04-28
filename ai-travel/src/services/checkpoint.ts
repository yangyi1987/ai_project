import pg from "pg";
import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import { env } from "@/config/env.js";

let pool: pg.Pool | null = null;
let checkpointer: PostgresSaver | null = null;

export async function getCheckpointer(): Promise<PostgresSaver> {
  if (!checkpointer) {
    pool = new pg.Pool({ connectionString: env.DATABASE_URL });
    checkpointer = new PostgresSaver(pool);
    await checkpointer.setup();
  }
  return checkpointer;
}

export async function closeDatabase(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
    checkpointer = null;
  }
}
