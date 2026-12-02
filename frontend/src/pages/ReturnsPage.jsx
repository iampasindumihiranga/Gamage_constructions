import React, { useState, useMemo } from 'react';
import {
  RotateCcw,
  Search,
  CheckCircle2,
  AlertCircle,
  Wrench,
  Clock,
  User,
  Phone,
  Calendar,
  Plus,
  Minus,
  Check,
  Package
} from 'lucide-react';
import { useRentals } from '../context/RentalContext';
import LoadingButton from '../components/LoadingButton';
import { useAsyncAction } from '../hooks/useAsyncAction';

export default function ReturnsPage() {
  const { rentals, returnBorrowedItems } = useRentals();

  const [searchTerm, setSearchTerm] = useState('');
  
  // Track quantity to return for each item: { [uniqueKey]: number }
  const [returnQtys, setReturnQtys] = useState({});

  // Track which bills are expanded: { [billCode]: boolean }
  const [expandedBillCodes, setExpandedBillCodes] = useState({});

  // Confirmation Modal state
  const [confirmModalItem, setConfirmModalItem] = useState(null);

  // Success / Alert message
  const [notification, setNotification] = useState(null);
  const [isConfirmingReturn, runConfirmReturn] = useAsyncAction();

  const showNotification = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => {
      setNotification(null);
    }, 7000);
  };

  // Group active rentals by Bill Number
  const activeBills = useMemo(() => {
    return (rentals || [])
      .filter((rental) => rental.rentalStatus !== 'CLOSED' && rental.rentalStatus !== 'COMPLETED' && rental.rentalStatus !== 'CANCELLED')
      .map((rental) => {
        const borrowDateStr = rental.rentalDate ? rental.rentalDate.split(' ')[0] : '';
        const todayStr = new Date().toISOString().split('T')[0];
        let daysCount = 1;
        if (borrowDateStr) {
          const d1 = new Date(borrowDateStr);
          const d2 = new Date(todayStr);
          const diffTime = Math.max(0, d2.getTime() - d1.getTime());
          daysCount = Math.max(1, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
        }

        const itemsWithDetails = (rental.items || []).map((item) => {
          const remaining = item.quantity - (item.returnedQuantity || 0);
          return {
            ...item,
            rentalCode: rental.rentalCode,
            customerName: rental.customerName,
            customerPhone: rental.customerPhone,
            borrowDateStr,
            daysCount,
            remainingQuantity: Math.max(0, remaining),
            uniqueKey: `${rental.rentalCode}_${item.itemCode}_${item.subCategory || 'std'}`
          };
        });

        const pendingItems = itemsWithDetails.filter((it) => it.remainingQuantity > 0);
        const totalItemsBorrowed = itemsWithDetails.reduce((sum, it) => sum + (it.quantity || 0), 0);
        const totalItemsRemaining = itemsWithDetails.reduce((sum, it) => sum + it.remainingQuantity, 0);
        const totalItemsReturned = itemsWithDetails.reduce((sum, it) => sum + (it.returnedQuantity || 0), 0);

        return {
          ...rental,
          borrowDateStr,
          daysCount,
          itemsWithDetails,
          pendingItems,
          totalItemsBorrowed,
          totalItemsRemaining,
          totalItemsReturned
        };
      })
      .filter((bill) => bill.pendingItems.length > 0);
  }, [rentals]);

  // Total active units out on hire
  const totalUnitsOut = useMemo(() => {
    return activeBills.reduce((acc, b) => acc + b.totalItemsRemaining, 0);
  }, [activeBills]);

  // Filter bills based on search input (Bill code, customer name, phone, item name, item code)
  const filteredBills = useMemo(() => {
    if (!searchTerm.trim()) return activeBills;
    const term = searchTerm.toLowerCase();
    return activeBills.filter((bill) => {
      const matchesBill =
        String(bill.rentalCode).toLowerCase().includes(term) ||
        bill.customerName?.toLowerCase().includes(term) ||
        (bill.customerPhone && bill.customerPhone.toLowerCase().includes(term));

      const matchesAnyItem = bill.itemsWithDetails.some(
        (it) =>
          it.itemName?.toLowerCase().includes(term) ||
          it.itemCode?.toLowerCase().includes(term) ||
          (it.subCategory && it.subCategory.toLowerCase().includes(term))
      );

      return matchesBill || matchesAnyItem;
    });
  }, [activeBills, searchTerm]);

  // Toggle expand / collapse for a bill
  const toggleBillExpand = (billCode) => {
    setExpandedBillCodes((prev) => ({
      ...prev,
      [billCode]: !prev[billCode]
    }));
  };

  // Expand or collapse all
  const handleToggleAll = (expand) => {
    const newState = {};
    activeBills.forEach((b) => {
      newState[b.rentalCode] = expand;
    });
    setExpandedBillCodes(newState);
  };

  // Stepper handlers
  const getQty = (uniqueKey, max) => {
    const current = returnQtys[uniqueKey];
    if (current === undefined) return 1;
    return Math.min(Math.max(1, current), max);
  };

  const handleStepQty = (uniqueKey, delta, max) => {
    const current = getQty(uniqueKey, max);
    const updated = Math.min(Math.max(1, current + delta), max);
    setReturnQtys((prev) => ({ ...prev, [uniqueKey]: updated }));
  };

  const handleSetQty = (uniqueKey, value, max) => {
    const parsed = parseInt(value, 10);
    const updated = isNaN(parsed) ? 1 : Math.min(Math.max(1, parsed), max);
    setReturnQtys((prev) => ({ ...prev, [uniqueKey]: updated }));
  };

  // Open confirmation modal
  const handleOpenConfirm = (item) => {
    const qty = getQty(item.uniqueKey, item.remainingQuantity);
    setConfirmModalItem({
      ...item,
      returnQty: qty,
      rentalDate: item.borrowDateStr
    });
  };

  // Confirm return action
  const handleConfirmReturn = async () => {
    if (isConfirmingReturn || !confirmModalItem) return;
    await runConfirmReturn(async () => {
      try {
        const res = await returnBorrowedItems(
          confirmModalItem.rentalCode,
          confirmModalItem.itemCode,
          confirmModalItem.returnQty,
          confirmModalItem.subCategory
        );

        const isBillClosed = res?.updatedRental?.rentalStatus === 'CLOSED';

        if (isBillClosed) {
          showNotification(
            `✅ Returned ${confirmModalItem.returnQty} unit(s) of "${confirmModalItem.itemName}" for ${confirmModalItem.customerName}! (Kept for ${confirmModalItem.daysCount} days). All items returned — Bill #${confirmModalItem.rentalCode} is now automatically CLOSED!`,
            'success'
          );
        } else {
          const left = confirmModalItem.remainingQuantity - confirmModalItem.returnQty;
          showNotification(
            `✅ Returned ${confirmModalItem.returnQty} unit(s) of "${confirmModalItem.itemName}" for ${confirmModalItem.customerName}! (Kept for ${confirmModalItem.daysCount} days). ${left} unit(s) still out with customer. Added back to yard stock.`,
            'success'
          );
        }

        setReturnQtys((prev) => ({ ...prev, [confirmModalItem.uniqueKey]: 1 }));
        setConfirmModalItem(null);
      } catch (err) {
        showNotification(`❌ Error: ${err.message}`, 'danger');
      }
    });
  };

  return (
    <div className="container-fluid p-2 p-sm-4" style={{ backgroundColor: '#f8fafc', minHeight: '100vh' }}>
      {/* Top Banner / Heading */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 mb-sm-4 gap-3 bg-white p-3 p-sm-4 rounded-3 shadow-sm border">
        <div>
          <div className="d-flex align-items-center gap-2">
            <RotateCcw className="text-teal" size={26} />
            <h2 className="mb-0 fw-bold text-dark">Returns & Borrowed Tools</h2>
          </div>
        </div>

        <div className="d-flex align-items-center gap-2 w-100 w-sm-auto justify-content-between justify-content-sm-end">
          <div className="bg-light px-3 py-2 rounded-3 border d-flex align-items-center gap-2 w-100 justify-content-center">
            <Package size={18} className="text-teal flex-shrink-0" />
            <span className="fw-bold text-dark small">
              {activeBills.length} Active Bills ({totalUnitsOut} units out)
            </span>
          </div>
        </div>
      </div>

      {/* Global Notification Banner */}
      {notification && (
        <div
          className={`alert alert-${notification.type} alert-dismissible fade show shadow-sm border-0 d-flex align-items-center gap-2 mb-3 mb-sm-4 p-3`}
          role="alert"
        >
          {notification.type === 'success' ? (
            <CheckCircle2 size={22} className="text-success flex-shrink-0" />
          ) : (
            <AlertCircle size={22} className="text-danger flex-shrink-0" />
          )}
          <div className="fw-semibold small">{notification.msg}</div>
          <button
            type="button"
            className="btn-close ms-auto"
            onClick={() => setNotification(null)}
            aria-label="Close"
          ></button>
        </div>
      )}

      {/* Search Bar & Expand/Collapse Controls */}
      <div className="card shadow-sm border-0 mb-3 mb-sm-4 bg-white rounded-3">
        <div className="card-body p-3">
          <div className="row g-2 align-items-center">
            <div className="col-12 col-sm">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0 text-muted ps-3">
                  <Search size={18} />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0 ps-2"
                  placeholder="Search Bill #, Customer, Phone, or Tool..."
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

            {activeBills.length > 0 && (
              <div className="col-12 col-sm-auto d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary flex-fill"
                  onClick={() => handleToggleAll(true)}
                >
                  Expand All
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary flex-fill"
                  onClick={() => handleToggleAll(false)}
                >
                  Collapse All
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* List of Active Bills (Grouped by Bill Number) */}
      {filteredBills.length === 0 ? (
        <div className="card shadow-sm border-0 p-4 p-sm-5 text-center bg-white rounded-3">
          <CheckCircle2 size={54} className="text-success mb-3 opacity-75 mx-auto" />
          <h4 className="fw-bold text-dark">No Active Borrowed Bills Found</h4>
          <p className="text-muted mb-0 small">
            {searchTerm
              ? 'No active borrowing bills matched your search query.'
              : 'All borrowed tools have been returned and all bills are currently closed!'}
          </p>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {filteredBills.map((bill) => {
            const isAutoExpanded = searchTerm.trim().length > 0;
            const isExpanded = expandedBillCodes[bill.rentalCode] !== undefined
              ? expandedBillCodes[bill.rentalCode]
              : isAutoExpanded;

            return (
              <div
                key={bill.rentalCode}
                className="card shadow-sm border-0 bg-white rounded-3 overflow-hidden"
                style={{ transition: 'all 0.2s ease-in-out' }}
              >
                {/* Bill Header Row - Fully Responsive on Any Device */}
                <div
                  className="card-header bg-white p-3 p-md-4 border-bottom user-select-none"
                  style={{ cursor: 'pointer' }}
                  onClick={() => toggleBillExpand(bill.rentalCode)}
                >
                  <div className="d-flex flex-column flex-md-row justify-content-between align-items-stretch align-items-md-center gap-2 gap-md-3">
                    {/* Left: Bill Number & Customer Info */}
                    <div className="d-flex align-items-center gap-2 gap-sm-3 flex-wrap">
                      <button
                        type="button"
                        className="badge bg-dark font-monospace text-white px-3 py-2 fs-6 border-0 shadow-sm d-flex align-items-center gap-1 flex-shrink-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleBillExpand(bill.rentalCode);
                        }}
                        title="Click to view borrowed tools for this bill"
                      >
                        <span>Bill #{bill.rentalCode}</span>
                      </button>

                      <div className="min-w-0">
                        <div className="fw-bold text-dark fs-6 d-flex align-items-center gap-2 flex-wrap">
                          <User size={16} className="text-secondary flex-shrink-0" />
                          <span className="text-truncate">{bill.customerName}</span>
                          {bill.customerCode && (
                            <span className="badge bg-light text-secondary border font-monospace">
                              {bill.customerCode}
                            </span>
                          )}
                        </div>
                        {bill.customerPhone && (
                          <div className="text-muted small d-flex align-items-center gap-1 mt-1">
                            <Phone size={13} className="text-teal flex-shrink-0" />
                            <a
                              href={`tel:${bill.customerPhone}`}
                              className="text-decoration-none text-muted fw-semibold"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {bill.customerPhone}
                            </a>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Middle & Right: Borrowed Date, Days Elapsed, Active Status & Tools Summary */}
                    <div className="d-flex align-items-center justify-content-between justify-content-md-end gap-2 gap-sm-3 flex-wrap pt-2 pt-md-0 border-top border-md-0">
                      <div className="text-muted small d-flex align-items-center gap-1">
                        <Calendar size={14} className="flex-shrink-0" />
                        <span className="d-none d-sm-inline">Borrowed:</span> <strong>{bill.borrowDateStr}</strong>
                      </div>

                      <div
                        className="px-2 px-sm-3 py-1 rounded-3 border d-flex align-items-center gap-1 fw-bold text-dark small"
                        style={{
                          backgroundColor: bill.daysCount > 7 ? '#fff5f5' : '#fffbeb',
                          borderColor: bill.daysCount > 7 ? '#feb2b2' : '#fef08a'
                        }}
                      >
                        <Clock size={14} className={bill.daysCount > 7 ? 'text-danger' : 'text-warning'} />
                        <span>{bill.daysCount} {bill.daysCount === 1 ? 'Day' : 'Days'}</span>
                      </div>

                      <span className="badge bg-teal-subtle text-teal border border-teal-subtle px-2 py-1 fw-semibold small">
                        {bill.pendingItems.length} tool(s) out • {bill.totalItemsRemaining} unit(s)
                      </span>

                      <span className="text-muted small fw-bold">
                        {isExpanded ? '▲' : '▼'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Expanded Section: Borrowed Items for This Bill */}
                {isExpanded && (
                  <div className="card-body p-0 bg-light-subtle">
                    <div className="p-3 bg-light border-bottom d-flex align-items-center justify-content-between flex-wrap gap-2">
                      <div className="small fw-bold text-secondary text-uppercase d-flex align-items-center gap-2">
                        <Package size={16} className="text-teal" />
                        <span>Borrowed Tools under Bill #{bill.rentalCode}</span>
                      </div>
                      <div className="small text-muted">
                      </div>
                    </div>

                    {/* ------------------------------------------------------------------
                        1. Desktop & Tablet View: Full Table (md and up)
                        ------------------------------------------------------------------ */}
                    <div className="d-none d-md-block table-responsive">
                      <table className="table table-hover align-middle mb-0 bg-white">
                        <thead className="table-light">
                          <tr className="text-secondary small text-uppercase">
                            <th className="ps-4" style={{ width: '35%' }}>Equipment & Size</th>
                            <th style={{ width: '15%' }} className="text-center">Borrowed Qty</th>
                            <th style={{ width: '15%' }} className="text-center">Already Returned</th>
                            <th style={{ width: '15%' }} className="text-center">Still with Customer</th>
                            <th style={{ width: '20%' }} className="text-center pe-4">Return Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bill.itemsWithDetails.map((item) => {
                            const isFullyReturned = item.remainingQuantity <= 0;
                            const returnQty = getQty(item.uniqueKey, item.remainingQuantity);

                            return (
                              <tr key={item.uniqueKey} style={{ borderBottom: '1px solid #edf2f7' }}>
                                <td className="ps-4 py-3">
                                  <div className="fw-bold text-dark d-flex align-items-center gap-2">
                                    <Wrench size={16} className="text-warning flex-shrink-0" />
                                    <span>{item.itemName}</span>
                                  </div>
                                  <div className="d-flex align-items-center gap-2 mt-1">
                                    {item.subCategory && (
                                      <span className="badge bg-teal-subtle text-teal border border-teal-subtle">
                                        Size: {item.subCategory}
                                      </span>
                                    )}
                                    <span className="badge bg-light text-secondary border font-monospace">
                                      {item.itemCode}
                                    </span>
                                  </div>
                                </td>

                                <td className="text-center py-3 fw-bold text-dark">
                                  {item.quantity}
                                </td>

                                <td className="text-center py-3">
                                  {item.returnedQuantity > 0 ? (
                                    <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1">
                                      {item.returnedQuantity} returned
                                    </span>
                                  ) : (
                                    <span className="text-muted small">0</span>
                                  )}
                                </td>

                                <td className="text-center py-3">
                                  {isFullyReturned ? (
                                    <span className="badge bg-success text-white px-2 py-1">
                                      ✓ Fully Returned
                                    </span>
                                  ) : (
                                    <span className="badge bg-danger-subtle text-danger border border-danger-subtle px-3 py-1 fw-bold">
                                      {item.remainingQuantity} remaining
                                    </span>
                                  )}
                                </td>

                                <td className="text-center pe-4 py-3">
                                  {isFullyReturned ? (
                                    <span className="text-muted small fst-italic">Completed</span>
                                  ) : (
                                    <div className="d-flex align-items-center justify-content-center gap-2 flex-wrap">
                                      {item.remainingQuantity > 1 ? (
                                        <div className="input-group input-group-sm" style={{ width: '115px' }}>
                                          <button
                                            type="button"
                                            className="btn btn-outline-secondary px-2"
                                            onClick={() => handleStepQty(item.uniqueKey, -1, item.remainingQuantity)}
                                            disabled={returnQty <= 1}
                                            title="Decrease quantity"
                                          >
                                            <Minus size={13} />
                                          </button>
                                          <input
                                            type="number"
                                            min="1"
                                            max={item.remainingQuantity}
                                            className="form-control text-center fw-bold bg-white px-1 no-spinners"
                                            value={returnQty}
                                            onChange={(e) => handleSetQty(item.uniqueKey, e.target.value, item.remainingQuantity)}
                                          />
                                          <button
                                            type="button"
                                            className="btn btn-outline-secondary px-2"
                                            onClick={() => handleStepQty(item.uniqueKey, 1, item.remainingQuantity)}
                                            disabled={returnQty >= item.remainingQuantity}
                                            title="Increase quantity"
                                          >
                                            <Plus size={13} />
                                          </button>
                                        </div>
                                      ) : (
                                        <span className="badge bg-light text-dark border px-2 py-1">
                                          Qty: 1
                                        </span>
                                      )}

                                      <button
                                        type="button"
                                        className="btn btn-success btn-sm fw-bold px-3 py-1 d-flex align-items-center gap-1 shadow-sm"
                                        onClick={() => handleOpenConfirm(item)}
                                      >
                                        <Check size={15} />
                                        <span>Return ({returnQty})</span>
                                      </button>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* ------------------------------------------------------------------
                        2. Mobile Phone View: Touch-Optimized Cards (under md / < 768px)
                        ------------------------------------------------------------------ */}
                    <div className="d-md-none p-3 d-flex flex-column gap-3">
                      {bill.itemsWithDetails.map((item) => {
                        const isFullyReturned = item.remainingQuantity <= 0;
                        const returnQty = getQty(item.uniqueKey, item.remainingQuantity);

                        return (
                          <div key={item.uniqueKey} className="border rounded-3 p-3 bg-white shadow-sm">
                            <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                              <div>
                                <div className="fw-bold text-dark fs-6 d-flex align-items-center gap-2">
                                  <Wrench size={16} className="text-warning flex-shrink-0" />
                                  <span>{item.itemName}</span>
                                </div>
                                <div className="d-flex align-items-center gap-2 mt-1 flex-wrap">
                                  {item.subCategory && (
                                    <span className="badge bg-teal-subtle text-teal border border-teal-subtle">
                                      Size: {item.subCategory}
                                    </span>
                                  )}
                                  <span className="badge bg-light text-secondary border font-monospace">
                                    {item.itemCode}
                                  </span>
                                </div>
                              </div>
                              {isFullyReturned ? (
                                <span className="badge bg-success text-white flex-shrink-0">
                                  ✓ Returned
                                </span>
                              ) : (
                                <span className="badge bg-danger-subtle text-danger border border-danger-subtle fw-bold flex-shrink-0">
                                  {item.remainingQuantity} out
                                </span>
                              )}
                            </div>

                            {/* Quantities summary row */}
                            <div className="row g-1 text-center bg-light rounded-2 p-2 mb-3 small">
                              <div className="col-4 border-end">
                                <span className="text-muted d-block" style={{ fontSize: '11px' }}>Borrowed</span>
                                <strong>{item.quantity}</strong>
                              </div>
                              <div className="col-4 border-end">
                                <span className="text-muted d-block" style={{ fontSize: '11px' }}>Returned</span>
                                <strong className="text-success">{item.returnedQuantity || 0}</strong>
                              </div>
                              <div className="col-4">
                                <span className="text-muted d-block" style={{ fontSize: '11px' }}>Remaining</span>
                                <strong className="text-danger">{item.remainingQuantity}</strong>
                              </div>
                            </div>

                            {/* Stepper + Return button */}
                            {!isFullyReturned ? (
                              <div className="d-flex align-items-center gap-2">
                                {item.remainingQuantity > 1 ? (
                                  <div className="input-group" style={{ width: '130px' }}>
                                    <button
                                      type="button"
                                      className="btn btn-outline-secondary px-2"
                                      onClick={() => handleStepQty(item.uniqueKey, -1, item.remainingQuantity)}
                                      disabled={returnQty <= 1}
                                      style={{ minHeight: '44px' }}
                                    >
                                      <Minus size={14} />
                                    </button>
                                    <input
                                      type="number"
                                      min="1"
                                      max={item.remainingQuantity}
                                      className="form-control text-center fw-bold bg-white no-spinners"
                                      value={returnQty}
                                      onChange={(e) => handleSetQty(item.uniqueKey, e.target.value, item.remainingQuantity)}
                                      style={{ minHeight: '44px' }}
                                    />
                                    <button
                                      type="button"
                                      className="btn btn-outline-secondary px-2"
                                      onClick={() => handleStepQty(item.uniqueKey, 1, item.remainingQuantity)}
                                      disabled={returnQty >= item.remainingQuantity}
                                      style={{ minHeight: '44px' }}
                                    >
                                      <Plus size={14} />
                                    </button>
                                  </div>
                                ) : (
                                  <span className="badge bg-light text-dark border px-3 py-2 fs-6">
                                    Qty: 1
                                  </span>
                                )}

                                <button
                                  type="button"
                                  className="btn btn-success fw-bold flex-grow-1 d-flex align-items-center justify-content-center gap-2 shadow-sm"
                                  onClick={() => handleOpenConfirm(item)}
                                  style={{ minHeight: '44px' }}
                                >
                                  <Check size={18} />
                                  <span>Return ({returnQty})</span>
                                </button>
                              </div>
                            ) : (
                              <div className="text-muted small text-center fst-italic">
                                All borrowed units have been returned
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* CONFIRMATION POPUP MODAL */}
      {confirmModalItem && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content bg-white border-0 shadow-lg rounded-3 overflow-hidden">
              <div className="modal-header bg-success text-white">
                <h5 className="modal-title fw-bold d-flex align-items-center gap-2 mb-0 fs-6">
                  <CheckCircle2 size={20} />
                  Confirm Return of Tool
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setConfirmModalItem(null)}
                  disabled={isConfirmingReturn}
                ></button>
              </div>

              <div className="modal-body p-3 p-sm-4">
                <div className="alert alert-light border mb-3">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <div>
                      <span className="text-muted small">Bill Number:</span>
                      <div className="fw-bold font-monospace text-dark fs-6">
                        #{confirmModalItem.rentalCode}
                      </div>
                    </div>
                    <div className="text-end">
                      <span className="text-muted small">Borrowed Date:</span>
                      <div className="fw-semibold text-dark">{confirmModalItem.rentalDate}</div>
                    </div>
                  </div>
                  <hr className="my-2" />
                  <div className="mb-2">
                    <span className="text-muted small">Customer:</span>
                    <h6 className="fw-bold text-dark mb-0">{confirmModalItem.customerName}</h6>
                    {confirmModalItem.customerPhone && (
                      <div className="text-muted small">
                        <a href={`tel:${confirmModalItem.customerPhone}`} className="text-decoration-none text-muted">
                          {confirmModalItem.customerPhone}
                        </a>
                      </div>
                    )}
                  </div>
                  <hr className="my-2" />
                  <div className="mb-2">
                    <span className="text-muted small">Tool / Equipment:</span>
                    <h6 className="fw-bold text-dark mb-0">{confirmModalItem.itemName}</h6>
                    <div className="d-flex align-items-center gap-2 mt-1">
                      {confirmModalItem.subCategory && (
                        <span className="badge bg-teal-subtle text-teal border border-teal-subtle">
                          Size: {confirmModalItem.subCategory}
                        </span>
                      )}
                      <span className="badge bg-secondary-subtle text-secondary font-monospace">
                        {confirmModalItem.itemCode}
                      </span>
                    </div>
                  </div>
                  <hr className="my-2" />
                  <div className="row text-center g-2">
                    <div className="col-6 border-end">
                      <span className="text-muted small">Days Kept</span>
                      <div className="fw-bold text-warning fs-6">
                        ⏱️ {confirmModalItem.daysCount} Days
                      </div>
                    </div>
                    <div className="col-6">
                      <span className="text-muted small">Returning Now</span>
                      <div className="fw-bold text-success fs-6">
                        ✅ {confirmModalItem.returnQty} Unit(s)
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-center text-muted mb-0 small">
                  Mark <b>{confirmModalItem.returnQty} unit(s)</b> as returned?
                </p>
              </div>

              <div className="modal-footer bg-light p-3 d-flex flex-column-reverse flex-sm-row gap-2">
                <button
                    type="button"
                    className="btn btn-secondary w-100 w-sm-auto px-4 d-flex align-items-center justify-content-center text-center"
                    onClick={() => setConfirmModalItem(null)}
                    disabled={isConfirmingReturn}
                    style={{ minHeight: '42px' }}
                >
                  Cancel
                </button>
                <LoadingButton
                  type="button"
                  loading={isConfirmingReturn}
                  loadingText="Processing Return..."
                  className="btn btn-success fw-bold w-100 w-sm-auto px-4"
                  onClick={handleConfirmReturn}
                  style={{ minHeight: '42px' }}
                  icon={<Check size={16} />}
                >
                  Yes, Mark as Returned
                </LoadingButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
