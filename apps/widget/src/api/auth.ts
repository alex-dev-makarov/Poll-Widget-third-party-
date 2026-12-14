import type { TAuth } from "./types";

const KEY = "poll-widget:token";

function readStored(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function save(token: string) {
  try {
    localStorage.setItem(KEY, token);
  } catch {
    // Storage unavailable (private mode, blocked): keep the token in memory only.
  }
}

function forget() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Storage unavailable: nothing to forget.
  }
}

export function createAuth({
  identityUrl,
}: {
  identityUrl: string;
}): TAuth {
  let memory: string | null = null;
  let pending: Promise<string> | null = null;

  async function fetchToken() {
    const res = await fetch(identityUrl, { method: "POST" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { token } = (await res.json()) as { token: string };
    return token;
  }

  return {
    getToken() {
      const existing = memory ?? readStored();
      if (existing) {
        memory = existing;
        return Promise.resolve(existing);
      }

      pending ??= fetchToken()
        .then((token) => {
          memory = token;
          save(token);
          return token;
        })
        .finally(() => {
          pending = null;
        });
      return pending;
    },

    reset() {
      memory = null;
      forget();
    },
  };
}
