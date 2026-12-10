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

async function parse(res: Response): Promise<TPollView> {
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function createApi(serverUrl: string, userId: string): TPollApi {
  const user = encodeURIComponent(userId);
  return {
    getPoll: () => fetch(`${serverUrl}?userId=${user}`).then(parse),
    vote: (optionId) =>
      fetch(`${serverUrl}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ optionId, userId }),
      }).then(parse),
    unvote: (optionId) =>
      fetch(`${serverUrl}/vote?optionId=${encodeURIComponent(optionId)}&userId=${user}`, {
        method: 'DELETE',
      }).then(parse),
  };
}