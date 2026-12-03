import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Wrench,
  Users,
  RotateCcw,
  HardHat,
  LogOut,
  ShoppingCart,
  History,
  Loader2
} from 'lucide-react';
import { useGoods } from '../context/GoodsContext';
import { useCustomers } from '../context/CustomerContext';
import { useRentals } from '../context/RentalContext';
import { useAsyncAction } from '../hooks/useAsyncAction';
import authService from '../services/authService';
import { subscribeBackendStatus, getBackendStatus } from '../services/api';

// Main navigation items for Admin Management
const NAVIGATION_ITEMS = [
  { path: '/goods', label: '1. Goods', icon: Wrench },
  { path: '/customers', label: '2. Customers', icon: Users },
  { path: '/rentals', label: '3. Borrow Equipment', icon: ShoppingCart },
  { path: '/returns', label: '4. Returns', icon: RotateCcw },
  { path: '/return-history', label: '5. Return History', icon: History }
];

export default function MainLayout() {
  const [backendStatus, setBackendStatus] = useState(() => getBackendStatus());

  const location = useLocation();
  const navigate = useNavigate();
  const { goods, loading: goodsLoading, refreshGoods } = useGoods();
  const { loading: customersLoading, refreshCustomers } = useCustomers();
  const { rentals, cart, returnLogs, loading: rentalsLoading, refreshRentals } = useRentals();
  const [isManualRefreshing, runManualRefresh] = useAsyncAction();

  const isRefreshing = isManualRefreshing || goodsLoading || customersLoading || rentalsLoading;
  const handleRefreshAll = () =>
    runManualRefresh(async () => {
      await Promise.allSettled([refreshGoods(), refreshCustomers(), refreshRentals()]);
    });

  // Clear any residual theme settings and track backend wake-up state
  useEffect(() => {
    document.documentElement.removeAttribute('data-theme');
    document.body.classList.remove('dark-mode');
    localStorage.removeItem('gamage_theme');
    return subscribeBackendStatus(setBackendStatus);
  }, []);

  const handleLogout = () => {
    authService.logout();
    navigate('/login', { replace: true });
  };

  const activeRentalsCount = rentals.filter(
    (r) => r.rentalStatus === 'ACTIVE' || r.rentalStatus === 'OVERDUE' || r.rentalStatus === 'PARTIALLY_RETURNED'
  ).length;

  return (
    <div className="app-container">
      {/* ----------------------------------------------------------------------
          1. Desktop Sidebar (Dark Navy Blue #0f172a)
          ---------------------------------------------------------------------- */}
      <aside className="desktop-sidebar">
        <div
          className="sidebar-brand d-flex align-items-center justify-content-between gap-2"
          style={{ padding: '0 0.85rem 0 1rem' }}
        >
          <NavLink
            to="/goods"
            className="d-flex align-items-center gap-2 text-decoration-none text-white min-w-0 flex-grow-1"
          >
            <div
              className="p-1 rounded text-white d-flex align-items-center justify-content-center shadow-xs flex-shrink-0"
              style={{ backgroundColor: '#0d9488' }}
            >
              <HardHat size={22} />
            </div>
            <div className="lh-sm min-w-0">
              <div className="fw-bold fs-6 text-white text-truncate">
                Gamage Rentals
              </div>
            </div>
          </NavLink>

          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={isRefreshing}
            title="Refresh records from database"
            aria-label="Refresh records from database"
            className="btn btn-sm sidebar-refresh-btn d-flex align-items-center justify-content-center flex-shrink-0"
          >
            <RotateCcw size={16} className={isRefreshing ? 'spin-animation' : ''} />
          </button>
        </div>

        <nav className="sidebar-nav pt-3">
          <div
            className="text-uppercase fw-bold px-3 py-1 mb-2"
            style={{ fontSize: '0.68rem', letterSpacing: '0.08em', color: '#94a3b8' }}
          >
            Admin Menu
          </div>

          {NAVIGATION_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname.startsWith(item.path);

            let badgeText = null;
            if (item.path === '/goods') badgeText = `${goods.length} Items`;
            if (item.path === '/rentals' && cart.length > 0) badgeText = `${cart.length} in cart`;
            if (item.path === '/returns' && activeRentalsCount > 0) badgeText = `${activeRentalsCount} Active`;
            if (item.path === '/return-history' && (returnLogs || []).length > 0) badgeText = `${returnLogs.length} Records`;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={`sidebar-nav-item d-flex align-items-center justify-content-between py-2 px-3 mb-2 ${
                  isActive ? 'active' : ''
                }`}
                style={{ fontSize: '0.95rem', borderRadius: '10px' }}
              >
                <div className="d-flex align-items-center gap-2 text-truncate">
                  <Icon size={19} />
                  <span className="text-truncate fw-medium">{item.label}</span>
                </div>
                {badgeText && (
                  <span
                    className="badge rounded-pill"
                    style={{
                      backgroundColor: isActive ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.1)',
                      color: isActive ? '#ffffff' : '#94a3b8',
                      fontSize: '0.65rem'
                    }}
                  >
                    {badgeText}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Desktop Sidebar Footer: Log Out */}
        <div
          className="mt-auto p-3"
          style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}
        >
          <button
            type="button"
            onClick={handleLogout}
            className="btn w-100 d-flex align-items-center justify-content-center gap-2 py-2 px-3 border-0 fw-semibold"
            style={{
              borderRadius: '12px',
              backgroundColor: 'rgba(239, 68, 68, 0.16)',
              color: '#fca5a5',
              transition: 'all 0.15s ease-in-out'
            }}
            aria-label="Log Out"
          >
            <LogOut size={17} />
            <span className="small">Log Out</span>
          </button>
        </div>
      </aside>

      {/* ----------------------------------------------------------------------
          2. Main Content Topbar (Mobile only) & Body
          (On mobile, navigation is streamlined via bottom nav bar; sidebar drawer is omitted)
          ---------------------------------------------------------------------- */}
      <div className="main-wrapper">
        <header className="main-topbar d-lg-none">
          <div className="d-flex align-items-center gap-2">
            <div className="d-flex align-items-center gap-2">
              <div
                className="p-1 rounded text-white d-flex align-items-center justify-content-center shadow-xs"
                style={{ backgroundColor: '#0d9488' }}
              >
                <HardHat size={20} />
              </div>
              <span className="fw-bold text-dark fs-6" style={{ letterSpacing: '-0.02em' }}>
                Gamage Rentals
              </span>
            </div>
          </div>

          {/* Mobile Topbar Refresh & Log Out */}
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              onClick={handleRefreshAll}
              disabled={isRefreshing}
              title="Refresh records from database"
              aria-label="Refresh records from database"
              className="btn btn-light border d-flex align-items-center justify-content-center shadow-xs"
              style={{ width: '38px', height: '38px', minHeight: '38px', borderRadius: '50%', padding: 0 }}
            >
              <RotateCcw size={16} className={isRefreshing ? 'spin-animation text-teal' : 'text-secondary'} />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Log Out"
              aria-label="Log Out"
              className="btn btn-light border d-flex align-items-center gap-2 py-1 px-3 text-danger shadow-xs fw-semibold"
              style={{ borderRadius: '24px', minHeight: '38px' }}
            >
              <LogOut size={16} />
              <span className="small">Log Out</span>
            </button>
          </div>
        </header>

        <main className="main-content">
          {backendStatus.status === 'WAKING' && (
            <div
              className="alert d-flex align-items-center gap-3 shadow-sm mb-3 border"
              role="status"
              style={{ backgroundColor: '#f0fdfa', borderColor: '#99f6e4', color: '#115e59', borderRadius: '12px' }}
            >
              <Loader2 size={20} className="flex-shrink-0 spin-animation" />
              <div>
                <div className="fw-semibold small">
                  Waking up backend server... ({backendStatus.elapsedSeconds}s)
                </div>
                <div style={{ fontSize: '0.78rem' }}>
                  First request restarts the server on Render (~1 minute). Your data will appear automatically.
                </div>
              </div>
            </div>
          )}
          <Outlet />
        </main>

        {/* ----------------------------------------------------------------------
            4. Mobile Phone Bottom Navigation Bar (Easy One-Thumb Access)
            ---------------------------------------------------------------------- */}
        <nav className="mobile-bottom-nav d-lg-none">
          {NAVIGATION_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname.startsWith(item.path);

            let badgeCount = 0;
            if (item.path === '/rentals' && cart.length > 0) badgeCount = cart.length;
            if (item.path === '/returns' && activeRentalsCount > 0) badgeCount = activeRentalsCount;

            const mobileLabels = {
              '/goods': 'Goods',
              '/customers': 'Clients',
              '/rentals': 'Borrow',
              '/returns': 'Returns',
              '/return-history': 'History'
            };
            const label = mobileLabels[item.path] || item.label.replace(/^\d+\.\s*/, '');

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={`mobile-bottom-nav-item ${isActive ? 'active' : ''}`}
              >
                <div className="position-relative d-inline-flex">
                  <Icon size={20} />
                  {badgeCount > 0 && (
                    <span
                      className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
                      style={{ fontSize: '9px', padding: '2px 4px' }}
                    >
                      {badgeCount > 99 ? '99+' : badgeCount}
                    </span>
                  )}
                </div>
                <span className="mobile-bottom-nav-label">{label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
