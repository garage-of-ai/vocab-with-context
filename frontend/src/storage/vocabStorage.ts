import type { Collection, VocabEntry } from '../types';
import { parseCollectionList, parseEntryList } from './schema';

/**
 * Tầng lưu trữ duy nhất của ứng dụng. localStorage là bộ nhớ làm việc; bản
 * sao an toàn nằm ở file JSON (xem `lib/dataFile.ts` và `storage/bootstrap.ts`).
 * Muốn đổi sang IndexedDB hay một API thật thì chỉ cần thay các hàm ở đây.
 */
export const ENTRIES_KEY = 'vocab-with-context/entries/v1';
export const COLLECTIONS_KEY = 'vocab-with-context/collections/v1';
const DRAFT_KEY = 'vocab-with-context/draft/v1';

function readJson(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch (error) {
    console.error(`Không đọc được ${key} từ localStorage:`, error);
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Không ghi được ${key} vào localStorage:`, error);
    throw error;
  }
}

export function loadEntries(): VocabEntry[] {
  return parseEntryList(readJson(ENTRIES_KEY));
}

export function saveEntries(entries: VocabEntry[]): void {
  writeJson(ENTRIES_KEY, entries);
}

export function loadCollections(): Collection[] {
  return parseCollectionList(readJson(COLLECTIONS_KEY));
}

export function saveCollections(collections: Collection[]): void {
  writeJson(COLLECTIONS_KEY, collections);
}

/** Chưa có khoá nào trong localStorage — dùng để quyết định có nạp file mồi hay không. */
export function isStorageEmpty(): boolean {
  try {
    return window.localStorage.getItem(ENTRIES_KEY) === null;
  } catch {
    return false;
  }
}

/** Bản nháp của wizard, giữ lại để tải lại trang không mất công nhập. */
export function loadRawDraft(): unknown {
  return readJson(DRAFT_KEY);
}

export function saveRawDraft(draft: unknown): void {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch (error) {
    console.error('Không lưu được bản nháp:', error);
  }
}

export function clearRawDraft(): void {
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    /* bỏ qua */
  }
}
