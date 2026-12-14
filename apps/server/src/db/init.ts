import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { SEED_POLL, SEED_DEMO_VOTES } from "./seed.js";

import { pool, redis } from "./clients.js";

const schemaPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "schema.sql",
);

await pool.query(await readFile(schemaPath, "utf8"));

await pool.query(
  "INSERT INTO polls (id, question) VALUES ($1, $2) ON CONFLICT DO NOTHING",
  [SEED_POLL.id, SEED_POLL.question],
);

for (const [position, option] of SEED_POLL.options.entries()) {
  await pool.query(
    `INSERT INTO poll_options (poll_id, id, label, position)
     VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`,
    [SEED_POLL.id, option.id, option.label, position],
  );
}

for (const [optionId, votes] of Object.entries(SEED_DEMO_VOTES)) {
  await pool.query(
    `INSERT INTO votes (poll_id, option_id, user_id)
     SELECT $1, $2, 'demo-' || $2 || '-' || n FROM generate_series(1, $3::int) AS n
     ON CONFLICT DO NOTHING`,
    [SEED_POLL.id, optionId, votes],
  );
}
await redis.del(`poll:${SEED_POLL.id}:counts`);

console.log("db ready");
await pool.end();
redis.disconnect();