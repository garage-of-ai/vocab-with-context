import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { stripMarkers } from '../lib/markup';
import { useVocabStore } from '../store/vocabContext';
import type { VocabEntry } from '../types';
import { VocabCard } from './VocabCard';

type SortMode = 'newest' | 'oldest' | 'random';

/** Trộn mảng theo Fisher–Yates. */
function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** So khớp trên nội dung đã bỏ dấu `**`, để gõ "crumble" vẫn thấy "**crumble**". */
function matches(entry: VocabEntry, keyword: string): boolean {
  const haystack = stripMarkers(
    [
      entry.context,
      entry.decoding,
      entry.source,
      ...entry.synonyms,
      ...entry.alternatives.map((item) => item.sentence),
    ].join('\n'),
  ).toLowerCase();
  return haystack.includes(keyword);
}

interface VocabListProps {
  entries: VocabEntry[];
  /** Tổng số từ để hiện "x/y"; mặc định là độ dài `entries`. */
  total?: number;
  /** Nút phụ nằm bên phải thanh công cụ. */
  actions?: ReactNode;
  onRemoveFromCollection?: (id: string) => void;
}

/** Thanh công cụ (tìm / sắp xếp) + danh sách thẻ — dùng cho cả màn Học và bộ sưu tập. */
export function VocabList({ entries, total, actions, onRemoveFromCollection }: VocabListProps) {
  const { removeEntry } = useVocabStore();
  const [keyword, setKeyword] = useState('');
  const [sort, setSort] = useState<SortMode>('newest');
  const [shuffleNonce, setShuffleNonce] = useState(0);

  const visible = useMemo(() => {
    const needle = stripMarkers(keyword.trim()).toLowerCase();
    const filtered = needle ? entries.filter((entry) => matches(entry, needle)) : entries;

    if (sort === 'random') return shuffle(filtered);
    const sorted = [...filtered].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return sort === 'oldest' ? sorted : sorted.reverse();
    // shuffleNonce nằm trong deps để nút "Trộn lại" ép tính lại thứ tự.
  }, [entries, keyword, sort, shuffleNonce]);

  return (
    <>
      <div className="toolbar">
        <span className="count">
          {visible.length}/{total ?? entries.length} từ vựng
        </span>
        <input
          type="search"
          value={keyword}
          placeholder="🔍 Tìm từ hoặc ngữ cảnh…"
          onChange={(event) => setKeyword(event.target.value)}
        />
        <select
          value={sort}
          aria-label="Sắp xếp"
          onChange={(event) => setSort(event.target.value as SortMode)}
        >
          <option value="newest">Sắp xếp: Mới nhất</option>
          <option value="oldest">Sắp xếp: Cũ nhất</option>
          <option value="random">Sắp xếp: Ngẫu nhiên</option>
        </select>
        {sort === 'random' && (
          <button type="button" className="btn sm ghost" onClick={() => setShuffleNonce((n) => n + 1)}>
            ↻ Trộn lại
          </button>
        )}
        <div className="spacer" />
        {actions ?? (
          <Link className="btn sm primary" to="/create/step-1">
            + Tạo từ vựng
          </Link>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="notice muted">
          {keyword.trim() ? `Không có từ nào khớp với “${keyword}”.` : 'Chưa có từ nào ở đây.'}
        </div>
      ) : (
        visible.map((entry, index) => (
          <VocabCard
            key={entry.id}
            entry={entry}
            index={index + 1}
            onDelete={removeEntry}
            onRemoveFromCollection={onRemoveFromCollection}
          />
        ))
      )}
    </>
  );
}
