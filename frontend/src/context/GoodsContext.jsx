import React, { createContext, useContext, useState, useEffect } from 'react';
import { goodsService } from '../services/goodsService';

// Default goods catalog without prices, with sub-categories / sizes
const DEFAULT_GOODS = [
  {
    id: 1,
    itemCode: 'EQ-MIX-001',
    itemName: '1-Bag Concrete Mixer (Diesel Engine)',
    category: 'Concrete & Masonry',
    brand: 'Tiger Mach',
    modelNumber: 'TM-400D',
    serialNumber: 'CM-2024-001',
    description: '400L batch capacity, heavy duty tilting drum powered by 6HP diesel engine.',
    imageUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb18f15f6?auto=format&fit=crop&w=600&q=80',
    totalQuantity: 8,
    availableQuantity: 5,
    rentedQuantity: 3,
    underMaintenanceQuantity: 0,
    subCategories: [
      { id: 'sub-1-1', name: '400L Drum', availableQuantity: 5, totalQuantity: 8, rentedQuantity: 3 }
    ]
  },
  {
    id: 2,
    itemCode: 'EQ-VIB-001',
    itemName: 'Concrete Poker Vibrator (Petrol)',
    category: 'Concrete & Masonry',
    brand: 'Honda',
    modelNumber: 'GX160-PV',
    serialNumber: 'PV-2024-012',
    description: '5.5 HP 4-stroke petrol drive unit with flexible shaft.',
    imageUrl: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=600&q=80',
    totalQuantity: 15,
    availableQuantity: 11,
    rentedQuantity: 4,
    underMaintenanceQuantity: 0,
    subCategories: [
      { id: 'sub-2-1', name: '38mm', availableQuantity: 3, totalQuantity: 4, rentedQuantity: 1 },
      { id: 'sub-2-2', name: '45mm', availableQuantity: 5, totalQuantity: 6, rentedQuantity: 1 },
      { id: 'sub-2-3', name: '50mm', availableQuantity: 3, totalQuantity: 5, rentedQuantity: 2 }
    ]
  },
  {
    id: 3,
    itemCode: 'EQ-PAL-001',
    itemName: 'Palanchi / Scaffolding Sets',
    category: 'Scaffolding & Access',
    brand: 'Gamage Standard',
    modelNumber: 'SCF-2024',
    serialNumber: 'SCF-001',
    description: 'Steel pipe frame scaffolding system with cross braces and base plates.',
    imageUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb18f15f6?auto=format&fit=crop&w=600&q=80',
    totalQuantity: 25,
    availableQuantity: 20,
    rentedQuantity: 5,
    underMaintenanceQuantity: 0,
    subCategories: [
      { id: 'sub-3-1', name: '4ft (H)', availableQuantity: 10, totalQuantity: 12, rentedQuantity: 2 },
      { id: 'sub-3-2', name: '6ft (H)', availableQuantity: 10, totalQuantity: 13, rentedQuantity: 3 }
    ]
  },
  {
    id: 4,
    itemCode: 'EQ-CMP-001',
    itemName: 'Plate Compactor 100kg (Robin Engine)',
    category: 'Earthmoving & Compaction',
    brand: 'Robin',
    modelNumber: 'EY20-PC100',
    serialNumber: 'PC-2024-005',
    description: '100kg operating weight plate compactor with Robin EY20 5HP engine.',
    imageUrl: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=600&q=80',
    totalQuantity: 12,
    availableQuantity: 8,
    rentedQuantity: 3,
    underMaintenanceQuantity: 1,
    subCategories: [
      { id: 'sub-4-1', name: '100kg Standard', availableQuantity: 8, totalQuantity: 12, rentedQuantity: 3 }
    ]
  },
  {
    id: 5,
    itemCode: 'EQ-RAM-001',
    itemName: 'Tamping Rammer / Trench Compactor 75kg',
    category: 'Earthmoving & Compaction',
    brand: 'Honda',
    modelNumber: 'GX100-TR75',
    serialNumber: 'TR-2024-003',
    description: '75kg jumping jack rammer for narrow trenches and pipe beds.',
    imageUrl: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=600&q=80',
    totalQuantity: 8,
    availableQuantity: 5,
    rentedQuantity: 3,
    underMaintenanceQuantity: 0,
    subCategories: [
      { id: 'sub-5-1', name: '75kg Standard', availableQuantity: 5, totalQuantity: 8, rentedQuantity: 3 }
    ]
  },
  {
    id: 6,
    itemCode: 'EQ-BRK-001',
    itemName: 'Heavy Duty Demolition Breaker',
    category: 'Demolition & Breaking Tools',
    brand: 'Bosch Type',
    modelNumber: 'GSH 27 VC',
    serialNumber: 'BRK-2024-007',
    description: 'Heavy road breaker with impact energy.',
    imageUrl: 'https://images.unsplash.com/photo-1572981779307-38b8cabb2407?auto=format&fit=crop&w=600&q=80',
    totalQuantity: 14,
    availableQuantity: 10,
    rentedQuantity: 4,
    underMaintenanceQuantity: 0,
    subCategories: [
      { id: 'sub-6-1', name: '16kg (Hex 22mm)', availableQuantity: 4, totalQuantity: 6, rentedQuantity: 2 },
      { id: 'sub-6-2', name: '30kg (Hex 28mm)', availableQuantity: 6, totalQuantity: 8, rentedQuantity: 2 }
    ]
  },
  {
    id: 7,
    itemCode: 'EQ-ROT-001',
    itemName: 'Rotary Hammer Drill SDS-Max 11kg',
    category: 'Demolition & Breaking Tools',
    brand: 'Bosch',
    modelNumber: 'GBH 8-45 D',
    serialNumber: 'ROT-2024-019',
    description: '1500W SDS-Max rotary hammer for concrete drilling and chipping.',
    imageUrl: 'https://images.unsplash.com/photo-1508873696983-2df5293cb32f?auto=format&fit=crop&w=600&q=80',
    totalQuantity: 16,
    availableQuantity: 12,
    rentedQuantity: 4,
    underMaintenanceQuantity: 0,
    subCategories: [
      { id: 'sub-7-1', name: '11kg Standard', availableQuantity: 12, totalQuantity: 16, rentedQuantity: 4 }
    ]
  },
  {
    id: 8,
    itemCode: 'EQ-BND-001',
    itemName: 'Electric Rebar / Steel Bar Bender',
    category: 'Cutting & Bending Machinery',
    brand: 'Taeyeon Type',
    modelNumber: 'TYB-HD32',
    serialNumber: 'BND-2024-002',
    description: 'Electric rebar bending machine for steel reinforcement.',
    imageUrl: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=600&q=80',
    totalQuantity: 5,
    availableQuantity: 3,
    rentedQuantity: 2,
    underMaintenanceQuantity: 0,
    subCategories: [
      { id: 'sub-8-1', name: '25mm Max', availableQuantity: 1, totalQuantity: 2, rentedQuantity: 1 },
      { id: 'sub-8-2', name: '32mm Max', availableQuantity: 2, totalQuantity: 3, rentedQuantity: 1 }
    ]
  },
  {
    id: 9,
    itemCode: 'EQ-CUT-001',
    itemName: 'Electric Rebar / Steel Bar Cutter 32mm',
    category: 'Cutting & Bending Machinery',
    brand: 'Taeyeon Type',
    modelNumber: 'TYC-HD32',
    serialNumber: 'CUT-2024-002',
    description: '3-Phase 415V mechanical rebar cutter for rebar up to 32mm.',
    imageUrl: 'https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?auto=format&fit=crop&w=600&q=80',
    totalQuantity: 5,
    availableQuantity: 4,
    rentedQuantity: 1,
    underMaintenanceQuantity: 0,
    subCategories: [
      { id: 'sub-9-1', name: '32mm Standard', availableQuantity: 4, totalQuantity: 5, rentedQuantity: 1 }
    ]
  },
  {
    id: 10,
    itemCode: 'EQ-FLC-001',
    itemName: 'Walk-Behind Concrete Road / Floor Cutter',
    category: 'Cutting & Bending Machinery',
    brand: 'Honda Powered',
    modelNumber: 'Q450-GX390',
    serialNumber: 'FLC-2024-004',
    description: '13HP Honda GX390 petrol road saw with diamond blade.',
    imageUrl: 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=600&q=80',
    totalQuantity: 7,
    availableQuantity: 5,
    rentedQuantity: 2,
    underMaintenanceQuantity: 0,
    subCategories: [
      { id: 'sub-10-1', name: '14-Inch Blade', availableQuantity: 2, totalQuantity: 3, rentedQuantity: 1 },
      { id: 'sub-10-2', name: '16-Inch Blade', availableQuantity: 3, totalQuantity: 4, rentedQuantity: 1 }
    ]
  },
  {
    id: 11,
    itemCode: 'EQ-PMP-001',
    itemName: 'Submersible Dewatering Mud Pump',
    category: 'Dewatering & Water Pumps',
    brand: 'Tsurumi Type',
    modelNumber: 'HS3.75S',
    serialNumber: 'PMP-2024-010',
    description: 'Submersible trash/mud pump with agitation impeller.',
    imageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80',
    totalQuantity: 14,
    availableQuantity: 10,
    rentedQuantity: 4,
    underMaintenanceQuantity: 0,
    subCategories: [
      { id: 'sub-11-1', name: '2-Inch Outlet', availableQuantity: 5, totalQuantity: 7, rentedQuantity: 2 },
      { id: 'sub-11-2', name: '3-Inch Outlet', availableQuantity: 5, totalQuantity: 7, rentedQuantity: 2 }
    ]
  },
  {
    id: 12,
    itemCode: 'EQ-GEN-001',
    itemName: 'Silent Diesel Generator 5 kVA (Single Phase)',
    category: 'Power Generation & Lighting',
    brand: 'Kipor Type',
    modelNumber: 'KDE6700T',
    serialNumber: 'GEN-2024-008',
    description: 'Soundproof canopy 230V 5 kVA diesel generator with electric key start.',
    imageUrl: 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=600&q=80',
    totalQuantity: 10,
    availableQuantity: 8,
    rentedQuantity: 2,
    underMaintenanceQuantity: 0,
    subCategories: [
      { id: 'sub-12-1', name: '5 kVA Single Phase', availableQuantity: 8, totalQuantity: 10, rentedQuantity: 2 }
    ]
  }
];

