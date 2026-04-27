import { API_BASE_URL } from '@/config';
import type {
  ApiError,
  ClaimRequest,
  ClaimResponse,
  GridSnapshot,
  LeaderboardEntry,
  User,
} from '@/types';

export class ApiClientError extends Error {
  constructor(
    public status: number,
    message: string,
    public retryAfterMs?: number,
    public payload?: ApiError,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const retryAfter = res.headers.get('Retry-After-Ms');
    let payload: ApiError | undefined;
    try {
      payload = (await res.json()) as ApiError;
    } catch {
      /* response was not JSON */
    }
    throw new ApiClientError(
      res.status,
      payload?.message ?? `Request failed with ${res.status}`,
      retryAfter ? Number(retryAfter) : undefined,
      payload,
    );
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  fetchGrid: () => request<GridSnapshot>('/api/grid'),
  registerUser: (body: { name: string; color: string }) =>
    request<User>('/api/users', { method: 'POST', body: JSON.stringify(body) }),
  claimCell: (body: ClaimRequest) =>
    request<ClaimResponse>('/api/cell/claim', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  fetchLeaderboard: (limit = 10) =>
    request<LeaderboardEntry[]>(`/api/leaderboard?limit=${limit}`),
};
