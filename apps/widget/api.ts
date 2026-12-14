export type TPollOption = {
  id: string;
  label: string;
  count: number;
  userVotedForOption: boolean;
};

export type TPollView = {
  id: string;
  question: string;
  lastUpdated: number;
  totalVotes: number;
  options: TPollOption[];
};

export type TPollApi = {
  getPoll(): Promise<TPollView>;
  vote(optionId: string): Promise<TPollView>;
  unvote(optionId: string): Promise<TPollView>;
};

export type TAuth = {
  getToken(): Promise<string>;
  reset(): void;
};

type TRequestOptions = {
  path?: string;
  method?: "GET" | "POST" | "DELETE";
  body?: unknown;
};

async function parse(res: Response): Promise<TPollView> {
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function createApi({serverUrl, auth}:{serverUrl: string, auth: TAuth}): TPollApi {
  async function request({ path = "", method = "GET", body }: TRequestOptions) {
    const send = async () =>
      fetch(`${serverUrl}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${await auth.getToken()}`,
          ...(body !== undefined && { "Content-Type": "application/json" }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });

    let res = await send();
    if (res.status === 401) {
      auth.reset();
      res = await send();
    }
    return parse(res);
  }

  return {
    getPoll: () => request({ path: "" }),
    vote: (optionId) =>
      request({ path: "/vote", method: "POST", body: { optionId } }),

    unvote: (optionId) =>
      request({
        path: `/vote?optionId=${encodeURIComponent(optionId)}`,
        method: "DELETE",
      }),
  };
}