const GoodsContext = createContext();

export function GoodsProvider({ children }) {
  const [goods, setGoods] = useState(() => {
    const saved = localStorage.getItem('gamage_goods_inventory');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.map((item) => {
          const defaultItem = DEFAULT_GOODS.find((d) => d.itemCode === item.itemCode);
          return {
            ...item,
            imageUrl: item.imageUrl || defaultItem?.imageUrl || '',
            subCategories: item.subCategories || defaultItem?.subCategories || [
              { id: `sub-${item.itemCode}-std`, name: 'Standard', availableQuantity: item.availableQuantity, totalQuantity: item.totalQuantity }
            ]
          };
        });
      } catch {
        return DEFAULT_GOODS;
      }
    }
    return DEFAULT_GOODS;
  });

  useEffect(() => {
    localStorage.setItem('gamage_goods_inventory', JSON.stringify(goods));
  }, [goods]);

  // Auto-generate next item code (e.g., EQ-013, EQ-014)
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

  // Add new equipment
  const addEquipment = (newItem) => {
    const totalQty = Math.max(0, parseInt(newItem.totalQuantity ?? newItem.availableQuantity) || 1);
    const availQty = Math.min(totalQty, Math.max(0, parseInt(newItem.availableQuantity ?? totalQty)));

    const itemToAdd = {
      ...newItem,
      id: Date.now(),
      itemCode: newItem.itemCode || generateNextItemCode(),
      category: newItem.category || 'General Equipment',
      imageUrl: newItem.imageUrl || '',
      totalQuantity: totalQty,
      availableQuantity: availQty,
      rentedQuantity: 0,
      underMaintenanceQuantity: 0,
      subCategories: newItem.subCategories || [
        { id: `sub-${Date.now()}`, name: 'Standard', availableQuantity: availQty, totalQuantity: totalQty }
      ]
    };

    setGoods((prev) => [itemToAdd, ...prev]);
    return itemToAdd;
  };

  // Edit existing equipment details
  const editEquipment = (itemCode, updatedFields) => {
    let result = null;
    setGoods((prev) =>
      prev.map((item) => {
        if (item.itemCode === itemCode) {
          const newTotal = updatedFields.totalQuantity !== undefined 
            ? Math.max(0, parseInt(updatedFields.totalQuantity) || 0) 
            : item.totalQuantity;

          const requestedAvail = updatedFields.availableQuantity !== undefined
            ? Math.max(0, parseInt(updatedFields.availableQuantity) || 0)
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
  };

  // Deactivate equipment
  const deactivateEquipment = (itemCode) => {
    const item = goods.find((g) => g.itemCode === itemCode);
    if (!item) throw new Error('Equipment not found.');

    if (item.rentedQuantity > 0) {
      throw new Error(`Cannot remove ${item.itemName}: ${item.rentedQuantity} unit(s) are currently borrowed!`);
    }

    setGoods((prev) => prev.filter((g) => g.itemCode !== itemCode));

    // Also attempt deletion in backend if reachable
    try {
      goodsService.deactivate(item.id || itemCode).catch(() => {});
    } catch {
      // Backend optional
    }

    return true;
  };

  // Restock / Add units
  const addStock = (itemCode, additionalQty) => {
    const qty = parseInt(additionalQty) || 0;
    if (qty <= 0) return false;

    setGoods((prev) =>
      prev.map((item) => {
        if (item.itemCode === itemCode) {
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

  // Deduct rented stock when an agreement/bill is issued
  const deductRentedGoods = (items) => {
    setGoods((prev) =>
      prev.map((good) => {
        const foundList = items.filter((i) => i.itemCode === good.itemCode);
        if (foundList.length > 0) {
          const totalDeduct = foundList.reduce((sum, i) => sum + i.quantity, 0);
          const newAvail = Math.max(0, good.availableQuantity - totalDeduct);
          const newRented = (good.rentedQuantity || 0) + totalDeduct;

          // Update matching sub-categories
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
    const qty = parseInt(returnQty) || 0;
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

          // Return to specific sub-category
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
