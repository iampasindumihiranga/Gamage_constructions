import axios from 'axios';

// Centralized Axios instance pointing to Spring Boot backend
const normalizeApiBaseUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return 'http://localhost:8080/api';
  }
  let url = rawUrl.trim().replace(/\/+$/, '');
  if (!url.endsWith('/api')) {
    url = `${url}/api`;
  }
  return url;
};

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
});

// Request interceptor: attach authentication token if available
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem('goods_rental_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor: normalize error messages across status codes
api.interceptors.response.use(
  (response) => {
    // Backend standard ApiResponse returns { success: true, message: "...", data: ... }
    return response;
  },
  (error) => {
    let errorMessage = 'An unexpected network error occurred. Please verify backend server.';

    if (error.response) {
      const { status, data } = error.response;
      
      if (data && data.message) {
        errorMessage = data.message;
      } else {
        switch (status) {
          case 400:
            errorMessage = 'Invalid request parameters or validation failed.';
            break;
          case 401:
            errorMessage = 'Authentication required. Please log in.';
            // Clean up session if token expired
            sessionStorage.removeItem('goods_rental_token');
            sessionStorage.removeItem('goods_rental_user');
            break;
          case 403:
            errorMessage = 'Access denied. You do not have permission for this action.';
            break;
          case 404:
            errorMessage = 'Requested resource not found on server.';
            break;
          case 409:
            errorMessage = 'Conflict: Record already exists or database constraint violated.';
            break;
          case 500:
            errorMessage = 'Internal server error occurred in backend.';
            break;
          case 503:
            errorMessage = 'Database or backend service is currently unavailable.';
            break;
          default:
            errorMessage = `Request failed with status code ${status}.`;
        }
      }
    } else if (error.request) {
      errorMessage = 'Unable to reach backend server at ' + API_BASE_URL + '. Check if Spring Boot is running on port 8080.';
    }

    const err = new Error(errorMessage);
    err.status = error.response?.status;
    err.data = error.response?.data;
    err.raw = error;
    return Promise.reject(err);
  }
);

export default api;
export { API_BASE_URL };
