const POLL_ID_PATTERN = /^[\w-]+$/;

export const isValidPollId = (value: string | null | undefined): value is string =>
  typeof value === "string" && POLL_ID_PATTERN.test(value);

export function parseMax(value: string | null | undefined): number | undefined {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : undefined;
}
