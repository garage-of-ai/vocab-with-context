import { isRecord, parseCollectionList, parseEntryList } from '../storage/schema';
import type { Collection, VocabEntry } from '../types';

/** Tên file mặc định khi xuất/nhập thủ công. */
export const DATA_FILE_NAME = 'vocab-data-v2.json';

/**
 * v2: từ vựng có `targets` (nhiều vùng bôi đậm), `title`, `category`,
 * `decodings` (nhiều thẻ) và `mark`. File v1 vẫn đọc được — `parseEntry`
 * trong storage/schema.ts tự nâng cấp lên v2.
 */
export const DATA_FILE_VERSION = 2;

export interface AppData {
  version: number;
  exportedAt: string;
  entries: VocabEntry[];
  collections: Collection[];
}

export function buildAppData(entries: VocabEntry[], collections: Collection[]): AppData {
  return {
    version: DATA_FILE_VERSION,
    exportedAt: new Date().toISOString(),
    entries,
    collections,
  };
}

export function serializeAppData(entries: VocabEntry[], collections: Collection[]): string {
  return JSON.stringify(buildAppData(entries, collections), null, 2);
}

/**
 * Đọc nội dung file. Chấp nhận cả hai dạng:
 * - `{ version, entries, collections }` — file do app này xuất ra
 * - `[ ... ]` — mảng từ vựng trần, để tương thích bản dữ liệu cũ chưa có bộ sưu tập
 */
export function parseAppData(raw: unknown): AppData | null {
  if (Array.isArray(raw)) {
    const entries = parseEntryList(raw);
    if (entries.length === 0) return null;
    return { version: DATA_FILE_VERSION, exportedAt: '', entries, collections: [] };
  }

  if (!isRecord(raw)) return null;
  if (!Array.isArray(raw.entries)) return null;

  const entries = parseEntryList(raw.entries);
  const knownIds = new Set(entries.map((entry) => entry.id));

  return {
    // Luôn là v2: `parseEntryList` đã nâng cấp mọi bản ghi cũ lên định dạng mới.
    version: DATA_FILE_VERSION,
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '',
    entries,
    collections: parseCollectionList(raw.collections, knownIds),
  };
}

export function parseAppDataText(text: string): AppData | null {
  try {
    return parseAppData(JSON.parse(text) as unknown);
  } catch {
    return null;
  }
}

/** Tên gợi ý khi tải về: có ngày tháng để nhiều bản sao không ghi đè nhau. */
export function suggestedFileName(now = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  return `vocab-data-${stamp}.json`;
}

/** Bung một chuỗi JSON thành file tải về. */
export function downloadJson(text: string, fileName: string): void {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
