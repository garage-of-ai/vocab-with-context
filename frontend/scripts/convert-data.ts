/**
 * Chuyển file dữ liệu v1 (vocab-data.json lấy từ hệ thống Vercel cũ) sang
 * định dạng v2 để nhập lại vào app mới ở tab Dữ liệu.
 *
 * Dùng đúng `parseAppData` mà app đang chạy — nên kết quả convert luôn khớp
 * với thứ app sẽ đọc, không có bản chuyển đổi thứ hai để lệch nhau.
 *
 *   npm run convert -- [file-vào] [file-ra]
 *
 * Mặc định: ../vocab-data.json  →  ../vocab-data-v2.json
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildAppData, parseAppDataText } from '../src/lib/dataFile';
import { CATEGORY_LABELS, displayTitleOf, hasDecoding } from '../src/types';

const [inputArg, outputArg] = process.argv.slice(2);
const input = resolve(process.cwd(), inputArg ?? '../vocab-data.json');
const output = resolve(process.cwd(), outputArg ?? '../vocab-data-v2.json');

const data = parseAppDataText(readFileSync(input, 'utf8'));
if (!data) {
  console.error(`Không đọc được ${input} — file phải là JSON do app này xuất ra.`);
  process.exit(1);
}

const converted = buildAppData(data.entries, data.collections);
writeFileSync(output, JSON.stringify(converted, null, 2), 'utf8');

const withDecoding = data.entries.filter(hasDecoding).length;
const multiTarget = data.entries.filter((entry) => entry.targets.length > 1).length;

console.log(`Đọc:  ${input}`);
console.log(`Ghi:  ${output}  (version ${converted.version})`);
console.log(`      ${data.entries.length} từ vựng, ${data.collections.length} bộ sưu tập`);
console.log(`      ${withDecoding} từ có giải mã, ${multiTarget} từ có nhiều vùng bôi đậm`);
console.log(`      phân loại mặc định: ${CATEGORY_LABELS.general}, mức ghi nhớ mặc định: chưa đánh dấu`);

const noTitle = data.entries.filter((entry) => !displayTitleOf(entry)).length;
if (noTitle > 0) console.log(`      ⚠ ${noTitle} từ không dựng được tiêu đề`);
