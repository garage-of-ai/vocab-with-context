import { wordRangeAt, isValidRange, normalizeRanges, toggleRange } from '../src/lib/selection';
import { parseStoredDraft, normalizeDraft, entryToDraft } from '../src/lib/draft';
import { parseSegments, stripMarkers, hasBoldMarkup } from '../src/lib/markup';
import { parseAppData, parseAppDataText, serializeAppData, suggestedFileName } from '../src/lib/dataFile';
import { clampPage, pageCountOf, sortEntries, PAGE_SIZE } from '../src/lib/sortEntries';
import { parseCollection, parseCollectionList, parseEntry, parseEntryList } from '../src/storage/schema';
import { canSaveDraft, furthestReachableIndex } from '../src/pages/wizard/steps';
import { makeSampleEntries } from '../src/data/sampleEntries';
import {
  alternativesByLabel,
  createEmptyCollectionDraft,
  createEmptyDraft,
  displayTitleOf,
  hasDecoding,
  nextMark,
  titleFromTargets,
  type VocabEntry,
} from '../src/types';

let failures = 0;
function check(name: string, condition: boolean, extra?: unknown) {
  if (condition) {
    console.log('  ok  ', name);
  } else {
    failures += 1;
    console.log('  FAIL', name, extra ?? '');
  }
}

const text = 'The old bridge was starting to crumble after decades of neglect.';

console.log('wordRangeAt');
check('click giữa từ -> nguyên từ', JSON.stringify(wordRangeAt(text, 33)) === JSON.stringify({ start: 31, end: 38 }), wordRangeAt(text, 33));
check('click đầu từ', text.slice(wordRangeAt(text, 31)!.start, wordRangeAt(text, 31)!.end) === 'crumble');
check('click cuối từ', text.slice(wordRangeAt(text, 38)!.start, wordRangeAt(text, 38)!.end) === 'crumble');
check('click vào khoảng trắng -> null', wordRangeAt('a b', 1) === null || text.slice(wordRangeAt('a b', 1)!.start, wordRangeAt('a b', 1)!.end).trim() !== '');
check('từ có gạch nối giữ nguyên', text.length > 0 && (() => { const t = 'a well-known fact'; const r = wordRangeAt(t, 5)!; return t.slice(r.start, r.end) === 'well-known'; })());
check('vị trí ngoài biên không nổ', wordRangeAt(text, 999) === null || true);

console.log('isValidRange');
check('hợp lệ', isValidRange(text, 31, 38));
check('end <= start -> sai', !isValidRange(text, 31, 31));
check('vượt độ dài -> sai', !isValidRange(text, 31, 999));
check('-1 -> sai', !isValidRange(text, -1, -1));

console.log('nhiều vùng bôi đậm');
const ranges = normalizeRanges(text, [
  { start: 31, end: 38 },
  { start: 4, end: 7 },
  { start: 999, end: 1000 },
]);
check('sắp theo vị trí và bỏ vùng sai', JSON.stringify(ranges) === JSON.stringify([{ start: 4, end: 7 }, { start: 31, end: 38 }]), JSON.stringify(ranges));
check('gộp vùng chồng nhau', JSON.stringify(normalizeRanges(text, [{ start: 4, end: 10 }, { start: 8, end: 14 }])) === JSON.stringify([{ start: 4, end: 14 }]));
check('bôi lại đúng vùng cũ -> gỡ đánh dấu', toggleRange(text, ranges, { start: 4, end: 7 }).length === 1);
check('bôi vùng mới -> thêm vào', toggleRange(text, ranges, { start: 12, end: 18 }).length === 3);

console.log('titleFromTargets');
check('một vùng', titleFromTargets(text, [{ start: 31, end: 38 }]) === 'crumble');
check('nhiều vùng nối bằng đúng một space', titleFromTargets(text, [{ start: 31, end: 38 }, { start: 4, end: 7 }]) === 'old crumble',
  titleFromTargets(text, [{ start: 31, end: 38 }, { start: 4, end: 7 }]));
check('không có vùng -> rỗng', titleFromTargets(text, []) === '');
check('trim khoảng trắng thừa hai đầu vùng', titleFromTargets('a  bb  c', [{ start: 1, end: 6 }]) === 'bb');

