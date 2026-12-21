export type ApiError = { message: string; code?: string | null; status: number };

const API_BASE = (import.meta as any).env?.VITE_API_BASE_URL || '';

async function parseBody(res: Response) {
  const text = await res.text();
  if (!text) return null;
  try { return JSON.parse(text); } catch { return text; }
}

export async function apiFetch<T>(path: string, opts: RequestInit & { token?: string } = {}): Promise<T> {
  const headers = new Headers(opts.headers || {});
  if (!headers.has('Content-Type') && opts.body) headers.set('Content-Type', 'application/json');
  if (opts.token) headers.set('Authorization', `Bearer ${opts.token}`);
  const res = await fetch(`${API_BASE}${path}`, { ...opts, headers });
  const body = await parseBody(res);
  if (!res.ok) {
    const msg = (body && typeof body === 'object' && (body.error?.message || body.message)) || `Erreur API (${res.status})`;
    const code = body && typeof body === 'object' ? (body.error?.code ?? null) : null;
    const err = new Error(msg) as Error & ApiError;
    err.status = res.status; err.code = code;
    throw err;
  }
  return body as T;
}
