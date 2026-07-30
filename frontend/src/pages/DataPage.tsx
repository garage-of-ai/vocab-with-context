import { useRef, useState } from 'react';
import { ConfirmButton } from '../components/ConfirmButton';
import {
  DATA_FILE_NAME,
  downloadJson,
  parseAppDataText,
  serializeAppData,
  suggestedFileName,
  type AppData,
} from '../lib/dataFile';
import { loadSyncToken, pullFromCloud, pushToCloud, saveSyncToken, SyncError } from '../lib/sync';
import { useCollectionStore } from '../store/collectionContext';
import { useVocabStore } from '../store/vocabContext';

export function DataPage() {
  const { entries, replaceAll: replaceEntries } = useVocabStore();
  const { collections, replaceAll: replaceCollections } = useCollectionStore();

  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ data: AppData; fileName: string } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [token, setToken] = useState(() => loadSyncToken());
  const [syncBusy, setSyncBusy] = useState(false);
  const [cloudPending, setCloudPending] = useState<AppData | null>(null);

  function updateToken(value: string) {
    setToken(value);
    saveSyncToken(value);
  }

  async function pushNow() {
    setError(null);
    setMessage(null);
    setSyncBusy(true);
    try {
      await pushToCloud(token, entries, collections);
      setMessage(`Đã tải ${entries.length} từ vựng và ${collections.length} bộ sưu tập lên cloud.`);
    } catch (err) {
      setError(err instanceof SyncError ? err.message : 'Không tải lên cloud được.');
    } finally {
      setSyncBusy(false);
    }
  }

  async function pullNow() {
    setError(null);
    setMessage(null);
    setSyncBusy(true);
    try {
      const data = await pullFromCloud(token);
      if (!data) {
        setError('Cloud chưa có dữ liệu nào — hãy tải lên trước.');
        return;
      }
      setCloudPending(data);
    } catch (err) {
      setError(err instanceof SyncError ? err.message : 'Không tải xuống cloud được.');
    } finally {
      setSyncBusy(false);
    }
  }

  function applyCloudPull() {
    if (!cloudPending) return;
    try {
      replaceEntries(cloudPending.entries);
      replaceCollections(cloudPending.collections);
      setMessage(
        `Đã nhập ${cloudPending.entries.length} từ vựng và ${cloudPending.collections.length} bộ sưu tập từ cloud.`,
      );
      setCloudPending(null);
    } catch {
      setError('Không ghi được vào bộ nhớ trình duyệt — có thể đã đầy.');
    }
  }

  function exportNow() {
    setError(null);
    downloadJson(serializeAppData(entries, collections), suggestedFileName());
    setMessage(
      `Đã tải về ${entries.length} từ vựng và ${collections.length} bộ sưu tập. Đổi tên file thành ${DATA_FILE_NAME} rồi đặt cạnh index.html là lần sau app tự nạp.`,
    );
  }

  async function pickFile(file: File) {
    setMessage(null);
    setError(null);

    const data = parseAppDataText(await file.text());
    if (!data) {
      setError('File không đọc được — cần là JSON do chính app này xuất ra.');
      return;
    }
    setPending({ data, fileName: file.name });
  }

  function applyImport() {
    if (!pending) return;
    try {
      replaceEntries(pending.data.entries);
      replaceCollections(pending.data.collections);
      setMessage(
        `Đã nhập ${pending.data.entries.length} từ vựng và ${pending.data.collections.length} bộ sưu tập từ ${pending.fileName}.`,
      );
      setPending(null);
    } catch {
      setError('Không ghi được vào bộ nhớ trình duyệt — có thể đã đầy.');
    }
  }

  return (
    <main className="wrap">
      <h1>Dữ liệu</h1>
      <p className="sub">
        Ứng dụng làm việc trên bộ nhớ của trình duyệt (localStorage). Bộ nhớ này gắn với địa chỉ{' '}
        <em>kèm cả số port</em>, nên đổi port hoặc xoá dữ liệu trình duyệt là mất sạch. File JSON ở
        đây là bản sao an toàn của bạn.
      </p>

      <section className="card">
        <h2 className="card-title">
          <span className="num">☁</span> Đồng bộ Cloud
        </h2>
        <p className="sub tight">
          Đẩy/kéo dữ liệu giữa các thiết bị qua cloud. Cần mật khẩu đồng bộ đã đặt trong Vercel
          (biến môi trường <code>SYNC_TOKEN</code>) — nhập một lần, trình duyệt sẽ nhớ.
        </p>
        <label className="field">
          <span className="lbl">Mật khẩu đồng bộ</span>
          <input
            type="password"
            value={token}
            onChange={(event) => updateToken(event.target.value)}
            placeholder="Nhập mật khẩu đồng bộ…"
          />
        </label>
        <div className="btn-row">
          <button
            type="button"
            className="btn primary"
            onClick={() => void pushNow()}
            disabled={syncBusy || !token || entries.length === 0}
          >
            ⬆ Tải lên cloud
          </button>
          <button
            type="button"
            className="btn sky"
            onClick={() => void pullNow()}
            disabled={syncBusy || !token}
          >
            ⬇ Tải xuống cloud
          </button>
        </div>

        {cloudPending && (
          <div className="notice warn" style={{ marginTop: 16 }}>
            Cloud có {cloudPending.entries.length} từ vựng và {cloudPending.collections.length} bộ
            sưu tập.
            <div className="btn-row">
              <ConfirmButton
                label="Thay thế dữ liệu hiện tại"
                question={`Ghi đè ${entries.length} từ đang có bằng bản trên cloud?`}
                confirmLabel="Ghi đè"
                className="btn clay"
                onConfirm={applyCloudPull}
              />
              <button type="button" className="btn ghost" onClick={() => setCloudPending(null)}>
                Huỷ
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="card-title">
          <span className="num">↓</span> Xuất ra file
        </h2>
        <p className="sub tight">
          Tải toàn bộ từ vựng và bộ sưu tập về một file JSON. Nên xuất lại sau mỗi buổi học.
        </p>
        <div className="toolbar">
          <span className="count">{entries.length} từ vựng</span>
          <span className="count">{collections.length} bộ sưu tập</span>
        </div>
        <button type="button" className="btn primary" onClick={exportNow} disabled={entries.length === 0}>
          💾 Xuất dữ liệu
        </button>
        {entries.length === 0 && <p className="hint-inline">Chưa có gì để xuất.</p>}
      </section>

      <section className="card">
        <h2 className="card-title">
          <span className="num">↑</span> Nhập từ file
        </h2>
        <p className="sub tight">
          Chọn một file JSON đã xuất trước đó. Dữ liệu hiện tại trong trình duyệt sẽ bị{' '}
          <strong>thay thế hoàn toàn</strong> — nên xuất một bản trước cho chắc.
        </p>

        <input
          type="file"
          accept=".json,application/json"
          ref={fileInput}
          style={{ display: 'none' }}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void pickFile(file);
          }}
        />
        <button type="button" className="btn sky" onClick={() => fileInput.current?.click()}>
          📂 Chọn file JSON…
        </button>

        {pending && (
          <div className="notice warn" style={{ marginTop: 16 }}>
            <strong>{pending.fileName}</strong> chứa {pending.data.entries.length} từ vựng và{' '}
            {pending.data.collections.length} bộ sưu tập.
            <div className="btn-row">
              <ConfirmButton
                label="Thay thế dữ liệu hiện tại"
                question={`Ghi đè ${entries.length} từ đang có?`}
                confirmLabel="Ghi đè"
                className="btn clay"
                onConfirm={applyImport}
              />
              <button type="button" className="btn ghost" onClick={() => setPending(null)}>
                Huỷ
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="card-title">
          <span className="num">⚙</span> Tự động nạp khi khởi động
        </h2>
        <p className="sub tight">
          Đặt file đã xuất, đổi tên thành <code>{DATA_FILE_NAME}</code>, vào cùng thư mục với{' '}
          <code>index.html</code>:
        </p>
        <ul className="path-list">
          <li>
            Khi chạy dev: <code>frontend/public/{DATA_FILE_NAME}</code>
          </li>
          <li>
            Khi chạy bản build: <code>frontend/dist/{DATA_FILE_NAME}</code>
          </li>
        </ul>
        <p className="sub tight">
          Mỗi lần mở app, nếu bộ nhớ trình duyệt còn trắng (máy mới, port mới, vừa xoá dữ liệu) thì
          app tự đọc file đó lên. Nếu đã có dữ liệu, app <em>không</em> đọc file — để một bản sao cũ
          không ghi đè việc bạn đang làm.
        </p>
      </section>

      {message && <div className="notice">{message}</div>}
      {error && <p className="error-text">{error}</p>}
    </main>
  );
}
