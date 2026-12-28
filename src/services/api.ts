import type { ApiErrorBody } from '@/types/auth';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly fieldErrors?: Record<string, string[]>;

  constructor(
    status: number,
    message: string,
    code = 'API_ERROR',
    fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

let inMemoryCsrfToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

function isStateChanging(method: string): boolean {
  const upper = method.toUpperCase();
  return upper === 'POST' || upper === 'PUT' || upper === 'PATCH' || upper === 'DELETE';
}

async function ensureCsrfToken(): Promise<string> {
  if (inMemoryCsrfToken) return inMemoryCsrfToken;
  const response = await fetch('/api/auth/csrf', {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new ApiError(
      response.status,
      'Could not connect to the StudySprint server. Check that the backend and MongoDB are running.',
      'CSRF_FETCH_FAILED',
    );
  }
  const data = (await response.json()) as { csrfToken?: string };
  if (!data.csrfToken) {
    throw new ApiError(500, 'Server did not return a CSRF token.', 'CSRF_MISSING');
  }
  inMemoryCsrfToken = data.csrfToken;
  return data.csrfToken;
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  skipUnauthorizedHook?: boolean;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const method = options.method ?? 'GET';
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (isStateChanging(method)) {
    headers['X-CSRF-Token'] = await ensureCsrfToken();
  }

  let response: Response;
  try {
    response = await fetch(path, {
      method,
      credentials: 'include',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(
      0,
      'Network error. Make sure the StudySprint backend server is running on port 5000.',
      'NETWORK_ERROR',
    );
  }

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  const payload = isJson ? ((await response.json()) as unknown) : null;

  if (!response.ok) {
    const errorBody = payload as ApiErrorBody | null;
    const message =
      errorBody?.error?.message ??
      (response.status === 502 || response.status === 503 || response.status === 504
        ? 'Backend server is currently unreachable. Please start the server and MongoDB.'
        : 'Request failed. Please try again.');
    const code = errorBody?.error?.code ?? 'REQUEST_FAILED';

    if (response.status === 401 && !options.skipUnauthorizedHook && unauthorizedHandler) {
      unauthorizedHandler();
    }

    throw new ApiError(response.status, message, code, errorBody?.error?.fieldErrors);
  }

  return payload as T;
}
