const isProduction = process.env.NODE_ENV === "production";

function required({ name, fallback }: { name: string; fallback: string }) {
  const value = process.env[name];
  if (value) return value;
  if (isProduction) throw new Error(`Missing required env var ${name}`);
  return fallback;
}

export const config = {
  port: Number(process.env.PORT ?? 3001),
  databaseUrl:
    process.env.DATABASE_URL ?? "postgres://poll:poll@localhost:5432/poll",
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
  corsOrigin: process.env.CORS_ORIGIN ?? "*",
  tokenSecret: required({ name: "TOKEN_SECRET", fallback: "dev-secret" }),
  cacheTtlSeconds: 3600,
} as const;
