import Constants from 'expo-constants';
import { Platform } from 'react-native';

function resolveApiBaseUrl(): string {
  if (__DEV__ && Platform.OS !== 'web') {
    const hostUri =
      Constants.expoConfig?.hostUri ??
      (Constants as unknown as { manifest2?: { extra?: { expoClient?: { hostUri?: string } } } })
        .manifest2?.extra?.expoClient?.hostUri;
    const host = hostUri?.split(':')[0];
    if (host && /^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
      return `http://${host}:8000`;
    }
  }
  return (
    process.env.EXPO_PUBLIC_API_URL ?? 'http://192.168.1.8:8000'
  ).replace(/\/+$/, '');
}

export const API_BASE_URL = resolveApiBaseUrl();

export interface HealthResponse {
  status: string;
  message: string;
  database: string;
  environment: string;
  timestamp: string;
}

export type UserRole = 'superadmin' | 'user';

export interface AuthUserSummary {
  id: number;
  name: string;
  email: string;
  avatar?: string | null;
  role?: UserRole;
  permissions?: string[];
}

export interface User extends AuthUserSummary {
  email_verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface RoleItem {
  name: UserRole;
  label: string;
  description: string;
  permissions: string[];
}

export interface PermissionItem {
  name: string;
  description: string;
}

export interface Ad {
  id: number;
  category: string;
  title: string | null;
  summary: string | null;
  image: string;
  link: string | null;
  is_active: boolean;
  date: string;
  created_at: string;
  updated_at: string;
}

export interface PaginatedAdsResponse {
  data: Ad[];
  links: PaginationLinks;
  meta: PaginationMeta;
}

export interface AdResourceResponse {
  data: Ad;
}

export interface UploadImageFile {
  uri: string;
  name: string;
  type: string;
  webFile?: File;
}

export interface CreateAdRequest {
  category: string;
  title?: string | null;
  summary?: string | null;
  image: UploadImageFile;
  link?: string | null;
  is_active?: boolean;
}

export interface UpdateAdRequest {
  category?: string;
  title?: string | null;
  summary?: string | null;
  image?: UploadImageFile;
  link?: string | null;
  is_active?: boolean;
}

export interface ListAdsParams {
  page?: number;
  search?: string;
  is_active?: 0 | 1;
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

export interface PaginationLinks {
  first: string | null;
  last: string | null;
  prev: string | null;
  next: string | null;
}

export interface PaginationMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
}

export interface PaginatedUsersResponse {
  data: User[];
  links: PaginationLinks;
  meta: PaginationMeta;
}

export interface UserResourceResponse {
  data: User;
}

export interface CreateUserRequest {
  name: string;
  email: string;
  role?: UserRole;
  password: string;
  password_confirmation: string;
}

export interface UpdateUserRequest {
  name?: string;
  email?: string;
  role?: UserRole;
  password?: string;
  password_confirmation?: string;
}

export interface UpdateProfileRequest {
  name?: string;
  email?: string;
  avatar?: UploadImageFile | null;
}

export interface ForgotPasswordResponse {
  message: string;
}

export interface VerifyOtpRequest {
  email: string;
  otp: string;
}

export interface VerifyOtpResponse {
  message: string;
  data: {
    reset_token: string;
    expires_in: number;
  };
}

export interface ResetPasswordRequest {
  email: string;
  reset_token: string;
  password: string;
  password_confirmation: string;
}

export interface ResetPasswordResponse {
  message: string;
  action?: string;
}

export type ValidationErrors = Record<string, string[]>;

export interface ApiErrorExtra {
  errors?: ValidationErrors;
  retry_after?: number;
  remaining_attempts?: number;
  action?: string;
}

export class ApiError extends Error {
  status: number;
  data: unknown;
  errors?: ValidationErrors;
  retryAfter?: number;
  remainingAttempts?: number;
  action?: string;

