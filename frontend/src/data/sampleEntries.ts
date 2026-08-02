import { newId } from '../lib/id';
import type { DifficultyLabel, VocabCategory, VocabEntry } from '../types';

interface SampleInput {
  context: string;
  /** Các cụm cần bôi đậm, tìm theo thứ tự xuất hiện trong `context`. */
  words: string[];
  source: string;
  category: VocabCategory;
  decodings: string[];
  synonyms: string[];
  alternatives: { sentence: string; label: DifficultyLabel }[];
}

const SAMPLES: SampleInput[] = [
  {
    context: 'The old bridge was starting to crumble after decades of neglect.',
    words: ['crumble'],
    source: 'BBC Learning English',
    category: 'action',
    decodings: [
      'vỡ vụn ra thành từng mảnh nhỏ\n→ ở đây nhấn vào ý **cũ kỹ và xuống cấp dần theo thời gian**, không phải vỡ vì bị đập',
      'nghĩa bóng: **niềm tin, tổ chức, kế hoạch** dần sụp đổ',
    ],
    synonyms: ['break apart', 'fall to pieces', 'decay'],
    alternatives: [
      { sentence: 'The cookie **crumbled** in my hand.', label: 'easier' },
      { sentence: 'Parts of the cliff have begun to **crumble** into the sea.', label: 'equal' },
      {
        sentence:
          'Public confidence in the institution began to **crumble** long before the scandal broke.',
        label: 'harder',
      },
    ],
  },
  {
    context: 'The stream meanders gently through the meadow before reaching the lake.',
    words: ['meanders', 'gently'],
    source: '',
    category: 'action',
    decodings: ['uốn lượn quanh co, chảy hoặc đi theo đường vòng vèo chứ không thẳng'],
    synonyms: [],
    alternatives: [
      { sentence: 'The river **meanders** slowly.', label: 'easier' },
      { sentence: 'The path **meanders** along the edge of the forest.', label: 'equal' },
    ],
  },
  {
    context: 'Winter leaves the branches dry and brittle, snapping at the slightest touch.',
    words: ['brittle'],
    source: '',
    category: 'attribute',
    decodings: ['giòn, dễ gãy vụn khi bị tác động — thường vì khô hoặc thiếu độ dẻo'],
    synonyms: [],
    alternatives: [],
  },
];

/** Ba từ vựng mẫu để xem thử màn Học khi chưa có dữ liệu nào. */
export function makeSampleEntries(): VocabEntry[] {
  const now = Date.now();

  return SAMPLES.map((sample, index) => {
    const createdAt = new Date(now - index * 60_000).toISOString();

    let searchFrom = 0;
    const targets = sample.words.flatMap((word) => {
      const start = sample.context.indexOf(word, searchFrom);
      if (start === -1) return [];
      searchFrom = start + word.length;
      return [{ start, end: start + word.length }];
    });

    return {
      id: newId(),
      context: sample.context,
      source: sample.source,
      category: sample.category,
      targets,
      title: sample.words.join(' '),
      decodings: sample.decodings.map((text) => ({ id: newId(), text })),
      synonyms: sample.synonyms,
      alternatives: sample.alternatives.map((item) => ({ id: newId(), ...item })),
      mark: 'none' as const,
      createdAt,
      updatedAt: createdAt,
    };
  });
}
