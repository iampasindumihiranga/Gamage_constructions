import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Wrench,
  Users,
  RotateCcw,
  HardHat,
  LogOut,
  Shield,
  ShoppingCart,
  History,
  Settings,
  Key,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Lock,
  Loader2,
  Download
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
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isAppInstalled, setIsAppInstalled] = useState(false);
  const [showInstallHelpModal, setShowInstallHelpModal] = useState(false);

  // Password Change Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);
  const [backendStatus, setBackendStatus] = useState(() => getBackendStatus());

  const desktopSettingsMenuRef = useRef(null);
  const mobileSettingsMenuRef = useRef(null);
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

  const currentUser = authService.getCurrentUser();

  // Clear any residual theme settings and track backend wake-up state
  useEffect(() => {
    document.documentElement.removeAttribute('data-theme');
    document.body.classList.remove('dark-mode');
    localStorage.removeItem('gamage_theme');
    return subscribeBackendStatus(setBackendStatus);
  }, []);

  // Listen for PWA install prompt & installed state
  useEffect(() => {
    const checkStandalone = () => {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        window.navigator.standalone === true;
      setIsAppInstalled(standalone);
    };
    checkStandalone();

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsAppInstalled(true);
      setShowInstallHelpModal(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallWebApp = async () => {
    setSettingsOpen(false);
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return;
    }
    setShowInstallHelpModal(true);
  };

  // Handle outside click to close settings menu
  useEffect(() => {
    const handleOutsideClick = (e) => {
      const clickedDesktop = desktopSettingsMenuRef.current?.contains(e.target);
      const clickedMobile = mobileSettingsMenuRef.current?.contains(e.target);
      if (!clickedDesktop && !clickedMobile) {
        setSettingsOpen(false);
      }
    };
    if (settingsOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('touchstart', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [settingsOpen]);

  const handleLogout = () => {
    setSettingsOpen(false);
    authService.logout();
    navigate('/login', { replace: true });
  };

  const openPasswordModal = () => {
    setSettingsOpen(false);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError('');
    setPasswordSuccess('');
    setShowPasswordModal(true);
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (!currentPassword.trim()) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (!newPassword.trim() || newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setIsSubmittingPassword(true);
    try {
      await authService.changePassword(currentPassword, newPassword);
      setPasswordSuccess('Password successfully updated!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        setShowPasswordModal(false);
        setPasswordSuccess('');
      }, 1500);
    } catch (err) {
      setPasswordError(err.message || 'Failed to update password.');
    } finally {
      setIsSubmittingPassword(false);
    }
  };

  const activeRentalsCount = rentals.filter(
    (r) => r.rentalStatus === 'ACTIVE' || r.rentalStatus === 'OVERDUE' || r.rentalStatus === 'PARTIALLY_RETURNED'
  ).length;

  const renderSettingsMenuContent = () => (
    <>
      {/* User Header */}
      <div className="p-2 border-bottom mb-2">
        <div className="d-flex align-items-center gap-2">
          <div
            className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold"
            style={{ width: '36px', height: '36px', backgroundColor: '#0f172a' }}
          >
            <Shield size={18} />
          </div>
          <div className="lh-sm">
            <div className="fw-bold small text-dark">{currentUser?.username || 'Admin'}</div>
            <div className="text-muted" style={{ fontSize: '0.72rem' }}>
              System Administrator
            </div>
          </div>
        </div>
      </div>

      <div
        className="px-2 py-1 text-uppercase text-muted fw-semibold"
        style={{ fontSize: '0.68rem', letterSpacing: '0.05em' }}
      >
        Settings
      </div>

      {/* Change Password Button */}
      <button
        type="button"
        onClick={openPasswordModal}
        className="dropdown-item d-flex align-items-center gap-2 py-2 px-3 rounded mb-1 text-dark"
        style={{ cursor: 'pointer' }}
      >
        <Key size={16} style={{ color: '#0d9488' }} />
        <span className="small fw-medium">Change Password</span>
      </button>

      {/* Install Web App Button */}
      {isAppInstalled ? (
        <div className="dropdown-item d-flex align-items-center gap-2 py-2 px-3 rounded mb-1 text-success disabled">
          <CheckCircle2 size={16} />
        </div>
      ) : (
        <button
          type="button"
          onClick={handleInstallWebApp}
          className="dropdown-item d-flex align-items-center gap-2 py-2 px-3 rounded mb-1 text-dark"
          style={{ cursor: 'pointer' }}
        >
          <Download size={16} style={{ color: '#0d9488' }} />
          <span className="small fw-medium">Install Web App</span>
        </button>
      )}

      <div className="dropdown-divider my-2" />

      {/* Logout Button */}
      <button
        type="button"
        onClick={handleLogout}
        className="dropdown-item d-flex align-items-center gap-2 py-2 px-3 rounded text-danger"
        style={{ cursor: 'pointer' }}
      >
        <LogOut size={16} />
        <span className="small fw-semibold">Log Out</span>
      </button>
    </>
  );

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
              <div className="text-truncate" style={{ fontSize: '0.68rem', letterSpacing: '0.02em', color: '#94a3b8' }}>
                Admin Portal • Sri Lanka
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

        {/* Desktop Sidebar Footer: Admin Profile & Settings */}
        <div
          className="mt-auto p-3 position-relative"
          style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}
          ref={desktopSettingsMenuRef}
        >
          <button
            type="button"
            onClick={() => setSettingsOpen((prev) => !prev)}
            className="btn w-100 d-flex align-items-center justify-content-between py-2 px-3 text-white border-0"
            style={{
              borderRadius: '12px',
              backgroundColor: settingsOpen ? '#0d9488' : 'rgba(255, 255, 255, 0.07)',
              transition: 'all 0.15s ease-in-out'
            }}
            aria-expanded={settingsOpen}
            aria-label="Settings and user menu"
          >
            <div className="d-flex align-items-center gap-2 text-start overflow-hidden">
              <div
                className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                style={{
                  width: '32px',
                  height: '32px',
                  backgroundColor: settingsOpen ? 'rgba(15, 23, 42, 0.4)' : '#0d9488'
                }}
              >
                <Shield size={15} />
              </div>
              <div className="lh-sm text-truncate">
                <div className="small fw-bold text-white text-truncate">
                  {currentUser?.username || 'Admin'}
                </div>
                <div
                  style={{
                    fontSize: '0.64rem',
                    letterSpacing: '0.04em',
                    color: settingsOpen ? 'rgba(255, 255, 255, 0.85)' : '#94a3b8'
                  }}
                >
                  ADMINISTRATOR
                </div>
              </div>
            </div>
            <Settings
              size={17}
              className="flex-shrink-0"
              style={{ color: settingsOpen ? '#ffffff' : '#cbd5e1' }}
            />
          </button>

          {settingsOpen && (
            <div
              className="dropdown-menu show shadow-lg p-2"
              style={{
                position: 'absolute',
                bottom: '100%',
                left: '12px',
                right: '12px',
                marginBottom: '8px',
                borderRadius: '12px',
                zIndex: 1050,
                border: '1px solid rgba(0,0,0,0.1)',
                backgroundColor: '#ffffff'
              }}
            >
              {renderSettingsMenuContent()}
            </div>
          )}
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

          {/* Mobile Topbar Refresh & Settings Dropdown Menu */}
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

            <div className="position-relative" ref={mobileSettingsMenuRef}>
            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              className={`btn d-flex align-items-center gap-2 py-1 px-2 px-sm-3 border shadow-xs ${
                settingsOpen ? 'text-white border-0' : 'btn-light text-dark'
              }`}
              style={{
                borderRadius: '24px',
                minHeight: '38px',
                backgroundColor: settingsOpen ? '#0d9488' : undefined,
                transition: 'all 0.15s ease-in-out'
              }}
              aria-expanded={settingsOpen}
              aria-label="Settings and user menu"
            >
              <div
                className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold shadow-xs"
                style={{
                  width: '28px',
                  height: '28px',
                  backgroundColor: '#0f172a',
                  fontSize: '0.78rem'
                }}
              >
                <Shield size={14} />
              </div>
              <div className="d-none d-sm-block text-start lh-1 me-1">
                <div className="small fw-bold text-truncate" style={{ maxWidth: '100px' }}>
                  {currentUser?.username || 'Admin'}
                </div>
                <div className={settingsOpen ? 'text-white-50' : 'text-muted'} style={{ fontSize: '0.62rem' }}>
                  ADMINISTRATOR
                </div>
              </div>
              <Settings size={17} className={settingsOpen ? 'text-white' : 'text-secondary'} />
            </button>

            {/* Settings Dropdown Card */}
            {settingsOpen && (
              <div
                className="dropdown-menu dropdown-menu-end show shadow-lg p-2"
                style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  marginTop: '8px',
                  minWidth: '220px',
                  borderRadius: '12px',
                  zIndex: 1050,
                  border: '1px solid rgba(0,0,0,0.1)',
                  backgroundColor: '#ffffff'
                }}
              >
                {renderSettingsMenuContent()}
              </div>
            )}
            </div>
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

      {/* ----------------------------------------------------------------------
          5. Change Password Modal Dialog
          ---------------------------------------------------------------------- */}
      {showPasswordModal && (
        <>
          <div
            className="modal-backdrop fade show"
            style={{ zIndex: 1055, backgroundColor: 'rgba(0,0,0,0.5)' }}
            onClick={() => !isSubmittingPassword && setShowPasswordModal(false)}
          />
          <div
            className="modal fade show d-block"
            tabIndex="-1"
            role="dialog"
            aria-modal="true"
            style={{ zIndex: 1060 }}
          >
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content border-0 shadow-lg bg-white overflow-hidden" style={{ borderRadius: '16px' }}>
                <div className="modal-header border-bottom py-3">
                  <div className="d-flex align-items-center gap-2">
                    <div
                      className="p-2 rounded text-white d-flex align-items-center justify-content-center"
                      style={{ backgroundColor: '#0d9488' }}
                    >
                      <Lock size={18} />
                    </div>
                    <div>
                      <h5 className="modal-title fw-bold mb-0 fs-6 text-dark">Change Admin Password</h5>
                      <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                        Update your administrator login credentials
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setShowPasswordModal(false)}
                    disabled={isSubmittingPassword}
                    aria-label="Close"
                  />
                </div>

                <form onSubmit={handlePasswordSubmit}>
                  <div className="modal-body p-4">
                    {passwordError && (
                      <div className="alert alert-danger d-flex align-items-center gap-2 py-2 px-3 mb-3 small rounded-3">
                        <AlertCircle size={16} className="flex-shrink-0" />
                        <span>{passwordError}</span>
                      </div>
                    )}

                    {passwordSuccess && (
                      <div className="alert alert-success d-flex align-items-center gap-2 py-2 px-3 mb-3 small rounded-3">
                        <CheckCircle2 size={16} className="flex-shrink-0" />
                        <span>{passwordSuccess}</span>
                      </div>
                    )}

                    {/* Current Password Field */}
                    <div className="mb-3">
                      <label className="form-label small fw-semibold text-secondary">
                        Current Password <span className="text-danger">*</span>
                      </label>
                      <div className="input-group">
                        <input
                          type={showCurrent ? 'text' : 'password'}
                          className="form-control"
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          placeholder="Enter current password"
                          required
                          disabled={isSubmittingPassword}
                          autoFocus
                        />
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          onClick={() => setShowCurrent((p) => !p)}
                          tabIndex="-1"
                        >
                          {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    {/* New Password Field */}
                    <div className="mb-3">
                      <label className="form-label small fw-semibold text-secondary">
                        New Password <span className="text-danger">*</span>
                      </label>
                      <div className="input-group">
                        <input
                          type={showNew ? 'text' : 'password'}
                          className="form-control"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Minimum 6 characters"
                          required
                          minLength={6}
                          disabled={isSubmittingPassword}
                        />
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          onClick={() => setShowNew((p) => !p)}
                          tabIndex="-1"
                        >
                          {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    {/* Confirm Password Field */}
                    <div className="mb-2">
                      <label className="form-label small fw-semibold text-secondary">
                        Confirm New Password <span className="text-danger">*</span>
                      </label>
                      <div className="input-group">
                        <input
                          type={showConfirm ? 'text' : 'password'}
                          className="form-control"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter new password"
                          required
                          disabled={isSubmittingPassword}
                        />
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          onClick={() => setShowConfirm((p) => !p)}
                          tabIndex="-1"
                        >
                          {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="modal-footer border-top py-3">
                    <button
                      type="button"
                      className="btn btn-light border"
                      onClick={() => setShowPasswordModal(false)}
                      disabled={isSubmittingPassword}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn text-white fw-medium d-flex align-items-center gap-2"
                      style={{ backgroundColor: '#0d9488' }}
                      disabled={isSubmittingPassword}
                    >
                      {isSubmittingPassword ? (
                        <>
                          <span className="spinner-border spinner-border-sm" role="status" />
                          <span>Updating...</span>
                        </>
                      ) : (
                        <>
                          <Key size={16} />
                          <span>Save Password</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ----------------------------------------------------------------------
          6. Install Web App Instructions Modal (fallback when browser prompt unavailable)
          ---------------------------------------------------------------------- */}
      {showInstallHelpModal && (
        <>
          <div
            className="modal-backdrop fade show"
            style={{ zIndex: 1055, backgroundColor: 'rgba(0,0,0,0.5)' }}
            onClick={() => setShowInstallHelpModal(false)}
          />
          <div
            className="modal fade show d-block"
            tabIndex="-1"
            role="dialog"
            aria-modal="true"
            style={{ zIndex: 1060 }}
          >
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content border-0 shadow-lg bg-white overflow-hidden" style={{ borderRadius: '16px' }}>
                <div className="modal-header border-bottom py-3">
                  <div className="d-flex align-items-center gap-2">
                    <div
                      className="p-2 rounded text-white d-flex align-items-center justify-content-center"
                      style={{ backgroundColor: '#0d9488' }}
                    >
                      <Download size={18} />
                    </div>
                    <div>
                      <h5 className="modal-title fw-bold mb-0 fs-6 text-dark">Install Web App</h5>
                      <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                        Add Gamage Rental to your device home screen or desktop
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setShowInstallHelpModal(false)}
                    aria-label="Close"
                  />
                </div>
                <div className="modal-body p-4 small text-dark">
                  <p className="mb-2 fw-semibold">How to install manually in your browser:</p>
                  <ul className="mb-0 ps-3 d-flex flex-column gap-2 text-secondary">
                    <li>
                      <strong>Chrome / Edge (Desktop):</strong> Click the <strong>Install</strong> icon in the right side of the address bar, or open the browser menu (⋮) and choose <strong>Install app</strong>.
                    </li>
                    <li>
                      <strong>Android (Chrome):</strong> Tap the browser menu (⋮) and select <strong>Add to Home screen</strong> or <strong>Install app</strong>.
                    </li>
                    <li>
                      <strong>iPhone / iPad (Safari):</strong> Tap the <strong>Share</strong> button and choose <strong>Add to Home Screen</strong>.
                    </li>
                  </ul>
                </div>
                <div className="modal-footer bg-light border-top py-2">
                  <button
                    type="button"
                    className="btn text-white fw-medium"
                    style={{ backgroundColor: '#0d9488' }}
                    onClick={() => setShowInstallHelpModal(false)}
                  >
                    Got it
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
