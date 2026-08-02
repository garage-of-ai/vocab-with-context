/** Nhãn độ khó của một ngữ cảnh thay thế so với ngữ cảnh gốc. */
export type DifficultyLabel = 'easier' | 'equal' | 'harder';

export const DIFFICULTY_LABELS: Record<DifficultyLabel, string> = {
  easier: 'Dễ hơn',
  equal: 'Tương đương',
  harder: 'Khó hơn',
};

export const DIFFICULTY_ORDER: DifficultyLabel[] = ['easier', 'equal', 'harder'];

/** Phân loại từ vựng, chọn ở bước 1. "general" là mặc định và không hiện badge. */
export type VocabCategory = 'general' | 'object' | 'attribute' | 'sub-attribute' | 'action' | 'idiom';

export const CATEGORY_LABELS: Record<VocabCategory, string> = {
  general: 'Chung',
  object: 'Đối tượng',
  attribute: 'Thuộc tính',
  'sub-attribute': 'Thuộc tính phụ',
  action: 'Hành động',
  idiom: 'Thành ngữ',
};

export const CATEGORY_ORDER: VocabCategory[] = [
  'general',
  'object',
  'attribute',
  'sub-attribute',
  'action',
  'idiom',
];

export function isVocabCategory(value: unknown): value is VocabCategory {
  return typeof value === 'string' && value in CATEGORY_LABELS;
}

/**
 * Mức đánh dấu khó nhớ, bấm toggle ngay trong lúc học:
 * none → need → hard → none.
 */
export type MemoryMark = 'none' | 'need' | 'hard';

export const MARK_LABELS: Record<MemoryMark, string> = {
  none: 'Bình thường',
  need: 'Cần nhớ',
  hard: 'Khó nhớ',
};

/** Khó nhớ xếp trên Cần nhớ, Cần nhớ xếp trên phần còn lại. */
export const MARK_RANK: Record<MemoryMark, number> = { hard: 0, need: 1, none: 2 };

export function isMemoryMark(value: unknown): value is MemoryMark {
  return value === 'none' || value === 'need' || value === 'hard';
}

export function nextMark(mark: MemoryMark): MemoryMark {
  if (mark === 'none') return 'need';
  return mark === 'need' ? 'hard' : 'none';
}

/** Một câu khác cũng chứa từ mục tiêu với đúng nghĩa đó. */
export interface AlternativeContext {
  id: string;
  sentence: string;
  label: DifficultyLabel;
}

/** Vùng ký tự đã bôi đậm bên trong `context` (nửa mở: [start, end)). */
export interface TargetRange {
  start: number;
  end: number;
}

/** Một thẻ giải mã. Một từ vựng có thể có nhiều thẻ, hoặc không có thẻ nào. */
export interface Decoding {
  id: string;
  text: string;
}

/**
 * Một "từ vựng" theo nghĩa của ứng dụng: (các) từ mục tiêu luôn gắn với ngữ
 * cảnh chứa chúng. `title` là tên hiển thị — mặc định ghép từ các vùng đã bôi
 * đậm nhưng người dùng sửa được.
 */
export interface VocabEntry {
  id: string;
  context: string;
  source: string;
  /** Bước 1 — phân loại; mặc định "general". */
  category: VocabCategory;
  /** Bước 2 — một hoặc nhiều vùng bôi đậm, đã sắp theo vị trí. */
  targets: TargetRange[];
  /** Bước 2 — tiêu đề hiển thị, sửa tay được. */
  title: string;
  /** Bước 3 — người dùng gọi là "Giải mã"; không bắt buộc, có thể nhiều thẻ. */
  decodings: Decoding[];
  /** Bước 4 — các từ gần tương đương mà người dùng đã hiểu từ trước. */
  synonyms: string[];
  /** Bước 5 — các ngữ cảnh thay thế kèm nhãn độ khó. */
  alternatives: AlternativeContext[];
  /** Đánh dấu khó nhớ, bấm trong lúc học chứ không phải lúc sửa từ. */
  mark: MemoryMark;
  createdAt: string;
  updatedAt: string;
}

/** Dữ liệu của một từ vựng khi chưa được lưu (chưa có id, mốc thời gian). */
export type VocabDraft = Omit<VocabEntry, 'id' | 'createdAt' | 'updatedAt' | 'mark'>;

/**
 * Một nhóm từ vựng do người dùng tự gom. Chỉ giữ `entryIds` chứ không nhúng
 * cả từ vựng, để sửa từ ở một chỗ là mọi bộ sưu tập đều thấy bản mới.
 */
export interface Collection {
  id: string;
  name: string;
  description: string;
  entryIds: string[];
  createdAt: string;
  updatedAt: string;
}

export type CollectionDraft = Omit<Collection, 'id' | 'createdAt' | 'updatedAt'>;

export function createEmptyCollectionDraft(): CollectionDraft {
  return { name: '', description: '', entryIds: [] };
}

/**
 * Tiêu đề tự động: ghép nội dung các vùng bôi đậm theo đúng thứ tự xuất hiện,
 * ngăn nhau bằng đúng một dấu cách.
 */
export function titleFromTargets(context: string, targets: TargetRange[]): string {
  return [...targets]
    .sort((a, b) => a.start - b.start)
    .map((range) => context.slice(range.start, range.end).trim())
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Tên hiển thị của một từ vựng: tiêu đề tay, nếu trống thì suy ra từ vùng bôi đậm. */
export function displayTitleOf(
  entry: Pick<VocabEntry, 'context' | 'targets' | 'title'>,
): string {
  const manual = entry.title.trim();
  return manual || titleFromTargets(entry.context, entry.targets);
}

export function alternativesByLabel(
  entry: Pick<VocabEntry, 'alternatives'>,
  label: DifficultyLabel,
): AlternativeContext[] {
  return entry.alternatives.filter((item) => item.label === label);
}

/** Có ít nhất một thẻ giải mã còn nội dung hay không. */
export function hasDecoding(entry: Pick<VocabEntry, 'decodings'>): boolean {
  return entry.decodings.some((item) => item.text.trim().length > 0);
}

export function createEmptyDraft(): VocabDraft {
  return {
    context: '',
    source: '',
    category: 'general',
    targets: [],
    title: '',
    decodings: [],
    synonyms: [],
    alternatives: [],
  };
}