import api from './api';

/**
 * Goods & Equipment Service - Inventory fleet & categories.
 * Backend implementation scheduled for Phase 3 (goods) & Phase 2 (categories).
 */
export const goodsService = {
  // Equipment Categories
  getCategories: async () => {
    return api.get('/categories');
  },

  createCategory: async (categoryData) => {
    return api.post('/categories', categoryData);
  },

  updateCategory: async (id, categoryData) => {
    return api.put(`/categories/${id}`, categoryData);
  },

  // Goods Inventory
  getAll: async (params) => {
    return api.get('/goods', { params });
  },

  getById: async (id) => {
    return api.get(`/goods/${id}`);
  },

  create: async (goodsData) => {
    return api.post('/goods', goodsData);
  },

  update: async (id, goodsData) => {
    return api.put(`/goods/${id}`, goodsData);
  },

  deactivate: async (id) => {
    return api.patch(`/goods/${id}/deactivate`);
  }
};

export default goodsService;
