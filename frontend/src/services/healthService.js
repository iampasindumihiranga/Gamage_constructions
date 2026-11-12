import api from './api';

/**
 * Service to check Spring Boot backend health and MySQL connectivity.
 * Connects to the real implemented endpoints in DatabaseHealthController:
 * - GET /api/health
 * - GET /api/health/ping
 */
export const healthService = {
  // Test basic API ping
  ping: async () => {
    const response = await api.get('/health/ping');
    return response.data;
  },

  // Test full database health, version and table counts
  checkDatabaseHealth: async () => {
    const response = await api.get('/health');
    return response.data;
  }
};

export default healthService;
