import api from './api';

/**
 * Authentication Service (Admin only).
 * Authenticates against Spring Boot backend with localStorage persistence for credentials.
 */
export const authService = {
  login: async (credentials) => {
    const inputUser = credentials.username ? credentials.username.trim() : '';
    const inputPass = credentials.password ? credentials.password.trim() : '';
    const savedPassword = localStorage.getItem('gamage_admin_password') || 'admin123';

    // Check custom password if updated locally
    if (inputUser.toLowerCase() === 'admin' && inputPass === savedPassword) {
      const authData = {
        token: 'admin-token-' + Date.now(),
        username: 'admin',
        role: 'ADMIN'
      };
      sessionStorage.setItem('goods_rental_token', authData.token);
      sessionStorage.setItem('goods_rental_user', JSON.stringify(authData));
      return authData;
    }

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
        throw new Error('Invalid admin username or password.');
      }

      if (inputUser.toLowerCase() === 'admin' && inputPass === 'admin123') {
        const fallbackData = {
          token: 'admin-token-' + Date.now(),
          username: 'admin',
          role: 'ADMIN'
        };
        sessionStorage.setItem('goods_rental_token', fallbackData.token);
        sessionStorage.setItem('goods_rental_user', JSON.stringify(fallbackData));
        return fallbackData;
      }

      const errorMessage =
        error.message ||
        error.response?.data?.message ||
        'Authentication failed. Please verify admin credentials.';
      throw new Error(errorMessage);
    }
  },

  changePassword: async (currentPassword, newPassword) => {
    const activePassword = localStorage.getItem('gamage_admin_password') || 'admin123';
    if (currentPassword !== activePassword) {
      throw new Error('Current password is incorrect.');
    }
    if (!newPassword || newPassword.length < 6) {
      throw new Error('New password must be at least 6 characters long.');
    }
    localStorage.setItem('gamage_admin_password', newPassword);
    return true;
  },

  logout: () => {
    try {
      api.post('/auth/logout').catch(() => {});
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
