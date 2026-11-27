import api from './api';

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
  },

  delete: async (id) => {
    return api.delete(`/rentals/${id}`);
  },

  returnItems: async (rentalCode, returnData) => {
    return api.post(`/rentals/${rentalCode}/return`, returnData);
  }
};

export default rentalService;
