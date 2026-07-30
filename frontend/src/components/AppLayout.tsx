import { NavLink, Outlet, Link } from 'react-router-dom';

const TABS = [
  { to: '/', label: 'Trang chủ', url: '/', end: true },
  { to: '/create', label: 'Tạo từ vựng', url: '/create', end: false },
  { to: '/learn', label: 'Học', url: '/learn', end: false },
  { to: '/collections', label: 'Bộ sưu tập', url: '/collections', end: false },
];

export function AppLayout() {
  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="bar">
          <Link className="logo" to="/">
            <span className="leaf" aria-hidden="true">
              🌿
            </span>{' '}
            Vocab with Context
          </Link>
          <span className="tagline">Học từ vựng gắn liền với ngữ cảnh</span>
        </div>
      </header>

      <nav className="tabs">
        <div className="inner">
          {TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) => (isActive ? 'tab active' : 'tab')}
            >
              {tab.label}
              <span className="url">{tab.url}</span>
            </NavLink>
          ))}
          {/* Chức năng thứ ba chưa phát triển — tab để disable. */}
          <span className="tab disabled" aria-disabled="true" title="Sẽ phát triển ở lần kế tiếp">
            Kiểm tra
            <span className="url">/test</span>
          </span>
        </div>
      </nav>

      <Outlet />

      <footer className="site-footer">
        Dữ liệu được lưu ngay trong trình duyệt này (localStorage) — không gửi đi đâu cả.{' '}
        <Link to="/data">Xuất / nhập file sao lưu →</Link>
      </footer>
    </div>
  );
}
