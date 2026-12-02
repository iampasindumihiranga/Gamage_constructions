import React, { useState, useEffect } from 'react';
import {
  CalendarDays,
  Plus,
  Trash2,
  Search,
  UserCheck,
  Package,
  CheckCircle2,
  ShoppingCart,
  Phone
} from 'lucide-react';
import { useCustomers } from '../context/CustomerContext';
import { useGoods } from '../context/GoodsContext';
import { useRentals } from '../context/RentalContext';
import LoadingButton from '../components/LoadingButton';
import { useAsyncAction } from '../hooks/useAsyncAction';

export default function RentalsPage() {
  const { customers, searchCustomers } = useCustomers();
  const { goods } = useGoods();
  const {
    cart,
    selectedCustomerForRental,
    setSelectedCustomerForRental,
    addToCart,
    removeFromCart,
    clearCart,
    createRentalAgreement
  } = useRentals();

  // Customer selection state
  const [customerQuery, setCustomerQuery] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);

  // Goods selection to add to cart
  const [selectedGoodCode, setSelectedGoodCode] = useState('');
  const [selectedSubCategory, setSelectedSubCategory] = useState('');
  const [itemQuantity, setItemQuantity] = useState(1);

  const [notification, setNotification] = useState({ text: '', type: 'success' });
  const [isIssuingBill, runIssueBill] = useAsyncAction();

  const showToast = (text, type = 'success') => {
    setNotification({ text, type });
    setTimeout(() => setNotification({ text: '', type: 'success' }), 5000);
  };

  // Set default selected good
  useEffect(() => {
    if (!selectedGoodCode && goods.length > 0) {
      const firstAvailable = goods.find((g) => g.availableQuantity > 0) || goods[0];
      setSelectedGoodCode(firstAvailable.itemCode);
    }
  }, [goods, selectedGoodCode]);

  const activeGood = goods.find((g) => g.itemCode === selectedGoodCode) || goods[0];
  const subCategoriesList = activeGood?.subCategories || [];

  // Update default sub-category when active good changes
  useEffect(() => {
    if (subCategoriesList.length > 0) {
      const firstAvailSub = subCategoriesList.find((s) => s.availableQuantity > 0) || subCategoriesList[0];
      setSelectedSubCategory(firstAvailSub.name);
    } else {
      setSelectedSubCategory('');
    }
    setItemQuantity(1);
  }, [selectedGoodCode, activeGood]);

  // Determine available quantity for current selection
  const currentSub = subCategoriesList.find((s) => s.name === selectedSubCategory);
  const maxAvailable = currentSub ? currentSub.availableQuantity : (activeGood?.availableQuantity || 0);

  // Filter customers for typeahead search or recent list
  const searchedCustomers = customerQuery
    ? searchCustomers(customerQuery).slice(0, 10)
    : customers.slice(0, 10);

  // Add selected item to cart
  const handleAddItemToCart = (e) => {
    e.preventDefault();
    if (!activeGood) return;

    if (maxAvailable <= 0) {
      alert(`Cannot add ${activeGood.itemName}: No units available in shop yard!`);
      return;
    }

    const qty = Math.max(1, parseInt(itemQuantity, 10) || 1);

    if (qty > maxAvailable) {
      alert(`Requested quantity (${qty}) exceeds available stock in yard (${maxAvailable})!`);
      return;
    }

    addToCart(activeGood, qty, selectedSubCategory);
    showToast(`Added ${qty}x ${activeGood.itemName} ${selectedSubCategory ? `(${selectedSubCategory})` : ''} to bill cart!`);
    setItemQuantity(1);
  };

  // Submit and issue rental agreement / bill
  const handleIssueAgreement = async () => {
    if (isIssuingBill) return;
    if (cart.length === 0) {
      showToast('Please add at least one equipment item to the bill cart.', 'warning');
      return;
    }
    if (!selectedCustomerForRental) {
      showToast('⚠️ Please assign a customer in Step 1 before issuing the bill.', 'warning');
      setShowCustomerDropdown(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    await runIssueBill(async () => {
      try {
        const agreement = await createRentalAgreement({
          customer: selectedCustomerForRental
        });

        const customerDisplayName = selectedCustomerForRental.businessName || `${selectedCustomerForRental.firstName || ''} ${selectedCustomerForRental.lastName || ''}`.trim() || 'Customer';
        showToast(`✅ Bill #${agreement.rentalCode} successfully issued for ${customerDisplayName}!`);
      } catch (err) {
        alert(err.message);
      }
    });
  };

  return (
    <div className="container-fluid p-2 p-sm-4" style={{ backgroundColor: '#f8fafc', minHeight: '100vh' }}>
      {/* Top Banner / Heading */}
      <div className="bg-white p-3 p-sm-4 rounded-3 shadow-sm border mb-3 mb-sm-4">
        <div className="d-flex align-items-center gap-2 mb-1">
          <CalendarDays className="text-teal" size={26} />
          <h2 className="fw-bold text-dark mb-0">Borrow Equipment & Issue Bill</h2>
        </div>
      </div>

      {/* Global Notification Toast */}
      {notification.text && (
        <div
          className={`alert alert-${notification.type} alert-dismissible fade show shadow-sm border-0 d-flex align-items-center gap-2 mb-3 mb-sm-4 p-3`}
          role="alert"
        >
          <CheckCircle2 size={22} className="text-success flex-shrink-0" />
          <div className="fw-semibold small">{notification.text}</div>
          <button
            type="button"
            className="btn-close ms-auto"
            onClick={() => setNotification({ text: '', type: 'success' })}
            aria-label="Close"
          ></button>
        </div>
      )}

      {/* ----------------------------------------------------------------------
          1. Issue Bill Form: Customer, Equipment & Cart
          ---------------------------------------------------------------------- */}
      <div className="row g-3 g-sm-4 mb-4 mb-sm-5">
        {/* Left Column: Step 1 (Customer) and Step 2 (Equipment with Sub-categories) */}
        <div className="col-12 col-xl-7">
          {/* Step 1: Assign Customer */}
          <div className="card shadow-sm border-0 mb-3 p-3 bg-white rounded-3">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <h5 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                <UserCheck size={18} className="text-teal" />
                <span>Step 1: Assign Customer</span>
              </h5>
              {selectedCustomerForRental && (
                <button
                  type="button"
                  className="btn btn-sm btn-link text-danger p-0 border-0 fw-semibold"
                  onClick={() => setSelectedCustomerForRental(null)}
                  disabled={isIssuingBill}
                >
                  Change Customer
                </button>
              )}
            </div>

            {!selectedCustomerForRental ? (
              <div>
                <div className="position-relative">
                  <div className="input-group">
                    <span className="input-group-text bg-light border-end-0">
                      <Search size={16} className="text-muted" />
                    </span>
                    <input
                      type="text"
                      className="form-control border-start-0"
                      placeholder="Type customer name, phone, or NIC..."
                      value={customerQuery}
                      onChange={(e) => {
                        setCustomerQuery(e.target.value);
                        setShowCustomerDropdown(true);
                      }}
                      onFocus={() => setShowCustomerDropdown(true)}
                    />
                  </div>

                  {showCustomerDropdown && searchedCustomers.length > 0 && (
                    <div
                      className="position-absolute w-100 bg-white border rounded-3 shadow-lg p-1 mt-1"
                      style={{ zIndex: 1050, maxHeight: '220px', overflowY: 'auto' }}
                    >
                      {searchedCustomers.map((c) => (
                        <button
                          key={c.customerCode}
                          type="button"
                          className="dropdown-item p-2 rounded d-flex align-items-center justify-content-between"
                          onClick={() => {
                            setSelectedCustomerForRental(c);
                            setShowCustomerDropdown(false);
                            setCustomerQuery('');
                          }}
                        >
                          <div>
                            <div className="fw-bold text-dark">
                              {c.businessName || `${c.firstName} ${c.lastName || ''}`}
                            </div>
                            <div className="small text-muted">
                              {c.phonePrimary} • {c.nicOrBrn || 'No NIC'}
                            </div>
                          </div>
                          <span className="badge bg-light text-dark border font-monospace">
                            {c.customerCode}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Direct dropdown picker fallback */}
                <div className="mt-2">
                  <select
                    className="form-select form-select-sm"
                    value=""
                    onChange={(e) => {
                      const found = customers.find((c) => c.customerCode === e.target.value);
                      if (found) {
                        setSelectedCustomerForRental(found);
                        setShowCustomerDropdown(false);
                        setCustomerQuery('');
                      }
                    }}
                  >
                    <option value="">— Or select directly from customer list ({customers.length}) —</option>
                    {customers.map((c) => (
                      <option key={c.customerCode} value={c.customerCode}>
                        {c.businessName || `${c.firstName || ''} ${c.lastName || ''}`.trim() || c.firstName} ({c.customerCode} - {c.phonePrimary})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-3 bg-light border">
                <div className="d-flex align-items-start justify-content-between flex-wrap gap-2">
                  <div>
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <span className="badge bg-dark font-monospace text-white">
                        {selectedCustomerForRental.customerCode}
                      </span>
                      <h6 className="fw-bold text-dark mb-0">
                        {selectedCustomerForRental.businessName ||
                          `${selectedCustomerForRental.firstName} ${selectedCustomerForRental.lastName || ''}`}
                      </h6>
                    </div>
                    <div className="small text-muted mt-2 d-flex flex-wrap gap-x-3 gap-y-1">
                      <span>
                        Phone:{' '}
                        <a href={`tel:${selectedCustomerForRental.phonePrimary}`} className="fw-bold text-dark text-decoration-none">
                          {selectedCustomerForRental.phonePrimary}
                        </a>
                      </span>
                      {selectedCustomerForRental.nicOrBrn && (
                        <span> | NIC: <strong>{selectedCustomerForRental.nicOrBrn}</strong></span>
                      )}
                      {(selectedCustomerForRental.addressLine1 || selectedCustomerForRental.city) && (
                        <span> | Address: <strong>{selectedCustomerForRental.addressLine1 || selectedCustomerForRental.city}</strong></span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Step 2: Choose Equipment & Sub-Category */}
          <div className="card shadow-sm border-0 p-3 bg-white rounded-3">
            <h5 className="fw-bold text-dark mb-2 d-flex align-items-center gap-2">
              <Package size={18} className="text-teal" />
              <span>Step 2: Choose Machinery / Tool</span>
            </h5>

            <form onSubmit={handleAddItemToCart}>
              <div className="row g-3 mb-3">
                {/* 1. Tool Selection */}
                <div className="col-12">
                  <label className="form-label small fw-semibold text-secondary mb-1">
                    Choose Machinery / Tool
                  </label>
                  <select
                    className="form-select"
                    value={selectedGoodCode}
                    onChange={(e) => {
                      setSelectedGoodCode(e.target.value);
                    }}
                    disabled={goods.length === 0}
                  >
                    {goods.length === 0 ? (
                      <option value="">No equipment in inventory</option>
                    ) : (
                      goods.map((item) => (
                        <option
                          key={item.itemCode}
                          value={item.itemCode}
                          disabled={item.availableQuantity <= 0}
                        >
                          {item.itemName}{item.availableQuantity <= 0 ? ' [OUT OF STOCK]' : ''}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                {/* 2. Sub-Category / Size Selection */}
                {subCategoriesList.length > 0 && (
                  <div className="col-12 col-sm-7">
                    <label className="form-label small fw-semibold text-secondary mb-1">
                      Select Size / Sub-Category
                    </label>
                    <select
                      className="form-select"
                      value={selectedSubCategory}
                      onChange={(e) => {
                        setSelectedSubCategory(e.target.value);
                        setItemQuantity(1);
                      }}
                    >
                      {subCategoriesList.map((sub) => (
                        <option
                          key={sub.id || sub.name}
                          value={sub.name}
                          disabled={sub.availableQuantity <= 0}
                        >
                          {sub.name}{sub.availableQuantity <= 0 ? ' [OUT OF STOCK]' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* 3. Quantity to Borrow */}
                <div className={subCategoriesList.length > 0 ? 'col-12 col-sm-5' : 'col-12'}>
                  <label className="form-label small fw-semibold text-secondary mb-1">
                    Quantity {maxAvailable > 0 ? `(Max: ${maxAvailable})` : ''}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={maxAvailable || undefined}
                    disabled={maxAvailable <= 0}
                    required
                    className="form-control no-spinners"
                    value={itemQuantity}
                    onChange={(e) => setItemQuantity(e.target.value)}
                    onBlur={() => {
                      let parsed = parseInt(itemQuantity, 10);
                      if (isNaN(parsed) || parsed < 1) parsed = 1;
                      if (maxAvailable > 0 && parsed > maxAvailable) parsed = maxAvailable;
                      setItemQuantity(parsed);
                    }}
                    placeholder="Type quantity"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={maxAvailable <= 0 || isIssuingBill}
                className="btn btn-teal w-100 d-flex align-items-center justify-content-center gap-2 fw-bold py-2 shadow-sm"
                style={{ minHeight: '44px' }}
              >
                <Plus size={18} />
                <span>Add Tool to Bill Cart</span>
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Bill Cart */}
        <div className="col-12 col-xl-5">
          <div className="card shadow-sm border-0 p-3 h-100 bg-white rounded-3 d-flex flex-column justify-content-between">
            <div>
              <div className="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2">
                <h5 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                  <ShoppingCart size={20} className="text-teal" />
                  <span>Bill Cart ({cart.length} {cart.length === 1 ? 'tool' : 'tools'})</span>
                </h5>
                {cart.length > 0 && (
                  <button
                    className="btn btn-sm btn-link text-danger p-0 fw-semibold"
                    onClick={clearCart}
                    disabled={isIssuingBill}
                  >
                    Clear Cart
                  </button>
                )}
              </div>

              {/* Cart Items List */}
              {cart.length === 0 ? (
                <div className="p-4 text-center my-4 bg-light rounded-3 border text-muted">
                  <ShoppingCart size={36} className="text-secondary opacity-50 mb-2" />
                  <div className="fw-semibold">Your bill cart is empty.</div>
                  <div className="small text-muted mt-1">
                    Select a customer and add tools from Step 2 to issue a bill.
                  </div>
                </div>
              ) : (
                <div className="d-flex flex-column gap-2 mb-3" style={{ maxHeight: '340px', overflowY: 'auto' }}>
                  {cart.map((item) => (
                    <div
                      key={item.cartKey || item.itemCode}
                      className="p-3 rounded-3 border bg-light d-flex align-items-center justify-content-between gap-2"
                    >
                      <div className="flex-grow-1 min-w-0">
                        <div className="fw-bold text-dark text-truncate">{item.itemName}</div>
                        <div className="d-flex align-items-center gap-1 mt-1 flex-wrap">
                          {item.subCategory && (
                            <span className="badge bg-teal-subtle text-teal border border-teal-subtle">
                              Size: {item.subCategory}
                            </span>
                          )}
                          <span className="badge bg-secondary-subtle text-secondary font-monospace">
                            {item.itemCode}
                          </span>
                        </div>
                        <div className="fw-bold text-dark mt-1 small">
                          Quantity: {item.quantity} unit(s)
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.cartKey || item.itemCode)}
                        disabled={isIssuingBill}
                        className="btn btn-sm btn-outline-danger flex-shrink-0"
                        title="Remove from cart"
                        style={{ minWidth: '36px', minHeight: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Confirm & Issue Bill Button */}
            <LoadingButton
              type="button"
              onClick={handleIssueAgreement}
              loading={isIssuingBill}
              loadingText="Issuing Bill..."
              disabled={cart.length === 0}
              className="btn btn-success w-100 py-3 fw-bold fs-6 shadow-sm mt-3"
              style={{ minHeight: '48px' }}
              icon={<CheckCircle2 size={20} />}
            >
              Confirm & Issue Bill
            </LoadingButton>
          </div>
        </div>
      </div>
    </div>
  );
}