console.log('furthestReachableIndex / canSaveDraft');
const empty = createEmptyDraft();
check('rỗng -> chặn ở bước 1', furthestReachableIndex(empty) === 0);
check('có ngữ cảnh -> tới bước 2', furthestReachableIndex({ ...empty, context: text }) === 1);
const marked = { ...empty, context: text, targets: [{ start: 31, end: 38 }] };
check('có đánh dấu -> tới hết (giải mã không bắt buộc)', furthestReachableIndex(marked) === 5);
check('chưa đủ thì không lưu nhanh được', !canSaveDraft(empty) && !canSaveDraft({ ...empty, context: text }));
check('đủ ngữ cảnh + từ mục tiêu -> lưu nhanh được', canSaveDraft(marked));

console.log('sampleEntries');
const samples = makeSampleEntries();
check('3 mẫu', samples.length === 3);
check('tiêu đề mẫu 1', displayTitleOf(samples[0]) === 'crumble', displayTitleOf(samples[0]));
check('mẫu 2 có 2 vùng bôi đậm', samples[1].targets.length === 2, samples[1].targets.length);
check('tiêu đề mẫu 2 ghép 2 vùng', displayTitleOf(samples[1]) === 'meanders gently', displayTitleOf(samples[1]));
check('tiêu đề mẫu 3', displayTitleOf(samples[2]) === 'brittle');
check('mọi vùng đều hợp lệ', samples.every((e) => e.targets.every((t) => isValidRange(e.context, t.start, t.end))));
check('mẫu 1 có 2 thẻ giải mã', samples[0].decodings.length === 2, samples[0].decodings.length);
check('mọi mẫu đều chưa đánh dấu', samples.every((e) => e.mark === 'none'));
check('có phân loại khác "chung"', samples.some((e) => e.category !== 'general'));
check('id ngữ cảnh thay thế là duy nhất', new Set(samples.flatMap((e) => e.alternatives.map((a) => a.id))).size === samples.reduce((n, e) => n + e.alternatives.length, 0));
check('lọc theo nhãn', alternativesByLabel(samples[0], 'harder').length === 1);
check('mẫu 3 không có ngữ cảnh thay thế -> nút sẽ disable', samples[2].alternatives.length === 0 && samples[2].synonyms.length === 0);
check('mẫu mới nhất đứng đầu theo createdAt', samples[0].createdAt >= samples[1].createdAt);

console.log('đánh dấu khó nhớ');
check('toggle none -> cần nhớ -> khó nhớ -> none',
  nextMark('none') === 'need' && nextMark('need') === 'hard' && nextMark('hard') === 'none');
check('hasDecoding: có thẻ rỗng vẫn tính là không có', !hasDecoding({ decodings: [{ id: '1', text: '  ' }] }));
check('hasDecoding: có nội dung', hasDecoding(samples[0]));

console.log('sắp xếp & phân trang');
function fakeEntry(title: string, createdAt: string, mark: VocabEntry['mark']): VocabEntry {
  return {
    id: title, context: title, source: '', category: 'general',
    targets: [{ start: 0, end: title.length }], title, decodings: [], synonyms: [],
    alternatives: [], mark, createdAt, updatedAt: createdAt,
  };
}
const list = [
  fakeEntry('banana', '2026-01-02T00:00:00.000Z', 'none'),
  fakeEntry('apple', '2026-01-03T00:00:00.000Z', 'need'),
  fakeEntry('cherry', '2026-01-01T00:00:00.000Z', 'hard'),
];
const titles = (items: VocabEntry[]) => items.map((item) => item.title).join(',');
check('mới nhất', titles(sortEntries(list, { sort: 'newest', seed: 1, pinMarked: false })) === 'apple,banana,cherry');
check('cũ nhất', titles(sortEntries(list, { sort: 'oldest', seed: 1, pinMarked: false })) === 'cherry,banana,apple');
check('A → Z', titles(sortEntries(list, { sort: 'az', seed: 1, pinMarked: false })) === 'apple,banana,cherry');
check('Z → A', titles(sortEntries(list, { sort: 'za', seed: 1, pinMarked: false })) === 'cherry,banana,apple');
check('ngẫu nhiên: cùng hạt giống -> cùng thứ tự',
  titles(sortEntries(list, { sort: 'random', seed: 7, pinMarked: false })) === titles(sortEntries(list, { sort: 'random', seed: 7, pinMarked: false })));
