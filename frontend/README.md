# Vocab with Context — frontend

Ứng dụng học từ vựng tiếng Anh trong đó mỗi từ luôn gắn với ngữ cảnh chứa nó.
React 19 + TypeScript + Vite + React Router, giao diện neobrutalism (xem `../mockups`).

## Chạy

```bash
npm install
npm run dev        # http://localhost:5173 — chỉ giao diện, không có /api/data
npx vercel dev     # giao diện + API thật (đọc/ghi Vercel Blob)
npm run build      # kiểm tra kiểu + build production vào dist/
npm run preview    # xem thử bản build
npm run typecheck  # chỉ kiểm tra kiểu
npm test           # kiểm tra logic + kiểm tra giao diện chạy trên jsdom
npm run convert    # đổi file dữ liệu v1 sang v2 (xem "Nâng cấp dữ liệu")
```

`npm run dev` chỉ chạy Vite nên `/api/data` không tồn tại. Ở màn đăng nhập có nút **“Bỏ qua, dùng
dữ liệu local (chỉ dev)”** — nó lưu tạm vào `localStorage` để xem/thử giao diện mà không đụng tới
dữ liệu thật. Muốn làm việc với dữ liệu thật ngay trên máy thì chạy `npx vercel dev`.

`npm test` gồm hai phần, không cần framework test nào ngoài `jsdom`:

- `scripts/logic-check.ts` — các hàm thuần: vùng bôi đậm, tiêu đề tự động, sắp xếp/ghim/phân trang,
  quy tắc mở khoá từng bước, markup `**in đậm**`, nâng cấp dữ liệu v1 → v2, vòng xuất/nhập file.
- `scripts/smoke-check.tsx` — dựng cả ứng dụng trên DOM giả rồi bấm qua toàn bộ luồng: tạo → học →
  sửa → xoá, bộ sưu tập, đánh dấu khó nhớ, ghim, sắp xếp, quay lại đúng vị trí sau khi sửa.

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

Danh sách từ vựng còn đẩy thêm **trạng thái xem** lên query string: `?q=` (tìm), `?sort=` (kiểu sắp
xếp), `?seed=` (hạt giống của kiểu ngẫu nhiên), `?pin=1` (ghim từ khó nhớ), `?page=` (trang). Nhờ
vậy nút Sửa trên mỗi thẻ mang theo `?back=<url danh sách>#e-<id>`, và lưu xong là quay về **đúng
trang, đúng thứ tự, đúng vị trí** đã rời đi.

## Dữ liệu

Dữ liệu thật (từ vựng + bộ sưu tập) sống trên **Vercel Blob**, đọc/ghi qua `api/data.ts`; toàn app
nằm sau `CloudGate` (nhập mật khẩu = `SYNC_TOKEN` trong Vercel Env Variables). `localStorage` chỉ
còn giữ hai thứ phụ: token đã đăng nhập và bản nháp `vocab-with-context/draft/v1` của wizard.

Mọi thay đổi ghi lên cloud bằng **một** request PUT chứa cả entries lẫn collections
(`store/CloudDataProvider.tsx`) — để không có chuyện hai request ghi đè nhau khi một thao tác đụng
tới cả hai (ví dụ xoá từ thì cũng phải gỡ nó khỏi các bộ sưu tập).

Bản ghi hỏng định dạng bị bỏ qua khi đọc thay vì làm sập ứng dụng (`src/storage/schema.ts`, dùng
chung cho cả dữ liệu cloud và file nhập vào).

### File sao lưu

Trang `/data` xuất toàn bộ ra `vocab-data-<ngày>-<giờ>.json` và nhập ngược lại được (thay thế hoàn
toàn dữ liệu đang có, có bước xác nhận). Định dạng (`src/lib/dataFile.ts`):
`{ version, exportedAt, entries, collections }`. Mảng từ vựng trần (bản dữ liệu rất cũ) vẫn đọc được.

### Nâng cấp dữ liệu v1 → v2

Bản v2 đổi mô hình từ vựng (nhiều vùng bôi đậm, tiêu đề riêng, nhiều thẻ giải mã, phân loại, mức
ghi nhớ). Hai điểm cần biết:

- **Đọc**: `parseEntry` tự nâng cấp bản ghi v1 (`targetStart`/`targetEnd` → `targets`, `decoding` →
  `decodings`, thêm `title`/`category`/`mark` mặc định). Không cần làm gì thêm để mở file cũ.
- **Ghi**: blob v2 nằm ở tên file **riêng** — `vocab-data-v2.json` thay vì `vocab-data.json`. Dữ
  liệu v2 không đọc được bằng code v1, nên nếu dùng chung một blob thì một tab còn mở bản deploy cũ
  có thể ghi đè mất dữ liệu mới. Blob cũ được giữ nguyên như một bản sao lưu.

