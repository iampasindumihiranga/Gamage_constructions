import api from './api';

export const returnService = {
  getAll: async (params) => {
    return api.get('/returns', { params });
  },

  create: async (returnData) => {
    return api.post('/returns', returnData);
  }
};

export default returnService;
