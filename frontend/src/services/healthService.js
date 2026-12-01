import api, { wakeUpBackend } from './api';

/**
 * Service to check Spring Boot backend health and database connectivity.
 * Connects to endpoints in DatabaseHealthController:
 * - GET /api/health
 * - GET /api/health/ping
 */
export const healthService = {
  // Wait for cold-starting backend (e.g. Render free plan)
  wakeUp: async (options) => {
    return wakeUpBackend(options);
  },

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