Đổi file dữ liệu cũ sang v2 để nhập vào hệ thống mới:

```bash
npm run convert                                  # ../vocab-data.json → ../vocab-data-v2.json
npm run convert -- vao.json ra.json              # hoặc chỉ định đường dẫn
```

Script dùng đúng `parseAppData` mà app đang chạy, nên kết quả convert luôn khớp với thứ app sẽ đọc.

## Markup `**in đậm**`

Ở hai ô nhập tự do — **Giải mã** (bước 3) và **ngữ cảnh thay thế** (bước 5) — người dùng được xuống
dòng thoải mái, và tự quyết định phần nào in đậm bằng cách bọc nó trong `**...**`. Cố ý *không* tự
động dò từ mục tiêu, vì sang ngữ cảnh khác từ đó thường bị biến đổi (chia thời, số nhiều, đổi họ từ)
nên dò tự động hay đánh dấu sai chỗ. Phần in đậm chỉ được **in đậm** — không gạch chân, không viền.

Chỉ ngữ cảnh **gốc** (bước 1–2) vẫn dùng cơ chế bôi đậm bằng chuột, vì offset ở đó cần chính xác
tuyệt đối. Xem `src/lib/markup.ts` và `src/components/RichText.tsx`.

## Mô hình dữ liệu

```ts
interface VocabEntry {
  id: string;
  context: string;        // câu ngữ cảnh gốc
  source: string;         // nguồn, không bắt buộc
  category:               // bước 1 — 'general' không hiện badge
    'general' | 'object' | 'attribute' | 'sub-attribute' | 'action' | 'idiom';
  targets: { start: number; end: number }[];  // bước 2 — nhiều vùng, đã sắp & gộp
  title: string;          // bước 2 — tự ghép từ targets, sửa tay được
  decodings: { id: string; text: string }[];  // bước 3 — không bắt buộc, nhiều thẻ
  synonyms: string[];     // bước 4
  alternatives: { id: string; sentence: string; label: 'easier' | 'equal' | 'harder' }[]; // bước 5
  mark: 'none' | 'need' | 'hard';  // đánh dấu khó nhớ, bấm trong lúc học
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
có thể nằm trong nhiều bộ sưu tập. Xoá hẳn một từ thì nó tự được gỡ khỏi mọi bộ sưu tập — cả hai
danh sách nằm trong cùng một state nên việc này là một thao tác nguyên tử.

Nội dung từ mục tiêu **không** lưu thành chuỗi riêng mà luôn cắt ra từ `context` theo offset — nhờ
vậy từ và ngữ cảnh không bao giờ lệch nhau. `title` thì có lưu, vì người dùng được quyền đặt tên
khác với chữ trong câu; để trống thì hệ thống tự ghép các vùng bôi đậm theo thứ tự xuất hiện. Khi
sửa lại câu ở bước 1, hệ thống tự neo lại các vùng đã đánh dấu theo nội dung mới; vùng nào không tìm
thấy nữa thì bỏ và bắt chọn lại.

Sắp xếp/ghim/phân trang nằm trong `src/lib/sortEntries.ts`: 5 kiểu sắp xếp (mới nhất, cũ nhất,
A→Z, Z→A, ngẫu nhiên), ghim đẩy “Khó nhớ” lên trên “Cần nhớ” rồi mới tới phần còn lại (trong cùng
mức vẫn theo kiểu sắp xếp đã chọn), 100 từ mỗi trang. Kiểu ngẫu nhiên dùng PRNG có hạt giống nằm
trên URL nên rời đi rồi quay lại vẫn giữ nguyên thứ tự.

## Cấu trúc

```
src/
  components/     # AppLayout, VocabList, VocabCard, TargetPicker, CollectionPicker, RichText…
  data/           # 3 từ vựng mẫu
  lib/            # id, vùng bôi đậm (selection), draft, markup ** **, dataFile, sortEntries, cloud
  pages/          # HomePage, LearnPage, Collections*, DataPage, TestPage, VocabWizardPage
  pages/wizard/   # 6 màn của wizard + stepper + quy tắc chuyển bước
  storage/        # bản nháp wizard (vocabStorage), kiểm tra & nâng cấp dữ liệu (schema)
  store/          # CloudGate → CloudDataProvider + hai hook (vocab, collection)
  styles/         # global.css (design system)
  types.ts
api/              # data.ts — hàm serverless đọc/ghi Vercel Blob
scripts/          # hai script kiểm thử + script convert dữ liệu
```

## Chưa làm

Chức năng thứ ba (Kiểm tra) — sẽ mô tả và phát triển ở lần kế tiếp.