  constructor(
    message: string,
    status: number,
    data?: unknown,
    extra?: ApiErrorExtra
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.errors = extra?.errors;
    this.retryAfter = extra?.retry_after;
    this.remainingAttempts = extra?.remaining_attempts;
    this.action = extra?.action;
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
  const { token, body, timeoutMs = 15000, headers, ...rest } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const isFormData =
    typeof FormData !== 'undefined' && body instanceof FormData;

  const mergedHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...(!isFormData && body !== undefined
      ? { 'Content-Type': 'application/json' }
      : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(headers as Record<string, string> | undefined),
  };

  try {
    const response = await fetch(url, {
      ...rest,
      cache: 'no-store',
      headers: mergedHeaders,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),
      signal: controller.signal,
    });

    if (response.status === 204) {
      return undefined as T;
    }

    const contentType = response.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');
    const data = isJson ? await response.json() : await response.text();

    if (!response.ok) {
      const obj =
        typeof data === 'object' && data !== null
          ? (data as {
              message?: unknown;
              errors?: ValidationErrors;
              retry_after?: unknown;
              remaining_attempts?: unknown;
              action?: unknown;
            })
          : undefined;

      const serverMessage =
        typeof obj?.message === 'string' && obj.message.length > 0
          ? obj.message
          : response.status === 429
            ? 'Terlalu banyak percobaan. Coba lagi sebentar lagi.'
            : `Request gagal (${response.status})`;

      throw new ApiError(serverMessage, response.status, data, {
        errors: obj?.errors,
        retry_after:
          typeof obj?.retry_after === 'number' ? obj.retry_after : undefined,
        remaining_attempts:
          typeof obj?.remaining_attempts === 'number'
            ? obj.remaining_attempts
            : undefined,
        action: typeof obj?.action === 'string' ? obj.action : undefined,
      });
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

// Health
export function getHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>('/api/health');
}

// Auth
export function login(payload: LoginRequest): Promise<LoginResponse> {
  return apiRequest<LoginResponse>('/api/login', {
    method: 'POST',
    body: payload,
  });
}

export function getAuthenticatedUser(token: string): Promise<User> {
  return apiRequest<User>('/api/user', { token });
}

// Profile (self-service for any authenticated user)
export function updateProfile(
  token: string,
  payload: UpdateProfileRequest
): Promise<User> {
  if (payload.avatar && typeof payload.avatar === 'object') {
    const formData = new FormData();
    formData.append('_method', 'PATCH');
    if (payload.name !== undefined) formData.append('name', payload.name);
    if (payload.email !== undefined) formData.append('email', payload.email);
    appendImageToFormData(formData, 'avatar', payload.avatar);
    return uploadFormData<User>('/api/profile', formData, token);
  }

  return apiRequest<User>('/api/profile', {
    method: 'PATCH',
    token,
    body: payload,
  });
}

export function uploadProfileAvatar(
  token: string,
  avatar: UploadImageFile
): Promise<User> {
  const formData = new FormData();
  appendImageToFormData(formData, 'avatar', avatar);
  return uploadFormData<User>('/api/profile/avatar', formData, token);
}

export function deleteProfileAvatar(token: string): Promise<User> {
  return apiRequest<User>('/api/profile/avatar', {
    method: 'DELETE',
    token,
  });
}

// Password Reset (OTP)
export function forgotPassword(email: string): Promise<ForgotPasswordResponse> {
  return apiRequest<ForgotPasswordResponse>('/api/forgot-password', {
    method: 'POST',
    body: { email },
  });
}

export function verifyOtp(
  payload: VerifyOtpRequest
): Promise<VerifyOtpResponse> {
  return apiRequest<VerifyOtpResponse>('/api/verify-otp', {
    method: 'POST',
    body: payload,
  });
}

export function resetPassword(
  payload: ResetPasswordRequest
): Promise<ResetPasswordResponse> {
  return apiRequest<ResetPasswordResponse>('/api/reset-password', {
    method: 'POST',
    body: payload,
  });
}

// Users CRUD (auth:sanctum)
export function listUsers(
  token: string,
  page = 1
): Promise<PaginatedUsersResponse> {
  return apiRequest<PaginatedUsersResponse>(`/api/users?page=${page}`, {
    token,
  });
}

export function getUser(
  token: string,
  userId: number
): Promise<UserResourceResponse> {
  return apiRequest<UserResourceResponse>(`/api/users/${userId}`, { token });
}

export function createUser(
  token: string,
  payload: CreateUserRequest
): Promise<UserResourceResponse> {
  return apiRequest<UserResourceResponse>('/api/users', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function updateUser(
  token: string,
  userId: number,
  payload: UpdateUserRequest
): Promise<UserResourceResponse> {
  return apiRequest<UserResourceResponse>(`/api/users/${userId}`, {
    method: 'PUT',
    token,
    body: payload,
  });
}

export function deleteUser(token: string, userId: number): Promise<void> {
  return apiRequest<void>(`/api/users/${userId}`, {
    method: 'DELETE',
    token,
  });
}

// RBAC (roles.view / permissions.view)
export function listRoles(token: string): Promise<{ data: RoleItem[] }> {
  return apiRequest<{ data: RoleItem[] }>('/api/roles', { token });
}

export function getRole(
  token: string,
  roleName: UserRole
): Promise<{ data: RoleItem }> {
  return apiRequest<{ data: RoleItem }>(`/api/roles/${roleName}`, { token });
}

export function listPermissions(
  token: string
): Promise<{ data: PermissionItem[] }> {
  return apiRequest<{ data: PermissionItem[] }>('/api/permissions', { token });
}

// Ads (Public active & Admin CRUD)
export function listActiveAds(): Promise<{ data: Ad[] }> {
  return apiRequest<{ data: Ad[] }>('/api/ads/active');
}

export function listAds(
  token: string,
  params: ListAdsParams = {}
): Promise<PaginatedAdsResponse> {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.search && params.search.trim().length > 0) {
    qs.set('search', params.search.trim());
  }
  if (params.is_active !== undefined) {
    qs.set('is_active', String(params.is_active));
  }
  const query = qs.toString();
  return apiRequest<PaginatedAdsResponse>(
    `/api/ads${query ? `?${query}` : ''}`,
    { token }
  );
}

export function getAd(
  token: string,
  adId: number
): Promise<AdResourceResponse> {
  return apiRequest<AdResourceResponse>(`/api/ads/${adId}`, { token });
}

function appendImageToFormData(
  formData: FormData,
  field: string,
  file: UploadImageFile
) {
  if (file.webFile) {
    formData.append(field, file.webFile, file.name);
  } else {
    const normalizedUri =
      Platform.OS === 'android' &&
      !file.uri.startsWith('file://') &&
      !file.uri.startsWith('content://')
        ? `file://${file.uri}`
        : file.uri;

    formData.append(field, {
      uri: normalizedUri,
      name: file.name,
      type: file.type,
    } as unknown as Blob);
  }
}

function uploadFormData<T>(
  path: string,
  formData: FormData,
  token: string,
  timeoutMs = 30000
): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.timeout = timeoutMs;
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.onload = () => {
      const status = xhr.status;
      if (status === 204) {
        resolve(undefined as T);
        return;
      }

      let data: unknown = xhr.responseText;
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        // Keep raw text
      }

      if (status >= 200 && status < 300) {
        resolve(data as T);
        return;
      }

      const obj =
        typeof data === 'object' && data !== null
          ? (data as {
              message?: unknown;
              errors?: ValidationErrors;
              retry_after?: unknown;
              remaining_attempts?: unknown;
              action?: unknown;
            })
          : undefined;

      const serverMessage =
        typeof obj?.message === 'string' && obj.message.length > 0
          ? obj.message
          : `Request gagal (${status})`;

      reject(
        new ApiError(serverMessage, status, data, {
          errors: obj?.errors,
          retry_after:
            typeof obj?.retry_after === 'number' ? obj.retry_after : undefined,
          remaining_attempts:
            typeof obj?.remaining_attempts === 'number'
              ? obj.remaining_attempts
              : undefined,
          action: typeof obj?.action === 'string' ? obj.action : undefined,
        })
      );
    };

    xhr.onerror = () => {
      reject(
        new ApiError(
          `Gagal terhubung ke server (${API_BASE_URL}). Pastikan HP dan server di Wi-Fi yang sama.`,
          0
        )
      );
    };

    xhr.ontimeout = () => {
      reject(
        new ApiError(
          `Upload ke ${API_BASE_URL} timeout (${timeoutMs / 1000} detik).`,
          0
        )
      );
    };

    xhr.send(formData);
  });
}

