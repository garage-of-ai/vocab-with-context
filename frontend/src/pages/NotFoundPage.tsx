import { Link, useLocation } from 'react-router-dom';

export function NotFoundPage() {
  const location = useLocation();

  return (
    <main className="wrap">
      <h1>Không có trang này</h1>
      <p className="sub">
        Đường dẫn <code>{location.pathname}</code> không tồn tại.
      </p>
      <div className="card empty-state">
        <div className="emoji" aria-hidden="true">
          🍂
        </div>
        <div className="btn-row center">
          <Link className="btn primary" to="/learn">
            Về màn Học
          </Link>
          <Link className="btn ghost" to="/">
            Về trang chủ
          </Link>
        </div>
      </div>
    </main>
  );
}
