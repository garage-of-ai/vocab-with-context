import { DATA_FILE_NAME, parseAppDataText } from '../lib/dataFile';
import { isStorageEmpty, saveCollections, saveEntries } from './vocabStorage';

/**
 * localStorage gắn với origin *kèm cả port*, nên đổi port hay xoá dữ liệu
 * trình duyệt là mất sạch. Để bù lại: chỉ cần đặt `vocab-data.json` cạnh
 * `index.html`, lần đầu chạy trên một origin mới app sẽ tự nạp file đó vào.
 *
 * Chỉ nạp khi localStorage còn trắng, để không bao giờ ghi đè dữ liệu bạn
 * đang làm việc bằng một bản sao cũ hơn trong file.
 */
export interface BootstrapResult {
  status: 'skipped' | 'seeded' | 'missing' | 'invalid';
  entryCount: number;
}

export async function bootstrapFromDataFile(): Promise<BootstrapResult> {
  if (!isStorageEmpty()) return { status: 'skipped', entryCount: 0 };

  // `?? '/'` để chạy được cả ngoài Vite (script kiểm thử trong Node).
  const base = (import.meta.env as ImportMetaEnv | undefined)?.BASE_URL ?? '/';
  const url = `${base}${DATA_FILE_NAME}`;

  let text: string;
  try {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) return { status: 'missing', entryCount: 0 };
    text = await response.text();
  } catch {
    return { status: 'missing', entryCount: 0 };
  }

  const data = parseAppDataText(text);
  if (!data) {
    // Vite dev server trả về index.html cho file không tồn tại — đó là trường
    // hợp "không có file", không phải file hỏng, nên không cần cảnh báo.
    console.info(`Không đọc được ${DATA_FILE_NAME} — bỏ qua, khởi đầu với dữ liệu rỗng.`);
    return { status: 'invalid', entryCount: 0 };
  }

  saveEntries(data.entries);
  saveCollections(data.collections);
  console.info(`Đã nạp ${data.entries.length} từ vựng từ ${DATA_FILE_NAME}.`);
  return { status: 'seeded', entryCount: data.entries.length };
}
