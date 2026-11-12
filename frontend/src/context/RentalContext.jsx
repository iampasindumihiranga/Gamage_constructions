import React, { createContext, useContext, useState, useEffect } from 'react';
import { useGoods } from './GoodsContext';
import { rentalService } from '../services/rentalService';

const DEFAULT_RENTALS = [
  {
    id: 1,
    rentalCode: '0',
    customerCode: 'CUST-1001',
    customerName: 'Silva Engineering Ltd',
    customerPhone: '077 123 4567',
    rentalDate: '2026-10-25',
    rentalStatus: 'ACTIVE',
    items: [
      {
        itemCode: 'EQ-MIX-001',
        itemName: '1-Bag Concrete Mixer (Diesel Engine)',
        subCategory: '400L Drum',
        quantity: 1,
        returnedQuantity: 0
      },
      {
        itemCode: 'EQ-VIB-001',
        itemName: 'Concrete Poker Vibrator (Petrol) (45mm)',
        subCategory: '45mm',
        quantity: 2,
        returnedQuantity: 0
      }
    ],
    notes: ''
  },
  {
    id: 2,
    rentalCode: '1',
    customerCode: 'CUST-1002',
    customerName: 'Perera Builders & Developers',
    customerPhone: '071 987 6543',
    rentalDate: '2026-10-21',
    rentalStatus: 'ACTIVE',
    items: [
      {
        itemCode: 'EQ-CMP-001',
        itemName: 'Plate Compactor 100kg (Robin Engine)',
        subCategory: '100kg Standard',
        quantity: 1,
        returnedQuantity: 0
      }
    ],
    notes: ''
  }
];

const RentalContext = createContext();

export function RentalProvider({ children }) {
  const { deductRentedGoods, processReturnStock } = useGoods();

  const [rentals, setRentals] = useState(() => {
    const saved = localStorage.getItem('gamage_rentals_history');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        let nextLegacyIndex = 0;
        return parsed.map((item) => {
          // If code is old format like RNT-2026-..., normalize to numeric starting from 0
          if (item.rentalCode && String(item.rentalCode).startsWith('RNT-')) {
            const updated = { ...item, rentalCode: String(nextLegacyIndex) };
            nextLegacyIndex++;
            return updated;
          }
          return item;
        });
      } catch {
        return DEFAULT_RENTALS;
      }
    }
    return DEFAULT_RENTALS;
  });

  // Rental Cart state: holds equipment tools being assigned to a customer
  const [cart, setCart] = useState([]);
  const [selectedCustomerForRental, setSelectedCustomerForRental] = useState(null);

  useEffect(() => {
    localStorage.setItem('gamage_rentals_history', JSON.stringify(rentals));
  }, [rentals]);

  // Return Logs: stores history of returned items with days count
  const [returnLogs, setReturnLogs] = useState(() => {
    const saved = localStorage.getItem('gamage_return_logs');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return [
      {
        id: 1,
        rentalCode: 'RNT-2026-0039',
        customerName: 'Kamal Construction',
        customerPhone: '077 555 4321',
        itemCode: 'EQ-PAL-001',
        itemName: 'Palanchi / Scaffolding Sets (6ft)',
        subCategory: '6ft (H)',
        quantityReturned: 2,
        borrowedDate: '2026-10-15',
        returnDate: '2026-10-20',
        daysCount: 5
      }
    ];
  });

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
    const qty = Math.max(1, parseInt(quantity) || 1);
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
    const qty = Math.max(1, parseInt(newQty) || 1);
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

  // Confirm and issue the rental bill (without prices, unique bill number starting from 0)
  const createRentalAgreement = ({ customer, notes = '' }) => {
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
      id: Date.now(),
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

    // Deduct stock in Goods fleet
    deductRentedGoods(cart);

    // Save rental bill
    setRentals((prev) => [newAgreement, ...prev]);

    // Clear cart and customer selection
    clearCart();
    setSelectedCustomerForRental(null);

    // Backend sync attempt if available
    try {
      rentalService.create(newAgreement).catch(() => {});
    } catch {
      // Backend optional
    }

    return newAgreement;
  };

  // Delete rental bill completely, restoring unreturned items to yard stock
  const deleteRental = (rentalCode) => {
    const target = rentals.find((r) => String(r.rentalCode) === String(rentalCode));
    if (!target) return false;

    // Restore any unreturned borrowed items back to yard stock
    (target.items || []).forEach((item) => {
      const remaining = item.quantity - (item.returnedQuantity || 0);
      if (remaining > 0) {
        processReturnStock(item.itemCode, remaining, 'GOOD', item.subCategory);
      }
    });

    setRentals((prev) => prev.filter((r) => String(r.rentalCode) !== String(rentalCode)));

    // Backend sync attempt if available
    try {
      rentalService.updateStatus(target.id || rentalCode, { status: 'DELETED' }).catch(() => {});
    } catch {
      // Backend optional
    }

    return true;
  };

  // Helper for 1-click return of borrowed items with days count calculation
  const returnBorrowedItems = (rentalCode, itemCode, quantityReturning, subCategory = null) => {
    const rental = rentals.find((r) => r.rentalCode === rentalCode);
    if (!rental) throw new Error('Rental bill not found.');

    const targetItem = (rental.items || []).find(
      (i) => i.itemCode === itemCode && (!subCategory || i.subCategory === subCategory)
    );
    if (!targetItem) throw new Error('Borrowed item not found.');

    const requestedQty = Math.max(1, parseInt(quantityReturning) || 1);
    const remaining = targetItem.quantity - (targetItem.returnedQuantity || 0);
    const returnQty = Math.min(requestedQty, remaining);

    if (returnQty <= 0) {
      throw new Error('All units of this tool are already returned.');
    }

    // Process return through standard stock
    processReturnStock(itemCode, returnQty, 'GOOD', targetItem.subCategory);

    // Update rental agreement items
    let updatedAgreement = null;
    setRentals((prev) =>
      prev.map((r) => {
        if (r.rentalCode === rentalCode) {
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

          // Automatically close bill when all units are returned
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

    // Calculate days from borrow date until today
    const borrowDateStr = rental.rentalDate
      ? rental.rentalDate.split(' ')[0]
      : new Date().toISOString().split('T')[0];
    const todayStr = new Date().toISOString().split('T')[0];
    const d1 = new Date(borrowDateStr);
    const d2 = new Date(todayStr);
    const diffTime = Math.max(0, d2.getTime() - d1.getTime());
    const diffDays = Math.max(1, Math.floor(diffTime / (1000 * 60 * 60 * 24)));

    const newLog = {
      id: Date.now(),
      rentalCode,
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

    setReturnLogs((prev) => [newLog, ...prev]);

    return {
      updatedRental: updatedAgreement,
      logEntry: newLog
    };
  };

  return (
    <RentalContext.Provider
      value={{
        rentals,
        returnLogs,
        cart,
        selectedCustomerForRental,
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
