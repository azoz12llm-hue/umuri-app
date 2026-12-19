import { Capacitor, CapacitorHttp } from '@capacitor/core';

export interface HttpResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
}

export function normalizeHttpsUrl(raw: string): string | null {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return null;
  if (!/^https:\/\/[a-zA-Z0-9.-]+/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export async function secureGetJson<T>(
  baseUrl: string,
  path: string,
  bearerToken: string
): Promise<HttpResult<T>> {
  const cleanBase = normalizeHttpsUrl(baseUrl);
  if (!cleanBase) {
    return {
      ok: false,
      status: 0,
      error: 'يجب أن يبدأ رابط السيرفر بـ https:// (اتصال مشفّر فقط).',
    };
  }

  const url = `${cleanBase}${path.startsWith('/') ? path : `/${path}`}`;
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (bearerToken.trim()) {
    headers.Authorization = `Bearer ${bearerToken.trim()}`;
  }

  try {
    if (Capacitor.isNativePlatform()) {
      const res = await CapacitorHttp.get({
        url,
        headers,
        connectTimeout: 10000,
        readTimeout: 12000,
      });

      if (res.status === 401 || res.status === 403) {
        return { ok: false, status: res.status, error: 'التوكن غير صالح أو غير مصرّح له بالقراءة.' };
      }
      if (res.status < 200 || res.status >= 300) {
        return { ok: false, status: res.status, error: `استجابة غير متوقعة من السيرفر (${res.status}).` };
      }

      const data = typeof res.data === 'string' ? (JSON.parse(res.data) as T) : (res.data as T);
      return { ok: true, status: res.status, data };
    }

    // Browser preview fallback
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 12000);
    const res = await fetch(url, {
      method: 'GET',
      headers,
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    if (res.status === 401 || res.status === 403) {
      return { ok: false, status: res.status, error: 'التوكن غير صالح أو غير مصرّح له بالقراءة.' };
    }
    if (!res.ok) {
      return { ok: false, status: res.status, error: `استجابة غير متوقعة من السيرفر (${res.status}).` };
    }

    const data = (await res.json()) as T;
    return { ok: true, status: res.status, data };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'تعذّر الوصول إلى السيرفر. تأكد من الاتصال وتفعيل Tailscale أو Cloudflare Tunnel.',
    };
  }
}
