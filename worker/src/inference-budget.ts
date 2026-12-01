import type { Env } from './env';

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
const PER_CLIENT_LIMIT = 20;

export function dailyLimit(env: Env): number {
  const limit = Number(env.AI_DAILY_REQUEST_LIMIT);
  return Number.isSafeInteger(limit) && limit > 0 ? limit : 0;
}

/** One named object owns the budget for every request in this deployment. */
export class InferenceBudget {
  constructor(
    private readonly state: DurableObjectState,
    private readonly env: Env,
  ) {
    const sql = state.storage.sql;
    sql.exec(
      'CREATE TABLE IF NOT EXISTS budget (id INTEGER PRIMARY KEY, day INTEGER, count INTEGER)',
    );
    sql.exec(
      'CREATE TABLE IF NOT EXISTS clients (identity TEXT PRIMARY KEY, minute INTEGER, count INTEGER)',
    );
  }

  async fetch(request: Request): Promise<Response> {
    const identity = request.headers.get('client-identity');
    const limit = dailyLimit(this.env);
    if (request.method !== 'POST' || !identity || limit === 0) {
      return new Response(null, { status: 503 });
    }

    const { sql } = this.state.storage;
    const retry = this.state.storage.transactionSync(() => {
      const now = Date.now();
      const day = Math.floor(now / DAY_MS);
      const minute = Math.floor(now / MINUTE_MS);
      const daily = sql
        .exec<{ day: number; count: number }>('SELECT day, count FROM budget WHERE id = 1')
        .toArray()[0];
      const count = daily?.day === day ? daily.count : 0;
      if (count >= limit) return Math.ceil(((day + 1) * DAY_MS - now) / 1000);

      sql.exec('DELETE FROM clients WHERE minute < ?', minute);
      const client = sql
        .exec<{ count: number }>(
          'SELECT count FROM clients WHERE identity = ? AND minute = ?',
          identity,
          minute,
        )
        .toArray()[0];
      const clientCount = client?.count ?? 0;
      if (clientCount >= PER_CLIENT_LIMIT)
        return Math.ceil(((minute + 1) * MINUTE_MS - now) / 1000);

      sql.exec('INSERT OR REPLACE INTO budget VALUES (1, ?, ?)', day, count + 1);
      sql.exec(
        'INSERT OR REPLACE INTO clients VALUES (?, ?, ?)',
        identity,
        minute,
        clientCount + 1,
      );
      return null;
    });
    return retry === null
      ? new Response(null, { status: 204 })
      : new Response(null, { status: 429, headers: { 'retry-after': String(retry) } });
  }
}
