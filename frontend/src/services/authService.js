import api, { wakeUpBackend } from './api';

/**
 * Authentication Service (Admin only).
 * Wakes up the Render backend on cold start and authenticates against Spring Boot / MongoDB.
 */
export const authService = {
  login: async (credentials) => {
    const inputUser = credentials.username ? credentials.username.trim() : '';
    const inputPass = credentials.password ? credentials.password.trim() : '';

    // Clear any legacy localStorage password from older builds
    localStorage.removeItem('gamage_admin_password');

    // Wait for Render free-tier backend to finish cold-starting (~1 min) before authenticating
    await wakeUpBackend();

    try {
      const response = await api.post('/auth/login', {
        username: inputUser,
        password: inputPass
      });

      if (response && response.data && response.data.success) {
        const authData = response.data.data;
        sessionStorage.setItem('goods_rental_token', authData.token);
        sessionStorage.setItem(
          'goods_rental_user',
          JSON.stringify({
            username: authData.username,
            role: authData.role || 'ADMIN'
          })
        );
        return authData;
      }
      throw new Error(response.data?.message || 'Invalid admin credentials.');
    } catch (error) {
      if (error.status === 401 || error.response?.status === 401) {
        throw new Error(error.message || 'Invalid admin username or password.');
      }

      const errorMessage =
        error.message ||
        error.response?.data?.message ||
        'Authentication failed. Please verify backend connectivity and credentials.';
      throw new Error(errorMessage);
    }
  },

  logout: () => {
    try {
      api.post('/auth/logout', null, { _skipWakeUpGate: true, _skipColdStartRetry: true }).catch(() => {});
    } finally {
      sessionStorage.removeItem('goods_rental_token');
      sessionStorage.removeItem('goods_rental_user');
    }
  },

  getCurrentUser: () => {
    const userStr = sessionStorage.getItem('goods_rental_user');
    if (!userStr) return null;
    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  },

  isAuthenticated: () => {
    return !!sessionStorage.getItem('goods_rental_token');
  }
};

export default authService;
