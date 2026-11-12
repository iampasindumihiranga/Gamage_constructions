import React from 'react';

export default function PageHeader({ title, subtitle, action }) {
  return (
    <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between pb-3 mb-4 border-bottom gap-2">
      <div>
        <h1 className="h4 fw-bold text-dark mb-1">{title}</h1>
        {subtitle && <p className="text-muted small mb-0">{subtitle}</p>}
      </div>
      {action && <div className="mt-2 mt-sm-0">{action}</div>}
    </div>
  );
}
