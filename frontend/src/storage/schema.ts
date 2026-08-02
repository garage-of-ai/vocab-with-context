import {
  isMemoryMark,
  isVocabCategory,
  titleFromTargets,
  type AlternativeContext,
  type Collection,
  type Decoding,
  type DifficultyLabel,
  type MemoryMark,
  type TargetRange,
  type VocabCategory,
  type VocabEntry,
} from '../types';
import { newId } from '../lib/id';
import { normalizeRanges } from '../lib/selection';

/**
 * Kiểm tra và làm sạch dữ liệu thô. Dùng chung cho cả dữ liệu tải từ cloud và
 * file JSON nhập từ ngoài vào — hai đường đó đều có thể chứa dữ liệu cũ hoặc
 * hỏng. Nguyên tắc: bỏ qua bản ghi sai định dạng thay vì làm sập cả app.
 *
 * Ở đây cũng là chỗ nâng cấp dữ liệu v1 → v2:
 * - `targetStart`/`targetEnd` (một vùng)  → `targets` (nhiều vùng)
 * - `decoding` (một chuỗi)                → `decodings` (nhiều thẻ)
 * - bổ sung `title`, `category`, `mark` với giá trị mặc định
 */

const VALID_LABELS: DifficultyLabel[] = ['easier', 'equal', 'harder'];

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseAlternative(raw: unknown): AlternativeContext | null {
  if (!isRecord(raw)) return null;
  const { id, sentence, label } = raw;
  if (typeof id !== 'string' || typeof sentence !== 'string') return null;
  if (typeof label !== 'string' || !VALID_LABELS.includes(label as DifficultyLabel)) return null;
  return { id, sentence, label: label as DifficultyLabel };
}

/** Đọc `targets` mới, và nếu không có thì dựng lại từ cặp offset kiểu v1. */
function parseTargets(raw: Record<string, unknown>, context: string): TargetRange[] {
  const list: TargetRange[] = [];

  if (Array.isArray(raw.targets)) {
    for (const item of raw.targets) {
      if (!isRecord(item)) continue;
      const { start, end } = item;
      if (typeof start === 'number' && typeof end === 'number') list.push({ start, end });
    }
  } else if (typeof raw.targetStart === 'number' && typeof raw.targetEnd === 'number') {
    list.push({ start: raw.targetStart, end: raw.targetEnd });
  }

  return normalizeRanges(context, list);
}

/** Đọc `decodings` mới; dữ liệu v1 chỉ có một chuỗi `decoding`. */
function parseDecodings(raw: Record<string, unknown>): Decoding[] {
  if (Array.isArray(raw.decodings)) {
    return raw.decodings.flatMap((item) => {
      if (typeof item === 'string') {
        return item.trim() ? [{ id: newId(), text: item }] : [];
      }
      if (!isRecord(item) || typeof item.text !== 'string' || !item.text.trim()) return [];
      return [{ id: typeof item.id === 'string' ? item.id : newId(), text: item.text }];
    });
  }

  if (typeof raw.decoding === 'string' && raw.decoding.trim()) {
    return [{ id: newId(), text: raw.decoding }];
  }
  return [];
}

export function parseEntry(raw: unknown): VocabEntry | null {
  if (!isRecord(raw)) return null;

  const { id, context, source, synonyms, alternatives } = raw;
  if (typeof id !== 'string' || typeof context !== 'string') return null;

  const targets = parseTargets(raw, context);
  const title =
    typeof raw.title === 'string' && raw.title.trim()
      ? raw.title.trim()
      : titleFromTargets(context, targets);

  // Không còn từ mục tiêu lẫn tiêu đề thì bản ghi không hiển thị được gì.
  if (targets.length === 0 && !title) return null;

  const createdAt = typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString();
  const category: VocabCategory = isVocabCategory(raw.category) ? raw.category : 'general';
  const mark: MemoryMark = isMemoryMark(raw.mark) ? raw.mark : 'none';

  return {
    id,
    context,
    source: typeof source === 'string' ? source : '',
    category,
    targets,
    title,
    decodings: parseDecodings(raw),
    synonyms: Array.isArray(synonyms) ? synonyms.filter((item): item is string => typeof item === 'string') : [],
    alternatives: Array.isArray(alternatives)
      ? alternatives.map(parseAlternative).filter((item): item is AlternativeContext => item !== null)
      : [],
    mark,
    createdAt,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : createdAt,
  };
}

export function parseCollection(raw: unknown): Collection | null {
  if (!isRecord(raw)) return null;

  const { id, name, description, entryIds } = raw;
  if (typeof id !== 'string' || typeof name !== 'string') return null;

  const createdAt = typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString();

  return {
    id,
    name,
    description: typeof description === 'string' ? description : '',
    // Bỏ id trùng để một từ không xuất hiện hai lần trong cùng bộ sưu tập.
    entryIds: Array.isArray(entryIds)
      ? [...new Set(entryIds.filter((item): item is string => typeof item === 'string'))]
      : [],
    createdAt,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : createdAt,
  };
}

export function parseEntryList(raw: unknown): VocabEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(parseEntry).filter((entry): entry is VocabEntry => entry !== null);
}

/** `knownIds` để loại bỏ tham chiếu tới từ vựng đã bị xoá. */
export function parseCollectionList(raw: unknown, knownIds?: Set<string>): Collection[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map(parseCollection)
    .filter((item): item is Collection => item !== null)
    .map((item) =>
      knownIds ? { ...item, entryIds: item.entryIds.filter((id) => knownIds.has(id)) } : item,
    );
}
