import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  User,
  UserPlus,
  Search,
  Phone,
  Building,
  CreditCard,
  MapPin,
  Calendar,
  CheckCircle2,
  FileText,
  PlusCircle,
  Eye,
  Pencil,
  ShoppingCart,
  Sparkles,
  Tag,
  Wrench,
  Clock,
  AlertTriangle,
  Trash2
} from 'lucide-react';
import LoadingButton from '../components/LoadingButton';
import { useAsyncAction } from '../hooks/useAsyncAction';
import { useCustomers } from '../context/CustomerContext';
import { useRentals } from '../context/RentalContext';
import { formatLKR } from '../utils/formatters';

export default function CustomersPage() {
  const {
    customers,
    error,
    addCustomer,
    editCustomer,
    deleteCustomer,
    generateNextCustomerCode
  } = useCustomers();
  const { setSelectedCustomerForRental, rentals } = useRentals();
  const navigate = useNavigate();

  // Tab & search states
  const [activeTab, setActiveTab] = useState('ALL'); // 'ALL' | 'ACTIVE'
  const [searchQuery, setSearchQuery] = useState('');

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [viewCustomer, setViewCustomer] = useState(null);
  const [editCustomerTarget, setEditCustomerTarget] = useState(null);
  const [successToast, setSuccessToast] = useState('');
  const [isCreatingCustomer, runCreateCustomer] = useAsyncAction();
  const [isUpdatingCustomer, runUpdateCustomer] = useAsyncAction();
  const [deletingCustomerCode, setDeletingCustomerCode] = useState(null);

  // Auto-generated ID preview for modal
  const nextAutoId = generateNextCustomerCode();

  // New customer form state
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    businessName: '',
    nicOrBrn: '',
    phonePrimary: '',
    phoneSecondary: '',
    email: '',
    addressLine1: '',
    city: '',
    notes: ''
  });

  // Edit customer form state
  const [editFormData, setEditFormData] = useState({
    firstName: '',
    lastName: '',
    businessName: '',
    nicOrBrn: '',
    phonePrimary: '',
    phoneSecondary: '',
    email: '',
    addressLine1: '',
    city: '',
    notes: ''
  });

  // Helper: retrieve active agreements for a specific customer
  const getCustomerActiveRentals = (cust) => {
    if (!cust) return [];
    const cCode = cust.customerCode || '';
    const bName = (cust.businessName || '').trim();
    const fullName = `${cust.firstName || ''} ${cust.lastName || ''}`.trim();

    return rentals.filter((r) => {
      const match =
        (cCode && r.customerCode === cCode) ||
        (bName && r.customerName === bName) ||
        (fullName && r.customerName === fullName);

      const isActiveStatus =
        r.rentalStatus === 'ACTIVE' ||
        r.rentalStatus === 'OVERDUE' ||
        r.rentalStatus === 'PARTIALLY_RETURNED' ||
        r.rentalStatus === 'RETURNED — PAYMENT PENDING';

      return match && isActiveStatus;
    });
  };

  // Annotate all customers with their active rentals
  const customersWithActiveData = customers.map((c) => ({
    ...c,
    activeRentals: getCustomerActiveRentals(c)
  }));

  const activeRentalsCount = customersWithActiveData.filter(
    (c) => c.activeRentals && c.activeRentals.length > 0
  ).length;

  // Filtered customer list according to search query and active tab
  const filteredCustomers = customersWithActiveData.filter((c) => {
    const q = searchQuery.toLowerCase().trim();
    const displayName = (c.businessName || `${c.firstName || ''} ${c.lastName || ''}`).toLowerCase();
    const matchesSearch =
      !q ||
      displayName.includes(q) ||
      (c.customerCode && c.customerCode.toLowerCase().includes(q)) ||
      (c.phonePrimary && c.phonePrimary.includes(q)) ||
      (c.phoneSecondary && c.phoneSecondary.includes(q)) ||
      (c.nicOrBrn && c.nicOrBrn.toLowerCase().includes(q)) ||
      (c.city && c.city.toLowerCase().includes(q)) ||
      (c.activeRentals && c.activeRentals.some((r) => r.rentalCode && r.rentalCode.toLowerCase().includes(q)));

    if (activeTab === 'ACTIVE') {
      return matchesSearch && c.activeRentals && c.activeRentals.length > 0;
    }
    return matchesSearch;
  });

  // Handle new customer form submission
  const handleCreateCustomerSubmit = async (e) => {
    e.preventDefault();
    if (isCreatingCustomer) return;
    if (!formData.firstName.trim() || !formData.phonePrimary.trim()) {
      alert('Please provide customer name and primary contact phone.');
      return;
    }

    await runCreateCustomer(async () => {
      try {
        const created = await addCustomer(formData);
        setShowAddModal(false);
        setSuccessToast(`Customer account created with unique ID: ${created.customerCode || 'Registered'}!`);
        setTimeout(() => setSuccessToast(''), 5000);

        // Reset form
        setFormData({
          firstName: '',
          lastName: '',
          businessName: '',
          nicOrBrn: '',
          phonePrimary: '',
          phoneSecondary: '',
          email: '',
          addressLine1: '',
          city: '',
          notes: ''
        });
      } catch (err) {
        alert('Failed to save customer: ' + (err?.message || 'Error occurred'));
      }
    });
  };

  // Open Edit Customer Modal
  const handleOpenEditModal = (cust) => {
    setEditCustomerTarget(cust);
    setEditFormData({
      firstName: cust.firstName || '',
      lastName: cust.lastName || '',
      businessName: cust.businessName || '',
      nicOrBrn: cust.nicOrBrn || '',
      phonePrimary: cust.phonePrimary || '',
      phoneSecondary: cust.phoneSecondary || '',
      email: cust.email || '',
      addressLine1: cust.addressLine1 || '',
      city: cust.city || '',
      notes: cust.notes || ''
    });
  };

  // Handle edit customer form submission
  const handleEditCustomerSubmit = async (e) => {
    e.preventDefault();
    if (isUpdatingCustomer) return;
    if (!editFormData.firstName.trim() || !editFormData.phonePrimary.trim()) {
      alert('Please provide customer name and primary contact phone.');
      return;
    }

    await runUpdateCustomer(async () => {
      try {
        await editCustomer(editCustomerTarget.customerCode, editFormData);
        setEditCustomerTarget(null);
        setSuccessToast(`Customer ${editCustomerTarget.customerCode} updated successfully.`);
        setTimeout(() => setSuccessToast(''), 5000);
      } catch (err) {
        alert('Failed to update customer: ' + (err?.message || 'Error occurred'));
      }
    });
  };

  // Assign Goods & Navigate to Rental Cart
  const handleAssignGoods = (customer) => {
    setSelectedCustomerForRental(customer);
    navigate('/rentals?assign=true');
  };

  return (
    <div className="customers-page">
      {/* ----------------------------------------------------------------------
          1. Header & Actions Bar
          ---------------------------------------------------------------------- */}
      <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between pb-3 mb-3 border-bottom gap-3">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <div
              className="p-1 rounded text-white d-flex align-items-center justify-content-center flex-shrink-0"
              style={{ backgroundColor: '#0d9488' }}
            >
              <Users size={20} />
            </div>
            <h1 className="h4 fw-bold text-dark mb-0">Customer & Agreement Directory</h1>
          </div>
          <p className="text-muted small mb-0">
            Manage client profiles, contact numbers, NICs, and active equipment loans
          </p>
        </div>

        {/* Action Buttons */}
        <div className="d-flex align-items-center gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="btn btn-teal d-flex align-items-center justify-content-center gap-2 shadow-sm"
          >
            <UserPlus size={18} />
            <span>Add New Customer</span>
          </button>
        </div>
      </div>

      {/* Success Notification Alert */}
      {successToast && (
        <div
          className="alert alert-success alert-dismissible fade show d-flex align-items-center gap-2 shadow-sm mb-3"
          role="alert"
        >
          <CheckCircle2 size={18} className="text-success flex-shrink-0" />
          <div className="small fw-semibold">{successToast}</div>
          <button
            type="button"
            className="btn-close"
            onClick={() => setSuccessToast('')}
            aria-label="Close"
          />
        </div>
      )}

      {/* ----------------------------------------------------------------------
          2. Tabs & Search Bar
          ---------------------------------------------------------------------- */}
      <div className="card-custom p-3 mb-4 bg-white border shadow-sm">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-md-auto">
            <div className="btn-group w-100 w-md-auto" role="group">
              <button
                type="button"
                className={`btn btn-sm ${activeTab === 'ALL' ? 'btn-teal fw-bold' : 'btn-outline-secondary'}`}
                onClick={() => setActiveTab('ALL')}
              >
                All Customers ({customers.length})
              </button>
              <button
                type="button"
                className={`btn btn-sm ${activeTab === 'ACTIVE' ? 'btn-teal fw-bold' : 'btn-outline-secondary'}`}
                onClick={() => setActiveTab('ACTIVE')}
              >
                With Active Rentals ({activeRentalsCount})
              </button>
            </div>
          </div>
          <div className="col">
            <div className="input-group">
              <span className="input-group-text bg-light text-muted border-end-0">
                <Search size={16} />
              </span>
              <input
                type="text"
                className="form-control border-start-0"
                placeholder="Search clients by name, phone, NIC, town, agreement code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  className="btn btn-outline-secondary border-start-0"
                  type="button"
                  onClick={() => setSearchQuery('')}
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ----------------------------------------------------------------------
          3. Customer Directory Table
          ---------------------------------------------------------------------- */}
      <div className="card-custom shadow-sm mb-4 bg-white border">
        <div className="p-3 border-bottom d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div>
            <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
              <span>Customer Directory</span>
              <span className="badge bg-teal-subtle text-teal border border-teal-subtle">
                {filteredCustomers.length} Records
              </span>
            </h6>
          </div>
        </div>

        <div className="table-responsive-custom">
          <table className="table table-custom table-hover align-middle mb-0">
            <thead>
              <tr>
                <th style={{ width: '130px' }}>ID</th>
                <th>Customers</th>
                <th>Phone</th>
                <th style={{ width: '150px' }}>Location</th>
                <th>Bill #</th>
                <th className="text-end" style={{ width: '240px' }}>Assign & Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-5 text-muted">
                    <Users size={36} className="text-secondary mb-2 opacity-50" />
                    <h6 className="fw-bold text-dark">
                      {activeTab === 'ACTIVE'
                        ? 'No active rental agreements found'
                        : (searchQuery ? `No customers found matching "${searchQuery}"` : 'No customers registered yet')}
                    </h6>
                    <p className="small text-muted mb-2">
                      {activeTab === 'ACTIVE'
                        ? 'Switch to "All Customers" tab to view existing clients and assign equipment.'
                        : (searchQuery ? 'Try clearing your search query.' : 'Register a new customer or start assigning equipment.')}
                    </p>
                    {activeTab === 'ACTIVE' ? (
                      <button
                        className="btn btn-sm btn-dark"
                        onClick={() => setActiveTab('ALL')}
                      >
                        View All Existing Customers
                      </button>
                    ) : (
                      <button
                        className="btn btn-sm btn-teal"
                        onClick={() => setShowAddModal(true)}
                      >
                        + Register as New Customer
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((cust) => {
                  const displayName = cust.businessName || `${cust.firstName || ''} ${cust.lastName || ''}`.trim() || cust.customerCode;
                  const hasActive = cust.activeRentals && cust.activeRentals.length > 0;

                  return (
                    <tr
                      key={cust.customerCode || cust.id}
                      onClick={() => setViewCustomer(cust)}
                      style={{ cursor: 'pointer' }}
                      title="Click to view rented goods and agreement history"
                    >
                      {/* Customer ID */}
                      <td>
                        <span className="badge bg-light text-dark font-monospace border fw-bold px-2 py-1">
                          {cust.customerCode}
                        </span>
                      </td>

                      {/* Client Name */}
                      <td>
                        <div className="fw-bold text-dark">{displayName}</div>
                        {cust.businessName && cust.firstName && (
                          <div className="small text-muted">
                            Contact: {cust.firstName} {cust.lastName || ''}
                          </div>
                        )}
                        {cust.nicOrBrn && (
                          <div className="small font-monospace text-muted" style={{ fontSize: '0.72rem' }}>
                            NIC: {cust.nicOrBrn}
                          </div>
                        )}
                      </td>

                      {/* Contact Phone */}
                      <td>
                        <a
                          href={`tel:${cust.phonePrimary}`}
                          onClick={(e) => e.stopPropagation()}
                          className="d-flex align-items-center gap-1 text-decoration-none fw-semibold text-secondary small"
                        >
                          <Phone size={13} className="text-teal" />
                          <span>{cust.phonePrimary || '-'}</span>
                        </a>
                        {cust.phoneSecondary && (
                          <div className="small text-muted" style={{ fontSize: '0.72rem' }}>
                            Alt: {cust.phoneSecondary}
                          </div>
                        )}
                      </td>

                      {/* Location */}
                      <td>
                        <div className="d-flex align-items-center gap-1 small text-dark">
                          <MapPin size={13} className="text-muted" />
                          <span>{cust.city || cust.addressLine1 || 'N/A'}</span>
                        </div>
                      </td>

                      {/* Bill Number Column */}
                      <td>
                        {hasActive ? (
                          <div className="d-flex flex-wrap gap-1">
                            {cust.activeRentals.map((r) => (
                              <span
                                key={r.rentalCode}
                                className="badge bg-dark font-monospace text-white px-2 py-1 fs-6"
                                title="Active Rental Bill Number"
                              >
                                {r.rentalCode}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-muted fs-5 fw-bold">—</span>
                        )}
                      </td>

                      {/* Actions: Assign Goods to this Customer & View Details */}
                      <td className="text-end" onClick={(e) => e.stopPropagation()}>
                        <div className="d-flex align-items-center justify-content-end gap-1">
                          <button
                            onClick={() => handleAssignGoods(cust)}
                            className="btn btn-sm btn-teal d-inline-flex align-items-center gap-1 py-1 px-3 shadow-sm fw-semibold"
                            title="Assign equipment & create rental agreement for this customer"
                          >
                            <ShoppingCart size={14} />
                            <span>Assign Goods</span>
                          </button>
                          <button
                            onClick={() => setViewCustomer(cust)}
                            className="btn btn-sm btn-outline-secondary py-1 px-2"
                            title="View customer profile & rental history"
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            onClick={() => handleOpenEditModal(cust)}
                            className="btn btn-sm btn-outline-primary py-1 px-2"
                            title="Edit customer information"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={async () => {
                              if (deletingCustomerCode) return;
                              const name = cust.businessName || `${cust.firstName || ''} ${cust.lastName || ''}`.trim() || cust.customerCode;
                              if (window.confirm(`Are you sure you want to remove customer "${name}"?`)) {
                                setDeletingCustomerCode(cust.customerCode);
                                try {
                                  await deleteCustomer(cust.customerCode);
                                  setSuccessToast(`Customer "${name}" removed successfully.`);
                                  setTimeout(() => setSuccessToast(''), 5000);
                                } catch (err) {
                                  alert('Failed to delete customer: ' + (err?.message || 'Error occurred'));
                                } finally {
                                  setDeletingCustomerCode(null);
                                }
                              }
                            }}
                            disabled={deletingCustomerCode === cust.customerCode}
                            className="btn btn-sm btn-outline-danger py-1 px-2"
                            title="Remove customer account"
                          >
                            {deletingCustomerCode === cust.customerCode ? (
                              <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                            ) : (
                              <Trash2 size={14} />
                            )}
                          </button>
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
          4. Modal: Add New Customer with Auto-Generated Unique ID
          ---------------------------------------------------------------------- */}
      {showAddModal && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.65)', zIndex: 1060 }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content bg-white shadow-lg border-0 rounded-4 overflow-hidden">
              <div className="modal-header border-bottom p-3 bg-light rounded-top-4">
                <div className="d-flex align-items-center gap-2">
                  <div
                    className="p-1 rounded text-white d-flex align-items-center justify-content-center"
                    style={{ backgroundColor: '#0d9488' }}
                  >
                    <UserPlus size={20} />
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold text-dark mb-0">Register New Customer</h5>
                    <span className="small text-muted">Auto-assigns unique system account code</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowAddModal(false)}
                  disabled={isCreatingCustomer}
                  aria-label="Close"
                />
              </div>

              <form onSubmit={handleCreateCustomerSubmit}>
                <div className="modal-body p-4">
                  {/* Auto-Generated Unique ID Banner */}
                  <div className="d-flex align-items-center justify-content-between p-3 rounded-3 bg-teal-subtle border border-teal-subtle mb-3">
                    <div>
                      <div className="small text-teal fw-bold text-uppercase">Auto-Generated Customer ID:</div>
                      <div className="h4 fw-bold font-monospace text-dark mb-0">{nextAutoId}</div>
                    </div>
                    <span className="badge bg-teal text-white">Unique Account Code</span>
                  </div>

                  <div className="row g-3">
                    {/* Customer Name */}
                    <div className="col-12">
                      <label className="form-label small fw-semibold text-dark">
                        Customer Name / Contact Person <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        className="form-control"
                        placeholder="e.g. Sunil Perera"
                        value={formData.firstName}
                        onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      />
                    </div>

                    {/* Primary Phone */}
                    <div className="col-12 col-sm-6">
                      <label className="form-label small fw-semibold text-dark">
                        Primary Mobile Phone <span className="text-danger">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        className="form-control"
                        placeholder="e.g. 0771234567"
                        value={formData.phonePrimary}
                        onChange={(e) => setFormData({ ...formData, phonePrimary: e.target.value })}
                      />
                    </div>

                    {/* NIC or Business Reg Number */}
                    <div className="col-12 col-sm-6">
                      <label className="form-label small fw-semibold text-dark">
                        NIC / BRN (Sri Lanka ID) <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        className="form-control font-monospace"
                        placeholder="e.g. 199012345678 or 901234567V"
                        value={formData.nicOrBrn}
                        onChange={(e) => setFormData({ ...formData, nicOrBrn: e.target.value })}
                      />
                      <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                        Required for rental security deposit verification
                      </span>
                    </div>

                    {/* Secondary Phone */}
                    <div className="col-12 col-sm-6">
                      <label className="form-label small fw-semibold text-dark">Alternative Phone</label>
                      <input
                        type="tel"
                        className="form-control"
                        placeholder="e.g. 0112345678"
                        value={formData.phoneSecondary}
                        onChange={(e) => setFormData({ ...formData, phoneSecondary: e.target.value })}
                      />
                    </div>

                    {/* City & District */}
                    <div className="col-12 col-sm-6">
                      <label className="form-label small fw-semibold text-dark">City / Town</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Nugegoda, Colombo"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      />
                    </div>

                    {/* Address Line 1 */}
                    <div className="col-12">
                      <label className="form-label small fw-semibold text-dark">Street / Site Address</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. No. 45, High Level Road"
                        value={formData.addressLine1}
                        onChange={(e) => setFormData({ ...formData, addressLine1: e.target.value })}
                      />
                    </div>

                    {/* Special Notes / Terms */}
                    <div className="col-12">
                      <label className="form-label small fw-semibold text-dark">Account Notes</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Optional remarks or customer site details"
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div className="modal-footer border-top p-3 bg-light rounded-bottom-4">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowAddModal(false)}
                    disabled={isCreatingCustomer}
                  >
                    Cancel
                  </button>
                  <LoadingButton
                    loading={isCreatingCustomer}
                    loadingText="Saving..."
                    className="btn btn-teal px-4 fw-bold shadow-sm"
                  >
                    Register Customer & Issue ID
                  </LoadingButton>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------------
          5. Modal: Edit Customer Details
          ---------------------------------------------------------------------- */}
      {editCustomerTarget && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.65)', zIndex: 1060 }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content bg-white shadow-lg border-0 rounded-4 overflow-hidden">
              <div className="modal-header border-bottom p-3 bg-light rounded-top-4">
                <div className="d-flex align-items-center gap-2">
                  <div
                    className="p-1 rounded text-white d-flex align-items-center justify-content-center"
                    style={{ backgroundColor: '#0d9488' }}
                  >
                    <Pencil size={20} />
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold text-dark mb-0">Edit Customer Information</h5>
                    <span className="small text-muted font-monospace">{editCustomerTarget.customerCode}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setEditCustomerTarget(null)}
                  disabled={isUpdatingCustomer}
                  aria-label="Close"
                />
              </div>

              <form onSubmit={handleEditCustomerSubmit}>
                <div className="modal-body p-4">
                  <div className="row g-3">
                    {/* Customer Name */}
                    <div className="col-12">
                      <label className="form-label small fw-semibold text-dark">
                        Customer Name / Contact Person <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        className="form-control"
                        value={editFormData.firstName}
                        onChange={(e) => setEditFormData({ ...editFormData, firstName: e.target.value })}
                      />
                    </div>

                    {/* Primary Phone */}
                    <div className="col-12 col-sm-6">
                      <label className="form-label small fw-semibold text-dark">
                        Primary Mobile Phone <span className="text-danger">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        className="form-control"
                        value={editFormData.phonePrimary}
                        onChange={(e) => setEditFormData({ ...editFormData, phonePrimary: e.target.value })}
                      />
                    </div>

                    {/* NIC or Business Reg Number */}
                    <div className="col-12 col-sm-6">
                      <label className="form-label small fw-semibold text-dark">
                        NIC / BRN (Sri Lanka ID) <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        className="form-control font-monospace"
                        value={editFormData.nicOrBrn}
                        onChange={(e) => setEditFormData({ ...editFormData, nicOrBrn: e.target.value })}
                      />
                    </div>

                    {/* Secondary Phone */}
                    <div className="col-12 col-sm-6">
                      <label className="form-label small fw-semibold text-dark">Alternative Phone</label>
                      <input
                        type="tel"
                        className="form-control"
                        value={editFormData.phoneSecondary}
                        onChange={(e) => setEditFormData({ ...editFormData, phoneSecondary: e.target.value })}
                      />
                    </div>

                    {/* City */}
                    <div className="col-12 col-sm-6">
                      <label className="form-label small fw-semibold text-dark">City / Town</label>
                      <input
                        type="text"
                        className="form-control"
                        value={editFormData.city}
                        onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })}
                      />
                    </div>

                    {/* Street Address */}
                    <div className="col-12">
                      <label className="form-label small fw-semibold text-dark">Street / Site Address</label>
                      <input
                        type="text"
                        className="form-control"
                        value={editFormData.addressLine1}
                        onChange={(e) => setEditFormData({ ...editFormData, addressLine1: e.target.value })}
                      />
                    </div>

                    {/* Notes */}
                    <div className="col-12">
                      <label className="form-label small fw-semibold text-dark">Account Notes</label>
                      <input
                        type="text"
                        className="form-control"
                        value={editFormData.notes}
                        onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div className="modal-footer border-top p-3 bg-light rounded-bottom-4">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setEditCustomerTarget(null)}
                    disabled={isUpdatingCustomer}
                  >
                    Cancel
                  </button>
                  <LoadingButton
                    loading={isUpdatingCustomer}
                    loadingText="Saving..."
                    className="btn btn-teal px-4 fw-bold shadow-sm"
                  >
                    Save Changes
                  </LoadingButton>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------------
          6. Modal: View Customer Account & Currently Rented Goods & History
          ---------------------------------------------------------------------- */}
      {viewCustomer && (() => {
        const activeCustomerRentals = getCustomerActiveRentals(viewCustomer);
        const activeRentedGoods = activeCustomerRentals.flatMap((rental) =>
          (rental.items || [])
            .filter((item) => (item.quantity - (item.returnedQuantity || 0)) > 0)
            .map((item) => ({
              ...item,
              remainingQuantity: item.quantity - (item.returnedQuantity || 0),
              rentalCode: rental.rentalCode,
              rentalDate: rental.rentalDate
            }))
        );

        const customerName =
          viewCustomer.businessName ||
          `${viewCustomer.firstName || ''} ${viewCustomer.lastName || ''}`.trim() ||
          viewCustomer.customerCode;

        const address = [viewCustomer.addressLine1, viewCustomer.addressLine2, viewCustomer.city]
          .filter(Boolean)
          .join(', ') || 'Address not recorded';

        return (
          <div
            className="modal fade show d-block"
            tabIndex="-1"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.65)', zIndex: 1060 }}
          >
            <div className="modal-dialog modal-dialog-centered modal-lg">
              <div className="modal-content bg-white shadow-lg border-0 rounded-4 overflow-hidden">
                <div className="modal-header border-bottom p-3 bg-light rounded-top-4 d-flex justify-content-between align-items-center">
                  <div className="d-flex align-items-center gap-2">
                    <div
                      className="p-2 rounded text-white d-flex align-items-center justify-content-center"
                      style={{ backgroundColor: '#0d9488' }}
                    >
                      <User size={22} />
                    </div>
                    <div>
                      <h5 className="modal-title fw-bold text-dark mb-0">Customer Details</h5>
                      <span className="small text-muted font-monospace">{viewCustomer.customerCode}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setViewCustomer(null)}
                    aria-label="Close"
                  />
                </div>

                <div className="modal-body p-4">
                  {/* Customer Information Summary Box */}
                  <div className="card bg-light border p-3 mb-4 rounded-3">
                    <div className="row g-3">
                      <div className="col-12 col-sm-6">
                        <div className="text-muted small fw-bold text-uppercase">Customer Name:</div>
                        <div className="fs-5 fw-bold text-dark">{customerName}</div>
                      </div>

                      <div className="col-12 col-sm-6">
                        <div className="text-muted small fw-bold text-uppercase">NIC Number:</div>
                        <div className="fs-6 fw-bold font-monospace text-dark">{viewCustomer.nicOrBrn || 'Not Provided'}</div>
                      </div>

                      <div className="col-12 col-sm-6">
                        <div className="text-muted small fw-bold text-uppercase">Phone Number:</div>
                        <div className="fs-6 fw-bold text-teal">
                          {viewCustomer.phonePrimary || '-'}
                          {viewCustomer.phoneSecondary && ` / ${viewCustomer.phoneSecondary}`}
                        </div>
                      </div>

                      <div className="col-12 col-sm-6">
                        <div className="text-muted small fw-bold text-uppercase">Address:</div>
                        <div className="fs-6 fw-semibold text-dark">{address}</div>
                      </div>
                    </div>
                  </div>

                  {/* Borrowed Items (What are the items and how many they borrow) */}
                  <div>
                    <h6 className="fw-bold text-dark mb-3 d-flex align-items-center gap-2">
                      <Wrench size={18} className="text-teal" />
                      <span>Borrowed Tools / Equipment ({activeRentedGoods.length})</span>
                    </h6>

                    {activeRentedGoods.length === 0 ? (
                      <div className="p-4 text-center bg-light border rounded-3 text-muted">
                        <CheckCircle2 size={36} className="text-success mb-2 opacity-50" />
                        <div className="fw-bold text-dark fs-6">No items currently borrowed</div>
                        <small className="text-muted">All borrowed tools have been returned back to the shop.</small>
                      </div>
                    ) : (
                      <div className="table-responsive border rounded-3 overflow-hidden">
                        <table className="table table-hover align-middle mb-0">
                          <thead className="table-light text-uppercase small text-muted" style={{ fontSize: '0.78rem' }}>
                            <tr>
                              <th className="ps-3 py-2">Item Code</th>
                              <th className="py-2">Tool / Equipment Name</th>
                              <th className="text-center py-2" style={{ width: '160px' }}>Quantity Borrowed</th>
                              <th className="text-end pe-3 py-2" style={{ width: '150px' }}>Borrowed Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {activeRentedGoods.map((item, idx) => (
                              <tr key={idx}>
                                <td className="ps-3 font-monospace fw-bold text-teal">{item.itemCode}</td>
                                <td>
                                  <div className="fw-bold text-dark">{item.itemName}</div>
                                </td>
                                <td className="text-center">
                                  <span className="badge bg-teal text-white fw-bold px-3 py-2 fs-6">
                                    {item.remainingQuantity} Borrowed
                                  </span>
                                </td>
                                <td className="text-end pe-3 small text-muted">
                                  {item.rentalDate || '-'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>

                <div className="modal-footer border-top p-3 bg-light rounded-bottom-4 d-flex justify-content-between">
                  <button
                    type="button"
                    className="btn btn-secondary px-4 fw-bold"
                    onClick={() => setViewCustomer(null)}
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    className="btn btn-teal d-flex align-items-center gap-2 px-3 fw-bold shadow-sm"
                    onClick={() => {
                      const targetCust = viewCustomer;
                      setViewCustomer(null);
                      handleAssignGoods(targetCust);
                    }}
                  >
                    <ShoppingCart size={16} />
                    <span>+ Assign Equipment</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
