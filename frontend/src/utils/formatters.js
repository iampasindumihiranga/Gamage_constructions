/**
 * Utility functions for formatting currency, dates, and badges in Sri Lankan context.
 */

// Format numbers as Sri Lankan Rupees (LKR / Rs.)
export const formatLKR = (amount) => {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return 'Rs. 0.00';
  }
  const numeric = typeof amount === 'string' ? parseFloat(amount) : amount;
  return new Intl.NumberFormat('en-LK', {
    style: 'currency',
    currency: 'LKR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(numeric).replace('LKR', 'Rs.');
};

// Format timestamps/dates to readable Sri Lankan local representation
export const formatDateTime = (dateInput) => {
  if (!dateInput) return '-';
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return String(dateInput);
  return new Intl.DateTimeFormat('en-LK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).format(date);
};

export const formatDate = (dateInput) => {
  if (!dateInput) return '-';
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return String(dateInput);
  return new Intl.DateTimeFormat('en-LK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }).format(date);
};

// Badge class mapper for status strings
export const getStatusBadgeClass = (status) => {
  switch (status?.toUpperCase()) {
    case 'ACTIVE':
    case 'AVAILABLE':
    case 'COMPLETED':
    case 'SETTLED':
      return 'bg-success text-white';
    case 'OVERDUE':
    case 'CANCELLED':
    case 'BLACKLISTED':
    case 'OUT_OF_STOCK':
      return 'bg-danger text-white';
    case 'PARTIALLY_RETURNED':
    case 'PARTIALLY_PAID':
    case 'LOW_STOCK':
    case 'PENDING_CLEARANCE':
      return 'bg-warning text-dark';
    case 'MAINTENANCE':
    case 'IN_PROGRESS':
    case 'SUSPENDED':
      return 'bg-info text-dark';
    case 'DRAFT':
    case 'INACTIVE':
      return 'bg-secondary text-white';
    default:
      return 'bg-light text-dark border';
  }
};
