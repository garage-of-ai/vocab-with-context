import { Link } from 'react-router-dom';

export function TestPage() {
  return (
    <main className="wrap">
      <h1>Kiểm tra</h1>
      <p className="sub">Tính năng này sẽ được phát triển ở lần kế tiếp.</p>

      <div className="card empty-state">
        <div className="emoji" aria-hidden="true">
          🚧
        </div>
        <h2>Đang xây dựng</h2>
        <p className="sub center-narrow">
          Ở bản này tab <strong>Kiểm tra</strong> bị khoá. Bạn có thể tiếp tục tạo từ vựng và học
          trong khi phần kiểm tra được thiết kế.
        </p>
        <div className="btn-row center">
          <Link className="btn primary" to="/learn">
            Quay lại màn Học
          </Link>
          <Link className="btn sky" to="/create/step-1">
            Tạo từ vựng mới
          </Link>
        </div>
      </div>

      <div className="notice muted">
        Trang này chỉ tồn tại để ai gõ thẳng <code>/test</code> lên thanh địa chỉ vẫn thấy được thông
        báo, còn trên thanh tab thì nút đã bị khoá sẵn.
      </div>
    </main>
  );
}
