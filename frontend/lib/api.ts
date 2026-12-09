import type {
  AnswerResult,
  History,
  Meta,
  Session,
  SessionCreate,
} from "./types";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function describe(detail: unknown): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as { msg?: string };
    return first.msg ?? "Invalid request";
  }
  return "Unexpected error";
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new ApiError("NETWORK", 0);
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(describe((body as { detail?: unknown }).detail), res.status);
  }
  return (await res.json()) as T;
}

export const api = {
  meta: () => request<Meta>("/meta"),
  createSession: (payload: SessionCreate) =>
    request<Session>("/sessions", { method: "POST", body: JSON.stringify(payload) }),
  getSession: (id: string) => request<Session>(`/sessions/${id}`),
  answer: (id: string, answer: string, mode: "text" | "voice") =>
    request<AnswerResult>(`/sessions/${id}/answers`, {
      method: "POST",
      body: JSON.stringify({ answer, mode }),
    }),
  finish: (id: string) => request<Session>(`/sessions/${id}/finish`, { method: "POST" }),
  history: () => request<History>("/history"),
};
