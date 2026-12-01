import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { customerService } from '../services/customerService';
import authService from '../services/authService';

const CustomerContext = createContext();

export function CustomerProvider({ children }) {
  const [customers, setCustomers] = useState(() => {
    try {
      const saved = localStorage.getItem('gamage_customers_directory');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter(
            (c) =>
              c.customerCode !== 'CUST-1001' &&
              c.customerCode !== 'CUST-1002' &&
              c.customerCode !== 'CUST-1003' &&
              c.customerCode !== 'CUST-1004' &&
              c.customerCode !== 'CUST-1005' &&
              c.firstName !== 'Sunil' &&
              c.firstName !== 'Nimal' &&
              c.firstName !== 'Kamal'
          );
          if (cleaned.length !== parsed.length) {
            localStorage.setItem('gamage_customers_directory', JSON.stringify(cleaned));
          }
          return cleaned;
        }
      }
    } catch {
      localStorage.removeItem('gamage_customers_directory');
    }
    return [];
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch customers from backend database
  const refreshCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await customerService.getAll();
      if (res && res.data && Array.isArray(res.data.data)) {
        setCustomers(res.data.data);
        localStorage.setItem('gamage_customers_directory', JSON.stringify(res.data.data));
      }
    } catch (err) {
      console.warn('Backend unavailable or database offline:', err?.message);
      setError(err?.message || 'Failed to fetch customers from server');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authService.isAuthenticated()) {
      refreshCustomers();
    }
  }, [refreshCustomers]);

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

  // Add new customer: persists to MongoDB through Spring Boot backend
  const addCustomer = async (customerData) => {
    const nextCode = customerData.customerCode || generateNextCustomerCode();
    const payload = {
      ...customerData,
      customerCode: nextCode,
      status: customerData.status || 'ACTIVE'
    };

    try {
      const res = await customerService.create(payload);
      const savedCustomer = res?.data?.data || {
        ...payload,
        id: 'cust-' + Date.now(),
        createdAt: new Date().toISOString()
      };
      setCustomers((prev) => [savedCustomer, ...prev]);
      return savedCustomer;
    } catch (err) {
      console.error('Error saving customer to backend:', err);
      const fallbackCustomer = {
        ...payload,
        id: 'cust-' + Date.now(),
        createdAt: new Date().toISOString()
      };
      setCustomers((prev) => [fallbackCustomer, ...prev]);
      return fallbackCustomer;
    }
  };

  // Edit existing customer details
  const editCustomer = async (customerCode, updatedFields) => {
    const target = customers.find((c) => c.customerCode === customerCode || c.id === customerCode);
    const identifier = target?.id || customerCode;

    try {
      const res = await customerService.update(identifier, updatedFields);
      const updatedCustomer = res?.data?.data || { ...target, ...updatedFields };

      setCustomers((prev) =>
        prev.map((c) => (c.customerCode === customerCode || c.id === identifier ? updatedCustomer : c))
      );
      return updatedCustomer;
    } catch (err) {
      console.warn('Backend update failed, updating locally:', err?.message);
      let result = null;
      setCustomers((prev) =>
        prev.map((c) => {
          if (c.customerCode === customerCode || c.id === identifier) {
            result = { ...c, ...updatedFields };
            return result;
          }
          return c;
        })
      );
      return result;
    }
  };

  // Delete customer account
  const deleteCustomer = async (customerCode) => {
    const cust = customers.find((c) => c.customerCode === customerCode || c.id === customerCode);
    const identifier = cust?.id || customerCode;

    setCustomers((prev) => prev.filter((c) => c.customerCode !== customerCode && c.id !== identifier));

    try {
      await customerService.delete(identifier);
    } catch (err) {
      console.warn('Backend delete request failed:', err?.message);
    }
    return true;
  };

  // Deactivate customer account
  const deactivateCustomer = async (customerCode) => {
    const cust = customers.find((c) => c.customerCode === customerCode || c.id === customerCode);
    const identifier = cust?.id || customerCode;

    setCustomers((prev) =>
      prev.map((c) => (c.customerCode === customerCode || c.id === identifier ? { ...c, status: 'INACTIVE' } : c))
    );

    try {
      await customerService.deactivate(identifier);
    } catch (err) {
      console.warn('Backend deactivate request failed:', err?.message);
    }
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
        loading,
        error,
        refreshCustomers,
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
