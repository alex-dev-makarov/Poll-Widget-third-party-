import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

import { config } from "../config.js";

const SECRET = config.tokenSecret;

const sign = (userId: string) =>
  createHmac("sha256", SECRET).update(userId).digest("base64url");

export const issueToken = () => {
  const userId = randomUUID();
  return `${userId}.${sign(userId)}`;
};

export function verifyToken(token: string | undefined) {
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [userId, signature] = parts;

  const expected = Buffer.from(sign(userId));
  const actual = Buffer.from(signature);

  if (expected.length !== actual.length) return null;
  if (!timingSafeEqual(expected, actual)) return null;

  return userId;
}
