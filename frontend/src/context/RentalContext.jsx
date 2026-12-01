import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useGoods } from './GoodsContext';
import { rentalService } from '../services/rentalService';
import { returnService } from '../services/returnService';
import authService from '../services/authService';

const RentalContext = createContext();

export function RentalProvider({ children }) {
  const { deductRentedGoods, processReturnStock, refreshGoods } = useGoods();

  const [rentals, setRentals] = useState(() => {
    try {
      const saved = localStorage.getItem('gamage_rentals_history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter(
            (r) =>
              r.customerCode !== 'CUST-1001' &&
              r.customerCode !== 'CUST-1002' &&
              !r.customerName?.includes('Silva Engineering') &&
              !r.customerName?.includes('Perera Builders')
          );
          if (cleaned.length !== parsed.length) {
            localStorage.setItem('gamage_rentals_history', JSON.stringify(cleaned));
          }
          return cleaned;
        }
      }
    } catch {
      localStorage.removeItem('gamage_rentals_history');
    }
    return [];
  });

  const [returnLogs, setReturnLogs] = useState(() => {
    try {
      const saved = localStorage.getItem('gamage_return_logs');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter(
            (l) =>
              l.rentalCode !== 'RNT-2026-0039' &&
              !l.customerName?.includes('Kamal Construction')
          );
          if (cleaned.length !== parsed.length) {
            localStorage.setItem('gamage_return_logs', JSON.stringify(cleaned));
          }
          return cleaned;
        }
      }
    } catch {
      localStorage.removeItem('gamage_return_logs');
    }
    return [];
  });

  const [cart, setCart] = useState([]);
  const [selectedCustomerForRental, setSelectedCustomerForRental] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch rentals and returns from backend database
  const refreshRentals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rentalsRes, returnsRes] = await Promise.allSettled([
        rentalService.getAll(),
        returnService.getAll()
      ]);

      if (rentalsRes.status === 'fulfilled' && rentalsRes.value?.data?.data) {
        setRentals(rentalsRes.value.data.data);
        localStorage.setItem('gamage_rentals_history', JSON.stringify(rentalsRes.value.data.data));
      }

      if (returnsRes.status === 'fulfilled' && returnsRes.value?.data?.data) {
        setReturnLogs(returnsRes.value.data.data);
        localStorage.setItem('gamage_return_logs', JSON.stringify(returnsRes.value.data.data));
      }
    } catch (err) {
      console.warn('Backend unavailable, maintaining state:', err?.message);
      setError(err?.message || 'Failed to fetch rentals');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authService.isAuthenticated()) {
      refreshRentals();
    }
  }, [refreshRentals]);

  useEffect(() => {
    localStorage.setItem('gamage_rentals_history', JSON.stringify(rentals));
  }, [rentals]);

  useEffect(() => {
    localStorage.setItem('gamage_return_logs', JSON.stringify(returnLogs));
  }, [returnLogs]);

  // Generate next unique rental order code starting from 0 (0, 1, 2, ...)
  const generateNextRentalCode = () => {
    if (!rentals || rentals.length === 0) {
      return '0';
    }
    const numbers = rentals
      .map((r) => {
        const code = String(r.rentalCode ?? '').trim();
        if (/^\d+$/.test(code)) {
          return parseInt(code, 10);
        }
        const match = code.match(/(\d+)/);
        return match ? parseInt(match[0], 10) : -1;
      })
      .filter((n) => n >= 0);

    if (numbers.length === 0) {
      return '0';
    }
    return String(Math.max(...numbers) + 1);
  };

  // Add equipment to cart with sub-category / size
  const addToCart = (good, quantity = 1, subCategory = '') => {
    const qty = Math.max(1, parseInt(quantity, 10) || 1);
    const cartKey = `${good.itemCode}_${subCategory || 'std'}`;

    setCart((prev) => {
      const existing = prev.find((item) => item.cartKey === cartKey);
      if (existing) {
        return prev.map((item) =>
          item.cartKey === cartKey
            ? { ...item, quantity: item.quantity + qty }
            : item
        );
      }
      return [
        ...prev,
        {
          cartKey,
          itemCode: good.itemCode,
          itemName: good.itemName,
          subCategory: subCategory || '',
          quantity: qty
        }
      ];
    });
  };

  // Update cart item quantity
  const updateCartItem = (cartKey, newQty) => {
    const qty = Math.max(1, parseInt(newQty, 10) || 1);
    setCart((prev) =>
      prev.map((item) => (item.cartKey === cartKey ? { ...item, quantity: qty } : item))
    );
  };

  // Remove item from cart
  const removeFromCart = (cartKey) => {
    setCart((prev) => prev.filter((i) => (i.cartKey || i.itemCode) !== cartKey));
  };

  // Clear cart
  const clearCart = () => {
    setCart([]);
  };

  // Total tools in cart
  const getCartTotals = () => {
    return {
      totalUnits: cart.reduce((sum, item) => sum + item.quantity, 0)
    };
  };

  // Confirm and issue the rental bill: persists to MongoDB through backend
  const createRentalAgreement = async ({ customer, notes = '' }) => {
    if (!customer || cart.length === 0) {
      throw new Error('Please select a customer and at least one equipment item.');
    }

    const rentalCode = generateNextRentalCode();
    const today = new Date().toISOString().split('T')[0];

    const customerDisplayName = customer.businessName ||
      `${customer.firstName || ''} ${customer.lastName || ''}`.trim() ||
      customer.firstName ||
      'Customer';

    const newAgreement = {
      rentalCode,
      customerCode: customer.customerCode,
      customerName: customerDisplayName,
      customerPhone: customer.phonePrimary || '',
      rentalDate: today,
      rentalStatus: 'ACTIVE',
      items: cart.map((i) => ({
        itemCode: i.itemCode,
        itemName: i.subCategory ? `${i.itemName} (${i.subCategory})` : i.itemName,
        subCategory: i.subCategory || '',
        quantity: i.quantity,
        returnedQuantity: 0
      })),
      notes: notes || ''
    };

    // Deduct stock locally
    deductRentedGoods(cart);

    try {
      const res = await rentalService.create(newAgreement);
      const saved = res?.data?.data || { ...newAgreement, id: 'rnt-' + Date.now() };
      setRentals((prev) => [saved, ...prev]);
      if (refreshGoods) refreshGoods();
      clearCart();
      setSelectedCustomerForRental(null);
      return saved;
    } catch (err) {
      console.error('Failed to create rental on backend:', err);
      const fallback = { ...newAgreement, id: 'rnt-' + Date.now() };
      setRentals((prev) => [fallback, ...prev]);
      clearCart();
      setSelectedCustomerForRental(null);
      return fallback;
    }
  };

  // Delete rental bill completely, restoring unreturned items to yard stock
  const deleteRental = async (rentalCode) => {
    const target = rentals.find((r) => String(r.rentalCode) === String(rentalCode) || r.id === rentalCode);
    if (!target) return false;

    // Restore any unreturned borrowed items back to yard stock locally
    (target.items || []).forEach((item) => {
      const remaining = item.quantity - (item.returnedQuantity || 0);
      if (remaining > 0) {
        processReturnStock(item.itemCode, remaining, 'GOOD', item.subCategory);
      }
    });

    setRentals((prev) => prev.filter((r) => String(r.rentalCode) !== String(rentalCode) && r.id !== target.id));

    try {
      await rentalService.delete(target.id || rentalCode);
      if (refreshGoods) refreshGoods();
    } catch (err) {
      console.warn('Backend deleteRental failed:', err?.message);
    }

    return true;
  };

  // Helper for 1-click return of borrowed items with days count calculation: calls backend
  const returnBorrowedItems = async (rentalCode, itemCode, quantityReturning, subCategory = null, condition = 'GOOD') => {
    const rental = rentals.find((r) => r.rentalCode === rentalCode || r.id === rentalCode);
    if (!rental) throw new Error('Rental bill not found.');

    const targetItem = (rental.items || []).find(
      (i) => i.itemCode === itemCode && (!subCategory || i.subCategory === subCategory)
    );
    if (!targetItem) throw new Error('Borrowed item not found.');

    const requestedQty = Math.max(1, parseInt(quantityReturning, 10) || 1);
    const remaining = targetItem.quantity - (targetItem.returnedQuantity || 0);
    const returnQty = Math.min(requestedQty, remaining);

    if (returnQty <= 0) {
      throw new Error('All units of this tool are already returned.');
    }

    // Process return locally
    processReturnStock(itemCode, returnQty, condition, targetItem.subCategory);

    // Prepare payload
    const returnPayload = {
      itemCode,
      subCategory: targetItem.subCategory || '',
      quantityReturning: returnQty,
      condition,
      remarks: ''
    };

    let logEntry = null;

    try {
      const res = await rentalService.returnItems(rental.rentalCode, returnPayload);
      if (res?.data?.data) {
        logEntry = res.data.data;
        setReturnLogs((prev) => [logEntry, ...prev]);
        if (refreshGoods) refreshGoods();
        if (refreshRentals) refreshRentals();
        return { updatedRental: rental, logEntry };
      }
    } catch (err) {
      console.warn('Backend return items endpoint failed, processing locally:', err?.message);
    }

    // Fallback local update if backend offline
    let updatedAgreement = null;
    setRentals((prev) =>
      prev.map((r) => {
        if (r.rentalCode === rentalCode || r.id === rental.id) {
          const updatedItems = r.items.map((original) => {
            if (
              original.itemCode === itemCode &&
              (!subCategory || original.subCategory === subCategory)
            ) {
              const newRetQty = Math.min(
                original.quantity,
                (original.returnedQuantity || 0) + returnQty
              );
              return { ...original, returnedQuantity: newRetQty };
            }
            return original;
          });

          const totalRequiredUnits = updatedItems.reduce((sum, i) => sum + i.quantity, 0);
          const totalReturnedUnits = updatedItems.reduce(
            (sum, i) => sum + (i.returnedQuantity || 0),
            0
          );
          const allUnitsReturned = totalReturnedUnits >= totalRequiredUnits;
          const newStatus = allUnitsReturned ? 'CLOSED' : 'PARTIALLY_RETURNED';

          updatedAgreement = {
            ...r,
            items: updatedItems,
            rentalStatus: newStatus
          };
          return updatedAgreement;
        }
        return r;
      })
    );

    const borrowDateStr = rental.rentalDate
      ? rental.rentalDate.split(' ')[0]
      : new Date().toISOString().split('T')[0];
    const todayStr = new Date().toISOString().split('T')[0];
    const d1 = new Date(borrowDateStr);
    const d2 = new Date(todayStr);
    const diffTime = Math.max(0, d2.getTime() - d1.getTime());
    const diffDays = Math.max(1, Math.floor(diffTime / (1000 * 60 * 60 * 24)));

    logEntry = {
      id: 'ret-' + Date.now(),
      rentalCode: rental.rentalCode,
      customerName: rental.customerName,
      customerPhone: rental.customerPhone,
      itemCode,
      itemName: targetItem.itemName,
      subCategory: targetItem.subCategory || '',
      quantityReturned: returnQty,
      borrowedDate: borrowDateStr,
      returnDate: todayStr,
      daysCount: diffDays
    };

    setReturnLogs((prev) => [logEntry, ...prev]);

    return {
      updatedRental: updatedAgreement,
      logEntry
    };
  };

  return (
    <RentalContext.Provider
      value={{
        rentals,
        returnLogs,
        cart,
        selectedCustomerForRental,
        loading,
        error,
        refreshRentals,
        setSelectedCustomerForRental,
        addToCart,
        updateCartItem,
        removeFromCart,
        clearCart,
        getCartTotals,
        createRentalAgreement,
        deleteRental,
        returnBorrowedItems,
        generateNextRentalCode
      }}
    >
      {children}
    </RentalContext.Provider>
  );
}

export function useRentals() {
  const context = useContext(RentalContext);
  if (!context) {
    throw new Error('useRentals must be used within a RentalProvider');
  }
  return context;
}