export function createAd(
  token: string,
  payload: CreateAdRequest
): Promise<AdResourceResponse> {
  const formData = new FormData();
  formData.append('category', payload.category);
  if (payload.title) {
    formData.append('title', payload.title);
  }
  if (payload.summary) {
    formData.append('summary', payload.summary);
  }
  appendImageToFormData(formData, 'image', payload.image);
  if (payload.link) {
    formData.append('link', payload.link);
  }
  if (payload.is_active !== undefined) {
    formData.append('is_active', payload.is_active ? '1' : '0');
  }

  return uploadFormData<AdResourceResponse>('/api/ads', formData, token);
}

export function updateAd(
  token: string,
  adId: number,
  payload: UpdateAdRequest
): Promise<AdResourceResponse> {
  if (!payload.image) {
    const jsonBody: Record<string, unknown> = {};
    if (payload.category !== undefined) jsonBody.category = payload.category;
    if (payload.title !== undefined) jsonBody.title = payload.title;
    if (payload.summary !== undefined) jsonBody.summary = payload.summary;
    if (payload.link !== undefined) jsonBody.link = payload.link;
    if (payload.is_active !== undefined) jsonBody.is_active = payload.is_active;

    return apiRequest<AdResourceResponse>(`/api/ads/${adId}`, {
      method: 'PATCH',
      token,
      body: jsonBody,
    });
  }

  const formData = new FormData();
  formData.append('_method', 'PATCH');
  if (payload.category !== undefined) {
    formData.append('category', payload.category);
  }
  if (payload.title !== undefined) {
    formData.append('title', payload.title ?? '');
  }
  if (payload.summary !== undefined) {
    formData.append('summary', payload.summary ?? '');
  }
  appendImageToFormData(formData, 'image', payload.image);
  if (payload.link !== undefined) {
    formData.append('link', payload.link ?? '');
  }
  if (payload.is_active !== undefined) {
    formData.append('is_active', payload.is_active ? '1' : '0');
  }

  return uploadFormData<AdResourceResponse>(
    `/api/ads/${adId}`,
    formData,
    token
  );
}

export function deleteAd(token: string, adId: number): Promise<void> {
  return apiRequest<void>(`/api/ads/${adId}`, {
    method: 'DELETE',
    token,
  });
}
