import React, { useState, useMemo } from 'react';
import {
  History,
  Search,
  Clock,
  User,
  Phone,
  Wrench,
  Calendar,
  PackageCheck,
  Filter,
  X
} from 'lucide-react';
import { useRentals } from '../context/RentalContext';
import RefreshButton from '../components/RefreshButton';

export default function ReturnHistoryPage() {
  const { returnLogs, loading, refreshRentals } = useRentals();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPeriod, setFilterPeriod] = useState('all'); // 'all', 'today', 'week', 'this_month', 'custom_date'
  const [selectedDate, setSelectedDate] = useState('');   // 'YYYY-MM-DD'

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const currentMonthStr = useMemo(() => new Date().toISOString().slice(0, 7), []);

  const handlePeriodChange = (period) => {
    setFilterPeriod(period);
    if (period === 'all') {
      setSelectedDate('');
    } else if (period === 'today') {
      setSelectedDate(todayStr);
    } else {
      setSelectedDate('');
    }
  };

  const handleDateChange = (date) => {
    setSelectedDate(date);
    if (date) {
      setFilterPeriod('custom_date');
    } else {
      setFilterPeriod('all');
    }
  };

  const handleClearFilters = () => {
    setFilterPeriod('all');
    setSelectedDate('');
    setSearchTerm('');
  };

  // 1. Date / Period filtering
  const dateFilteredLogs = useMemo(() => {
    const list = returnLogs || [];
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    return list.filter((log) => {
      if (!log.returnDate) return false;
      const logDateStr = log.returnDate.split(' ')[0]; // 'YYYY-MM-DD'

      if (filterPeriod === 'custom_date' && selectedDate) {
        return logDateStr === selectedDate;
      }
      if (filterPeriod === 'today') {
        return logDateStr === todayStr;
      }
      if (filterPeriod === 'week') {
        // Returns within last 7 days including today
        const logDate = new Date(logDateStr);
        const diffDays = (today.getTime() - logDate.getTime()) / (1000 * 3600 * 24);
        return diffDays >= 0 && diffDays <= 7;
      }
      if (filterPeriod === 'this_month') {
        return logDateStr.startsWith(currentMonthStr);
      }
      return true; // 'all'
    });
  }, [returnLogs, filterPeriod, selectedDate, todayStr, currentMonthStr]);

  // 2. Search filtering
  const filteredLogs = useMemo(() => {
    if (!searchTerm.trim()) return dateFilteredLogs;
    const term = searchTerm.toLowerCase();
    return dateFilteredLogs.filter(
      (log) =>
        log.customerName?.toLowerCase().includes(term) ||
        log.customerPhone?.toLowerCase().includes(term) ||
        log.itemName?.toLowerCase().includes(term) ||
        log.itemCode?.toLowerCase().includes(term) ||
        log.rentalCode?.toLowerCase().includes(term)
    );
  }, [dateFilteredLogs, searchTerm]);

  const hasActiveFilter = filterPeriod !== 'all' || selectedDate || searchTerm;

  return (
    <div className="container-fluid p-2 p-sm-4" style={{ backgroundColor: '#f8fafc', minHeight: '100vh' }}>
      {/* Top Banner / Heading */}
      <div className="bg-white p-3 p-sm-4 rounded-3 shadow-sm border mb-3 mb-sm-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div>
          <div className="d-flex align-items-center gap-2">
            <History className="text-teal" size={26} />
            <h2 className="mb-0 fw-bold text-dark">Return History</h2>
          </div>
        </div>
        <div className="d-flex flex-wrap align-items-center justify-content-between justify-content-sm-end gap-2 w-100 w-sm-auto">
          <div className="d-flex align-items-center justify-content-center gap-2 bg-light px-3 py-2 rounded-3 border flex-grow-1 flex-sm-grow-0">
            <PackageCheck size={20} className="text-success" />
            <span className="fw-bold text-dark small">
              Showing {filteredLogs.length} of {returnLogs?.length || 0} Records
            </span>
          </div>
          <RefreshButton onClick={() => refreshRentals()} loading={loading} />
        </div>
      </div>

      {/* Filter Toolbar: Day, Week, Month, Calendar Date Picker + Search */}
      <div className="card shadow-sm border-0 mb-3 mb-sm-4 bg-white rounded-3">
        <div className="card-body p-3">
          {/* Row 1: Quick Presets & Calendar Date Picker */}
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 pb-3 border-bottom mb-3">
            {/* Quick Period Buttons - Cleanly Wrapping on Mobile */}
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <span className="small text-muted fw-bold d-flex align-items-center gap-1">
                <Filter size={15} className="text-teal" /> Filter by:
              </span>
              <div className="d-flex flex-wrap gap-1" role="group">
                <button
                  type="button"
                  className={`btn btn-sm ${filterPeriod === 'all' ? 'btn-teal fw-bold' : 'btn-outline-secondary'}`}
                  onClick={() => handlePeriodChange('all')}
                >
                  All Time
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${filterPeriod === 'today' ? 'btn-teal fw-bold' : 'btn-outline-secondary'}`}
                  onClick={() => handlePeriodChange('today')}
                >
                  Today (Day)
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${filterPeriod === 'week' ? 'btn-teal fw-bold' : 'btn-outline-secondary'}`}
                  onClick={() => handlePeriodChange('week')}
                >
                  This Week
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${filterPeriod === 'this_month' ? 'btn-teal fw-bold' : 'btn-outline-secondary'}`}
                  onClick={() => handlePeriodChange('this_month')}
                >
                  This Month
                </button>
              </div>
            </div>

            {/* Calendar Date Picker */}
            <div className="d-flex align-items-center gap-2 w-100 w-sm-auto justify-content-between justify-content-sm-end">
              <label htmlFor="calendar-date-picker" className="small text-muted fw-semibold d-flex align-items-center gap-1 mb-0 flex-shrink-0">
                <Calendar size={14} className="text-teal" /> Date:
              </label>
              <div className="input-group input-group-sm" style={{ width: 'auto' }}>
                <input
                  id="calendar-date-picker"
                  type="date"
                  className="form-control form-control-sm"
                  value={selectedDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  title="Select a specific day from calendar"
                />
                {selectedDate && (
                  <button
                    type="button"
                    className="btn btn-outline-danger"
                    onClick={() => handlePeriodChange('all')}
                    title="Clear selected date"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Search Bar + Active Filter Summary */}
          <div className="row g-2 align-items-center">
            <div className="col-12 col-md">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0 text-muted ps-3">
                  <Search size={18} />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0 ps-2"
                  placeholder="Search by Bill Number, Customer Name, Phone, or Tool Name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button
                    className="btn btn-outline-secondary border-start-0"
                    type="button"
                    onClick={() => setSearchTerm('')}
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {hasActiveFilter && (
              <div className="col-12 col-md-auto">
                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm w-100 d-flex align-items-center justify-content-center gap-1"
                  onClick={handleClearFilters}
                >
                  <X size={14} /> Reset All Filters
                </button>
              </div>
            )}
          </div>

          {/* Active Filter Indicators */}
          {hasActiveFilter && (
            <div className="mt-2 pt-2 d-flex align-items-center gap-2 flex-wrap small text-muted">
              <span>Active filters:</span>
              {filterPeriod === 'today' && (
                <span className="badge bg-teal-subtle text-teal border border-teal-subtle">
                  Today ({todayStr})
                </span>
              )}
              {filterPeriod === 'week' && (
                <span className="badge bg-teal-subtle text-teal border border-teal-subtle">
                  Past 7 Days
                </span>
              )}
              {filterPeriod === 'this_month' && (
                <span className="badge bg-teal-subtle text-teal border border-teal-subtle">
                  This Month
                </span>
              )}
              {filterPeriod === 'custom_date' && selectedDate && (
                <span className="badge bg-info-subtle text-info-emphasis border border-info-subtle">
                  Date: {selectedDate}
                </span>
              )}
              {searchTerm && (
                <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle">
                  Search: "{searchTerm}"
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* History Table (Desktop) / Cards (Mobile) */}
      <div className="card shadow-sm border-0 rounded-3">
        <div className="card-body p-0">
          {filteredLogs.length === 0 ? (
            <div className="text-center py-5 p-3">
              <History size={48} className="text-muted mb-3 opacity-50" />
              <h5 className="fw-bold text-dark">No Return Records Found</h5>
              <p className="text-muted mb-2 small">
                {hasActiveFilter
                  ? 'No return logs matched your selected date filter or search query.'
                  : 'Returned equipment records will automatically appear here once customers bring back tools.'}
              </p>
              {hasActiveFilter && (
                <button
                  type="button"
                  className="btn btn-outline-teal btn-sm mt-1"
                  onClick={handleClearFilters}
                >
                  Show All Return Records
                </button>
              )}
            </div>
          ) : (
            <>
              {/* 1. Desktop & Tablet View (md and up) */}
              <div className="d-none d-md-block table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr className="text-secondary small text-uppercase">
                      <th className="ps-4" style={{ width: '15%' }}>Return Date</th>
                      <th style={{ width: '15%' }}>Bill Number</th>
                      <th style={{ width: '22%' }}>Customer</th>
                      <th style={{ width: '23%' }}>Tool / Equipment</th>
                      <th style={{ width: '12%' }} className="text-center">Qty Returned</th>
                      <th style={{ width: '13%' }} className="text-center pe-4">Days Kept</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLogs.map((log) => (
                      <tr key={log.id} style={{ borderBottom: '1px solid #edf2f7' }}>
                        <td className="ps-4 py-3">
                          <div className="d-flex align-items-center gap-1 text-dark fw-semibold">
                            <Calendar size={14} className="text-muted" />
                            <span>{log.returnDate}</span>
                          </div>
                        </td>
                        <td className="py-3">
                          <span className="badge bg-dark font-monospace text-white px-2 py-1">
                            {log.rentalCode}
                          </span>
                        </td>
                        <td className="py-3">
                          <div className="fw-bold text-dark d-flex align-items-center gap-1">
                            <User size={15} className="text-secondary" />
                            {log.customerName}
                          </div>
                          {log.customerPhone && (
                            <div className="text-muted small d-flex align-items-center gap-1 mt-1">
                              <Phone size={13} className="text-teal" />
                              <a href={`tel:${log.customerPhone}`} className="text-decoration-none text-muted">
                                {log.customerPhone}
                              </a>
                            </div>
                          )}
                        </td>
                        <td className="py-3">
                          <div className="fw-semibold text-dark d-flex align-items-center gap-1">
                            <Wrench size={15} className="text-warning flex-shrink-0" />
                            {log.itemName}
                          </div>
                          {log.subCategory && (
                            <span className="badge bg-teal-subtle text-teal border border-teal-subtle me-1 mt-1">
                              {log.subCategory}
                            </span>
                          )}
                          <span className="badge bg-light text-secondary border font-monospace mt-1">
                            {log.itemCode}
                          </span>
                          <div className="text-muted small mt-1">
                            Borrowed: {log.borrowedDate || '—'}
                          </div>
                        </td>
                        <td className="text-center py-3">
                          <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-1 fw-bold">
                            {log.quantityReturned} {log.quantityReturned === 1 ? 'unit' : 'units'}
                          </span>
                        </td>
                        <td className="text-center pe-4 py-3">
                          <span className="badge bg-warning-subtle text-dark border border-warning-subtle px-3 py-2 fw-bold d-inline-flex align-items-center gap-1">
                            <Clock size={15} className="text-warning" />
                            {log.daysCount} {log.daysCount === 1 ? 'Day' : 'Days'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* 2. Mobile Phone View: Native Card Format (under md / < 768px) */}
              <div className="d-md-none p-3 d-flex flex-column gap-3">
                {filteredLogs.map((log) => (
                  <div key={log.id} className="border rounded-3 p-3 bg-white shadow-sm">
                    {/* Header Row: Date & Bill Number */}
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <div className="d-flex align-items-center gap-1 text-dark fw-semibold small">
                        <Calendar size={14} className="text-muted" />
                        <span>{log.returnDate}</span>
                      </div>
                      <span className="badge bg-dark font-monospace text-white px-2 py-1">
                        Bill #{log.rentalCode}
                      </span>
                    </div>

                    {/* Customer */}
                    <div className="mb-2">
                      <div className="fw-bold text-dark fs-6 d-flex align-items-center gap-1">
                        <User size={15} className="text-secondary" />
                        <span>{log.customerName}</span>
                      </div>
                      {log.customerPhone && (
                        <div className="text-muted small mt-1">
                          <a href={`tel:${log.customerPhone}`} className="text-decoration-none text-muted d-inline-flex align-items-center gap-1">
                            <Phone size={13} className="text-teal" />
                            <span>{log.customerPhone}</span>
                          </a>
                        </div>
                      )}
                    </div>

                    {/* Tool / Equipment Details Box */}
                    <div className="bg-light rounded p-2 mb-2">
                      <div className="fw-semibold text-dark d-flex align-items-center gap-1">
                        <Wrench size={15} className="text-warning flex-shrink-0" />
                        <span>{log.itemName}</span>
                      </div>
                      <div className="d-flex align-items-center gap-1 mt-1 flex-wrap">
                        {log.subCategory && (
                          <span className="badge bg-teal-subtle text-teal border border-teal-subtle">
                            Size: {log.subCategory}
                          </span>
                        )}
                        <span className="badge bg-light text-secondary border font-monospace">
                          {log.itemCode}
                        </span>
                        {log.borrowedDate && (
                          <span className="text-muted small ms-1">
                            Borrowed: {log.borrowedDate}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Bottom Row: Qty Returned & Days Kept */}
                    <div className="d-flex justify-content-between align-items-center pt-1">
                      <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1 fw-bold">
                        {log.quantityReturned} {log.quantityReturned === 1 ? 'unit' : 'units'} returned
                      </span>
                      <span className="badge bg-warning-subtle text-dark border border-warning-subtle px-2 py-1 fw-bold d-inline-flex align-items-center gap-1">
                        <Clock size={13} className="text-warning" />
                        <span>{log.daysCount} {log.daysCount === 1 ? 'Day' : 'Days'} Kept</span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
