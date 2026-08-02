import { displayTitleOf, MARK_RANK, type VocabEntry } from '../types';

export type SortMode = 'random' | 'az' | 'za' | 'newest' | 'oldest';

export const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'oldest', label: 'Cũ nhất' },
  { value: 'az', label: 'A → Z' },
  { value: 'za', label: 'Z → A' },
  { value: 'random', label: 'Ngẫu nhiên' },
];

export const DEFAULT_SORT: SortMode = 'newest';

export function isSortMode(value: unknown): value is SortMode {
  return SORT_OPTIONS.some((option) => option.value === value);
}

/**
 * PRNG có hạt giống (mulberry32). Thứ tự "ngẫu nhiên" phải dựng lại được từ
 * URL: rời đi sửa một từ rồi quay lại vẫn thấy đúng thứ tự cũ, đúng vị trí cũ.
 */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(items: T[], seed: number): T[] {
  const random = mulberry32(seed);
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

export interface SortOptions {
  sort: SortMode;
  /** Hạt giống cho chế độ ngẫu nhiên, lấy từ URL. */
  seed: number;
  /** Đẩy "Khó nhớ" rồi "Cần nhớ" lên đầu, trong cùng mức thì giữ thứ tự đã chọn. */
  pinMarked: boolean;
}

export function sortEntries(entries: VocabEntry[], options: SortOptions): VocabEntry[] {
  const { sort, seed, pinMarked } = options;

  let result: VocabEntry[];
  if (sort === 'random') {
    result = seededShuffle(entries, seed);
  } else if (sort === 'az' || sort === 'za') {
    result = [...entries].sort((a, b) => collator.compare(displayTitleOf(a), displayTitleOf(b)));
    if (sort === 'za') result.reverse();
  } else {
    result = [...entries].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    if (sort === 'newest') result.reverse();
  }

  // Array.prototype.sort ổn định nên chỉ cần so mức đánh dấu là giữ nguyên
  // thứ tự đã sắp ở trên bên trong mỗi mức.
  if (pinMarked) {
    result = [...result].sort((a, b) => MARK_RANK[a.mark] - MARK_RANK[b.mark]);
  }
  return result;
}

export const PAGE_SIZE = 100;

export function pageCountOf(total: number): number {
  return Math.max(1, Math.ceil(total / PAGE_SIZE));
}

export function clampPage(page: number, total: number): number {
  return Math.min(Math.max(1, page), pageCountOf(total));
}
