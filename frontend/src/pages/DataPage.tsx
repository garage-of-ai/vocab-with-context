import { useRef, useState } from 'react';
import { ConfirmButton } from '../components/ConfirmButton';
import { downloadJson, parseAppDataText, serializeAppData, suggestedFileName, type AppData } from '../lib/dataFile';
import { useCollectionStore } from '../store/collectionContext';
import { useVocabStore } from '../store/vocabContext';

export function DataPage() {
  const { entries, replaceAll: replaceEntries } = useVocabStore();
  const { collections, replaceAll: replaceCollections } = useCollectionStore();

  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ data: AppData; fileName: string } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function exportNow() {
    setError(null);
    downloadJson(serializeAppData(entries, collections), suggestedFileName());
    setMessage(`Đã tải về ${entries.length} từ vựng và ${collections.length} bộ sưu tập.`);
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
    replaceEntries(pending.data.entries);
    replaceCollections(pending.data.collections);
    setMessage(
      `Đã nhập ${pending.data.entries.length} từ vựng và ${pending.data.collections.length} bộ sưu tập từ ${pending.fileName}. Đã lưu lên cloud.`,
    );
    setPending(null);
  }

  return (
    <main className="wrap">
      <h1>Dữ liệu</h1>
      <p className="sub">
        Dữ liệu sống trên cloud — mọi thay đổi (thêm, sửa, xoá) được lưu ngay lập tức, dùng chung
        cho mọi thiết bị đã đăng nhập cùng mật khẩu. File JSON dưới đây chỉ để sao lưu hoặc chuyển
        dữ liệu thủ công.
      </p>

      <section className="card">
        <h2 className="card-title">
          <span className="num">↓</span> Xuất ra file
        </h2>
        <p className="sub tight">
          Tải toàn bộ từ vựng và bộ sưu tập về một file JSON — một bản sao lưu ngoài cloud.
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
          Chọn một file JSON đã xuất trước đó. Dữ liệu trên cloud sẽ bị{' '}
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
                question={`Ghi đè ${entries.length} từ đang có trên cloud?`}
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

      {message && <div className="notice">{message}</div>}
      {error && <p className="error-text">{error}</p>}
    </main>
  );
}
