import type { VercelRequest, VercelResponse } from '@vercel/node';
import { list, put } from '@vercel/blob';

/**
 * Kho lưu trữ chung cho mọi thiết bị: một file JSON duy nhất trên Vercel Blob,
 * cùng định dạng AppData mà frontend đã dùng cho export/import file.
 * SYNC_TOKEN đặt trong Vercel Env Variables — vì app chỉ có một người dùng
 * nên dùng một mật khẩu chung thay vì hệ thống đăng nhập.
 *
 * Blob của bản v2 nằm ở tên file riêng: dữ liệu v2 (targets/decodings/mark)
 * không đọc được bằng code v1, nên nếu dùng chung `vocab-data.json` thì một
 * bản deploy cũ còn mở trong tab nào đó có thể ghi đè mất dữ liệu mới.
 * `vocab-data.json` cũ được giữ nguyên như một bản sao lưu.
 */
const BLOB_PATHNAME = 'vocab-data-v2.json';

function isAuthorized(req: VercelRequest): boolean {
  const token = process.env.SYNC_TOKEN;
  if (!token) return false;
  return req.headers.authorization === `Bearer ${token}`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!isAuthorized(req)) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }

  try {
    if (req.method === 'GET') {
      const { blobs } = await list({ prefix: BLOB_PATHNAME, limit: 1 });
      const blob = blobs.find((item) => item.pathname === BLOB_PATHNAME);
      if (!blob) {
        res.status(404).json({ error: 'not_found' });
        return;
      }
      // Cache-bust: blob URLs sit behind a CDN, and stale reads defeat cross-device sync.
      const upstream = await fetch(`${blob.url}?t=${Date.now()}`);
      const text = await upstream.text();
      res.status(200).setHeader('Content-Type', 'application/json').send(text);
      return;
    }

    if (req.method === 'PUT') {
      const body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
      await put(BLOB_PATHNAME, body, {
        access: 'public',
        addRandomSuffix: false,
        contentType: 'application/json',
        cacheControlMaxAge: 0,
      });
      res.status(200).json({ ok: true });
      return;
    }

    res.status(405).json({ error: 'method_not_allowed' });
  } catch (error) {
    // Log phía server (xem trong Vercel > Runtime Logs) và trả luôn message ra
    // cho client để không phải mò log mới biết lý do lỗi 500.
    console.error('vocab-with-context /api/data:', error);
    res.status(500).json({
      error: 'internal_error',
      message: error instanceof Error ? error.message : String(error),
    });
  }
}