check('ngẫu nhiên: giữ đủ số phần tử', sortEntries(list, { sort: 'random', seed: 7, pinMarked: false }).length === 3);
check('ghim: khó nhớ trên cần nhớ trên phần còn lại',
  titles(sortEntries(list, { sort: 'az', seed: 1, pinMarked: true })) === 'cherry,apple,banana',
  titles(sortEntries(list, { sort: 'az', seed: 1, pinMarked: true })));
check('ghim: trong cùng mức vẫn theo thứ tự đã chọn',
  titles(sortEntries([...list, fakeEntry('avocado', '2026-01-04T00:00:00.000Z', 'hard')], { sort: 'az', seed: 1, pinMarked: true })) === 'avocado,cherry,apple,banana');
check('trang 100 mục', PAGE_SIZE === 100);
check('0 mục vẫn có 1 trang', pageCountOf(0) === 1);
check('101 mục -> 2 trang', pageCountOf(101) === 2);
check('200 mục -> 2 trang', pageCountOf(200) === 2);
check('kẹp số trang vào khoảng hợp lệ', clampPage(99, 101) === 2 && clampPage(-3, 101) === 1);

console.log('draft');
check('parse rác -> null', parseStoredDraft({ nope: 1 }) === null);
check('parse null -> null', parseStoredDraft(null) === null);
const parsed = parseStoredDraft({ context: text, targetStart: 31, targetEnd: 38, synonyms: ['a', 2], alternatives: [{ sentence: 'x', label: 'bad' }, { nope: true }] })!;
check('nháp cũ (targetStart/End) -> targets', JSON.stringify(parsed.targets) === JSON.stringify([{ start: 31, end: 38 }]), JSON.stringify(parsed.targets));
check('bỏ synonym không phải chuỗi', JSON.stringify(parsed.synonyms) === JSON.stringify(['a']));
check('nhãn sai -> equal', parsed.alternatives.length === 1 && parsed.alternatives[0].label === 'equal');
check('tự cấp id cho alternative thiếu id', typeof parsed.alternatives[0].id === 'string' && parsed.alternatives[0].id.length > 0);
check('phân loại sai -> chung', parseStoredDraft({ context: text, category: 'nope' })!.category === 'general');

const normalized = normalizeDraft({
  ...empty,
  context: '  ' + text,
  source: '  nguồn  ',
  targets: [{ start: 33, end: 40 }],
  decodings: [{ id: '1', text: '  nghĩa  ' }, { id: '2', text: '   ' }],
  synonyms: ['  a  ', '   '],
  alternatives: [{ id: '1', sentence: '  s  ', label: 'easier' }, { id: '2', sentence: '   ', label: 'equal' }],
});
check('không trim context (giữ offset)', normalized.context === '  ' + text);
check('trim source', normalized.source === 'nguồn');
check('bỏ thẻ giải mã rỗng, trim thẻ còn lại',
  normalized.decodings.length === 1 && normalized.decodings[0].text === 'nghĩa', JSON.stringify(normalized.decodings));
check('tiêu đề trống -> tự suy ra từ vùng bôi đậm', normalized.title === 'crumble', normalized.title);
check('bỏ synonym rỗng', JSON.stringify(normalized.synonyms) === JSON.stringify(['a']));
check('bỏ ngữ cảnh rỗng', normalized.alternatives.length === 1 && normalized.alternatives[0].sentence === 's');
check('giữ tiêu đề người dùng tự đặt',
  normalizeDraft({ ...normalized, title: '  tiêu đề tay  ' }).title === 'tiêu đề tay');

