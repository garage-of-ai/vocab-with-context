import { newId } from '../lib/id';
import type { DifficultyLabel, VocabEntry } from '../types';

interface SampleInput {
  context: string;
  word: string;
  source: string;
  decoding: string;
  synonyms: string[];
  alternatives: { sentence: string; label: DifficultyLabel }[];
}

const SAMPLES: SampleInput[] = [
  {
    context: 'The old bridge was starting to crumble after decades of neglect.',
    word: 'crumble',
    source: 'BBC Learning English',
    decoding:
      'vỡ vụn ra thành từng mảnh nhỏ\n→ ở đây nhấn vào ý **cũ kỹ và xuống cấp dần theo thời gian**, không phải vỡ vì bị đập',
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
    word: 'meanders',
    source: '',
    decoding: 'uốn lượn quanh co, chảy hoặc đi theo đường vòng vèo chứ không thẳng',
    synonyms: [],
    alternatives: [
      { sentence: 'The river **meanders** slowly.', label: 'easier' },
      { sentence: 'The path **meanders** along the edge of the forest.', label: 'equal' },
    ],
  },
  {
    context: 'Winter leaves the branches dry and brittle, snapping at the slightest touch.',
    word: 'brittle',
    source: '',
    decoding: 'giòn, dễ gãy vụn khi bị tác động — thường vì khô hoặc thiếu độ dẻo',
    synonyms: [],
    alternatives: [],
  },
];

/** Ba từ vựng mẫu để xem thử màn Học khi chưa có dữ liệu nào. */
export function makeSampleEntries(): VocabEntry[] {
  const now = Date.now();

  return SAMPLES.map((sample, index) => {
    const start = sample.context.indexOf(sample.word);
    const createdAt = new Date(now - index * 60_000).toISOString();
    return {
      id: newId(),
      context: sample.context,
      source: sample.source,
      targetStart: start,
      targetEnd: start + sample.word.length,
      decoding: sample.decoding,
      synonyms: sample.synonyms,
      alternatives: sample.alternatives.map((item) => ({ ...item, id: newId() })),
      createdAt,
      updatedAt: createdAt,
    };
  });
}
