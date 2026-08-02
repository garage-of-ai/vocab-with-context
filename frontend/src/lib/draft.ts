import {
  createEmptyDraft,
  isVocabCategory,
  titleFromTargets,
  type AlternativeContext,
  type Decoding,
  type DifficultyLabel,
  type TargetRange,
  type VocabDraft,
  type VocabEntry,
} from '../types';
import { newId } from './id';
import { normalizeRanges } from './selection';

const VALID_LABELS: DifficultyLabel[] = ['easier', 'equal', 'harder'];

export function entryToDraft(entry: VocabEntry): VocabDraft {
  return {
    context: entry.context,
    source: entry.source,
    category: entry.category,
    targets: entry.targets.map((item) => ({ ...item })),
    title: entry.title,
    decodings: entry.decodings.map((item) => ({ ...item })),
    synonyms: [...entry.synonyms],
    alternatives: entry.alternatives.map((item) => ({ ...item })),
  };
}

/** Dọn khoảng trắng thừa trước khi lưu (không đụng vào `context` vì offset bám theo nó). */
export function normalizeDraft(draft: VocabDraft): VocabDraft {
  const targets = normalizeRanges(draft.context, draft.targets);
  const title = draft.title.trim() || titleFromTargets(draft.context, targets);

  return {
    ...draft,
    source: draft.source.trim(),
    targets,
    title,
    decodings: draft.decodings
      .map((item) => ({ ...item, text: item.text.trim() }))
      .filter((item) => item.text.length > 0),
    synonyms: draft.synonyms.map((word) => word.trim()).filter(Boolean),
    alternatives: draft.alternatives
      .map((item) => ({ ...item, sentence: item.sentence.trim() }))
      .filter((item) => item.sentence.length > 0),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readTargets(raw: Record<string, unknown>, context: string): TargetRange[] {
  const list: TargetRange[] = [];
  if (Array.isArray(raw.targets)) {
    for (const item of raw.targets) {
      if (!isRecord(item)) continue;
      if (typeof item.start === 'number' && typeof item.end === 'number') {
        list.push({ start: item.start, end: item.end });
      }
    }
  } else if (typeof raw.targetStart === 'number' && typeof raw.targetEnd === 'number') {
    list.push({ start: raw.targetStart, end: raw.targetEnd });
  }
  return normalizeRanges(context, list);
}

function readDecodings(raw: Record<string, unknown>): Decoding[] {
  if (Array.isArray(raw.decodings)) {
    return raw.decodings.flatMap((item) => {
      if (typeof item === 'string') return [{ id: newId(), text: item }];
      if (!isRecord(item) || typeof item.text !== 'string') return [];
      return [{ id: typeof item.id === 'string' ? item.id : newId(), text: item.text }];
    });
  }
  if (typeof raw.decoding === 'string' && raw.decoding.trim()) {
    return [{ id: newId(), text: raw.decoding }];
  }
  return [];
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
    category: isVocabCategory(raw.category) ? raw.category : 'general',
    targets: readTargets(raw, raw.context),
    title: typeof raw.title === 'string' ? raw.title : '',
    decodings: readDecodings(raw),
    synonyms: Array.isArray(raw.synonyms)
      ? raw.synonyms.filter((item): item is string => typeof item === 'string')
      : [],
    alternatives,
  };
}
