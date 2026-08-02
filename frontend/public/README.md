# Thư mục public

Mọi thứ trong `public/` được sao chép nguyên vẹn sang `dist/` khi build.

Trước đây app tự nạp `vocab-data.json` đặt ở đây khi bộ nhớ trình duyệt còn
trắng. Cơ chế đó **không còn nữa**: dữ liệu thật sống trên cloud (Vercel Blob,
xem `api/data.ts`), nên máy nào đăng nhập đúng mật khẩu cũng thấy cùng một kho.

Muốn nạp một file sao lưu thì vào trang **Dữ liệu** (`/data`) → *Nhập từ file*.
