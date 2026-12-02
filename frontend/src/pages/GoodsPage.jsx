import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wrench,
  PlusCircle,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  Edit2,
  Trash2,
  Power,
  RotateCcw,
  Tag,
  X,
  Layers,
  ShoppingCart
} from 'lucide-react';
import { useGoods } from '../context/GoodsContext';
import { useRentals } from '../context/RentalContext';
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

export default function GoodsPage() {
  const navigate = useNavigate();
  const {
    goods,
    addEquipment,
    generateNextItemCode,
    editEquipment,
    deactivateEquipment,
    addStock,
    totalEquipment,
    availableUnits,
    rentedUnits
  } = useGoods();
  const { rentals, addToCart } = useRentals();

  const [searchTerm, setSearchTerm] = useState('');

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditSelector, setShowEditSelector] = useState(false);
  const [editSearchTerm, setEditSearchTerm] = useState('');
  const [selectedDetailItem, setSelectedDetailItem] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [stockItem, setStockItem] = useState(null);
  const [stockToAdd, setStockToAdd] = useState(1);
  const [toastMessage, setToastMessage] = useState({ text: '', type: 'success' });
  const [isCreatingEquipment, runCreateEquipment] = useAsyncAction();
  const [isUpdatingEquipment, runUpdateEquipment] = useAsyncAction();
  const [isAddingStock, runAddStock] = useAsyncAction();
  const [removingItemCode, setRemovingItemCode] = useState(null);

  // Add Equipment Form
  const [newEquipment, setNewEquipment] = useState({
    itemCode: '',
    itemName: '',
    subCategories: [
      { name: '', quantity: 1 }
    ]
  });

  const handleOpenAddModal = () => {
    const nextCode = generateNextItemCode ? generateNextItemCode() : `EQ-${Math.floor(100 + Math.random() * 900)}`;
    setNewEquipment({
      itemCode: nextCode,
      itemName: '',
      subCategories: [
        { name: '', quantity: 1 }
      ]
    });
    setShowAddModal(true);
  };

  const handleAddSubCategoryRow = () => {
    setNewEquipment((prev) => ({
      ...prev,
      subCategories: [...prev.subCategories, { name: '', quantity: 1 }]
    }));
  };

  const handleRemoveSubCategoryRow = (index) => {
    setNewEquipment((prev) => ({
      ...prev,
      subCategories: prev.subCategories.filter((_, idx) => idx !== index)
    }));
  };

  const handleSubCategoryChange = (index, field, value) => {
    setNewEquipment((prev) => {
      const updated = [...prev.subCategories];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, subCategories: updated };
    });
  };

  // Edit Equipment Form
  const [editForm, setEditForm] = useState(null);

  const handleEditAddSubCategoryRow = () => {
    setEditForm((prev) => ({
      ...prev,
      subCategories: [...prev.subCategories, { name: '', quantity: 1 }]
    }));
  };

  const handleEditRemoveSubCategoryRow = (index) => {
    setEditForm((prev) => ({
      ...prev,
      subCategories: prev.subCategories.filter((_, idx) => idx !== index)
    }));
  };

  const handleEditSubCategoryChange = (index, field, value) => {
    setEditForm((prev) => {
      const updated = [...prev.subCategories];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, subCategories: updated };
    });
  };

  const showToast = (text, type = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage({ text: '', type: 'success' }), 5000);
  };

  // Filter goods
  const filteredGoods = goods.filter((item) => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return true;
    return (
      item.itemName.toLowerCase().includes(term) ||
      item.itemCode.toLowerCase().includes(term)
    );
  });

  // Create Equipment Submit
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (isCreatingEquipment) return;
    if (!newEquipment.itemName.trim()) {
      showToast('Please enter the equipment name.', 'danger');
      return;
    }

    const rawSubs = newEquipment.subCategories || [];
    const validSubs = rawSubs.map((sub, index) => {
      const qty = Math.max(1, parseInt(sub.quantity) || 1);
      const name = (sub.name || '').trim() || (rawSubs.length > 1 ? `Size ${index + 1}` : 'Standard');
      return {
        id: `sub-${Date.now()}-${index}`,
        name: name,
        availableQuantity: qty,
        totalQuantity: qty,
        rentedQuantity: 0
      };
    });

    const finalSubs = validSubs.length > 0 ? validSubs : [
      { id: `sub-${Date.now()}-0`, name: 'Standard', availableQuantity: 1, totalQuantity: 1, rentedQuantity: 0 }
    ];

    const totalAvail = finalSubs.reduce((sum, s) => sum + s.availableQuantity, 0);
    const code = newEquipment.itemCode || (generateNextItemCode ? generateNextItemCode() : `EQ-${Date.now()}`);

    await runCreateEquipment(async () => {
      try {
        const created = await addEquipment({
          itemName: newEquipment.itemName.trim(),
          itemCode: code,
          availableQuantity: totalAvail,
          totalQuantity: totalAvail,
          subCategories: finalSubs,
          category: 'General Equipment',
          description: '',
          imageUrl: '',
          status: totalAvail > 0 ? 'AVAILABLE' : 'OUT_OF_STOCK'
        });
        setShowAddModal(false);
        showToast(`Added "${created.itemName}" (${created.itemCode}) with ${finalSubs.length} size variant(s)!`);

        setNewEquipment({
          itemCode: '',
          itemName: '',
          subCategories: [{ name: '', quantity: 1 }]
        });
      } catch (err) {
        showToast(err.message || 'Failed to save equipment', 'danger');
      }
    });
  };

  // Open Edit Modal
  const openEditModal = (item) => {
    setEditItem(item);
    const existingSubs = (item.subCategories && item.subCategories.length > 0)
      ? item.subCategories.map((s) => ({
        id: s.id,
        name: s.name,
        quantity: s.availableQuantity !== undefined ? s.availableQuantity : (s.totalQuantity || 1)
      }))
      : [{ name: 'Standard', quantity: item.availableQuantity || 1 }];

    setEditForm({
      itemName: item.itemName,
      subCategories: existingSubs
    });
  };

  // Submit Edit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (isUpdatingEquipment || !editItem || !editForm) return;

    if (!editForm.itemName.trim()) {
      showToast('Please enter the equipment name.', 'danger');
      return;
    }

    const rawSubs = editForm.subCategories || [];
    const validSubs = rawSubs.map((sub, index) => {
      const qty = Math.max(0, parseInt(sub.quantity) || 0);
      const name = (sub.name || '').trim() || (rawSubs.length > 1 ? `Size ${index + 1}` : 'Standard');
      const existingSub = editItem.subCategories?.find((s) => s.name === name || s.id === sub.id);
      const rentedQty = existingSub ? (existingSub.rentedQuantity || 0) : 0;
      return {
        id: sub.id || `sub-${Date.now()}-${index}`,
        name: name,
        availableQuantity: qty,
        totalQuantity: qty + rentedQty,
        rentedQuantity: rentedQty
      };
    });

    const totalAvail = validSubs.reduce((sum, s) => sum + s.availableQuantity, 0);
    const totalTotal = validSubs.reduce((sum, s) => sum + s.totalQuantity, 0);

    const updated = {
      itemName: editForm.itemName.trim(),
      availableQuantity: totalAvail,
      totalQuantity: totalTotal,
      subCategories: validSubs,
      status: totalAvail > 0 ? 'AVAILABLE' : 'OUT_OF_STOCK'
    };

    await runUpdateEquipment(async () => {
      try {
        await editEquipment(editItem.itemCode, updated);

        // If detail modal is open for this item, update it
        if (selectedDetailItem?.itemCode === editItem.itemCode) {
          setSelectedDetailItem((prev) => ({ ...prev, ...updated }));
        }

        setEditItem(null);
        setEditForm(null);
        showToast(`Updated details for "${editForm.itemName}"!`);
      } catch (err) {
        showToast(err.message || 'Failed to update equipment', 'danger');
      }
    });
  };

  // Deactivate
  const handleDeactivate = async (item) => {
    if (window.confirm(`Are you sure you want to deactivate ${item.itemName}? It will no longer be available for new rentals.`)) {
      try {
        await deactivateEquipment(item.itemCode);
        showToast(`Deactivated ${item.itemName}.`, 'warning');
        if (selectedDetailItem?.itemCode === item.itemCode) {
          setSelectedDetailItem((prev) => ({ ...prev, status: 'INACTIVE' }));
        }
      } catch (err) {
        showToast(err.message, 'danger');
      }
    }
  };

  // Add Stock Submit
  const handleStockSubmit = async (e) => {
    e.preventDefault();
    if (isAddingStock || !stockItem) return;

    const qty = parseInt(stockToAdd) || 0;
    if (qty <= 0) {
      showToast('Please enter a valid quantity of 1 or more.', 'danger');
      return;
    }

    await runAddStock(async () => {
      try {
        await addStock(stockItem.itemCode, qty);

        if (selectedDetailItem?.itemCode === stockItem.itemCode) {
          setSelectedDetailItem((prev) => ({
            ...prev,
            totalQuantity: prev.totalQuantity + qty,
            availableQuantity: prev.availableQuantity + qty
          }));
        }

        showToast(`Added ${qty} unit(s) to ${stockItem.itemName}! Total stock is now ${stockItem.totalQuantity + qty}.`);
        setStockItem(null);
        setStockToAdd(1);
      } catch (err) {
        showToast(err.message || 'Failed to add stock', 'danger');
      }
    });
  };

  // Direct Rent / Assign Item
  const handleRentItemDirectly = (item) => {
    if (item.availableQuantity <= 0) {
      showToast(`Cannot rent ${item.itemName}: All units are currently on hire!`, 'danger');
      return;
    }
    addToCart(item, 1, 3, 'DAILY');
    showToast(`Added 1 unit of ${item.itemName} to the Rental Cart!`);
    setSelectedDetailItem(null);
    navigate('/rentals');
  };

  return (
    <div className="container-fluid px-3 px-md-4 py-4">
      {/* Toast Alert */}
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

      {/* ----------------------------------------------------------------------
          1. Header Section (Matching Screenshot 2)
          ---------------------------------------------------------------------- */}
      <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2">
            <div
              className="p-2 rounded text-white d-flex align-items-center justify-content-center flex-shrink-0"
              style={{ backgroundColor: '#0d9488' }}
            >
              <Wrench size={24} />
            </div>
            <div>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <h3 className="fw-bold mb-0 text-dark">Goods & Tools Management</h3>
              </div>
            </div>
          </div>
        </div>

        <div className="d-flex flex-column flex-sm-row align-items-stretch align-items-sm-center gap-2 w-100 w-lg-auto">
          <button
            onClick={() => setShowEditSelector(true)}
            className="btn btn-outline-teal py-2 px-3 d-flex align-items-center justify-content-center gap-2 fw-bold shadow-sm"
            style={{ borderRadius: '10px' }}
          >
            <Edit2 size={18} />
            <span>Edit Equipment</span>
          </button>
          <button
            onClick={handleOpenAddModal}
            className="btn btn-teal py-2 px-3 d-flex align-items-center justify-content-center gap-2 fw-bold shadow-sm"
            style={{ borderRadius: '10px' }}
          >
            <PlusCircle size={18} />
            <span>Add New Tool / Equipment</span>
          </button>
        </div>
      </div>

      {/* ----------------------------------------------------------------------
          2. Search Bar
          ---------------------------------------------------------------------- */}
      <div className="card border-0 shadow-sm mb-4" style={{ borderRadius: '14px' }}>
        <div className="card-body p-3">
          <div className="input-group">
            <span className="input-group-text bg-light border-end-0">
              <Search size={18} className="text-muted" />
            </span>
            <input
              type="text"
              className="form-control bg-light border-start-0 py-2"
              placeholder="Search equipment name or code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ fontSize: '0.95rem' }}
            />
          </div>
        </div>
      </div>

      {/* ----------------------------------------------------------------------
          3. Equipment Table View
          ---------------------------------------------------------------------- */}
      <div className="card border-0 shadow-sm mb-4" style={{ borderRadius: '14px', overflow: 'hidden' }}>
        <div className="card-header bg-white py-3 px-4 d-flex justify-content-between align-items-center border-bottom">
          <h5 className="mb-0 fw-bold text-dark">Equipment List</h5>
          <span className="badge bg-teal-subtle text-teal border border-teal-subtle px-3 py-2 fw-semibold">
            {filteredGoods.length} Equipments
          </span>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light text-uppercase small text-muted" style={{ fontSize: '0.78rem' }}>
              <tr>
                <th className="ps-4 py-3" style={{ width: '130px' }}>Item Code</th>
                <th className="py-3">Equipment Name</th>
                <th className="text-center py-3" style={{ width: '180px' }}>Available</th>
                <th className="text-center py-3" style={{ width: '180px' }}>Currently Borrowed</th>
                <th className="text-end pe-4 py-3" style={{ width: '160px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredGoods.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center py-5 text-muted">
                    <Wrench size={36} className="opacity-40 mb-2" />
                    <div className="fw-semibold">
                      {searchTerm
                        ? `No equipment found matching "${searchTerm}"`
                        : 'No equipment in inventory. Click "+ Add Equipment" to register your first machinery.'}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredGoods.map((item) => (
                  <tr key={item.itemCode}>
                    <td className="ps-4 fw-bold font-monospace text-teal">{item.itemCode}</td>
                    <td>
                      <div className="fw-bold text-dark fs-6">{item.itemName}</div>
                      {item.subCategories && item.subCategories.length > 0 && (
                        <div className="d-flex flex-wrap gap-1 mt-1">
                          {item.subCategories.map((s, idx) => (
                            <span key={idx} className="badge bg-light text-secondary border font-monospace" style={{ fontSize: '11px' }}>
                              {s.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="text-center">
                      <span className="badge bg-success-subtle text-success border border-success-subtle fw-bold px-3 py-2 fs-6">
                        {item.availableQuantity} available
                      </span>
                    </td>
                    <td className="text-center">
                      <span className="badge bg-light text-secondary border px-3 py-2 fs-6">
                        {item.rentedQuantity || 0} borrowed
                      </span>
                    </td>
                    <td className="text-end pe-4">
                      <div className="d-inline-flex align-items-center justify-content-end gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-action-edit"
                          onClick={() => openEditModal(item)}
                          title="Edit equipment"
                        >
                          <Edit2 size={13} />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-action-remove"
                          disabled={removingItemCode === item.itemCode}
                          onClick={async () => {
                            if (removingItemCode) return;
                            if (window.confirm(`Are you sure you want to remove ${item.itemName}?`)) {
                              setRemovingItemCode(item.itemCode);
                              try {
                                await deactivateEquipment(item.itemCode);
                                showToast(`Removed ${item.itemName}`, 'secondary');
                              } catch (err) {
                                showToast(err.message || 'Failed to remove equipment', 'danger');
                              } finally {
                                setRemovingItemCode(null);
                              }
                            }
                          }}
                          title="Remove equipment"
                        >
                          {removingItemCode === item.itemCode ? (
                            <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                          ) : (
                            <Trash2 size={13} />
                          )}
                          <span>{removingItemCode === item.itemCode ? 'Removing...' : 'Remove'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ----------------------------------------------------------------------
          MODAL 1: FURTHER DETAILS MODAL (Opens upon clicking any card)
          ---------------------------------------------------------------------- */}
      {selectedDetailItem && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(15,23,42,0.7)', zIndex: 1050 }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content bg-white border-0 shadow-lg overflow-hidden" style={{ borderRadius: '18px' }}>
              <div className="modal-header border-bottom py-3 px-4 bg-light d-flex justify-content-between align-items-center">
                <div className="d-flex align-items-center gap-2">
                  <span className="badge bg-dark font-monospace">{selectedDetailItem.itemCode}</span>
                  <span className="badge bg-teal">{selectedDetailItem.category}</span>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setSelectedDetailItem(null)}
                  aria-label="Close"
                />
              </div>

              <div className="modal-body p-4">
                <div className="row g-4">
                  {/* Left Column: Image & Stock Snapshot */}
                  <div className="col-12 col-md-5">
                    <div
                      className="rounded border mb-3 overflow-hidden bg-light d-flex align-items-center justify-content-center"
                      style={{ height: '220px' }}
                    >
                      {selectedDetailItem.imageUrl ? (
                        <>
                          <img
                            src={selectedDetailItem.imageUrl}
                            alt={selectedDetailItem.itemName}
                            className="w-100 h-100"
                            style={{ objectFit: 'cover' }}
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              const fallback = e.currentTarget.nextElementSibling;
                              if (fallback) fallback.style.display = 'flex';
                            }}
                          />
                          <div className="text-center p-3 text-secondary flex-column align-items-center justify-content-center w-100 h-100" style={{ display: 'none' }}>
                            <Wrench size={48} className="text-teal opacity-75 mb-2" />
                            <div className="fw-bold text-dark">{selectedDetailItem.category}</div>
                            <div className="text-muted small font-monospace">{selectedDetailItem.itemCode}</div>
                          </div>
                        </>
                      ) : (
                        <div className="text-muted text-center p-3">
                          <Wrench size={48} className="text-teal opacity-50 mb-2" />
                          <div className="fw-bold text-dark">{selectedDetailItem.category}</div>
                        </div>
                      )}
                    </div>

                    {/* Stock Quantities Box */}
                    <div className="card bg-light border p-3" style={{ borderRadius: '12px' }}>
                      <div className="fw-bold small text-dark mb-2">Yard & Fleet Stock Breakdown</div>
                      <div className="d-flex justify-content-between small py-1 border-bottom">
                        <span className="text-muted">Available in Yard:</span>
                        <strong className="text-teal fs-6">{selectedDetailItem.availableQuantity} Units</strong>
                      </div>
                      <div className="d-flex justify-content-between small py-1 border-bottom">
                        <span className="text-muted">Total Fleet Owned:</span>
                        <strong className="text-dark">{selectedDetailItem.totalQuantity} Units</strong>
                      </div>
                      <div className="d-flex justify-content-between small py-1 border-bottom">
                        <span className="text-muted">Currently on Rent:</span>
                        <strong className="text-secondary">{selectedDetailItem.rentedQuantity || 0} Units</strong>
                      </div>
                      <div className="d-flex justify-content-between small py-1">
                        <span className="text-muted">In Maintenance:</span>
                        <strong className="text-warning">{selectedDetailItem.underMaintenanceQuantity || 0} Units</strong>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Specifications & Sizes */}
                  <div className="col-12 col-md-7">
                    <h4 className="fw-bold text-dark mb-1">{selectedDetailItem.itemName}</h4>
                    <div className="text-muted small mb-3">
                      {selectedDetailItem.brand ? `Brand: ${selectedDetailItem.brand}` : ''}
                      {selectedDetailItem.modelNumber ? ` • Model: ${selectedDetailItem.modelNumber}` : ''}
                      {selectedDetailItem.serialNumber ? ` • Serial: ${selectedDetailItem.serialNumber}` : ''}
                    </div>

                    {selectedDetailItem.description && (
                      <div className="p-3 bg-light rounded border mb-3 small text-secondary">
                        <strong className="text-dark">Technical Description:</strong>
                        <p className="mb-0 mt-1">{selectedDetailItem.description}</p>
                      </div>
                    )}

                    {/* Sub-categories / Sizes in Yard */}
                    {selectedDetailItem.subCategories && selectedDetailItem.subCategories.length > 0 && (
                      <div className="p-3 border rounded bg-white mb-3">
                        <div className="fw-bold text-dark small mb-2">Sizes & Sub-Categories Available:</div>
                        <div className="d-flex flex-wrap gap-2">
                          {selectedDetailItem.subCategories.map((sub, sIdx) => (
                            <span key={sIdx} className="badge bg-light text-dark border px-2 py-1 fs-6">
                              {sub.name}: <b>{sub.availableQuantity} available</b> ({sub.totalQuantity} total)
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions Footer inside Detail Modal */}
              <div className="modal-footer border-top py-3 px-4 bg-light d-flex justify-content-between align-items-center">
                <button
                  type="button"
                  className="btn btn-outline-secondary py-2 px-3 fw-bold d-flex align-items-center gap-1"
                  onClick={() => {
                    const itm = selectedDetailItem;
                    setSelectedDetailItem(null);
                    openEditModal(itm);
                  }}
                >
                  <Edit2 size={16} />
                  <span>Edit Equipment</span>
                </button>

                <button
                  type="button"
                  className="btn btn-teal py-2 px-4 fw-bold shadow-sm d-flex align-items-center gap-2"
                  onClick={() => handleRentItemDirectly(selectedDetailItem)}
                  disabled={selectedDetailItem.availableQuantity <= 0}
                >
                  <ShoppingCart size={17} />
                  <span>Assign / Rent This Tool</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------------
          MODAL: SELECT EQUIPMENT TO EDIT (Triggered from Navbar / Header)
          ---------------------------------------------------------------------- */}
      {showEditSelector && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(15,23,42,0.7)', zIndex: 1052 }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content bg-white border-0 shadow-lg overflow-hidden" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-bottom py-3 px-4 bg-light d-flex justify-content-between align-items-center">
                <div className="d-flex align-items-center gap-2">
                  <div className="p-2 rounded bg-teal text-white">
                    <Edit2 size={18} />
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold text-dark mb-0">Select Equipment to Edit</h5>
                    <small className="text-muted">Choose any machinery or tool to modify specs, sizes or details</small>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowEditSelector(false)}
                  aria-label="Close"
                />
              </div>

              <div className="modal-body p-4">
                <div className="input-group mb-3">
                  <span className="input-group-text bg-white">
                    <Search size={16} className="text-muted" />
                  </span>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search equipment by name or code..."
                    value={editSearchTerm}
                    onChange={(e) => setEditSearchTerm(e.target.value)}
                    autoFocus
                  />
                  {editSearchTerm && (
                    <button
                      className="btn btn-outline-secondary"
                      type="button"
                      onClick={() => setEditSearchTerm('')}
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div style={{ maxHeight: '420px', overflowY: 'auto' }} className="pe-1">
                  {goods
                    .filter(
                      (item) =>
                        item.itemName.toLowerCase().includes(editSearchTerm.toLowerCase()) ||
                        item.itemCode.toLowerCase().includes(editSearchTerm.toLowerCase()) ||
                        (item.category && item.category.toLowerCase().includes(editSearchTerm.toLowerCase()))
                    )
                    .map((item) => (
                      <div
                        key={item.itemCode}
                        className="p-3 mb-2 rounded-3 border bg-white d-flex align-items-center justify-content-between gap-3 shadow-sm hover-shadow"
                        style={{ cursor: 'pointer', transition: 'border-color 0.15s ease' }}
                        onClick={() => {
                          setShowEditSelector(false);
                          openEditModal(item);
                        }}
                      >
                        <div className="d-flex align-items-center gap-3">
                          <div
                            className="rounded bg-light d-flex align-items-center justify-content-center overflow-hidden border"
                            style={{ width: '48px', height: '48px', flexShrink: 0 }}
                          >
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.itemName}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            ) : (
                              <Wrench size={22} className="text-teal" />
                            )}
                          </div>
                          <div>
                            <div className="d-flex align-items-center gap-2">
                              <span className="badge bg-dark font-monospace" style={{ fontSize: '0.7rem' }}>
                                {item.itemCode}
                              </span>
                              <span className="fw-bold text-dark">{item.itemName}</span>
                            </div>
                            <div className="text-muted small mt-1">
                              {item.category} • Stock: <strong>{item.availableQuantity} avaiable</strong>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-teal d-flex align-items-center gap-1 fw-bold px-3 py-1 flex-shrink-0"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowEditSelector(false);
                            openEditModal(item);
                          }}
                        >
                          <Edit2 size={14} />
                          <span>Edit</span>
                        </button>
                      </div>
                    ))}
                </div>
              </div>

              <div className="modal-footer bg-light py-2 px-4 border-top">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowEditSelector(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------------
          MODAL 2: ADD NEW TOOL / EQUIPMENT (With Image URL + File Upload)
          ---------------------------------------------------------------------- */}
      {showAddModal && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(15,23,42,0.7)', zIndex: 1055 }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content bg-white border-0 shadow-lg overflow-hidden" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-bottom py-3 px-4">
                <div className="d-flex align-items-center gap-2">
                  <PlusCircle size={22} className="text-teal" />
                  <h5 className="modal-title fw-bold text-dark mb-0">Add New Tool / Equipment</h5>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowAddModal(false)}
                  disabled={isCreatingEquipment}
                  aria-label="Close"
                />
              </div>

              <form onSubmit={handleCreateSubmit}>
                <div className="modal-body p-4">
                  <div className="row g-3">
                    {/* Item Name */}
                    <div className="col-12 col-md-8">
                      <label className="form-label fw-bold small text-dark">
                        Equipment / Tool Name *
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Enter tool or machinery name..."
                        value={newEquipment.itemName}
                        onChange={(e) => setNewEquipment({ ...newEquipment, itemName: e.target.value })}
                        required
                        autoFocus
                      />
                    </div>

                    {/* Item Code (Auto-generated) */}
                    <div className="col-12 col-md-4">
                      <label className="form-label fw-bold small text-dark d-flex align-items-center justify-content-between">
                        <span>Item Code</span>
                        <span className="badge bg-teal-subtle text-teal" style={{ fontSize: '0.7rem' }}>Auto-generated</span>
                      </label>
                      <input
                        type="text"
                        className="form-control font-monospace bg-light text-muted"
                        value={newEquipment.itemCode}
                        readOnly
                        title="Unique item code generated automatically"
                      />
                    </div>

                    {/* Sizes & Sub-Categories with Quantities */}
                    <div className="col-12">
                      <div className="d-flex align-items-center justify-content-between mb-2">
                        <div>
                          <label className="form-label fw-bold small text-dark mb-0">
                            Tool Sizes / Sub-Categories & Available Quantities *
                          </label>
                          <div className="text-muted small">
                            Add sizes (e.g. 45mm, 50mm, 4ft, 6ft, Standard) and the quantity of each in the yard.
                          </div>
                        </div>
                        <span className="badge bg-dark fs-6 px-3 py-2">
                          Total available: {(newEquipment.subCategories || []).reduce((sum, s) => sum + (Math.max(0, parseInt(s.quantity) || 0)), 0)} units
                        </span>
                      </div>

                      <div className="border rounded p-3 bg-light d-flex flex-column gap-2">
                        {(newEquipment.subCategories || []).map((sub, idx) => (
                          <div key={idx} className="row g-2 align-items-center">
                            <div className="col-6 col-sm-7 col-md-8">
                              <label className="form-label small text-muted mb-1 d-md-none">Size / Variant Name</label>
                              <input
                                type="text"
                                className="form-control"
                                placeholder={idx === 0 ? "Size (e.g. 45mm, 4ft, Standard)" : `Size / Variant ${idx + 1}`}
                                value={sub.name}
                                onChange={(e) => handleSubCategoryChange(idx, 'name', e.target.value)}
                              />
                            </div>
                            <div className="col-4 col-sm-3 col-md-3">
                              <label className="form-label small text-muted mb-1 d-md-none">Qty available</label>
                              <div className="input-group">
                                <input
                                  type="number"
                                  min="1"
                                  className="form-control text-center fw-bold px-1"
                                  value={sub.quantity}
                                  onChange={(e) => handleSubCategoryChange(idx, 'quantity', e.target.value)}
                                  required
                                />
                                <span className="input-group-text small bg-white text-muted px-1 px-sm-2" style={{ fontSize: '11px' }}>qty</span>
                              </div>
                            </div>
                            <div className="col-2 col-sm-2 col-md-1 text-end">
                              <label className="form-label small text-muted mb-1 d-md-none invisible">Action</label>
                              <button
                                type="button"
                                className="btn btn-outline-danger w-100 p-2 d-flex align-items-center justify-content-center"
                                disabled={(newEquipment.subCategories || []).length <= 1}
                                onClick={() => handleRemoveSubCategoryRow(idx)}
                                title="Remove size row"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        ))}

                        <div className="pt-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-teal fw-bold d-inline-flex align-items-center gap-1"
                            onClick={handleAddSubCategoryRow}
                          >
                            <Plus size={16} />
                            <span>Add Another Size / Sub-Category</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="modal-footer border-top py-3 px-4">
                  <button
                    type="button"
                    className="btn btn-outline-secondary py-2 px-3 fw-medium"
                    onClick={() => setShowAddModal(false)}
                    disabled={isCreatingEquipment}
                  >
                    Cancel
                  </button>
                  <LoadingButton
                    loading={isCreatingEquipment}
                    loadingText="Saving..."
                    className="btn btn-teal py-2 px-4 fw-bold"
                  >
                    Save New Equipment
                  </LoadingButton>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------------
          MODAL 3: EDIT TOOL / EQUIPMENT (With Image Update)
          ---------------------------------------------------------------------- */}
      {editItem && editForm && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(15,23,42,0.7)', zIndex: 1055 }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content bg-white border-0 shadow-lg overflow-hidden" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-bottom py-3 px-4">
                <div className="d-flex align-items-center gap-2">
                  <Edit2 size={20} className="text-teal" />
                  <h5 className="modal-title fw-bold text-dark mb-0">
                    Edit Equipment: {editItem.itemCode}
                  </h5>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setEditItem(null)}
                  disabled={isUpdatingEquipment}
                  aria-label="Close"
                />
              </div>

              <form onSubmit={handleEditSubmit}>
                <div className="modal-body p-4">
                  <div className="row g-3">
                    <div className="col-12">
                      <label className="form-label fw-bold small text-dark">Equipment Name *</label>
                      <input
                        type="text"
                        className="form-control"
                        value={editForm.itemName}
                        onChange={(e) => setEditForm({ ...editForm, itemName: e.target.value })}
                        required
                      />
                    </div>

                    {/* Sizes & Sub-Categories with Quantities */}
                    <div className="col-12">
                      <div className="d-flex align-items-center justify-content-between mb-2">
                        <div>
                          <label className="form-label fw-bold small text-dark mb-0">
                            Tool Sizes / Sub-Categories & Available Quantities
                          </label>
                          <div className="text-muted small">
                            Update sizes and available yard quantities.
                          </div>
                        </div>
                        <span className="badge bg-dark fs-6 px-3 py-2">
                          Total Available: {(editForm.subCategories || []).reduce((sum, s) => sum + (Math.max(0, parseInt(s.quantity) || 0)), 0)} units
                        </span>
                      </div>

                      <div className="border rounded p-3 bg-light d-flex flex-column gap-2">
                        {(editForm.subCategories || []).map((sub, idx) => (
                          <div key={idx} className="row g-2 align-items-center">
                            <div className="col-6 col-sm-7 col-md-8">
                              <label className="form-label small text-muted mb-1 d-md-none">Size / Variant Name</label>
                              <input
                                type="text"
                                className="form-control"
                                placeholder={idx === 0 ? "Size (e.g. 45mm, 4ft, Standard)" : `Size / Variant ${idx + 1}`}
                                value={sub.name}
                                onChange={(e) => handleEditSubCategoryChange(idx, 'name', e.target.value)}
                              />
                            </div>
                            <div className="col-4 col-sm-3 col-md-3">
                              <label className="form-label small text-muted mb-1 d-md-none">Qty available</label>
                              <div className="input-group">
                                <input
                                  type="number"
                                  min="0"
                                  className="form-control text-center fw-bold px-1"
                                  value={sub.quantity}
                                  onChange={(e) => handleEditSubCategoryChange(idx, 'quantity', e.target.value)}
                                  required
                                />
                                <span className="input-group-text small bg-white text-muted px-1 px-sm-2" style={{ fontSize: '11px' }}>qty</span>
                              </div>
                            </div>
                            <div className="col-2 col-sm-2 col-md-1 text-end">
                              <label className="form-label small text-muted mb-1 d-md-none invisible">Action</label>
                              <button
                                type="button"
                                className="btn btn-outline-danger w-100 p-2 d-flex align-items-center justify-content-center"
                                disabled={(editForm.subCategories || []).length <= 1}
                                onClick={() => handleEditRemoveSubCategoryRow(idx)}
                                title="Remove size row"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        ))}

                        <div className="pt-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-teal fw-bold d-inline-flex align-items-center gap-1"
                            onClick={handleEditAddSubCategoryRow}
                          >
                            <Plus size={16} />
                            <span>Add Another Size / Sub-Category</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="modal-footer border-top py-3 px-4">
                  <button
                    type="button"
                    className="btn btn-outline-secondary py-2 px-3 fw-medium"
                    onClick={() => setEditItem(null)}
                    disabled={isUpdatingEquipment}
                  >
                    Cancel
                  </button>
                  <LoadingButton
                    loading={isUpdatingEquipment}
                    loadingText="Saving..."
                    className="btn btn-teal py-2 px-4 fw-bold"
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
          MODAL 4: RESTOCK / ADD UNITS MODAL
          ---------------------------------------------------------------------- */}
      {stockItem && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(15,23,42,0.7)', zIndex: 1055 }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content bg-white border-0 shadow-lg overflow-hidden" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-bottom py-3 px-4">
                <div className="d-flex align-items-center gap-2">
                  <PlusCircle size={22} className="text-teal" />
                  <h5 className="modal-title fw-bold text-dark mb-0">Add Stock / Units</h5>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setStockItem(null)}
                  disabled={isAddingStock}
                  aria-label="Close"
                />
              </div>

              <form onSubmit={handleStockSubmit}>
                <div className="modal-body p-4">
                  <div className="alert alert-light border p-3 mb-3">
                    <div className="fw-bold text-dark">{stockItem.itemName}</div>
                    <div className="text-muted small">
                      Current Fleet: {stockItem.totalQuantity} • Available in Yard: {stockItem.availableQuantity}
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small text-dark">
                      Units to Add (New Purchases) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      className="form-control form-control-lg fw-bold text-center"
                      value={stockToAdd}
                      onChange={(e) => setStockToAdd(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="modal-footer border-top py-3 px-4">
                  <button
                    type="button"
                    className="btn btn-outline-secondary py-2 px-3 fw-medium"
                    onClick={() => setStockItem(null)}
                    disabled={isAddingStock}
                  >
                    Cancel
                  </button>
                  <LoadingButton
                    loading={isAddingStock}
                    loadingText="Saving..."
                    className="btn btn-teal py-2 px-4 fw-bold"
                  >
                    Confirm Stock Addition
                  </LoadingButton>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
