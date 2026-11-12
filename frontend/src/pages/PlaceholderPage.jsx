import React from 'react';
import PageHeader from '../components/PageHeader';
import { Construction, ArrowLeft, Database } from 'lucide-react';
import { NavLink } from 'react-router-dom';

export default function PlaceholderPage({ title, moduleName, phase, dbTable, endpoints = [] }) {
  return (
    <div>
      <PageHeader
        title={title}
        subtitle={`${moduleName} Module • Sri Lanka Construction Tools Rental`}
        action={
          <NavLink to="/dashboard" className="btn btn-sm btn-outline-navy gap-1">
            <ArrowLeft size={16} />
            Back to Dashboard
          </NavLink>
        }
      />

      <div className="card-custom p-4 text-center my-4">
        <div
          className="d-inline-flex p-3 rounded-circle mb-3 mx-auto"
          style={{ backgroundColor: '#f0fdfa', color: '#0d9488' }}
        >
          <Construction size={40} />
        </div>
        <h4 className="fw-bold text-dark mb-2">{title} Ready for Implementation</h4>
        <p className="text-muted mx-auto mb-4" style={{ maxWidth: '540px' }}>
          This frontend interface is scheduled for <strong>{phase}</strong>. Centralized API services in <code>src/services/</code> are already prepared and will connect directly to the Spring Boot REST endpoints without using mock data.
        </p>

        <div className="d-inline-flex align-items-center gap-2 px-3 py-2 rounded bg-light border mb-4">
          <Database size={16} className="text-teal" />
          <span className="small text-secondary">
            Mapped Database Table: <code>{dbTable}</code> in <code>goods_rental_management</code>
          </span>
        </div>

        {endpoints.length > 0 && (
          <div className="card border p-3 text-start mx-auto" style={{ maxWidth: '600px' }}>
            <h6 className="small fw-bold text-uppercase text-muted mb-2">Planned REST API Endpoints:</h6>
            <ul className="list-unstyled mb-0 small">
              {endpoints.map((ep, idx) => (
                <li key={idx} className="font-monospace py-1 border-bottom border-light">
                  <span className={`badge me-2 ${ep.method === 'GET' ? 'bg-primary' : ep.method === 'POST' ? 'bg-success' : 'bg-warning text-dark'}`}>
                    {ep.method}
                  </span>
                  <code>{ep.path}</code>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
