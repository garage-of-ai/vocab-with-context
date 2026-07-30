import type { Collection, VocabEntry } from '../types';
import { parseAppData, serializeAppData, type AppData } from './dataFile';

/**
 * Client cho /api/data (xem frontend/api/data.ts). Đây là lớp đồng bộ *thủ
 * công* — người dùng tự bấm tải lên/tải xuống, không tự động chạy nền, để
 * không có rủi ro một thiết bị âm thầm ghi đè dữ liệu của thiết bị khác.
 */
const TOKEN_KEY = 'vocab-with-context/sync-token/v1';

export class SyncError extends Error {}

export function loadSyncToken(): string {
  try {
    return window.localStorage.getItem(TOKEN_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveSyncToken(token: string): void {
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

/** `null` nghĩa là cloud chưa có dữ liệu nào (chưa từng tải lên) — không phải lỗi. */
export async function pullFromCloud(token: string): Promise<AppData | null> {
  const response = await authedFetch(token);
  if (response.status === 404) return null;
  if (response.status === 401) throw new SyncError('Sai mật khẩu đồng bộ.');
  if (!response.ok) throw new SyncError(`Không tải được dữ liệu (mã ${response.status}).`);

  const data = parseAppData(await response.json());
  if (!data) throw new SyncError('Dữ liệu trên cloud không đọc được.');
  return data;
}

export async function pushToCloud(
  token: string,
  entries: VocabEntry[],
  collections: Collection[],
): Promise<void> {
  const response = await authedFetch(token, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: serializeAppData(entries, collections),
  });
  if (response.status === 401) throw new SyncError('Sai mật khẩu đồng bộ.');
  if (!response.ok) throw new SyncError(`Không tải lên được (mã ${response.status}).`);
}
