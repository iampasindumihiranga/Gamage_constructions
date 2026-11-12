import api from './api';

/**
 * Rentals Service - Rental contracts & line items preserving agreed rates.
 * Backend implementation scheduled for Phase 4.
 */
export const rentalService = {
  getAll: async (params) => {
    return api.get('/rentals', { params });
  },

  getById: async (id) => {
    return api.get(`/rentals/${id}`);
  },

  create: async (rentalData) => {
    return api.post('/rentals', rentalData);
  },

  updateStatus: async (id, statusData) => {
    return api.patch(`/rentals/${id}/status`, statusData);
  }
};

export default rentalService;
