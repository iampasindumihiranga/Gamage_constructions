import api, { wakeUpBackend } from './api';

/**
 * Authentication Service (Admin only).
<<<<<<< HEAD
 * Wakes up the Render backend on cold start and authenticates against Spring Boot.
=======
 * Authenticates and persists password changes against the Spring Boot backend / MongoDB.
>>>>>>> 7cf133d9acb62b220002c0fb8fc730be178d4297
 */
export const authService = {
  login: async (credentials) => {
    const inputUser = credentials.username ? credentials.username.trim() : '';
    const inputPass = credentials.password ? credentials.password.trim() : '';
<<<<<<< HEAD
    const customSavedPassword = localStorage.getItem('gamage_admin_password');

    // Wait for Render free-tier backend to finish cold-starting (~1 min) before authenticating
    await wakeUpBackend();

    // Check custom password if explicitly updated locally via Settings -> Change Password
    if (inputUser.toLowerCase() === 'admin' && customSavedPassword && inputPass === customSavedPassword) {
      const authData = {
        token: 'admin-token-' + Date.now(),
        username: 'admin',
        role: 'ADMIN'
      };
      sessionStorage.setItem('goods_rental_token', authData.token);
      sessionStorage.setItem('goods_rental_user', JSON.stringify(authData));
      return authData;
    }
=======

    // Clear any legacy localStorage password from older builds
    localStorage.removeItem('gamage_admin_password');
>>>>>>> 7cf133d9acb62b220002c0fb8fc730be178d4297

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
<<<<<<< HEAD
        throw new Error('Invalid admin username or password.');
=======
        throw new Error(error.message || 'Invalid admin username or password.');
>>>>>>> 7cf133d9acb62b220002c0fb8fc730be178d4297
      }

      const errorMessage =
        error.message ||
        error.response?.data?.message ||
        'Authentication failed. Please verify backend connectivity and credentials.';
      throw new Error(errorMessage);
    }
  },

  changePassword: async (currentPassword, newPassword) => {
    if (!currentPassword || !currentPassword.trim()) {
      throw new Error('Current password is required.');
    }
    if (!newPassword || newPassword.trim().length < 6) {
      throw new Error('New password must be at least 6 characters long.');
    }

    const currentUser = authService.getCurrentUser();
    if (!currentUser?.username) {
      throw new Error('User session not found. Please log in again.');
    }
    const response = await api.post('/auth/change-password', {
      username: currentUser.username,
      currentPassword: currentPassword.trim(),
      newPassword: newPassword.trim()
    });

    if (response && response.data && response.data.success) {
      localStorage.removeItem('gamage_admin_password');
      return true;
    }
    throw new Error(response.data?.message || 'Failed to update password.');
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
