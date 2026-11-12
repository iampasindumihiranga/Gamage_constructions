import React, { createContext, useContext, useState, useEffect } from 'react';
import { customerService } from '../services/customerService';

// Default Sri Lankan customers matching standard construction contractors and individuals
const DEFAULT_CUSTOMERS = [
  {
    id: 1,
    customerCode: 'CUST-1001',
    customerType: 'CONTRACTOR',
    firstName: 'Sunil',
    lastName: 'Silva',
    businessName: 'Silva Engineering Ltd',
    nicOrBrn: 'PV-84920 / 781290345V',
    phonePrimary: '077 123 4567',
    phoneSecondary: '011 234 5678',
    email: 'silva.engineering@gmail.com',
    addressLine1: 'No. 45, Baseline Road',
    addressLine2: 'Dematagoda',
    city: 'Colombo 09',
    district: 'Colombo',
    postalCode: '00900',
    status: 'ACTIVE',
    notes: 'Regular commercial contractor. High credit reliability.',
    createdAt: '2026-08-15'
  },
  {
    id: 2,
    customerCode: 'CUST-1002',
    customerType: 'CORPORATE',
    firstName: 'Nimal',
    lastName: 'Perera',
    businessName: 'Perera Builders & Developers',
    nicOrBrn: 'PV-10293 / 820349281V',
    phonePrimary: '071 987 6543',
    phoneSecondary: '081 223 3445',
    email: 'pererabuilders.kandy@gmail.com',
    addressLine1: 'No. 112, Peradeniya Road',
    addressLine2: '',
    city: 'Kandy',
    district: 'Kandy',
    postalCode: '20000',
    status: 'ACTIVE',
    notes: 'Major residential builder in central province.',
    createdAt: '2026-09-01'
  },
  {
    id: 3,
    customerCode: 'CUST-1003',
    customerType: 'INDIVIDUAL',
    firstName: 'K. M.',
    lastName: 'Jayasinghe',
    businessName: 'Jayasinghe Constructions',
    nicOrBrn: '198523401293',
    phonePrimary: '076 555 4321',
    phoneSecondary: '',
    email: 'jayasinghe.const@yahoo.com',
    addressLine1: 'Temple Road, Miriswatta',
    addressLine2: '',
    city: 'Gampaha',
    district: 'Gampaha',
    postalCode: '11000',
    status: 'ACTIVE',
    notes: 'Masonry and road contractor.',
    createdAt: '2026-09-20'
  },
  {
    id: 4,
    customerCode: 'CUST-1004',
    customerType: 'INDIVIDUAL',
    firstName: 'Kamal',
    lastName: 'Fernando',
    businessName: '',
    nicOrBrn: '199023408129',
    phonePrimary: '075 444 8899',
    phoneSecondary: '',
    email: 'kamal.fernando@gmail.com',
    addressLine1: 'No. 18, Station Road',
    addressLine2: '',
    city: 'Negombo',
    district: 'Gampaha',
    postalCode: '11500',
    status: 'ACTIVE',
    notes: 'Individual home builder.',
    createdAt: '2026-10-05'
  }
];

const CustomerContext = createContext();

export function CustomerProvider({ children }) {
  const [customers, setCustomers] = useState(() => {
    const saved = localStorage.getItem('gamage_customers_directory');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return DEFAULT_CUSTOMERS;
      }
    }
    return DEFAULT_CUSTOMERS;
  });

  useEffect(() => {
    localStorage.setItem('gamage_customers_directory', JSON.stringify(customers));
  }, [customers]);

  // Generate next unique customer ID
  const generateNextCustomerCode = () => {
    const existingNumbers = customers
      .map((c) => {
        const match = c.customerCode?.match(/CUST-(\d+)/);
        return match ? parseInt(match[1], 10) : 1000;
      })
      .filter((n) => !isNaN(n));

    const maxNum = existingNumbers.length > 0 ? Math.max(...existingNumbers) : 1000;
    return `CUST-${maxNum + 1}`;
  };

  // Add new customer with auto-generated ID
  const addCustomer = (customerData) => {
    const nextCode = generateNextCustomerCode();
    const newCustomer = {
      ...customerData,
      id: Date.now(),
      customerCode: nextCode,
      status: customerData.status || 'ACTIVE',
      createdAt: new Date().toISOString().split('T')[0]
    };

    setCustomers((prev) => [newCustomer, ...prev]);
    return newCustomer;
  };

  // Edit existing customer details
  const editCustomer = (customerCode, updatedFields) => {
    let result = null;
    setCustomers((prev) =>
      prev.map((c) => {
        if (c.customerCode === customerCode) {
          result = { ...c, ...updatedFields };
          return result;
        }
        return c;
      })
    );
    return result;
  };

  // Delete customer account completely
  const deleteCustomer = (customerCode) => {
    const cust = customers.find((c) => c.customerCode === customerCode);
    setCustomers((prev) => prev.filter((c) => c.customerCode !== customerCode));

    // Also attempt deletion in backend if reachable
    if (cust) {
      try {
        customerService.deactivate(cust.id || customerCode).catch(() => {});
      } catch {
        // Backend optional
      }
    }
    return true;
  };

  // Deactivate customer account
  const deactivateCustomer = (customerCode) => {
    setCustomers((prev) =>
      prev.map((c) => (c.customerCode === customerCode ? { ...c, status: 'INACTIVE' } : c))
    );
    return true;
  };

  // Search customers by name, business name, phone, NIC, or customer code
  const searchCustomers = (query) => {
    if (!query) return customers;
    const q = query.toLowerCase().trim();
    return customers.filter((c) => {
      const fullName = `${c.firstName || ''} ${c.lastName || ''}`.toLowerCase();
      const bName = (c.businessName || '').toLowerCase();
      const code = (c.customerCode || '').toLowerCase();
      const phone = (c.phonePrimary || '').toLowerCase();
      const nic = (c.nicOrBrn || '').toLowerCase();
      return (
        fullName.includes(q) ||
        bName.includes(q) ||
        code.includes(q) ||
        phone.includes(q) ||
        nic.includes(q)
      );
    });
  };

  return (
    <CustomerContext.Provider
      value={{
        customers,
        addCustomer,
        editCustomer,
        deleteCustomer,
        deactivateCustomer,
        generateNextCustomerCode,
        searchCustomers
      }}
    >
      {children}
    </CustomerContext.Provider>
  );
}

export function useCustomers() {
  const context = useContext(CustomerContext);
  if (!context) {
    throw new Error('useCustomers must be used within a CustomerProvider');
  }
  return context;
}
