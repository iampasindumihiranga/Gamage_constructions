import React from 'react';
import { RotateCcw } from 'lucide-react';

/**
 * Reusable database refresh button matching the Customer page header action.
 */
export default function RefreshButton({
  onClick,
  loading = false,
  title = 'Refresh records from database',
  className = ''
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`btn btn-outline-secondary d-flex align-items-center justify-content-center gap-1 shadow-sm flex-shrink-0 ${className}`.trim()}
      title={title}
      disabled={loading}
    >
      <RotateCcw size={16} className={loading ? 'spin-animation' : ''} />
      <span>Refresh</span>
    </button>
  );
}
