# Nơi đặt file dữ liệu

Đặt file sao lưu đã xuất từ trang **Dữ liệu** (`/data`) vào đây, đổi tên thành:

```
vocab-data.json
```

Mỗi lần mở app, nếu bộ nhớ trình duyệt còn trắng — máy mới, port mới, hoặc
vừa xoá dữ liệu trình duyệt — app sẽ tự đọc file này lên.

Nếu trình duyệt **đã có** dữ liệu thì app bỏ qua file, để một bản sao cũ không
ghi đè việc bạn đang làm.

Với bản build (`npm run build`), file tương ứng nằm ở `dist/vocab-data.json`.
Mọi thứ trong `public/` đều được sao chép nguyên vẹn sang `dist/` khi build,
nên đặt ở đây là cả hai chế độ đều dùng được.
