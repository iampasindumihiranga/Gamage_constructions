import api from './api';

export const goodsService = {
  // Equipment Categories
  getCategories: async () => {
    return api.get('/categories');
  },

  createCategory: async (categoryData) => {
    return api.post('/categories', categoryData);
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

  addStock: async (id, quantity) => {
    return api.post(`/goods/${id}/stock`, { quantity });
  },

  deactivate: async (id) => {
    return api.patch(`/goods/${id}/deactivate`);
  },

  delete: async (id) => {
    return api.delete(`/goods/${id}`);
  }
};

export default goodsService;
