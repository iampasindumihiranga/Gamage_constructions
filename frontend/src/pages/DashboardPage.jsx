import React from 'react';
import { Package, CheckCircle2, Calendar, Clock } from 'lucide-react';
import { useGoods } from '../context/GoodsContext';
import { useRentals } from '../context/RentalContext';

export default function DashboardPage() {
  const { totalEquipment, availableUnits } = useGoods();
  const { rentals } = useRentals();

  const activeRentalsCount = rentals.filter(
    (r) => r.rentalStatus === 'ACTIVE' || r.rentalStatus === 'OVERDUE' || r.rentalStatus === 'PARTIALLY_RETURNED'
  ).length;

  const overdueRentalsCount = rentals.filter((r) => r.rentalStatus === 'OVERDUE').length;

  return (
    <div className="container-fluid px-3 px-md-4 py-4">
      {/* 
        Home Dashboard: Exactly 4 Hero Metric Cards in 2x2 grid matching Screenshot 1
        1. Total Equipment
        2. Available Units
        3. Active Rentals
        4. Overdue Rentals
      */}
      <div className="row g-3">
        {/* Card 1: Total Equipment */}
        <div className="col-12 col-md-6">
          <div
            className="p-4 bg-white border h-100"
            style={{
              borderRadius: '14px',
              borderColor: '#e2e8f0',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
            }}
          >
            <div className="mb-2" style={{ color: '#2563eb' }}>
              <Package size={26} strokeWidth={2.2} />
            </div>
            <div className="text-secondary small fw-medium mb-1" style={{ fontSize: '0.85rem' }}>
              Total Equipment
            </div>
            <div
              className="fw-bold text-dark mb-1"
              style={{ fontSize: '2.15rem', lineHeight: 1.1, letterSpacing: '-0.03em' }}
            >
              {totalEquipment}
            </div>
            <div className="text-muted" style={{ fontSize: '0.78rem' }}>
              Illustrative value
            </div>
          </div>
        </div>

        {/* Card 2: Available Units */}
        <div className="col-12 col-md-6">
          <div
            className="p-4 bg-white border h-100"
            style={{
              borderRadius: '14px',
              borderColor: '#e2e8f0',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
            }}
          >
            <div className="mb-2" style={{ color: '#16a34a' }}>
              <CheckCircle2 size={26} strokeWidth={2.2} />
            </div>
            <div className="text-secondary small fw-medium mb-1" style={{ fontSize: '0.85rem' }}>
              Available Units
            </div>
            <div
              className="fw-bold text-dark mb-1"
              style={{ fontSize: '2.15rem', lineHeight: 1.1, letterSpacing: '-0.03em' }}
            >
              {availableUnits}
            </div>
            <div className="text-muted" style={{ fontSize: '0.78rem' }}>
              Illustrative value
            </div>
          </div>
        </div>

        {/* Card 3: Active Rentals */}
        <div className="col-12 col-md-6">
          <div
            className="p-4 bg-white border h-100"
            style={{
              borderRadius: '14px',
              borderColor: '#e2e8f0',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
            }}
          >
            <div className="mb-2" style={{ color: '#9333ea' }}>
              <Calendar size={26} strokeWidth={2.2} />
            </div>
            <div className="text-secondary small fw-medium mb-1" style={{ fontSize: '0.85rem' }}>
              Active Rentals
            </div>
            <div
              className="fw-bold text-dark mb-1"
              style={{ fontSize: '2.15rem', lineHeight: 1.1, letterSpacing: '-0.03em' }}
            >
              {activeRentalsCount}
            </div>
            <div className="text-muted" style={{ fontSize: '0.78rem' }}>
              Currently on site
            </div>
          </div>
        </div>

        {/* Card 4: Overdue Rentals */}
        <div className="col-12 col-md-6">
          <div
            className="p-4 bg-white border h-100"
            style={{
              borderRadius: '14px',
              borderColor: '#e2e8f0',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
            }}
          >
            <div className="mb-2" style={{ color: '#dc2626' }}>
              <Clock size={26} strokeWidth={2.2} />
            </div>
            <div className="text-secondary small fw-medium mb-1" style={{ fontSize: '0.85rem' }}>
              Overdue Rentals
            </div>
            <div
              className="fw-bold text-dark mb-1"
              style={{ fontSize: '2.15rem', lineHeight: 1.1, letterSpacing: '-0.03em' }}
            >
              {overdueRentalsCount}
            </div>
            <div className="text-muted" style={{ fontSize: '0.78rem' }}>
              Action needed
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
