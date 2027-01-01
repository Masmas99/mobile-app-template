export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? 'http://192.168.1.19:8000'
).replace(/\/+$/, '');

export interface HealthResponse {
  status: string;
  message: string;
  database: string;
  environment: string;
  timestamp: string;
}

export interface AuthUserSummary {
  id: number;
  name: string;
  email: string;
}

export interface User extends AuthUserSummary {
  email_verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  message: string;
  data: {
    user: AuthUserSummary;
    token: string;
    token_type: string;
  };
}

export type ValidationErrors = Record<string, string[]>;

export class ApiError extends Error {
  status: number;
  data: unknown;
  errors?: ValidationErrors;

  constructor(
    message: string,
    status: number,
    data?: unknown,
    errors?: ValidationErrors
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.errors = errors;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  token?: string;
  body?: unknown;
  timeoutMs?: number;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { token, body, timeoutMs = 10000, headers, ...rest } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

  const mergedHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(headers as Record<string, string> | undefined),
  };

  try {
    const response = await fetch(url, {
      ...rest,
      headers: mergedHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');
    const data = isJson ? await response.json() : await response.text();

    if (!response.ok) {
      const obj =
        typeof data === 'object' && data !== null
          ? (data as { message?: unknown; errors?: ValidationErrors })
          : undefined;

      const serverMessage =
        typeof obj?.message === 'string' && obj.message.length > 0
          ? obj.message
          : response.status === 429
            ? 'Terlalu banyak percobaan. Coba lagi dalam 1 menit.'
            : `Request gagal (${response.status})`;

      throw new ApiError(serverMessage, response.status, data, obj?.errors);
    }

    return data as T;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiError(
        `Koneksi ke server timeout (${timeoutMs / 1000} detik).`,
        0
      );
    }
    throw new ApiError(
      err instanceof Error
        ? `Gagal terhubung ke server: ${err.message}`
        : 'Gagal terhubung ke server.',
      0
    );
  } finally {
    clearTimeout(timer);
  }
}

export function getHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>('/api/health');
}

export function login(payload: LoginRequest): Promise<LoginResponse> {
  return apiRequest<LoginResponse>('/api/login', {
    method: 'POST',
    body: payload,
  });
}

export function getAuthenticatedUser(token: string): Promise<User> {
  return apiRequest<User>('/api/user', { token });
}
