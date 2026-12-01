import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, User, AlertCircle, Loader2, CheckCircle2 } from 'lucide-react';
import authService from '../services/authService';
import { wakeUpBackend, subscribeBackendStatus, getBackendStatus } from '../services/api';
import { useGoods } from '../context/GoodsContext';
import { useCustomers } from '../context/CustomerContext';
import { useRentals } from '../context/RentalContext';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [backendStatus, setBackendStatus] = useState(() => getBackendStatus());
  const navigate = useNavigate();

  const { refreshGoods } = useGoods();
  const { refreshCustomers } = useCustomers();
  const { refreshRentals } = useRentals();

  useEffect(() => {
    const unsubscribe = subscribeBackendStatus(setBackendStatus);

    if (authService.isAuthenticated()) {
      navigate('/goods', { replace: true });
      return unsubscribe;
    }

    // Start waking up the Render backend immediately when the login page opens
    wakeUpBackend().catch(() => {
      // Do not show an error automatically on page load; login submit will retry if needed
    });

    return unsubscribe;
  }, [navigate]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !password.trim()) {
      setError('Please enter both admin username and password.');
      return;
    }

    setLoading(true);
    try {
      await authService.login({
        username: username.trim(),
        password: password.trim()
      });

      // Preload application data once backend is awake and authenticated
      await Promise.allSettled([refreshGoods(), refreshCustomers(), refreshRentals()]);
      navigate('/goods', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Invalid admin credentials.');
    } finally {
      setLoading(false);
    }
  };

  const isWaking = backendStatus.status === 'WAKING';
  const isReady = backendStatus.status === 'READY';

  return (
    <div
      className="d-flex align-items-center justify-content-center min-vh-100 p-3"
      style={{ backgroundColor: '#0f172a' }}
    >
      <div className="card-custom p-4 p-sm-5 w-100 shadow-lg" style={{ maxWidth: '420px', borderRadius: '16px' }}>
        <div className="text-center mb-4">
          <div
            className="d-inline-flex p-3 rounded-circle text-white mb-2 shadow"
            style={{ backgroundColor: '#0d9488' }}
          >
            <ShieldCheck size={32} />
          </div>
          <h4 className="fw-bold text-dark mb-1">Gamage Constructions</h4>
          <p className="text-muted small mb-0">Construction Tools & Machinery Rental</p>
          <div className="mt-2 d-flex flex-wrap justify-content-center gap-2">
            <span className="badge bg-dark text-white px-3 py-1" style={{ fontSize: '0.72rem', letterSpacing: '0.05em' }}>
              ADMINISTRATOR ACCESS ONLY
            </span>
            {isReady && (
              <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1 d-inline-flex align-items-center gap-1" style={{ fontSize: '0.7rem' }}>
                <CheckCircle2 size={12} />
                Server Ready
              </span>
            )}
          </div>
        </div>

        {isWaking && (
          <div
            className="alert small d-flex align-items-start gap-2 mb-3 border"
            role="status"
            style={{ backgroundColor: '#f0fdfa', borderColor: '#99f6e4', color: '#115e59' }}
          >
            <Loader2 size={16} className="flex-shrink-0 mt-1 spin-animation" />
            <div>
              <div className="fw-semibold">
                Starting server... ({backendStatus.elapsedSeconds}s)
              </div>
              <div style={{ fontSize: '0.75rem' }}>
                First request wakes up the backend (~1 min). Please wait—no action needed.
              </div>
            </div>
          </div>
        )}

        {error && !isWaking && (
          <div className="alert alert-danger small d-flex align-items-start gap-2 mb-3" role="alert">
            <AlertCircle size={16} className="flex-shrink-0 mt-1" />
            <div>{error}</div>
          </div>
        )}

        <form onSubmit={handleLoginSubmit}>
          <div className="mb-3">
            <label className="form-label small fw-semibold text-dark">Username</label>
            <div className="input-group">
              <span className="input-group-text bg-light text-muted border-end-0">
                <User size={16} />
              </span>
              <input
                type="text"
                className="form-control border-start-0"
                placeholder="Enter admin username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
                autoFocus
                required
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="form-label small fw-semibold text-dark">Password</label>
            <div className="input-group">
              <span className="input-group-text bg-light text-muted border-end-0">
                <Lock size={16} />
              </span>
              <input
                type="password"
                className="form-control border-start-0"
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-teal w-100 py-2 d-flex align-items-center justify-content-center gap-2 fw-semibold"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={18} className="spin-animation" />
                <span>
                  {isWaking
                    ? `Waking up server (${backendStatus.elapsedSeconds}s)...`
                    : 'Authenticating Admin...'}
                </span>
              </>
            ) : (
              'Log In as Admin'
            )}
          </button>
        </form>

        <div className="mt-4 pt-3 border-top text-center">
          <small className="text-muted" style={{ fontSize: '0.75rem' }}>
          </small>
        </div>
      </div>
    </div>
  );
}
