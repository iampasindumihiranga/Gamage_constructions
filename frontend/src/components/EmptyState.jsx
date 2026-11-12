import React from 'react';
import { PackageOpen } from 'lucide-react';

export default function EmptyState({
  icon: Icon = PackageOpen,
  title = 'No records found',
  description = 'There are no items to display at this time.',
  action = null
}) {
  return (
    <div className="card-custom text-center p-5 my-3">
      <div className="d-inline-flex p-3 rounded-circle bg-light text-muted mb-3 mx-auto">
        <Icon size={36} />
      </div>
      <h5 className="fw-bold text-dark mb-1">{title}</h5>
      <p className="text-muted small mx-auto mb-3" style={{ maxWidth: '400px' }}>
        {description}
      </p>
      {action && <div>{action}</div>}
    </div>
  );
}
