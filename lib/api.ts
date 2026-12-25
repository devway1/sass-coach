'use client';

/**
 * Typed API client for the SASS-Coach backend.
 * - Base URL: NEXT_PUBLIC_API_URL (default http://localhost:4000/api)
 * - Attaches the access token from localStorage.
 * - On 401, tries ONE refresh (rotating refresh token via cookie / stored token),
 *   then retries the original request once.
 */

export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

const ACCESS_KEY = 'sass_access_token';
const REFRESH_KEY = 'sass_refresh_token';

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const tokenStore = {
  get access(): string | null {
    try { return localStorage.getItem(ACCESS_KEY); } catch { return null; }
  },
  get refresh(): string | null {
    try { return localStorage.getItem(REFRESH_KEY); } catch { return null; }
  },
  set(access: string, refresh?: string) {
    try {
      localStorage.setItem(ACCESS_KEY, access);
      if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
    } catch { /* ignore */ }
  },
  clear() {
    try {
      localStorage.removeItem(ACCESS_KEY);
      localStorage.removeItem(REFRESH_KEY);
    } catch { /* ignore */ }
  },
};

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  auth?: boolean;
}

let refreshPromise: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: tokenStore.refresh || undefined }),
        });
        if (!res.ok) return false;
        const json = await res.json();
        const data = json.data || json;
        if (data.accessToken) {
          tokenStore.set(data.accessToken, data.refreshToken);
          return true;
        }
        return false;
      } catch {
        return false;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

/** Message shown when the browser cannot reach the API at all (server down / offline). */
export const NETWORK_ERROR_MESSAGE = 'تعذر الاتصال بالخادم، تأكد أن الخادم يعمل وحاول مجدداً';

/** Wrap a fetch call so a network failure becomes an ApiError with status 0. */
async function fetchOrNetworkError<T>(doFetch: () => Promise<T>): Promise<T> {
  try {
    return await doFetch();
  } catch {
    throw new ApiError(0, NETWORK_ERROR_MESSAGE, 'NETWORK_ERROR');
  }
}

// --- GET deduplication + short cache (redesign Phase 4) -------------------
// Concurrent identical GETs share one request; successful GETs are cached
// briefly (public catalog data longer). Any mutation clears the cache, and
// realtime surfaces (chat/notifications/auth) are never cached.
const getCache = new Map<string, { at: number; value: unknown }>();
const getInflight = new Map<string, Promise<unknown>>();
const NO_CACHE = ['/conversations', '/notifications', '/auth/'];
function cacheTtl(path: string): number {
  if (NO_CACHE.some((p) => path.startsWith(p))) return 0;
  if (/^\/(stats|packages|coaches|stories|blog|settings\/public)/.test(path)) return 60_000;
  return 10_000;
}
export function clearApiCache() { getCache.clear(); }

export async function apiRequest<T = any>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  if (method === 'GET') {
    const ttl = cacheTtl(path);
    if (ttl > 0) {
      const key = `${options.auth === false ? 'public' : tokenStore.access || 'anon'}:${path}`;
      const hit = getCache.get(key);
      if (hit && Date.now() - hit.at < ttl) return hit.value as T;
      const pending = getInflight.get(key);
      if (pending) return pending as Promise<T>;
      const promise = apiRequestInner<T>(path, options)
        .then((value) => { getCache.set(key, { at: Date.now(), value }); return value; })
        .finally(() => { getInflight.delete(key); });
      getInflight.set(key, promise);
      return promise;
    }
  }
  const result = await apiRequestInner<T>(path, options);
  if (method !== 'GET') clearApiCache();
  return result;
}

