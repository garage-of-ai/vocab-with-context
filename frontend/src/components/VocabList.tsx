import { useEffect, useMemo, type ReactNode } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { stripMarkers } from '../lib/markup';
import {
  clampPage,
  DEFAULT_SORT,
  isSortMode,
  PAGE_SIZE,
  pageCountOf,
  sortEntries,
  SORT_OPTIONS,
  type SortMode,
} from '../lib/sortEntries';
import { useVocabStore } from '../store/vocabContext';
import type { VocabEntry } from '../types';
import { VocabCard } from './VocabCard';

/** So khớp trên nội dung đã bỏ dấu `**`, để gõ "crumble" vẫn thấy "**crumble**". */
function matches(entry: VocabEntry, keyword: string): boolean {
  const haystack = stripMarkers(
    [
      entry.title,
      entry.context,
      entry.source,
      ...entry.decodings.map((item) => item.text),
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

/**
 * Thanh công cụ (tìm / sắp xếp / ghim) + phân trang + danh sách thẻ — dùng
 * chung cho màn Học và bộ sưu tập.
 *
 * Toàn bộ trạng thái nằm trên URL (q, sort, seed, pin, page) chứ không phải
 * useState: đi sửa một từ rồi quay lại là thấy đúng trang, đúng thứ tự, và
 * cuộn thẳng tới thẻ vừa sửa nhờ hash `#e-<id>`.
 */
export function VocabList({ entries, total, actions, onRemoveFromCollection }: VocabListProps) {
  const { removeEntry, cycleMark } = useVocabStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  const keyword = searchParams.get('q') ?? '';
  const sortParam = searchParams.get('sort');
  const sort: SortMode = isSortMode(sortParam) ? sortParam : DEFAULT_SORT;
  const seed = Number(searchParams.get('seed')) || 1;
  const pinMarked = searchParams.get('pin') === '1';

  /** Ghi tham số lên URL; `replace` để gõ tìm kiếm không làm phình history. */
  function setParams(changes: Record<string, string | null>, replace = false) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    setSearchParams(next, { replace });
  }

  const visible = useMemo(() => {
    const needle = stripMarkers(keyword.trim()).toLowerCase();
    const filtered = needle ? entries.filter((entry) => matches(entry, needle)) : entries;
    return sortEntries(filtered, { sort, seed, pinMarked });
  }, [entries, keyword, sort, seed, pinMarked]);

  const pageCount = pageCountOf(visible.length);
  const page = clampPage(Number(searchParams.get('page')) || 1, visible.length);
  const start = (page - 1) * PAGE_SIZE;
  const pageItems = visible.slice(start, start + PAGE_SIZE);

  // Quay lại từ màn sửa: cuộn tới đúng thẻ đã rời đi.
  const hash = location.hash;
  useEffect(() => {
    if (!hash.startsWith('#e-')) return;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    target.scrollIntoView({ block: 'center' });
    target.classList.add('just-edited');
    const timer = window.setTimeout(() => target.classList.remove('just-edited'), 2000);
    return () => window.clearTimeout(timer);
  }, [hash, pageItems.length]);

  // Địa chỉ hiện tại (không kèm hash) để thẻ biết chỗ quay về sau khi sửa.
  const listUrl = `${location.pathname}${location.search}`;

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
          onChange={(event) =>
            setParams({ q: event.target.value || null, page: null }, true)
          }
        />
        <select
          value={sort}
          aria-label="Sắp xếp"
          onChange={(event) => {
            const value = event.target.value as SortMode;
            setParams({
              sort: value,
              page: null,
              // Mỗi lần chọn "ngẫu nhiên" là một thứ tự mới, nhưng cố định
              // trong suốt phiên xem nhờ hạt giống nằm trên URL.
              seed: value === 'random' ? String(Date.now() % 100000) : null,
            });
          }}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              Sắp xếp: {option.label}
            </option>
          ))}
        </select>
        {sort === 'random' && (
          <button
            type="button"
            className="btn sm ghost"
            onClick={() => setParams({ seed: String(Date.now() % 100000), page: null })}
          >
            ↻ Trộn lại
          </button>
        )}
        <button
          type="button"
          className={pinMarked ? 'btn sm sun' : 'btn sm ghost'}
          aria-pressed={pinMarked}
          onClick={() => setParams({ pin: pinMarked ? null : '1', page: null })}
        >
          📌 Ghim từ khó nhớ
        </button>
        <div className="spacer" />
        {actions ?? (
          <Link className="btn sm primary" to="/create/step-1">
            + Tạo từ vựng
          </Link>
        )}
      </div>

      {pageCount > 1 && (
        <Pager page={page} pageCount={pageCount} onGo={(value) => setParams({ page: String(value) })} />
      )}

      {pageItems.length === 0 ? (
        <div className="notice muted">
          {keyword.trim() ? `Không có từ nào khớp với “${keyword}”.` : 'Chưa có từ nào ở đây.'}
        </div>
      ) : (
        pageItems.map((entry, index) => (
          <VocabCard
            key={entry.id}
            entry={entry}
            index={start + index + 1}
            onDelete={removeEntry}
            onCycleMark={cycleMark}
            backTo={`${listUrl}#e-${entry.id}`}
            onRemoveFromCollection={onRemoveFromCollection}
          />
        ))
      )}

      {pageCount > 1 && (
        <Pager page={page} pageCount={pageCount} onGo={(value) => setParams({ page: String(value) })} />
      )}
    </>
  );
}

function Pager({
  page,
  pageCount,
  onGo,
}: {
  page: number;
  pageCount: number;
  onGo: (page: number) => void;
}) {
  function go(value: number) {
    onGo(Math.min(Math.max(1, value), pageCount));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <nav className="pager" aria-label="Phân trang">
      <button type="button" className="btn sm ghost" disabled={page === 1} onClick={() => go(page - 1)}>
        ← Trang trước
      </button>
      <span className="count">
        Trang {page}/{pageCount}
      </span>
      <button
        type="button"
        className="btn sm ghost"
        disabled={page === pageCount}
        onClick={() => go(page + 1)}
      >
        Trang sau →
      </button>
    </nav>
  );
}
