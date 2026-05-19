
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Printer } from 'lucide-react';

export const Layout = () => {
  const location = useLocation();

  return (
    <div className="page-wrapper">
      <nav className="navbar glass-panel">
        <div className="container navbar-content">
          <Link to="/" className="logo">
            <Printer size={28} />
            <span>SmartPrint</span>
          </Link>
          <div className="nav-links">
            <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>
              Customer
            </Link>
            <Link to="/admin" className={`nav-link ${location.pathname.startsWith('/admin') ? 'active' : ''}`}>
              Admin Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <main className="main-content container">
        <Outlet />
      </main>

      <footer style={{ borderTop: '1px solid var(--border-color)', padding: '2rem 0', marginTop: 'auto', textAlign: 'center', color: 'var(--text-muted)' }}>
        <p>© 2026 Smart Print Ordering System. Prototype.</p>
      </footer>
    </div>
  );
};
