import React from 'react';
import { NavLink } from 'react-router-dom';
import { FileQuestion, Home } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="d-flex align-items-center justify-content-center min-vh-100 p-4 bg-light">
      <div className="card-custom p-5 text-center" style={{ maxWidth: '480px' }}>
        <div className="d-inline-flex p-3 rounded-circle bg-light text-danger mb-3 mx-auto">
          <FileQuestion size={48} />
        </div>
        <h2 className="fw-bold text-dark mb-2">404 - Page Not Found</h2>
        <p className="text-muted small mb-4">
          The requested page does not exist or has been moved in the Goods Rental Management System.
        </p>
        <NavLink to="/dashboard" className="btn btn-teal mx-auto gap-2">
          <Home size={18} />
          Return to Dashboard
        </NavLink>
      </div>
    </div>
  );
}
