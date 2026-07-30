/**
 * localStorage giờ chỉ còn giữ bản nháp tạm thời của wizard (để tải lại
 * trang không mất công nhập) — dữ liệu thật (entries/collections) nằm trên
 * cloud, xem `lib/cloud.ts` và `store/CloudDataProvider.tsx`.
 */
const DRAFT_KEY = 'vocab-with-context/draft/v1';

export function loadRawDraft(): unknown {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch (error) {
    console.error('Không đọc được bản nháp:', error);
    return null;
  }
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