async function apiRequestInner<T = any>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, auth = true, headers, ...rest } = options;

  const doFetch = () =>
    fetch(`${API_URL}${path}`, {
      ...rest,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(auth && tokenStore.access ? { Authorization: `Bearer ${tokenStore.access}` } : {}),
        ...(headers || {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

  let res = await fetchOrNetworkError(doFetch);

  if (res.status === 401 && auth) {
    const refreshed = await tryRefresh();
    if (refreshed) res = await doFetch();
  }

  let json: any = null;
  try { json = await res.json(); } catch { /* empty body */ }

  if (!res.ok) {
    throw new ApiError(res.status, json?.error || 'حدث خطأ في الاتصال بالخادم', json?.code);
  }
  return (json?.data !== undefined ? json.data : json) as T;
}

/**
 * Multipart upload counterpart of apiRequest: sends FormData WITHOUT setting
 * Content-Type manually (the browser adds the multipart boundary), attaches
 * the access token, and performs the same one-shot 401 refresh + retry.
 */
export async function apiUpload<T = any>(path: string, formData: FormData): Promise<T> {
  const doFetch = () =>
    fetch(`${API_URL}${path}`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        ...(tokenStore.access ? { Authorization: `Bearer ${tokenStore.access}` } : {}),
      },
      body: formData,
    });

  let res = await fetchOrNetworkError(doFetch);

  if (res.status === 401) {
    const refreshed = await tryRefresh();
    if (refreshed) res = await fetchOrNetworkError(doFetch);
  }

  let json: any = null;
  try { json = await res.json(); } catch { /* empty body */ }

  if (!res.ok) {
    throw new ApiError(res.status, json?.error || 'حدث خطأ في الاتصال بالخادم', json?.code);
  }
  clearApiCache();
  return (json?.data !== undefined ? json.data : json) as T;
}

/** Progress photo angles supported by the backend (PhotoType enum). */
export type ProgressPhotoType = 'FRONT' | 'SIDE' | 'SIDE_LEFT' | 'SIDE_RIGHT' | 'BACK';

export const PHOTO_TYPE_LABELS: Record<ProgressPhotoType, string> = {
  FRONT: 'أمامي',
  SIDE: 'جانبي',
  SIDE_LEFT: 'جانبي أيسر',
  SIDE_RIGHT: 'جانبي أيمن',
  BACK: 'خلفي',
};

export interface ProgressPhoto {
  id: string;
  url: string;
  type: ProgressPhotoType;
  checkInId?: string | null;
  weight?: number | null;
  notes?: string | null;
  createdAt: string;
}

/** Upload the current user's profile picture. Resolves with the new avatar URL. */
export async function uploadAvatar(file: File): Promise<{ avatarUrl: string }> {
  const fd = new FormData();
  fd.append('avatar', file);
  return apiUpload<{ avatarUrl: string }>('/auth/me/avatar', fd);
}

/** Upload one trainee progress photo of the given angle. Resolves with the created photo row. */
export async function uploadProgressPhoto(
  file: File,
  type: ProgressPhotoType,
  extra?: { checkInId?: string; weight?: number; notes?: string }
): Promise<ProgressPhoto> {
  const fd = new FormData();
  fd.append('photo', file);
  fd.append('type', type);
  if (extra?.checkInId) fd.append('checkInId', extra.checkInId);
  if (extra?.weight !== undefined) fd.append('weight', String(extra.weight));
  if (extra?.notes) fd.append('notes', extra.notes);
  return apiUpload<ProgressPhoto>('/progress-photos/upload', fd);
}

/** Generic staff image upload (blog covers etc.). Resolves with the stored file URL. */
export async function uploadImage(file: File): Promise<{ url: string }> {
  const fd = new FormData();
  fd.append('image', file);
  return apiUpload<{ url: string }>('/uploads/image', fd);
}

/** Generic authenticated document upload (image or PDF) — plan PDFs, library images. */
export async function uploadDocument(file: File): Promise<{ url: string }> {
  const fd = new FormData();
  fd.append('file', file);
  return apiUpload<{ url: string }>('/uploads/document', fd);
}

/** Upload a payment proof image for a PENDING payment (trainee subscription flow). */
export async function uploadPaymentProof(paymentId: string, file: File, method?: string): Promise<any> {
  const fd = new FormData();
  fd.append('proof', file);
  if (method) fd.append('method', method);
  return apiUpload<any>(`/payments/${paymentId}/proof`, fd);
}

/** A trainee as returned by GET /coaches/me/trainees (public user + profile). */
export interface CoachTrainee {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  role: string;
  traineeProfile?: Record<string, any> | null;
  /** Profile completeness for the «بيانات ناقصة» coach flag (spec item 7). */
  dataCompleteness?: {
    percent: number;
    isComplete: boolean;
    missingEssential: string[];
    missingOther: string[];
    pledged: boolean;
  } | null;
}

/** A weekly check-in as returned by GET /check-ins (photos included by the API). */
export interface CheckIn {
  id: string;
  traineeId: string;
  coachId?: string | null;
  weekNumber: number;
  weight: number;
  bodyFat?: number | null;
  measurements?: {
    chest?: number;
    waist?: number;
    hips?: number;
    arm?: number;
    thigh?: number;
  } | null;
  notes?: string | null;
  coachFeedback?: string | null;
  createdAt: string;
  updatedAt: string;
  photos: ProgressPhoto[];
}

/** Trainees assigned to the currently logged-in coach. */
export async function getMyTrainees(): Promise<CoachTrainee[]> {
  return apiRequest<CoachTrainee[]>('/coaches/me/trainees');
}

/** Check-ins of one trainee (coach/admin pass traineeId; the API enforces access). */
export async function getTraineeCheckIns(traineeId: string): Promise<CheckIn[]> {
  return apiRequest<CheckIn[]>(`/check-ins?traineeId=${encodeURIComponent(traineeId)}`);
}

/** Send/replace the coach feedback on a check-in. Resolves with the updated check-in. */
export async function sendCheckInFeedback(checkInId: string, coachFeedback: string): Promise<CheckIn> {
  return apiRequest<CheckIn>(`/check-ins/${checkInId}/feedback`, {
    method: 'POST',
    body: { coachFeedback },
  });
}

export interface AchievementDef {
  id: string;
  title: string;
  description?: string | null;
  icon: string;
  points: number;
  type: string;
  conditionValue: number;
}

export interface EarnedAchievement {
  id: string;
  traineeId: string;
  achievementId: string;
  earnedAt: string;
  achievement: AchievementDef;
}

/** All achievement definitions (public list). */
export async function getAchievements(): Promise<AchievementDef[]> {
  return apiRequest<AchievementDef[]>('/achievements', { auth: false });
}

/** Earned achievements of one trainee (staff only). */
export async function getTraineeAchievements(traineeId: string): Promise<EarnedAchievement[]> {
  return apiRequest<EarnedAchievement[]>(`/achievements/trainee/${encodeURIComponent(traineeId)}`);
}

/** Award an achievement to a trainee (coach/admin). Idempotent — re-awarding is a no-op. */
export async function awardAchievement(achievementId: string, traineeId: string): Promise<EarnedAchievement> {
  return apiRequest<EarnedAchievement>(`/achievements/${achievementId}/award`, {
    method: 'POST',
    body: { traineeId },
  });
}

export const api = {
  get: <T = any>(path: string, options?: RequestOptions) => apiRequest<T>(path, { ...options, method: 'GET' }),
  post: <T = any>(path: string, body?: unknown, options?: RequestOptions) => apiRequest<T>(path, { ...options, method: 'POST', body }),
  patch: <T = any>(path: string, body?: unknown, options?: RequestOptions) => apiRequest<T>(path, { ...options, method: 'PATCH', body }),
  put: <T = any>(path: string, body?: unknown, options?: RequestOptions) => apiRequest<T>(path, { ...options, method: 'PUT', body }),
  delete: <T = any>(path: string, options?: RequestOptions) => apiRequest<T>(path, { ...options, method: 'DELETE' }),
};

/** Map a backend user to the frontend store shape (keeps existing components working). */
export function mapApiUser(u: any) {
  const roleMap: Record<string, 'client' | 'coach' | 'admin'> = {
    TRAINEE: 'client',
    COACH: 'coach',
    ADMIN: 'admin',
    SUPER_ADMIN: 'admin',
  };
  return {
    id: u.id,
    email: u.email,
    full_name: u.fullName ?? u.full_name ?? '',
    phone: u.phone,
    avatar_url: u.avatarUrl ?? u.avatar_url,
    role: roleMap[u.role] || 'client',
    apiRole: u.role,
    created_at: u.createdAt ?? u.created_at ?? new Date().toISOString(),
    updated_at: u.updatedAt ?? u.updated_at ?? new Date().toISOString(),
  } as any;
}

export function roleHome(role?: string): string {
  switch (role) {
    case 'COACH': return '/coach/dashboard';
    case 'ADMIN':
    case 'SUPER_ADMIN': return '/admin/dashboard';
    default: return '/dashboard';
  }
}