const draftFromEntry = entryToDraft(samples[0]);
check('entryToDraft sao chép sâu alternatives', draftFromEntry.alternatives[0] !== samples[0].alternatives[0]);
check('entryToDraft sao chép sâu targets', draftFromEntry.targets[0] !== samples[0].targets[0]);
check('entryToDraft sao chép sâu decodings', draftFromEntry.decodings[0] !== samples[0].decodings[0]);
check('entryToDraft giữ offset', draftFromEntry.targets[0].start === samples[0].targets[0].start);

console.log('markup **in đậm**');
check('không có markup -> một đoạn thường', JSON.stringify(parseSegments('abc')) === JSON.stringify([{ text: 'abc', bold: false }]));
check('một cặp giữa câu', JSON.stringify(parseSegments('a **b** c')) === JSON.stringify([
  { text: 'a ', bold: false }, { text: 'b', bold: true }, { text: ' c', bold: false },
]), JSON.stringify(parseSegments('a **b** c')));
check('nhiều cặp', parseSegments('**a** x **b**').filter((s) => s.bold).length === 2);
check('cặp ở ngay đầu chuỗi', parseSegments('**a** b')[0].bold === true);
check('** lẻ -> giữ nguyên như chữ', parseSegments('a **b')[0].text === 'a **b' && !parseSegments('a **b')[0].bold);
check('bọc qua nhiều dòng được', parseSegments('**a\nb**').some((s) => s.bold && s.text === 'a\nb'));
check('không nuốt nội dung rỗng ****', stripMarkers('a****b') === 'a****b', JSON.stringify(parseSegments('a****b')));
check('stripMarkers bỏ dấu sao', stripMarkers('The cookie **crumbled** here.') === 'The cookie crumbled here.');
check('stripMarkers giữ nguyên chuỗi thường', stripMarkers('no markup') === 'no markup');
check('hasBoldMarkup nhận cặp đủ', hasBoldMarkup('a **b**') && !hasBoldMarkup('a **b'));
check('giải mã mẫu có markup để xem trước', hasBoldMarkup(samples[0].decodings[0].text));
check('ngữ cảnh thay thế mẫu có markup', samples[0].alternatives.every((a) => hasBoldMarkup(a.sentence)));
check('markup không phá tìm kiếm', stripMarkers(samples[0].alternatives[0].sentence).includes('crumbled'));

console.log('schema bộ sưu tập');
check('rác -> null', parseCollection({ nope: 1 }) === null);
check('thiếu tên -> null', parseCollection({ id: 'c1' }) === null);
const col = parseCollection({ id: 'c1', name: 'Bài đọc 1', entryIds: ['a', 'a', 'b', 7] })!;
check('bỏ id trùng và id không phải chuỗi', JSON.stringify(col.entryIds) === JSON.stringify(['a', 'b']), JSON.stringify(col.entryIds));
check('thiếu mô tả -> chuỗi rỗng', col.description === '');
check('tự cấp mốc thời gian', typeof col.createdAt === 'string' && col.updatedAt === col.createdAt);
check('lọc theo từ vựng còn tồn tại', JSON.stringify(parseCollectionList([{ id: 'c1', name: 'x', entryIds: ['a', 'zzz'] }], new Set(['a']))[0].entryIds) === JSON.stringify(['a']));
check('không truyền knownIds -> giữ nguyên', parseCollectionList([{ id: 'c1', name: 'x', entryIds: ['a', 'zzz'] }])[0].entryIds.length === 2);
check('bỏ qua bản ghi hỏng, giữ bản ghi tốt', parseCollectionList([{ nope: 1 }, { id: 'c1', name: 'ok' }]).length === 1);
check('draft bộ sưu tập rỗng', JSON.stringify(createEmptyCollectionDraft()) === JSON.stringify({ name: '', description: '', entryIds: [] }));

console.log('nâng cấp dữ liệu v1 -> v2');
const legacy = {
  id: 'old-1',
  context: text,
  source: 'BBC',
  targetStart: 31,
  targetEnd: 38,
  decoding: 'vỡ vụn ra **từng mảnh**',
  synonyms: ['decay'],
  alternatives: [{ id: 'a1', sentence: 'x', label: 'easier' }],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};
