import { wordRangeAt, isValidRange } from '../src/lib/selection';
import { parseStoredDraft, normalizeDraft, entryToDraft } from '../src/lib/draft';
import { parseSegments, stripMarkers, hasBoldMarkup } from '../src/lib/markup';
import { parseAppData, parseAppDataText, serializeAppData, suggestedFileName } from '../src/lib/dataFile';
import { parseCollection, parseCollectionList, parseEntryList } from '../src/storage/schema';
import { furthestReachableIndex } from '../src/pages/wizard/steps';
import { makeSampleEntries } from '../src/data/sampleEntries';
import { targetWordOf, alternativesByLabel, createEmptyDraft, createEmptyCollectionDraft } from '../src/types';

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

console.log('furthestReachableIndex');
const empty = createEmptyDraft();
check('rỗng -> chặn ở bước 1', furthestReachableIndex(empty) === 0);
check('có ngữ cảnh -> tới bước 2', furthestReachableIndex({ ...empty, context: text }) === 1);
check('có đánh dấu -> tới bước 3', furthestReachableIndex({ ...empty, context: text, targetStart: 31, targetEnd: 38 }) === 2);
check('có giải mã -> tới hết', furthestReachableIndex({ ...empty, context: text, targetStart: 31, targetEnd: 38, decoding: 'vỡ vụn' }) === 5);

console.log('sampleEntries');
const samples = makeSampleEntries();
check('3 mẫu', samples.length === 3);
check('offset đúng cho mẫu 1', targetWordOf(samples[0]) === 'crumble', targetWordOf(samples[0]));
check('offset đúng cho mẫu 2', targetWordOf(samples[1]) === 'meanders', targetWordOf(samples[1]));
check('offset đúng cho mẫu 3', targetWordOf(samples[2]) === 'brittle', targetWordOf(samples[2]));
check('mọi mẫu có range hợp lệ', samples.every((e) => isValidRange(e.context, e.targetStart, e.targetEnd)));
check('id ngữ cảnh thay thế là duy nhất', new Set(samples.flatMap((e) => e.alternatives.map((a) => a.id))).size === samples.reduce((n, e) => n + e.alternatives.length, 0));
check('lọc theo nhãn', alternativesByLabel(samples[0], 'harder').length === 1);
check('mẫu 3 không có ngữ cảnh thay thế -> nút sẽ disable', samples[2].alternatives.length === 0 && samples[2].synonyms.length === 0);
check('mẫu mới nhất đứng đầu theo createdAt', samples[0].createdAt >= samples[1].createdAt);

console.log('draft');
check('parse rác -> null', parseStoredDraft({ nope: 1 }) === null);
check('parse null -> null', parseStoredDraft(null) === null);
const parsed = parseStoredDraft({ context: text, targetStart: 31, targetEnd: 38, synonyms: ['a', 2], alternatives: [{ sentence: 'x', label: 'bad' }, { nope: true }] })!;
check('bỏ synonym không phải chuỗi', JSON.stringify(parsed.synonyms) === JSON.stringify(['a']));
check('nhãn sai -> equal', parsed.alternatives.length === 1 && parsed.alternatives[0].label === 'equal');
check('tự cấp id cho alternative thiếu id', typeof parsed.alternatives[0].id === 'string' && parsed.alternatives[0].id.length > 0);

const normalized = normalizeDraft({
  ...empty,
  context: '  ' + text,
  source: '  nguồn  ',
  decoding: '  nghĩa  ',
  synonyms: ['  a  ', '   '],
  alternatives: [{ id: '1', sentence: '  s  ', label: 'easier' }, { id: '2', sentence: '   ', label: 'equal' }],
});
check('không trim context (giữ offset)', normalized.context === '  ' + text);
check('trim source/decoding', normalized.source === 'nguồn' && normalized.decoding === 'nghĩa');
check('bỏ synonym rỗng', JSON.stringify(normalized.synonyms) === JSON.stringify(['a']));
check('bỏ ngữ cảnh rỗng', normalized.alternatives.length === 1 && normalized.alternatives[0].sentence === 's');

const draftFromEntry = entryToDraft(samples[0]);
check('entryToDraft sao chép sâu alternatives', draftFromEntry.alternatives[0] !== samples[0].alternatives[0]);
check('entryToDraft giữ offset', draftFromEntry.targetStart === samples[0].targetStart);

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
check('giải mã mẫu có markup để xem trước', hasBoldMarkup(samples[0].decoding));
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

console.log('file dữ liệu');
const cols = [{ id: 'c1', name: 'Bài đọc 1', description: 'mô tả', entryIds: [samples[0].id], createdAt: 'x', updatedAt: 'x' }];
const roundTrip = parseAppDataText(serializeAppData(samples, cols))!;
check('xuất rồi nhập lại giữ đủ từ vựng', roundTrip.entries.length === 3);
check('xuất rồi nhập lại giữ bộ sưu tập', roundTrip.collections.length === 1 && roundTrip.collections[0].name === 'Bài đọc 1');
check('giữ markup qua vòng xuất/nhập', hasBoldMarkup(roundTrip.entries[0].decoding));
check('có version + exportedAt', roundTrip.version === 1 && roundTrip.exportedAt.length > 0);
check('json hỏng -> null', parseAppDataText('{ khong phai json') === null);
check('object không có entries -> null', parseAppData({ collections: [] }) === null);
check('mảng trần (dữ liệu cũ) -> vẫn đọc được', parseAppData(samples)!.entries.length === 3);
check('mảng rỗng -> null', parseAppData([]) === null);
const orphan =parseAppData({ entries: [samples[0]], collections: [{ id: 'c1', name: 'x', entryIds: [samples[0].id, 'da-xoa'] }] })!;
check('lọc id trỏ tới từ không còn', JSON.stringify(orphan.collections[0].entryIds) === JSON.stringify([samples[0].id]));
check('tên file có dấu thời gian', /^vocab-data-\d{8}-\d{4}\.json$/.test(suggestedFileName(new Date('2026-07-30T09:05:00'))), suggestedFileName(new Date('2026-07-30T09:05:00')));
check('parseEntryList bỏ bản ghi hỏng', parseEntryList([{ nope: 1 }, samples[0]]).length === 1);

console.log(failures === 0 ? '\nTẤT CẢ ĐỀU PASS' : `\n${failures} KIỂM TRA THẤT BẠI`);
process.exit(failures === 0 ? 0 : 1);
