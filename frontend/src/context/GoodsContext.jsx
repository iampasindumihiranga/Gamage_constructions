import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { goodsService } from '../services/goodsService';
import authService from '../services/authService';

const GoodsContext = createContext();

export function GoodsProvider({ children }) {
  const [goods, setGoods] = useState(() => {
    try {
      const saved = localStorage.getItem('gamage_goods_inventory');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter(
            (g) =>
              !g.itemCode?.startsWith('EQ-MIX') &&
              !g.itemCode?.startsWith('EQ-VIB') &&
              !g.itemCode?.startsWith('EQ-PAL') &&
              !g.itemCode?.startsWith('EQ-CMP') &&
              !g.itemCode?.startsWith('EQ-RAM') &&
              !g.itemCode?.startsWith('EQ-BRK') &&
              !g.itemCode?.startsWith('EQ-ROT') &&
              !g.itemCode?.startsWith('EQ-BND') &&
              !g.itemCode?.startsWith('EQ-CUT') &&
              !g.itemCode?.startsWith('EQ-FLC') &&
              !g.itemCode?.startsWith('EQ-PMP') &&
              !g.itemCode?.startsWith('EQ-GEN') &&
              g.brand !== 'Tiger Mach' &&
              g.brand !== 'Robin' &&
              g.brand !== 'Gamage Standard'
          );
          if (cleaned.length !== parsed.length) {
            localStorage.setItem('gamage_goods_inventory', JSON.stringify(cleaned));
          }
          return cleaned;
        }
      }
    } catch {
      localStorage.removeItem('gamage_goods_inventory');
    }
    return [];
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch goods from backend database
  const refreshGoods = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await goodsService.getAll();
      if (res && res.data && Array.isArray(res.data.data)) {
        setGoods(res.data.data);
        localStorage.setItem('gamage_goods_inventory', JSON.stringify(res.data.data));
      }
    } catch (err) {
      console.warn('Backend unavailable or database offline:', err?.message);
      setError(err?.message || 'Failed to fetch goods inventory from server');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authService.isAuthenticated()) {
      refreshGoods();
    }
  }, [refreshGoods]);

  useEffect(() => {
    localStorage.setItem('gamage_goods_inventory', JSON.stringify(goods));
  }, [goods]);

  // Derived metrics for Dashboard
  const totalEquipment = goods.reduce((sum, g) => sum + (parseInt(g.totalQuantity, 10) || 0), 0);
  const availableUnits = goods.reduce((sum, g) => sum + (parseInt(g.availableQuantity, 10) || 0), 0);
  const rentedUnits = goods.reduce((sum, g) => sum + (parseInt(g.rentedQuantity, 10) || 0), 0);

  // Auto-generate next item code (e.g., EQ-001, EQ-002)
  const generateNextItemCode = () => {
    const existingNumbers = goods
      .map((g) => {
        const match = g.itemCode?.match(/EQ-.*?(\d+)/) || g.itemCode?.match(/(\d+)/);
        return match ? parseInt(match[1], 10) : 0;
      })
      .filter((n) => !isNaN(n));

    const maxNum = existingNumbers.length > 0 ? Math.max(...existingNumbers) : 0;
    return `EQ-${String(maxNum + 1).padStart(3, '0')}`;
  };

  // Add new equipment: persists to MongoDB through backend
  const addEquipment = async (newItem) => {
    const totalQty = Math.max(0, parseInt(newItem.totalQuantity ?? newItem.availableQuantity, 10) || 1);
    const availQty = Math.min(totalQty, Math.max(0, parseInt(newItem.availableQuantity ?? totalQty, 10)));
    const code = newItem.itemCode || generateNextItemCode();

    const itemToAdd = {
      ...newItem,
      itemCode: code,
      category: newItem.category || 'General Equipment',
      imageUrl: newItem.imageUrl || '',
      totalQuantity: totalQty,
      availableQuantity: availQty,
      rentedQuantity: 0,
      underMaintenanceQuantity: 0,
      subCategories: newItem.subCategories || [
        { id: `sub-${code}-std`, name: 'Standard', availableQuantity: availQty, totalQuantity: totalQty, rentedQuantity: 0 }
      ]
    };

    try {
      const res = await goodsService.create(itemToAdd);
      const saved = res?.data?.data || {
        ...itemToAdd,
        id: 'goods-' + Date.now(),
        createdAt: new Date().toISOString()
      };
      setGoods((prev) => [saved, ...prev]);
      return saved;
    } catch (err) {
      console.error('Error saving equipment to backend:', err);
      const fallback = {
        ...itemToAdd,
        id: 'goods-' + Date.now(),
        createdAt: new Date().toISOString()
      };
      setGoods((prev) => [fallback, ...prev]);
      return fallback;
    }
  };

  // Edit existing equipment details
  const editEquipment = async (itemCode, updatedFields) => {
    const target = goods.find((g) => g.itemCode === itemCode || g.id === itemCode);
    const identifier = target?.id || itemCode;

    try {
      const res = await goodsService.update(identifier, updatedFields);
      const updated = res?.data?.data || { ...target, ...updatedFields };

      setGoods((prev) =>
        prev.map((item) => (item.itemCode === itemCode || item.id === identifier ? updated : item))
      );
      return updated;
    } catch (err) {
      console.warn('Backend update failed, updating locally:', err?.message);
      let result = null;
      setGoods((prev) =>
        prev.map((item) => {
          if (item.itemCode === itemCode || item.id === identifier) {
            const newTotal = updatedFields.totalQuantity !== undefined
              ? Math.max(0, parseInt(updatedFields.totalQuantity, 10) || 0)
              : item.totalQuantity;

            const requestedAvail = updatedFields.availableQuantity !== undefined
              ? Math.max(0, parseInt(updatedFields.availableQuantity, 10) || 0)
              : item.availableQuantity;
            const newAvail = Math.min(newTotal, requestedAvail);

            result = {
              ...item,
              ...updatedFields,
              imageUrl: updatedFields.imageUrl !== undefined ? updatedFields.imageUrl : item.imageUrl,
              totalQuantity: newTotal,
              availableQuantity: newAvail,
              subCategories: updatedFields.subCategories || item.subCategories
            };
            return result;
          }
          return item;
        })
      );
      return result;
    }
  };

  // Deactivate / Remove equipment
  const deactivateEquipment = async (itemCode) => {
    const item = goods.find((g) => g.itemCode === itemCode || g.id === itemCode);
    if (!item) throw new Error('Equipment not found.');

    if (item.rentedQuantity > 0) {
      throw new Error(`Cannot remove ${item.itemName}: ${item.rentedQuantity} unit(s) are currently borrowed!`);
    }

    setGoods((prev) => prev.filter((g) => g.itemCode !== itemCode && g.id !== item.id));

    try {
      await goodsService.delete(item.id || itemCode);
    } catch (err) {
      console.warn('Backend delete request failed:', err?.message);
    }

    return true;
  };

  // Restock / Add units: updates backend
  const addStock = async (itemCode, additionalQty) => {
    const qty = parseInt(additionalQty, 10) || 0;
    if (qty <= 0) return false;

    const target = goods.find((g) => g.itemCode === itemCode || g.id === itemCode);
    const identifier = target?.id || itemCode;

    try {
      const res = await goodsService.addStock(identifier, qty);
      if (res?.data?.data) {
        setGoods((prev) =>
          prev.map((item) => (item.itemCode === itemCode || item.id === identifier ? res.data.data : item))
        );
        return true;
      }
    } catch (err) {
      console.warn('Backend addStock failed, updating locally:', err?.message);
    }

    setGoods((prev) =>
      prev.map((item) => {
        if (item.itemCode === itemCode || item.id === identifier) {
          const newTotal = item.totalQuantity + qty;
          const newAvailable = item.availableQuantity + qty;
          return {
            ...item,
            totalQuantity: newTotal,
            availableQuantity: newAvailable
          };
        }
        return item;
      })
    );
    return true;
  };

  // Deduct rented stock locally (called when bill is issued)
  const deductRentedGoods = (items) => {
    setGoods((prev) =>
      prev.map((good) => {
        const foundList = items.filter((i) => i.itemCode === good.itemCode);
        if (foundList.length > 0) {
          const totalDeduct = foundList.reduce((sum, i) => sum + i.quantity, 0);
          const newAvail = Math.max(0, good.availableQuantity - totalDeduct);
          const newRented = (good.rentedQuantity || 0) + totalDeduct;

          const updatedSubs = (good.subCategories || []).map((sub) => {
            const subFound = foundList.find((f) => f.subCategory === sub.name);
            if (subFound) {
              return {
                ...sub,
                availableQuantity: Math.max(0, sub.availableQuantity - subFound.quantity),
                rentedQuantity: (sub.rentedQuantity || 0) + subFound.quantity
              };
            }
            return sub;
          });

          return {
            ...good,
            availableQuantity: newAvail,
            rentedQuantity: newRented,
            subCategories: updatedSubs
          };
        }
        return good;
      })
    );
  };

  // Process returned stock
  const processReturnStock = (itemCode, returnQty, condition = 'GOOD', subCategory = null) => {
    const qty = parseInt(returnQty, 10) || 0;
    if (qty <= 0) return;

    setGoods((prev) =>
      prev.map((good) => {
        if (good.itemCode === itemCode) {
          const newRented = Math.max(0, (good.rentedQuantity || 0) - qty);
          let newAvail = good.availableQuantity;
          let newMaint = good.underMaintenanceQuantity || 0;

          if (condition === 'GOOD') {
            newAvail += qty;
          } else {
            newMaint += qty;
          }

          const updatedSubs = (good.subCategories || []).map((sub) => {
            if (!subCategory || sub.name === subCategory) {
              const subRented = Math.max(0, (sub.rentedQuantity || 0) - qty);
              const subAvail = condition === 'GOOD' ? sub.availableQuantity + qty : sub.availableQuantity;
              return {
                ...sub,
                availableQuantity: subAvail,
                rentedQuantity: subRented
              };
            }
            return sub;
          });

          return {
            ...good,
            availableQuantity: newAvail,
            rentedQuantity: newRented,
            underMaintenanceQuantity: newMaint,
            subCategories: updatedSubs
          };
        }
        return good;
      })
    );
  };

  return (
    <GoodsContext.Provider
      value={{
        goods,
        loading,
        error,
        totalEquipment,
        availableUnits,
        rentedUnits,
        refreshGoods,
        generateNextItemCode,
        addEquipment,
        editEquipment,
        deactivateEquipment,
        addStock,
        deductRentedGoods,
        processReturnStock
      }}
    >
      {children}
    </GoodsContext.Provider>
  );
}

export function useGoods() {
  const context = useContext(GoodsContext);
  if (!context) {
    throw new Error('useGoods must be used within a GoodsProvider');
  }
  return context;
}
