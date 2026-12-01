import React, { useState, useEffect } from 'react';
import { healthService } from '../services/healthService';
import { subscribeBackendStatus, getBackendStatus } from '../services/api';
import { Database, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';

export default function BackendStatusBadge({ showDetails = false }) {
  const [status, setStatus] = useState('CHECKING'); // 'UP' | 'DOWN' | 'CHECKING' | 'WAKING'
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [backendState, setBackendState] = useState(() => getBackendStatus());

  const checkHealth = async () => {
    setLoading(true);
    try {
      const res = await healthService.checkDatabaseHealth();
      if (res && res.data && res.data.connected) {
        setStatus('UP');
        setDetails(res.data);
      } else {
        setStatus('DOWN');
        setDetails(res?.data || null);
      }
    } catch {
      setStatus('DOWN');
      setDetails(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = subscribeBackendStatus((next) => {
      setBackendState(next);
      if (next.status === 'WAKING') {
        setStatus('WAKING');
      }
    });
    checkHealth();
    const interval = setInterval(checkHealth, 30000); // Poll every 30s
    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, []);

  return (
    <div>
      <div className="d-inline-flex align-items-center gap-2 px-2 py-1 rounded-pill border bg-white shadow-sm">
        <span
          className={`d-inline-block rounded-circle ${
            status === 'UP'
              ? 'bg-success'
              : status === 'DOWN'
              ? 'bg-danger'
              : 'bg-warning'
          }`}
          style={{ width: '8px', height: '8px' }}
        />
        <span className="small fw-semibold text-secondary" style={{ fontSize: '0.75rem' }}>
          {status === 'UP'
            ? 'Backend Live'
            : status === 'WAKING'
            ? `Waking up (${backendState.elapsedSeconds}s)...`
            : status === 'DOWN'
            ? 'Backend Offline'
            : 'Checking...'}
        </span>
        <button
          onClick={checkHealth}
          disabled={loading}
          className="btn btn-sm btn-link p-0 text-secondary"
          title="Refresh health check"
          style={{ lineHeight: 1 }}
        >
          <RefreshCw size={12} className={loading || status === 'WAKING' ? 'spin-animation' : ''} />
        </button>
      </div>

      {showDetails && details && (
        <div className="card-custom p-3 mt-3">
          <div className="d-flex align-items-center justify-content-between mb-2">
            <h6 className="mb-0 fw-bold d-flex align-items-center gap-2 text-dark">
              <Database size={18} className="text-teal" />
              Verified Database Schema
            </h6>
            <span className="badge bg-success">
              <CheckCircle2 size={12} className="me-1" />
              {details.databaseProductName || 'Database'} Connected
            </span>
          </div>
          <div className="small text-muted mb-2">
            Database: <code>{details.currentDatabase}</code> | Version: {details.databaseProductVersion}
          </div>
          <div className="table-responsive-custom">
            <table className="table table-custom table-sm mb-0">
              <thead>
                <tr>
                  <th>Schema Table</th>
                  <th className="text-end">Record Count</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {details.tableRowCounts &&
                  Object.entries(details.tableRowCounts).map(([table, count]) => (
                    <tr key={table}>
                      <td className="fw-medium font-monospace">{table}</td>
                      <td className="text-end fw-bold">{count >= 0 ? count : 'Error'}</td>
                      <td>
                        {count >= 0 ? (
                          <span className="badge bg-light text-success border border-success-subtle">
                            Verified
                          </span>
                        ) : (
                          <span className="badge bg-danger">Query Error</span>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showDetails && status === 'DOWN' && (
        <div className="alert alert-warning d-flex align-items-center gap-2 mt-3" role="alert">
          <AlertTriangle size={18} />
          <div>
            <strong>Backend Connection Pending:</strong> Ensure Spring Boot is running on <code>http://localhost:8080</code> with your MySQL credentials set.
          </div>
        </div>
      )}
    </div>
  );
}
