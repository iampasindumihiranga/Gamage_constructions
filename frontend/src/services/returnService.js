import api from './api';

/**
 * Returns Service - Equipment returns, item conditions, damage fees.
 * Backend implementation scheduled for Phase 5.
 */
export const returnService = {
  getAll: async (params) => {
    return api.get('/returns', { params });
  },

  create: async (returnData) => {
    return api.post('/returns', returnData);
  }
};

export default returnService;
