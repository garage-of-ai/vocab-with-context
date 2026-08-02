import type { Collection, VocabEntry } from '../types';
import { parseAppData, serializeAppData } from './dataFile';

/**
 * Token đặc biệt chỉ dùng khi `npm run dev` (Vite, import.meta.env.DEV): bỏ
 * qua /api/data (không chạy được nếu không có vercel dev) và lưu tạm vào
 * localStorage của trình duyệt, để xem/test giao diện mà không cần cloud.
 */
export const LOCAL_DEV_TOKEN = '__local_dev__';
const LOCAL_DEV_DATA_KEY = 'vocab-with-context/local-dev-data/v1';

export function isLocalDevToken(token: string): boolean {
  return import.meta.env.DEV && token === LOCAL_DEV_TOKEN;
}

function loadLocalDevData(): CloudData {
  try {
    const raw = window.localStorage.getItem(LOCAL_DEV_DATA_KEY);
    if (!raw) return { entries: [], collections: [] };
    const data = parseAppData(JSON.parse(raw));
    return data ? { entries: data.entries, collections: data.collections } : { entries: [], collections: [] };
  } catch {
    return { entries: [], collections: [] };
  }
}

function saveLocalDevData(entries: VocabEntry[], collections: Collection[]): void {
  window.localStorage.setItem(LOCAL_DEV_DATA_KEY, serializeAppData(entries, collections));
}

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

/**
 * `npm run dev` chỉ chạy Vite nên không có /api/data — mọi đường dẫn đều trả
 * về index.html. Nhận ra tình huống đó để báo lỗi cho rõ thay vì "không đọc
 * được dữ liệu".
 */
function assertJsonResponse(response: Response): void {
  const type = response.headers.get('content-type') ?? '';
  if (type.includes('json')) return;
  throw new CloudError(
    import.meta.env.DEV
      ? 'Không thấy /api/data — `npm run dev` chỉ chạy giao diện. Dùng nút “dữ liệu local (chỉ dev)” bên dưới, hoặc chạy `npx vercel dev` để có luôn API.'
      : 'Máy chủ không trả về JSON — kiểm tra lại cấu hình /api/data.',
  );
}

/** 404 nghĩa là cloud chưa từng được ghi — coi như kho rỗng, không phải lỗi. */
export async function fetchCloudData(token: string): Promise<CloudData> {
  if (isLocalDevToken(token)) return loadLocalDevData();

  const response = await authedFetch(token);
  if (response.status === 401) throw new CloudError('Sai mật khẩu.');
  // Kiểm tra trước cả 404: Vite dev cũng trả 404 (kèm HTML) cho /api/data,
  // nhận nhầm thành "kho rỗng" thì người dùng tưởng đã mất sạch dữ liệu.
  assertJsonResponse(response);
  if (response.status === 404) return { entries: [], collections: [] };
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
  if (isLocalDevToken(token)) {
    saveLocalDevData(entries, collections);
    return;
  }

  const response = await authedFetch(token, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: serializeAppData(entries, collections),
  });
  if (response.status === 401) throw new CloudError('Sai mật khẩu.');
  if (!response.ok) throw new CloudError(`Không lưu được lên cloud: ${await describeError(response)}`);
}
