import type { PollView, Store, VoteResult } from "../store";
import { pool, redis } from "./clients";

type Aggregate = {
  question: string;
  lastUpdated: number;
  totalVotes: number;
  options: Array<{ id: string; label: string; count: number }>;
};

const cacheKey = (pollId: string) => `poll:${pollId}:counts`;

export class PgStore implements Store {
  async getPoll({
    pollId,
    userId = null,
  }: {
    pollId: string;
    userId?: string | null;
  }): Promise<PollView | null> {
    const [agg, voted] = await Promise.all([
      this.getAggregate(pollId),
      userId
        ? this.getUserVotes({ pollId, userId })
        : Promise.resolve(new Set<string>()),
    ]);
    if (!agg) return null;

    return {
      id: pollId,
      ...agg,
      options: agg.options.map((option) => ({
        ...option,
        userVotedForOption: voted.has(option.id),
      })),
    };
  }

  private async getAggregate(pollId: string): Promise<Aggregate | null> {
    const cached = await redis.get(cacheKey(pollId));
    if (cached) return JSON.parse(cached) as Aggregate;

    const poll = await pool.query<{
      question: string;
      last_updated_ms: number;
    }>(
      `SELECT question,
              (EXTRACT(EPOCH FROM last_updated) * 1000)::float8 AS last_updated_ms
         FROM polls WHERE id = $1`,
      [pollId],
    );

    if (poll.rowCount === 0) return null;

    const options = await pool.query<{
      id: string;
      label: string;
      count: number;
    }>(
      `SELECT o.id, o.label, COUNT(v.user_id)::int AS count
         FROM poll_options o
         LEFT JOIN votes v ON v.poll_id = o.poll_id AND v.option_id = o.id
        WHERE o.poll_id = $1
        GROUP BY o.id, o.label, o.position
        ORDER BY o.position`,
      [pollId],
    );

    const total = await pool.query<{ total: number }>(
      `SELECT COUNT(DISTINCT user_id)::int AS total FROM votes WHERE poll_id = $1`,
      [pollId],
    );

    const agg: Aggregate = {
      question: poll.rows[0].question,
      lastUpdated: poll.rows[0].last_updated_ms,
      totalVotes: total.rows[0].total,
      options: options.rows,
    };

    await redis.set(cacheKey(pollId), JSON.stringify(agg), "EX", 3600);
    return agg;
  }

  private async getUserVotes({ pollId, userId }: { pollId: string; userId: string }) {
    const result = await pool.query<{ option_id: string }>(
      `SELECT option_id FROM votes WHERE poll_id = $1 AND user_id = $2`,
      [pollId, userId],
    );
    return new Set(result.rows.map((row) => row.option_id));
  }

  private async findMissing({
    pollId,
    optionId,
  }: {
    pollId: string;
    optionId: string;
  }): Promise<"poll_not_found" | "option_not_found" | null> {
    const option = await pool.query(
      `SELECT 1 FROM poll_options WHERE poll_id = $1 AND id = $2`,
      [pollId, optionId],
    );
    if (option.rowCount) return null;

    const poll = await pool.query(`SELECT 1 FROM polls WHERE id = $1`, [
      pollId,
    ]);
    return poll.rowCount ? "option_not_found" : "poll_not_found";
  }

  private async write({
    pollId,
    sql,
    params = [],
  }: {
    pollId: string;
    sql: string;
    params?: unknown[];
  }): Promise<void> {
    const client = await pool.connect();
    let changed = false;

    try {
      await client.query("BEGIN");
      const result = await client.query(sql, params);
      changed = (result.rowCount ?? 0) > 0;

      if (changed) {
        await client.query(
          "UPDATE polls SET last_updated = now() WHERE id = $1",
          [pollId],
        );
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    if (changed) await redis.del(cacheKey(pollId));
  }

  async vote({
    pollId,
    optionId,
    userId,
  }: {
    pollId: string;
    optionId: string;
    userId: string;
  }): Promise<VoteResult> {
    const missing = await this.findMissing({ pollId, optionId });
    if (missing) return missing;

    await this.write({
      pollId,
      sql: `INSERT INTO votes (poll_id, option_id, user_id)
     VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
      params: [pollId, optionId, userId],
    });
    return (await this.getPoll({ pollId, userId })) ?? "poll_not_found";
  }

  async unvote({
    pollId,
    optionId,
    userId,
  }: {
    pollId: string;
    optionId: string;
    userId: string;
  }): Promise<VoteResult> {
    const missing = await this.findMissing({ pollId, optionId });
    if (missing) return missing;

    await this.write({
      pollId,
      sql: `DELETE FROM votes WHERE poll_id = $1 AND option_id = $2 AND user_id = $3`,
      params: [pollId, optionId, userId],
    });
    return (await this.getPoll({ pollId, userId })) ?? "poll_not_found";
  }
}
