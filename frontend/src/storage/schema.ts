import type { AlternativeContext, Collection, DifficultyLabel, VocabEntry } from '../types';
import { isValidRange } from '../lib/selection';

/**
 * Kiểm tra và làm sạch dữ liệu thô. Dùng chung cho cả localStorage và file
 * JSON nhập từ ngoài vào — hai đường đó đều có thể chứa dữ liệu cũ hoặc hỏng.
 * Nguyên tắc: bỏ qua bản ghi sai định dạng thay vì làm sập cả app.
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

export function parseEntry(raw: unknown): VocabEntry | null {
  if (!isRecord(raw)) return null;

  const { id, context, source, targetStart, targetEnd, decoding, synonyms, alternatives } = raw;
  if (typeof id !== 'string' || typeof context !== 'string') return null;
  if (typeof targetStart !== 'number' || typeof targetEnd !== 'number') return null;
  if (!isValidRange(context, targetStart, targetEnd)) return null;

  const createdAt = typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString();

  return {
    id,
    context,
    source: typeof source === 'string' ? source : '',
    targetStart,
    targetEnd,
    decoding: typeof decoding === 'string' ? decoding : '',
    synonyms: Array.isArray(synonyms) ? synonyms.filter((item): item is string => typeof item === 'string') : [],
    alternatives: Array.isArray(alternatives)
      ? alternatives.map(parseAlternative).filter((item): item is AlternativeContext => item !== null)
      : [],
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
