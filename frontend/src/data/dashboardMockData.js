/**
 * Sample operational data matching the real database schema and goods catalog
 * for Sri Lankan construction machinery hire.
 */

export const INITIAL_METRICS = {
  totalGoodsFleet: 51,
  availableUnits: 38,
  activeRentals: 9,
  overdueRentals: 3,
  outstandingBalances: 184500.00,
  securityDepositsHeld: 245000.00,
  todaysRevenue: 48500.00,
  monthlyRevenue: 685000.00
};

export const REVENUE_CHART_DATA = [
  { day: 'Mon', rentals: 42000, deposits: 35000, returns: 15000 },
  { day: 'Tue', rentals: 58000, deposits: 45000, returns: 20000 },
  { day: 'Wed', rentals: 36000, deposits: 25000, returns: 30000 },
  { day: 'Thu', rentals: 64000, deposits: 50000, returns: 22000 },
  { day: 'Fri', rentals: 78000, deposits: 65000, returns: 18000 },
  { day: 'Sat', rentals: 92000, deposits: 80000, returns: 40000 },
  { day: 'Sun', rentals: 45000, deposits: 30000, returns: 25000 }
];

export const CATEGORY_UTILIZATION_DATA = [
  { name: 'Concrete', rented: 6, available: 6, total: 12 },
  { name: 'Compaction', rented: 4, available: 5, total: 9 },
  { name: 'Demolition', rented: 5, available: 6, total: 11 },
  { name: 'Cutting', rented: 3, available: 4, total: 7 },
  { name: 'Power/Gen', rented: 2, available: 3, total: 5 },
  { name: 'Pumps', rented: 3, available: 6, total: 9 }
];

export const OVERDUE_RENTALS_DATA = [
  {
    id: 1,
    rentalCode: 'RNT-2026-0042',
    customerName: 'Silva Engineering Ltd',
    customerPhone: '077 123 4567',
    district: 'Colombo',
    itemSummary: '1-Bag Concrete Mixer (Diesel), Poker Vibrator',
    expectedReturn: '2026-10-24',
    daysOverdue: 2,
    totalAmount: 28500.00,
    depositHeld: 40000.00,
    status: 'OVERDUE'
  },
  {
    id: 2,
    rentalCode: 'RNT-2026-0039',
    customerName: 'Perera Builders (Kandy Site)',
    customerPhone: '071 987 6543',
    district: 'Kandy',
    itemSummary: 'Heavy Duty Demolition Breaker 30kg',
    expectedReturn: '2026-10-22',
    daysOverdue: 4,
    totalAmount: 18000.00,
    depositHeld: 20000.00,
    status: 'OVERDUE'
  },
  {
    id: 3,
    rentalCode: 'RNT-2026-0045',
    customerName: 'K. M. Jayasinghe (Contractor)',
    customerPhone: '076 555 4321',
    district: 'Gampaha',
    itemSummary: 'Plate Compactor 100kg (Robin Engine)',
    expectedReturn: '2026-10-25',
    daysOverdue: 1,
    totalAmount: 9000.00,
    depositHeld: 25000.00,
    status: 'OVERDUE'
  }
];

export const LIVE_EQUIPMENT_STOCK = [
  {
    code: 'EQ-MIX-001',
    name: '1-Bag Concrete Mixer (Diesel Engine)',
    category: 'Concrete',
    total: 4,
    available: 2,
    rented: 2,
    maintenance: 0,
    dailyRate: 3500.00,
    deposit: 25000.00,
    status: 'AVAILABLE'
  },
  {
    code: 'EQ-VIB-001',
    name: 'Concrete Poker Vibrator 45mm (Petrol)',
    category: 'Concrete',
    total: 8,
    available: 4,
    rented: 4,
    maintenance: 0,
    dailyRate: 1800.00,
    deposit: 15000.00,
    status: 'AVAILABLE'
  },
  {
    code: 'EQ-CMP-001',
    name: 'Plate Compactor 100kg (Robin Engine)',
    category: 'Compaction',
    total: 6,
    available: 3,
    rented: 2,
    maintenance: 1,
    dailyRate: 3000.00,
    deposit: 25000.00,
    status: 'AVAILABLE'
  },
  {
    code: 'EQ-RAM-001',
    name: 'Tamping Rammer / Trench Compactor 75kg',
    category: 'Compaction',
    total: 3,
    available: 1,
    rented: 2,
    maintenance: 0,
    dailyRate: 4000.00,
    deposit: 30000.00,
    status: 'LOW_STOCK'
  },
  {
    code: 'EQ-BRK-001',
    name: 'Heavy Duty Demolition Breaker 30kg',
    category: 'Demolition',
    total: 5,
    available: 2,
    rented: 3,
    maintenance: 0,
    dailyRate: 3000.00,
    deposit: 20000.00,
    status: 'AVAILABLE'
  },
  {
    code: 'EQ-GEN-001',
    name: 'Silent Diesel Generator 5 kVA (Single Phase)',
    category: 'Power/Gen',
    total: 4,
    available: 3,
    rented: 1,
    maintenance: 0,
    dailyRate: 5000.00,
    deposit: 40000.00,
    status: 'AVAILABLE'
  },
  {
    code: 'EQ-PMP-001',
    name: 'Submersible Dewatering Mud Pump 3-Inch',
    category: 'Pumps',
    total: 5,
    available: 4,
    rented: 1,
    maintenance: 0,
    dailyRate: 2500.00,
    deposit: 20000.00,
    status: 'AVAILABLE'
  },
  {
    code: 'EQ-BND-001',
    name: 'Electric Rebar / Steel Bar Bender 32mm',
    category: 'Cutting',
    total: 2,
    available: 1,
    rented: 1,
    maintenance: 0,
    dailyRate: 6000.00,
    deposit: 50000.00,
    status: 'AVAILABLE'
  }
];

export const RECENT_ACTIVITY_LOG = [
  {
    id: 101,
    type: 'RENTAL',
    code: 'RNT-2026-0048',
    title: 'New Rental Agreement Created',
    desc: 'Fernando Constructions hired 2x Concrete Vibrators (3 days)',
    amount: 10800.00,
    time: '15 mins ago',
    badge: 'Rental Issued'
  },
  {
    id: 102,
    type: 'PAYMENT',
    code: 'PAY-2026-0034',
    title: 'Security Deposit Received',
    desc: 'Bank Transfer (Commercial Bank) from Gamage Civil Tech',
    amount: 50000.00,
    time: '1 hour ago',
    badge: 'Deposit Paid'
  },
  {
    id: 103,
    type: 'RETURN',
    code: 'RET-2026-0019',
    title: 'Equipment Returned & Inspected',
    desc: 'Plate Compactor 100kg returned in GOOD condition, deposit refunded',
    amount: 25000.00,
    time: '3 hours ago',
    badge: 'Return Complete'
  },
  {
    id: 104,
    type: 'MAINTENANCE',
    code: 'MNT-2026-0008',
    title: 'Preventive Service Logged',
    desc: 'Oil change and air filter replacement for Tamping Rammer (TR-2024-003)',
    amount: 4500.00,
    time: '5 hours ago',
    badge: 'Maintenance'
  }
];
