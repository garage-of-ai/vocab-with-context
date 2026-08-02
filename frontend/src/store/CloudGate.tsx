import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  CloudError,
  fetchCloudData,
  loadCloudToken,
  saveCloudToken,
  LOCAL_DEV_TOKEN,
  type CloudData,
} from '../lib/cloud';
import { CloudDataProvider } from './CloudDataProvider';

type Status = 'checking' | 'locked' | 'loading' | 'ready';

/**
 * Màn cổng trước toàn bộ app: xác thực mật khẩu đồng bộ với /api/data, nạp
 * dữ liệu hiện có trên cloud, rồi mới mount CloudDataProvider. Không có
 * localStorage nào chứa entries/collections nữa — cloud là nguồn duy nhất,
 * nên máy nào đăng nhập đúng mật khẩu cũng thấy cùng một dữ liệu.
 */
export function CloudGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('checking');
  const [tokenInput, setTokenInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<{ token: string; data: CloudData } | null>(null);

  const tryLogin = useCallback(async (token: string) => {
    setStatus('loading');
    setError(null);
    try {
      const data = await fetchCloudData(token);
      saveCloudToken(token);
      setSession({ token, data });
      setStatus('ready');
    } catch (err) {
      setError(err instanceof CloudError ? err.message : 'Không kết nối được tới cloud.');
      setStatus('locked');
    }
  }, []);

  useEffect(() => {
    const saved = loadCloudToken();
    if (saved) void tryLogin(saved);
    else setStatus('locked');
  }, [tryLogin]);

  if (status === 'ready' && session) {
    return (
      <CloudDataProvider
        token={session.token}
        initialEntries={session.data.entries}
        initialCollections={session.data.collections}
      >
        {children}
      </CloudDataProvider>
    );
  }

  if (status === 'checking' || status === 'loading') {
    return (
      <main className="wrap">
        <p className="sub">Đang kết nối tới cloud…</p>
      </main>
    );
  }

  return (
    <main className="wrap">
      <h1>🌿 Vocab with Context</h1>
      <p className="sub">Nhập mật khẩu để mở kho từ vựng trên cloud.</p>
      <section className="card">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void tryLogin(tokenInput);
          }}
        >
          <label className="field">
            <span className="lbl">Mật khẩu</span>
            <input
              type="password"
              autoFocus
              value={tokenInput}
              onChange={(event) => setTokenInput(event.target.value)}
            />
          </label>
          <button type="submit" className="btn primary" disabled={!tokenInput}>
            Mở khoá
          </button>
        </form>
        {error && <p className="error-text">{error}</p>}
        {import.meta.env.DEV && (
          <p className="sub">
            <button type="button" className="btn ghost" onClick={() => void tryLogin(LOCAL_DEV_TOKEN)}>
              Bỏ qua, dùng dữ liệu local (chỉ dev)
            </button>
          </p>
        )}
      </section>
    </main>
  );
}