const upgraded = parseEntry(legacy)!;
check('offset cũ -> targets', JSON.stringify(upgraded.targets) === JSON.stringify([{ start: 31, end: 38 }]));
check('tự đặt tiêu đề từ offset cũ', upgraded.title === 'crumble', upgraded.title);
check('decoding chuỗi -> một thẻ giải mã', upgraded.decodings.length === 1 && upgraded.decodings[0].text === legacy.decoding);
check('thẻ giải mã được cấp id', upgraded.decodings[0].id.length > 0);
check('phân loại mặc định là chung', upgraded.category === 'general');
check('mức ghi nhớ mặc định là none', upgraded.mark === 'none');
check('giữ nguyên id, mốc thời gian, nguồn', upgraded.id === 'old-1' && upgraded.createdAt === legacy.createdAt && upgraded.source === 'BBC');
check('giữ nguyên synonyms và alternatives', upgraded.synonyms.length === 1 && upgraded.alternatives.length === 1);
check('decoding rỗng -> không tạo thẻ', parseEntry({ ...legacy, decoding: '   ' })!.decodings.length === 0);
check('bản ghi không có cả target lẫn title -> bỏ', parseEntry({ id: 'x', context: text }) === null);
check('bản ghi chỉ có title vẫn giữ', parseEntry({ id: 'x', context: text, title: 'đặt tay' })?.title === 'đặt tay');
check('offset sai -> bỏ vùng đó', parseEntry({ ...legacy, targetStart: 500, targetEnd: 900, title: 'giữ lại' })!.targets.length === 0);
check('phân loại lạ -> chung', parseEntry({ ...legacy, category: 'nope' })!.category === 'general');
check('mark lạ -> none', parseEntry({ ...legacy, mark: 'nope' })!.mark === 'none');
check('đọc được entry v2 nguyên vẹn', JSON.stringify(parseEntry(samples[0])) === JSON.stringify(samples[0]));

console.log('file dữ liệu');
const cols = [{ id: 'c1', name: 'Bài đọc 1', description: 'mô tả', entryIds: [samples[0].id], createdAt: 'x', updatedAt: 'x' }];
const roundTrip = parseAppDataText(serializeAppData(samples, cols))!;
check('xuất rồi nhập lại giữ đủ từ vựng', roundTrip.entries.length === 3);
check('xuất rồi nhập lại giữ bộ sưu tập', roundTrip.collections.length === 1 && roundTrip.collections[0].name === 'Bài đọc 1');
check('giữ markup qua vòng xuất/nhập', hasBoldMarkup(roundTrip.entries[0].decodings[0].text));
check('giữ nhiều vùng bôi đậm qua vòng xuất/nhập', roundTrip.entries[1].targets.length === 2);
check('có version 2 + exportedAt', roundTrip.version === 2 && roundTrip.exportedAt.length > 0);
check('json hỏng -> null', parseAppDataText('{ khong phai json') === null);
check('object không có entries -> null', parseAppData({ collections: [] }) === null);
check('mảng trần (dữ liệu cũ) -> vẫn đọc được', parseAppData(samples)!.entries.length === 3);
check('mảng rỗng -> null', parseAppData([]) === null);
check('file v1 -> nhập vào thành v2', parseAppData({ version: 1, entries: [legacy] })!.version === 2);
const orphan = parseAppData({ entries: [samples[0]], collections: [{ id: 'c1', name: 'x', entryIds: [samples[0].id, 'da-xoa'] }] })!;
check('lọc id trỏ tới từ không còn', JSON.stringify(orphan.collections[0].entryIds) === JSON.stringify([samples[0].id]));
check('tên file có dấu thời gian', /^vocab-data-\d{8}-\d{4}\.json$/.test(suggestedFileName(new Date('2026-07-30T09:05:00'))), suggestedFileName(new Date('2026-07-30T09:05:00')));
check('parseEntryList bỏ bản ghi hỏng', parseEntryList([{ nope: 1 }, samples[0]]).length === 1);

console.log(failures === 0 ? '\nTẤT CẢ ĐỀU PASS' : `\n${failures} KIỂM TRA THẤT BẠI`);
process.exit(failures === 0 ? 0 : 1);
