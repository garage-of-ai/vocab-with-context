import { createEmptyDraft, type AlternativeContext, type DifficultyLabel, type VocabDraft, type VocabEntry } from '../types';
import { newId } from './id';

const VALID_LABELS: DifficultyLabel[] = ['easier', 'equal', 'harder'];

export function entryToDraft(entry: VocabEntry): VocabDraft {
  return {
    context: entry.context,
    source: entry.source,
    targetStart: entry.targetStart,
    targetEnd: entry.targetEnd,
    decoding: entry.decoding,
    synonyms: [...entry.synonyms],
    alternatives: entry.alternatives.map((item) => ({ ...item })),
  };
}

/** Dọn khoảng trắng thừa trước khi lưu (không đụng vào `context` vì offset bám theo nó). */
export function normalizeDraft(draft: VocabDraft): VocabDraft {
  return {
    ...draft,
    source: draft.source.trim(),
    decoding: draft.decoding.trim(),
    synonyms: draft.synonyms.map((word) => word.trim()).filter(Boolean),
    alternatives: draft.alternatives
      .map((item) => ({ ...item, sentence: item.sentence.trim() }))
      .filter((item) => item.sentence.length > 0),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Đọc lại bản nháp đã lưu; thiếu hay hỏng phần nào thì dùng giá trị rỗng cho phần đó. */
export function parseStoredDraft(raw: unknown): VocabDraft | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.context !== 'string') return null;

  const empty = createEmptyDraft();
  const alternatives: AlternativeContext[] = Array.isArray(raw.alternatives)
    ? raw.alternatives.flatMap((item) => {
        if (!isRecord(item) || typeof item.sentence !== 'string') return [];
        const label = VALID_LABELS.includes(item.label as DifficultyLabel)
          ? (item.label as DifficultyLabel)
          : 'equal';
        return [{ id: typeof item.id === 'string' ? item.id : newId(), sentence: item.sentence, label }];
      })
    : [];

  return {
    ...empty,
    context: raw.context,
    source: typeof raw.source === 'string' ? raw.source : '',
    targetStart: typeof raw.targetStart === 'number' ? raw.targetStart : -1,
    targetEnd: typeof raw.targetEnd === 'number' ? raw.targetEnd : -1,
    decoding: typeof raw.decoding === 'string' ? raw.decoding : '',
    synonyms: Array.isArray(raw.synonyms)
      ? raw.synonyms.filter((item): item is string => typeof item === 'string')
      : [],
    alternatives,
  };
}
