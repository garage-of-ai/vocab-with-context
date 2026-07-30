import type { Collection, VocabEntry } from '../types';
import { parseAppData, serializeAppData } from './dataFile';

/**
 * Kênh dữ liệu chính của app: mọi entries/collections sống trên cloud
 * (xem frontend/api/data.ts), không còn localStorage làm bộ nhớ làm việc.
 * Token đăng nhập được nhớ theo trình duyệt để khỏi gõ lại mỗi lần mở app.
 */
const TOKEN_KEY = 'vocab-with-context/cloud-token/v1';

export class CloudError extends Error {}

export function loadCloudToken(): string {
  try {
    return window.localStorage.getItem(TOKEN_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveCloudToken(token: string): void {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* bỏ qua */
  }
}

function authedFetch(token: string, init?: RequestInit): Promise<Response> {
  return fetch('/api/data', {
    ...init,
    headers: { ...(init?.headers ?? {}), Authorization: `Bearer ${token}` },
  });
}

export interface CloudData {
  entries: VocabEntry[];
  collections: Collection[];
}

/** Lấy message lỗi cụ thể mà api/data.ts trả về, để không phải mò Vercel logs. */
async function describeError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string; error?: string };
    return body.message ?? body.error ?? `mã ${response.status}`;
  } catch {
    return `mã ${response.status}`;
  }
}

/** 404 nghĩa là cloud chưa từng được ghi — coi như kho rỗng, không phải lỗi. */
export async function fetchCloudData(token: string): Promise<CloudData> {
  const response = await authedFetch(token);
  if (response.status === 404) return { entries: [], collections: [] };
  if (response.status === 401) throw new CloudError('Sai mật khẩu.');
  if (!response.ok) throw new CloudError(`Không tải được dữ liệu: ${await describeError(response)}`);

  const data = parseAppData(await response.json());
  if (!data) throw new CloudError('Dữ liệu trên cloud không đọc được.');
  return { entries: data.entries, collections: data.collections };
}

export async function saveCloudData(
  token: string,
  entries: VocabEntry[],
  collections: Collection[],
): Promise<void> {
  const response = await authedFetch(token, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: serializeAppData(entries, collections),
  });
  if (response.status === 401) throw new CloudError('Sai mật khẩu.');
  if (!response.ok) throw new CloudError(`Không lưu được lên cloud: ${await describeError(response)}`);
}
