import api from './api';

/**
 * Customer Service - Individual contractors and corporate clients.
 * Backend implementation scheduled for Phase 2.
 */
export const customerService = {
  getAll: async (params) => {
    return api.get('/customers', { params });
  },

  getById: async (id) => {
    return api.get(`/customers/${id}`);
  },

  create: async (customerData) => {
    return api.post('/customers', customerData);
  },

  update: async (id, customerData) => {
    return api.put(`/customers/${id}`, customerData);
  },

  deactivate: async (id) => {
    return api.patch(`/customers/${id}/deactivate`);
  }
};

export default customerService;
