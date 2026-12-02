import React, { useState } from 'react';
import {
  Boxes,
  PackageCheck,
  Truck,
  Wrench,
  AlertCircle,
  PlusCircle,
  Search,
  Filter,
  ArrowRightLeft,
  CheckCircle2,
  X,
  RefreshCw,
  HardHat,
  ShieldAlert,
  ArrowUpRight
} from 'lucide-react';
import { useGoods } from '../context/GoodsContext';
import { formatLKR } from '../utils/formatters';
import LoadingButton from '../components/LoadingButton';
import { useAsyncAction } from '../hooks/useAsyncAction';

const CATEGORIES = [
  'ALL',
  'Concrete & Masonry',
  'Earthmoving & Compaction',
  'Demolition & Breaking Tools',
  'Cutting & Bending Machinery',
  'Power Generation & Lighting',
  'Dewatering & Water Pumps',
  'Access & Scaffolding'
];

export default function StockManagementPage() {
  const {
    goods,
    totalEquipment,
    availableUnits,
    rentedUnits,
    maintenanceUnits,
    reservedUnits,
    addStock,
    sendToMaintenance,
    restoreFromMaintenance
  } = useGoods();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [stockStatusFilter, setStockStatusFilter] = useState('ALL');

  // Modal states
  const [restockModalItem, setRestockModalItem] = useState(null);
  const [restockQuantity, setRestockQuantity] = useState(1);

  const [maintenanceModalItem, setMaintenanceModalItem] = useState(null);
  const [maintenanceQuantity, setMaintenanceQuantity] = useState(1);
  const [maintenanceReason, setMaintenanceReason] = useState('Routine blade/oil inspection');

  const [restoreModalItem, setRestoreModalItem] = useState(null);
  const [restoreQuantity, setRestoreQuantity] = useState(1);

  const [toastMessage, setToastMessage] = useState({ text: '', type: 'success' });

  const showToast = (text, type = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage({ text: '', type: 'success' }), 4500);
  };

  // Filter goods
  const filteredGoods = goods.filter((item) => {
    const matchesSearch =
      item.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.itemCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.brand && item.brand.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCategory =
      selectedCategory === 'ALL' || item.category === selectedCategory;

    let matchesStatus = true;
    if (stockStatusFilter === 'AVAILABLE') {
      matchesStatus = (item.availableQuantity || 0) > 0;
    } else if (stockStatusFilter === 'LOW_STOCK') {
      matchesStatus = (item.availableQuantity || 0) > 0 && (item.availableQuantity || 0) <= 2;
    } else if (stockStatusFilter === 'OUT_OF_STOCK') {
      matchesStatus = (item.availableQuantity || 0) === 0;
    } else if (stockStatusFilter === 'IN_MAINTENANCE') {
      matchesStatus = (item.underMaintenanceQuantity || 0) > 0;
    } else if (stockStatusFilter === 'RENTED_OUT') {
      matchesStatus = (item.rentedQuantity || 0) > 0;
    }

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const [isRestocking, runRestock] = useAsyncAction();

  // Handle Restock Submit
  const handleRestockSubmit = async (e) => {
    e.preventDefault();
    if (isRestocking || !restockModalItem) return;
    const qty = parseInt(restockQuantity) || 0;
    if (qty <= 0) {
      showToast('Please enter a valid quantity of 1 or more.', 'danger');
      return;
    }

    await runRestock(async () => {
      try {
        await addStock(restockModalItem.itemCode, qty);
        showToast(`Successfully added ${qty} unit(s) to ${restockModalItem.itemName}!`, 'success');
        setRestockModalItem(null);
        setRestockQuantity(1);
      } catch (err) {
        showToast(err.message || 'Failed to add stock', 'danger');
      }
    });
  };

  // Handle Send To Maintenance Submit
  const handleSendToMaintenanceSubmit = (e) => {
    e.preventDefault();
    if (!maintenanceModalItem) return;
    const qty = parseInt(maintenanceQuantity) || 0;
    if (qty <= 0 || qty > maintenanceModalItem.availableQuantity) {
      showToast(`Please enter a valid quantity (Max available in yard: ${maintenanceModalItem.availableQuantity}).`, 'danger');
      return;
    }

    sendToMaintenance(maintenanceModalItem.itemCode, qty);
    showToast(`Moved ${qty} unit(s) of ${maintenanceModalItem.itemName} to Workshop Maintenance.`, 'warning');
    setMaintenanceModalItem(null);
    setMaintenanceQuantity(1);
  };

  // Handle Restore From Maintenance Submit
  const handleRestoreSubmit = (e) => {
    e.preventDefault();
    if (!restoreModalItem) return;
    const qty = parseInt(restoreQuantity) || 0;
    const currentMaint = restoreModalItem.underMaintenanceQuantity || 0;
    if (qty <= 0 || qty > currentMaint) {
      showToast(`Please enter a valid quantity (Max currently in maintenance: ${currentMaint}).`, 'danger');
      return;
    }

    restoreFromMaintenance(restoreModalItem.itemCode, qty);
    showToast(`Restored ${qty} unit(s) of ${restoreModalItem.itemName} back to Available Yard Stock!`, 'success');
    setRestoreModalItem(null);
    setRestoreQuantity(1);
  };

  return (
    <div className="container-fluid px-3 px-md-4 py-4">
      {/* Toast Notification Alert */}
      {toastMessage.text && (
        <div
          className={`alert alert-${toastMessage.type} alert-dismissible fade show shadow-sm border-0 d-flex align-items-center justify-content-between mb-4`}
          role="alert"
          style={{ borderRadius: '12px' }}
        >
          <div className="d-flex align-items-center gap-2">
            <CheckCircle2 size={20} />
            <span className="fw-semibold">{toastMessage.text}</span>
          </div>
          <button
            type="button"
            className="btn-close"
            onClick={() => setToastMessage({ text: '', type: 'success' })}
            aria-label="Close"
          />
        </div>
      )}

      {/* Page Title & Counter Summary */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2">
            <div
              className="p-2 rounded text-white d-flex align-items-center justify-content-center"
              style={{ backgroundColor: '#0f172a' }}
            >
              <Boxes size={24} />
            </div>
            <div>
              <h3 className="fw-bold mb-0 text-dark">5. Stock Management</h3>
              <p className="text-muted small mb-0">
                Track yard inventory, site rentals, workshop repairs, and purchase restocks
              </p>
            </div>
          </div>
        </div>

        <div className="d-flex gap-2">
          <button
            onClick={() => {
              setSearchTerm('');
              setSelectedCategory('ALL');
              setStockStatusFilter('ALL');
            }}
            className="btn btn-outline-secondary d-flex align-items-center gap-2 py-2 px-3 fw-medium"
            style={{ borderRadius: '10px' }}
          >
            <RefreshCw size={17} />
            <span>Reset Filters</span>
          </button>
        </div>
      </div>

      {/* 5 Real Stock Metrics Cards */}
      <div className="row g-3 mb-4">
        {/* 1. Total Fleet Units */}
        <div className="col-6 col-lg">
          <div
            className="card border-0 shadow-sm p-3 h-100"
            style={{ borderRadius: '14px', borderLeft: '5px solid #0f172a' }}
          >
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span className="text-muted small fw-bold text-uppercase">Total Fleet</span>
              <Boxes size={20} className="text-secondary" />
            </div>
            <h2 className="fw-black mb-0 text-dark">{totalEquipment}</h2>
            <small className="text-muted" style={{ fontSize: '0.75rem' }}>
              All owned equipment
            </small>
          </div>
        </div>

        {/* 2. Available in Yard */}
        <div className="col-6 col-lg">
          <div
            className="card border-0 shadow-sm p-3 h-100"
            style={{ borderRadius: '14px', borderLeft: '5px solid #0d9488' }}
          >
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span className="text-muted small fw-bold text-uppercase">Ready in Yard</span>
              <PackageCheck size={20} className="text-teal" />
            </div>
            <h2 className="fw-black mb-0 text-teal">{availableUnits}</h2>
            <small className="text-muted" style={{ fontSize: '0.75rem' }}>
              Available to rent right now
            </small>
          </div>
        </div>

        {/* 3. Out on Customer Sites */}
        <div className="col-6 col-lg">
          <div
            className="card border-0 shadow-sm p-3 h-100"
            style={{ borderRadius: '14px', borderLeft: '5px solid #3b82f6' }}
          >
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span className="text-muted small fw-bold text-uppercase">Rented Out</span>
              <Truck size={20} className="text-primary" />
            </div>
            <h2 className="fw-black mb-0 text-primary">{rentedUnits}</h2>
            <small className="text-muted" style={{ fontSize: '0.75rem' }}>
              Active on customer sites
            </small>
          </div>
        </div>

        {/* 4. Under Maintenance / Repairs */}
        <div className="col-6 col-lg">
          <div
            className="card border-0 shadow-sm p-3 h-100"
            style={{ borderRadius: '14px', borderLeft: '5px solid #f59e0b' }}
          >
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span className="text-muted small fw-bold text-uppercase">Maintenance</span>
              <Wrench size={20} className="text-warning" />
            </div>
            <h2 className="fw-black mb-0 text-warning">{maintenanceUnits}</h2>
            <small className="text-muted" style={{ fontSize: '0.75rem' }}>
              Workshop servicing/repairs
            </small>
          </div>
        </div>

        {/* 5. Reserved for Advance Bookings */}
        <div className="col-12 col-lg">
          <div
            className="card border-0 shadow-sm p-3 h-100"
            style={{ borderRadius: '14px', borderLeft: '5px solid #8b5cf6' }}
          >
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span className="text-muted small fw-bold text-uppercase">Reserved</span>
              <HardHat size={20} className="text-purple" style={{ color: '#8b5cf6' }} />
            </div>
            <h2 className="fw-black mb-0" style={{ color: '#8b5cf6' }}>
              {reservedUnits}
            </h2>
            <small className="text-muted" style={{ fontSize: '0.75rem' }}>
              Advance holds
            </small>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="card border-0 shadow-sm mb-4" style={{ borderRadius: '14px' }}>
        <div className="card-body p-3">
          <div className="row g-2 align-items-center">
            {/* Search Input */}
            <div className="col-12 col-md-5">
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0">
                  <Search size={18} className="text-muted" />
                </span>
                <input
                  type="text"
                  className="form-control bg-light border-start-0 py-2"
                  placeholder="Search by equipment name, code, brand..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ fontSize: '0.95rem' }}
                />
              </div>
            </div>

            {/* Category Filter */}
            <div className="col-12 col-sm-6 col-md-4">
              <select
                className="form-select py-2 bg-light"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                style={{ fontSize: '0.95rem' }}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c === 'ALL' ? 'All Categories' : c}
                  </option>
                ))}
              </select>
            </div>

            {/* Stock Status Filter */}
            <div className="col-12 col-sm-6 col-md-3">
              <select
                className="form-select py-2 bg-light"
                value={stockStatusFilter}
                onChange={(e) => setStockStatusFilter(e.target.value)}
                style={{ fontSize: '0.95rem' }}
              >
                <option value="ALL">All Stock Statuses</option>
                <option value="AVAILABLE">Ready in Yard Only (&gt; 0)</option>
                <option value="LOW_STOCK">Low Stock (≤ 2 units)</option>
                <option value="OUT_OF_STOCK">Out of Stock (0 in yard)</option>
                <option value="IN_MAINTENANCE">In Workshop Repairs</option>
                <option value="RENTED_OUT">Rented Out on Sites</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Stock Inventory Table */}
      <div className="card border-0 shadow-sm" style={{ borderRadius: '14px', overflow: 'hidden' }}>
        <div className="card-header bg-white py-3 px-4 d-flex justify-content-between align-items-center border-bottom">
          <div className="d-flex align-items-center gap-2">
            <Boxes size={20} className="text-secondary" />
            <h5 className="mb-0 fw-bold text-dark">Yard & Fleet Stock Breakdown</h5>
          </div>
          <span className="badge bg-light text-secondary border px-3 py-2 fw-semibold">
            Showing {filteredGoods.length} Equipment Types
          </span>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light text-uppercase small text-muted" style={{ fontSize: '0.75rem' }}>
              <tr>
                <th className="ps-4 py-3" style={{ width: '130px' }}>Code</th>
                <th className="py-3">Equipment / Brand</th>
                <th className="py-3">Category</th>
                <th className="text-center py-3" style={{ width: '110px' }}>Total Fleet</th>
                <th className="text-center py-3" style={{ width: '120px' }}>Available Yard</th>
                <th className="text-center py-3" style={{ width: '110px' }}>Rented Out</th>
                <th className="text-center py-3" style={{ width: '120px' }}>Workshop</th>
                <th className="py-3" style={{ width: '130px' }}>Availability %</th>
                <th className="text-end pe-4 py-3" style={{ width: '220px' }}>Quick Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredGoods.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center py-5">
                    <div className="text-muted mb-2">
                      <AlertCircle size={40} className="text-secondary opacity-50" />
                    </div>
                    <h6 className="fw-bold text-dark">No equipment found matching filters</h6>
                    <p className="text-muted small mb-0">Try clearing your search terms or filters above.</p>
                  </td>
                </tr>
              ) : (
                filteredGoods.map((item) => {
                  const total = item.totalQuantity || 0;
                  const avail = item.availableQuantity || 0;
                  const rented = item.rentedQuantity || 0;
                  const maint = item.underMaintenanceQuantity || 0;
                  const percentage = total > 0 ? Math.round((avail / total) * 100) : 0;

                  let progressColor = 'bg-success';
                  if (percentage === 0) progressColor = 'bg-danger';
                  else if (percentage <= 30) progressColor = 'bg-warning';

                  return (
                    <tr key={item.itemCode}>
                      {/* Code */}
                      <td className="ps-4 fw-bold font-monospace text-primary">
                        {item.itemCode}
                      </td>

                      {/* Equipment Name & Brand */}
                      <td>
                        <div className="fw-bold text-dark">{item.itemName}</div>
                        <div className="text-muted small">
                          {item.brand ? `Brand: ${item.brand}` : ''} {item.modelNumber ? `• Model: ${item.modelNumber}` : ''}
                        </div>
                      </td>

                      {/* Category */}
                      <td>
                        <span className="badge bg-light text-secondary border fw-medium">
                          {item.category}
                        </span>
                      </td>

                      {/* Total Fleet */}
                      <td className="text-center fw-bold fs-6 text-dark">
                        {total}
                      </td>

                      {/* Available in Yard */}
                      <td className="text-center">
                        <span
                          className={`badge rounded-pill px-3 py-2 fs-6 fw-bold ${
                            avail > 0 ? 'bg-teal-subtle text-teal border border-teal-subtle' : 'bg-danger-subtle text-danger border border-danger-subtle'
                          }`}
                        >
                          {avail}
                        </span>
                      </td>

                      {/* Rented Out */}
                      <td className="text-center">
                        <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-1 fs-6 fw-semibold">
                          {rented}
                        </span>
                      </td>

                      {/* Maintenance */}
                      <td className="text-center">
                        {maint > 0 ? (
                          <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-2 py-1 fs-6 fw-bold">
                            {maint}
                          </span>
                        ) : (
                          <span className="text-muted small">0</span>
                        )}
                      </td>

                      {/* Availability % */}
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <div className="progress flex-grow-1" style={{ height: '7px' }}>
                            <div
                              className={`progress-bar ${progressColor}`}
                              role="progressbar"
                              style={{ width: `${percentage}%` }}
                              aria-valuenow={percentage}
                              aria-valuemin="0"
                              aria-valuemax="100"
                            />
                          </div>
                          <span className="small fw-semibold" style={{ fontSize: '0.75rem', width: '35px' }}>
                            {percentage}%
                          </span>
                        </div>
                      </td>

                      {/* Quick Actions for Staff */}
                      <td className="text-end pe-4">
                        <div className="d-flex justify-content-end gap-1">
                          {/* 1. Restock */}
                          <button
                            className="btn btn-sm btn-outline-success d-inline-flex align-items-center gap-1"
                            title="Add purchased / restocked units"
                            onClick={() => {
                              setRestockModalItem(item);
                              setRestockQuantity(1);
                            }}
                          >
                            <PlusCircle size={15} />
                            <span>Restock</span>
                          </button>

                          {/* 2. Send to Maintenance */}
                          <button
                            className="btn btn-sm btn-outline-warning d-inline-flex align-items-center gap-1"
                            title="Send yard item for repair or servicing"
                            disabled={avail <= 0}
                            onClick={() => {
                              setMaintenanceModalItem(item);
                              setMaintenanceQuantity(1);
                            }}
                          >
                            <Wrench size={15} />
                            <span>Service</span>
                          </button>

                          {/* 3. Restore from Maintenance */}
                          {maint > 0 && (
                            <button
                              className="btn btn-sm btn-outline-info d-inline-flex align-items-center gap-1"
                              title="Restore repaired unit back to yard"
                              onClick={() => {
                                setRestoreModalItem(item);
                                setRestoreQuantity(1);
                              }}
                            >
                              <ArrowRightLeft size={15} />
                              <span>Fix</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ----------------------------------------------------------------------
          MODAL 1: Restock (Add Units)
          ---------------------------------------------------------------------- */}
      {restockModalItem && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(15,23,42,0.6)', zIndex: 1055 }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content bg-white border-0 shadow-lg overflow-hidden" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-bottom py-3 px-4">
                <div className="d-flex align-items-center gap-2">
                  <PlusCircle size={22} className="text-success" />
                  <h5 className="modal-title fw-bold text-dark mb-0">Restock Equipment Fleet</h5>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setRestockModalItem(null)}
                  disabled={isRestocking}
                  aria-label="Close"
                />
              </div>

              <form onSubmit={handleRestockSubmit}>
                <div className="modal-body p-4">
                  <div className="alert alert-light border mb-3 p-3">
                    <div className="fw-bold text-dark fs-6">{restockModalItem.itemName}</div>
                    <div className="text-muted small">
                      Code: <span className="font-monospace text-primary">{restockModalItem.itemCode}</span> • Current Total: {restockModalItem.totalQuantity} • Available in Yard: {restockModalItem.availableQuantity}
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small text-dark">
                      Units to Add (New Purchases or Replacements) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      className="form-control form-control-lg fw-bold text-center"
                      value={restockQuantity}
                      onChange={(e) => setRestockQuantity(e.target.value)}
                      required
                    />
                    <div className="form-text">
                      Both Total Fleet count and Available Yard count will increase by this number.
                    </div>
                  </div>

                  <div className="p-3 bg-light rounded text-muted small">
                    New Fleet Total will become:{' '}
                    <strong className="text-dark">
                      {restockModalItem.totalQuantity + (parseInt(restockQuantity) || 0)} Units
                    </strong>
                  </div>
                </div>

                <div className="modal-footer border-top py-3 px-4">
                  <button
                    type="button"
                    className="btn btn-outline-secondary py-2 px-3 fw-medium"
                    onClick={() => setRestockModalItem(null)}
                    disabled={isRestocking}
                  >
                    Cancel
                  </button>
                  <LoadingButton
                    loading={isRestocking}
                    loadingText="Saving..."
                    className="btn btn-success py-2 px-4 fw-bold"
                  >
                    Confirm Restock
                  </LoadingButton>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------------
          MODAL 2: Send to Workshop Maintenance
          ---------------------------------------------------------------------- */}
      {maintenanceModalItem && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(15,23,42,0.6)', zIndex: 1055 }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content bg-white border-0 shadow-lg overflow-hidden" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-bottom py-3 px-4">
                <div className="d-flex align-items-center gap-2">
                  <Wrench size={22} className="text-warning" />
                  <h5 className="modal-title fw-bold text-dark mb-0">Send to Workshop Servicing</h5>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setMaintenanceModalItem(null)}
                  aria-label="Close"
                />
              </div>

              <form onSubmit={handleSendToMaintenanceSubmit}>
                <div className="modal-body p-4">
                  <div className="alert alert-warning-subtle border border-warning-subtle mb-3 p-3">
                    <div className="fw-bold text-dark fs-6">{maintenanceModalItem.itemName}</div>
                    <div className="text-muted small">
                      Ready in Yard:{' '}
                      <strong className="text-teal">{maintenanceModalItem.availableQuantity} Units</strong>
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small text-dark">
                      Quantity to Send to Workshop *
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={maintenanceModalItem.availableQuantity}
                      className="form-control form-control-lg fw-bold text-center"
                      value={maintenanceQuantity}
                      onChange={(e) => setMaintenanceQuantity(e.target.value)}
                      required
                    />
                    <div className="form-text">
                      These units will be removed from Available Yard stock until marked repaired.
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small text-dark">
                      Reason / Defect Description
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={maintenanceReason}
                      onChange={(e) => setMaintenanceReason(e.target.value)}
                      placeholder=""
                    />
                  </div>
                </div>

                <div className="modal-footer border-top py-3 px-4">
                  <button
                    type="button"
                    className="btn btn-outline-secondary py-2 px-3 fw-medium"
                    onClick={() => setMaintenanceModalItem(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-warning py-2 px-4 fw-bold">
                    Move to Workshop
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------------
          MODAL 3: Restore Repaired Units Back to Yard
          ---------------------------------------------------------------------- */}
      {restoreModalItem && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(15,23,42,0.6)', zIndex: 1055 }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content bg-white border-0 shadow-lg overflow-hidden" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-bottom py-3 px-4">
                <div className="d-flex align-items-center gap-2">
                  <ArrowRightLeft size={22} className="text-info" />
                  <h5 className="modal-title fw-bold text-dark mb-0">Restore Repaired Units to Yard</h5>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setRestoreModalItem(null)}
                  aria-label="Close"
                />
              </div>

              <form onSubmit={handleRestoreSubmit}>
                <div className="modal-body p-4">
                  <div className="alert alert-info-subtle border border-info-subtle mb-3 p-3">
                    <div className="fw-bold text-dark fs-6">{restoreModalItem.itemName}</div>
                    <div className="text-muted small">
                      Currently Under Servicing:{' '}
                      <strong className="text-warning-emphasis">
                        {restoreModalItem.underMaintenanceQuantity} Units
                      </strong>
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small text-dark">
                      Quantity Repaired and Ready for Hire *
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={restoreModalItem.underMaintenanceQuantity}
                      className="form-control form-control-lg fw-bold text-center"
                      value={restoreQuantity}
                      onChange={(e) => setRestoreQuantity(e.target.value)}
                      required
                    />
                    <div className="form-text">
                      These units will immediately return to Ready in Yard stock.
                    </div>
                  </div>
                </div>

                <div className="modal-footer border-top py-3 px-4">
                  <button
                    type="button"
                    className="btn btn-outline-secondary py-2 px-3 fw-medium"
                    onClick={() => setRestoreModalItem(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-info text-white py-2 px-4 fw-bold">
                    Confirm Return to Yard
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
