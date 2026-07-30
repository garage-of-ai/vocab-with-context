# Vocab with Context — frontend

Ứng dụng học từ vựng tiếng Anh trong đó mỗi từ luôn gắn với ngữ cảnh chứa nó.
React 19 + TypeScript + Vite + React Router, giao diện neobrutalism (xem `../mockups`).

## Chạy

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # kiểm tra kiểu + build production vào dist/
npm run preview    # xem thử bản build
npm run typecheck  # chỉ kiểm tra kiểu
npm test           # 67 kiểm tra logic + 109 kiểm tra giao diện chạy trên jsdom
```

`npm test` gồm hai phần, không cần framework test nào ngoài `jsdom`:

- `scripts/logic-check.ts` — các hàm thuần: tính vùng bôi đậm, quy tắc mở khoá từng bước, markup
  `**in đậm**`, đọc dữ liệu hỏng, vòng xuất/nhập file.
- `scripts/smoke-check.tsx` — dựng cả ứng dụng trên DOM giả rồi bấm qua toàn bộ luồng: tạo → học →
  sửa → xoá, bộ sưu tập, và cơ chế tự nạp `vocab-data.json` khi khởi động.

## Đường dẫn

| Route | Màn |
| --- | --- |
| `/` | Trang chủ |
| `/create` → `/create/step-1` … `/create/step-5`, `/create/review` | Wizard tạo từ vựng |
| `/learn` | Học |
| `/vocab/:id/edit/step-1` … `/vocab/:id/edit/review` | Sửa từ vựng (dùng lại wizard) |
| `/collections` | Danh sách bộ sưu tập |
| `/collections/new`, `/collections/:id/edit` | Tạo / sửa bộ sưu tập |
| `/collections/:id` | Các từ trong một bộ sưu tập |
| `/data` | Xuất / nhập file sao lưu |
| `/test` | Placeholder, tab bị khoá |

Chỉ những gì đáng nằm trên thanh địa chỉ mới lên route: các bước wizard có route riêng để nút Back
của trình duyệt vẫn đúng, còn thao tác nhỏ như lật mở panel ở màn Học thì giữ trong state.

## Dữ liệu

Bộ nhớ làm việc là `localStorage` của chính trình duyệt — không có backend, không có user thứ hai.

- `vocab-with-context/entries/v1` — danh sách từ vựng
- `vocab-with-context/collections/v1` — danh sách bộ sưu tập
- `vocab-with-context/draft/v1` — bản nháp của wizard tạo mới (tải lại trang không mất công nhập)

Mọi thao tác đọc/ghi đi qua `src/storage/vocabStorage.ts`. Muốn đổi sang IndexedDB hay một API thật
thì chỉ cần thay file đó (và cho các hàm thành async), phần UI không phải sửa.

Bản ghi hỏng định dạng sẽ bị bỏ qua khi đọc thay vì làm sập ứng dụng
(`src/storage/schema.ts`, dùng chung cho cả localStorage và file nhập vào).

### File sao lưu

`localStorage` gắn với origin **kèm cả số port**, nên đổi port hoặc xoá dữ liệu trình duyệt là mất
sạch. Bản sao an toàn là một file JSON:

- Trang `/data` xuất toàn bộ từ vựng + bộ sưu tập ra `vocab-data-<ngày>-<giờ>.json`, và nhập ngược
  lại được (thay thế hoàn toàn dữ liệu đang có, có bước xác nhận).
- Đổi tên file thành `vocab-data.json` rồi đặt vào `public/` (bản dev) hoặc `dist/` (bản build):
  mỗi lần khởi động, nếu `localStorage` còn trắng thì app tự đọc file đó lên
  (`src/storage/bootstrap.ts`). Nếu đã có dữ liệu, app **không** đọc file — để bản sao cũ không ghi
  đè việc đang làm.

Định dạng file (`src/lib/dataFile.ts`): `{ version, exportedAt, entries, collections }`. File dạng
mảng từ vựng trần (bản dữ liệu cũ chưa có bộ sưu tập) vẫn đọc được.

## Markup `**in đậm**`

Ở hai ô nhập tự do — **Giải mã** (bước 3) và **ngữ cảnh thay thế** (bước 5) — người dùng được xuống
dòng thoải mái, và tự quyết định phần nào in đậm bằng cách bọc nó trong `**...**`. Cố ý *không* tự
động dò từ mục tiêu, vì sang ngữ cảnh khác từ đó thường bị biến đổi (chia thời, số nhiều, đổi họ từ)
nên dò tự động hay đánh dấu sai chỗ.

Chỉ ngữ cảnh **gốc** (bước 1–2) vẫn dùng cơ chế bôi đậm bằng chuột, vì offset ở đó cần chính xác
tuyệt đối. Xem `src/lib/markup.ts` và `src/components/RichText.tsx`.

## Mô hình dữ liệu

```ts
interface VocabEntry {
  id: string;
  context: string;        // câu ngữ cảnh gốc
  source: string;         // nguồn, không bắt buộc
  targetStart: number;    // vị trí ký tự của vùng bôi đậm trong context
  targetEnd: number;      // nửa mở: [start, end)
  decoding: string;       // bước 3 — "Giải mã"
  synonyms: string[];     // bước 4
  alternatives: { id: string; sentence: string; label: 'easier' | 'equal' | 'harder' }[]; // bước 5
  createdAt: string;
  updatedAt: string;
}

interface Collection {
  id: string;
  name: string;
  description: string;
  entryIds: string[];     // chỉ giữ id, không nhúng cả từ vựng
  createdAt: string;
  updatedAt: string;
}
```

Bộ sưu tập chỉ giữ `entryIds` nên sửa một từ ở một chỗ là mọi bộ sưu tập đều thấy bản mới, và một từ
có thể nằm trong nhiều bộ sưu tập. Xoá hẳn một từ thì nó tự được gỡ khỏi mọi bộ sưu tập — vì vậy
`CollectionProvider` phải bọc **ngoài** `VocabProvider`.

Từ mục tiêu **không** được lưu thành chuỗi riêng mà luôn cắt ra từ `context` theo offset — nhờ vậy từ
và ngữ cảnh không bao giờ lệch nhau. Khi sửa lại câu ở bước 1, hệ thống tự neo lại vùng đã đánh dấu
theo nội dung mới; nếu không tìm thấy nữa thì xoá đánh dấu và bắt chọn lại.

## Cấu trúc

```
src/
  components/     # AppLayout, VocabList, VocabCard, CollectionPicker, RichText, TagInput…
  data/           # 3 từ vựng mẫu
  lib/            # id, vùng bôi đậm (selection), draft, markup ** **, dataFile
  pages/          # HomePage, LearnPage, Collections*, DataPage, TestPage, VocabWizardPage
  pages/wizard/   # 6 màn của wizard + stepper + quy tắc chuyển bước
  storage/        # localStorage (vocabStorage), kiểm tra dữ liệu (schema), tự nạp file (bootstrap)
  store/          # CollectionProvider ⊃ VocabProvider + hai hook tương ứng
  styles/         # global.css (design system)
  types.ts
public/           # nơi đặt vocab-data.json (xem public/README.md)
scripts/          # hai script kiểm thử chạy bằng `npm test`
```

## Chưa làm

Chức năng thứ ba (Kiểm tra) — sẽ mô tả và phát triển ở lần kế tiếp.
