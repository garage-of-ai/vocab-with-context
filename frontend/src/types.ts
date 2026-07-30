/** Nhãn độ khó của một ngữ cảnh thay thế so với ngữ cảnh gốc. */
export type DifficultyLabel = 'easier' | 'equal' | 'harder';

export const DIFFICULTY_LABELS: Record<DifficultyLabel, string> = {
  easier: 'Dễ hơn',
  equal: 'Tương đương',
  harder: 'Khó hơn',
};

export const DIFFICULTY_ORDER: DifficultyLabel[] = ['easier', 'equal', 'harder'];

/** Một câu khác cũng chứa từ mục tiêu với đúng nghĩa đó. */
export interface AlternativeContext {
  id: string;
  sentence: string;
  label: DifficultyLabel;
}

/**
 * Một "từ vựng" theo nghĩa của ứng dụng: từ mục tiêu luôn gắn với ngữ cảnh
 * chứa nó. `targetStart`/`targetEnd` là vị trí ký tự của vùng đã bôi đậm
 * bên trong `context` (nửa mở: [start, end)).
 */
export interface VocabEntry {
  id: string;
  context: string;
  source: string;
  targetStart: number;
  targetEnd: number;
  /** Bước 3 — người dùng gọi là "Giải mã", có thể là cả một câu. */
  decoding: string;
  /** Bước 4 — các từ gần tương đương mà người dùng đã hiểu từ trước. */
  synonyms: string[];
  /** Bước 5 — các ngữ cảnh thay thế kèm nhãn độ khó. */
  alternatives: AlternativeContext[];
  createdAt: string;
  updatedAt: string;
}

/** Dữ liệu của một từ vựng khi chưa được lưu (chưa có id, mốc thời gian). */
export type VocabDraft = Omit<VocabEntry, 'id' | 'createdAt' | 'updatedAt'>;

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

export function targetWordOf(entry: Pick<VocabEntry, 'context' | 'targetStart' | 'targetEnd'>): string {
  return entry.context.slice(entry.targetStart, entry.targetEnd);
}

export function alternativesByLabel(
  entry: Pick<VocabEntry, 'alternatives'>,
  label: DifficultyLabel,
): AlternativeContext[] {
  return entry.alternatives.filter((item) => item.label === label);
}

export function createEmptyDraft(): VocabDraft {
  return {
    context: '',
    source: '',
    targetStart: -1,
    targetEnd: -1,
    decoding: '',
    synonyms: [],
    alternatives: [],
  };
}
