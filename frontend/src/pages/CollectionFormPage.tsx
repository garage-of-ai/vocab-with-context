import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ContextSentence } from '../components/ContextSentence';
import { stripMarkers } from '../lib/markup';
import { useCollectionStore } from '../store/collectionContext';
import { useVocabStore } from '../store/vocabContext';
import { createEmptyCollectionDraft, displayTitleOf, type CollectionDraft } from '../types';

interface Props {
  mode: 'create' | 'edit';
}

export function CollectionFormPage({ mode }: Props) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { entries } = useVocabStore();
  const { addCollection, updateCollection, getCollection } = useCollectionStore();

  const existing = mode === 'edit' && id ? getCollection(id) : undefined;

  const [draft, setDraft] = useState<CollectionDraft>(() =>
    existing
      ? { name: existing.name, description: existing.description, entryIds: [...existing.entryIds] }
      : createEmptyCollectionDraft(),
  );
  const [keyword, setKeyword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const chosen = useMemo(() => new Set(draft.entryIds), [draft.entryIds]);

  const visible = useMemo(() => {
    const needle = stripMarkers(keyword.trim()).toLowerCase();
    if (!needle) return entries;
    return entries.filter((entry) =>
      stripMarkers(
        [entry.title, entry.context, ...entry.decodings.map((item) => item.text)].join('\n'),
      )
        .toLowerCase()
        .includes(needle),
    );
  }, [entries, keyword]);

  if (mode === 'edit' && !existing) {
    return (
      <main className="wrap">
        <h1>Không tìm thấy bộ sưu tập</h1>
        <div className="notice warn">
          Bộ sưu tập này không còn trong dữ liệu — có thể nó đã bị xoá.
          <div className="btn-row">
            <Link className="btn primary" to="/collections">
              Về danh sách bộ sưu tập
            </Link>
          </div>
        </div>
      </main>
    );
  }

  function toggle(entryId: string) {
    setDraft((prev) => ({
      ...prev,
      entryIds: prev.entryIds.includes(entryId)
        ? prev.entryIds.filter((item) => item !== entryId)
        : [...prev.entryIds, entryId],
    }));
    setError(null);
  }

  function save() {
    const clean: CollectionDraft = {
      name: draft.name.trim(),
      description: draft.description.trim(),
      entryIds: draft.entryIds,
    };
    if (!clean.name) {
      setError('Bộ sưu tập cần có tên.');
      return;
    }

    try {
      if (mode === 'edit' && id) {
        updateCollection(id, clean);
        navigate(`/collections/${id}`);
      } else {
        const created = addCollection(clean);
        navigate(`/collections/${created.id}`);
      }
    } catch {
      setError('Không lưu được — có thể bộ nhớ trình duyệt đã đầy.');
    }
  }

  return (
    <main className="wrap">
      <h1>{mode === 'create' ? 'Tạo bộ sưu tập' : 'Sửa bộ sưu tập'}</h1>
      <p className="sub">
        Đặt tên, viết mô tả, rồi tích chọn những từ vựng muốn đưa vào. Bạn có thể để trống danh sách
        và thêm từ sau ngay trên thẻ từ vựng.
      </p>

      <section className="card">
        <label className="field">
          <span className="lbl">Tên bộ sưu tập</span>
          <input
            type="text"
            value={draft.name}
            autoFocus
            placeholder="Ví dụ: Từ vựng bài đọc IELTS — Môi trường"
            onChange={(event) => {
              setDraft((prev) => ({ ...prev, name: event.target.value }));
              setError(null);
            }}
          />
        </label>

        <label className="field">
          <span className="lbl">
            Mô tả <span className="optional">(không bắt buộc)</span>
          </span>
          <span className="hint">Ghi lại nguồn, mục tiêu, hoặc lý do bạn gom nhóm này.</span>
          <textarea
            value={draft.description}
            placeholder="Các từ gặp trong bài đọc về biến đổi khí hậu, cần ôn trước kỳ thi…"
            onChange={(event) => setDraft((prev) => ({ ...prev, description: event.target.value }))}
          />
        </label>
      </section>

      <section className="card">
        <h2 className="card-title">
          <span className="num">＋</span> Thêm từ vựng vào bộ sưu tập
        </h2>

        {entries.length === 0 ? (
          <div className="notice muted">
            Chưa có từ vựng nào để thêm.{' '}
            <Link to="/create/step-1">Tạo từ vựng trước →</Link>
          </div>
        ) : (
          <>
            <div className="toolbar">
              <span className="count">Đã chọn {draft.entryIds.length}</span>
              <input
                type="search"
                value={keyword}
                placeholder="🔍 Tìm trong từ vựng…"
                onChange={(event) => setKeyword(event.target.value)}
              />
              <div className="spacer" />
              {draft.entryIds.length > 0 && (
                <button
                  type="button"
                  className="btn sm ghost"
                  onClick={() => setDraft((prev) => ({ ...prev, entryIds: [] }))}
                >
                  Bỏ chọn hết
                </button>
              )}
            </div>

            {visible.length === 0 ? (
              <div className="notice muted">Không có từ nào khớp với “{keyword}”.</div>
            ) : (
              <ul className="pick-list">
                {visible.map((entry) => (
                  <li key={entry.id} className={chosen.has(entry.id) ? 'picked' : ''}>
                    <label>
                      <input
                        type="checkbox"
                        checked={chosen.has(entry.id)}
                        onChange={() => toggle(entry.id)}
                      />
                      <span className="pick-body">
                        <span className="word">{displayTitleOf(entry)}</span>
                        <ContextSentence
                          text={entry.context}
                          targets={entry.targets}
                          className="mini"
                        />
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      {error && <p className="error-text">{error}</p>}

      <div className="btn-row end">
        <Link className="btn ghost" to={mode === 'edit' && id ? `/collections/${id}` : '/collections'}>
          Huỷ
        </Link>
        <button type="button" className="btn primary" onClick={save}>
          💾 {mode === 'create' ? 'Tạo bộ sưu tập' : 'Lưu thay đổi'}
        </button>
      </div>
    </main>
  );
}
