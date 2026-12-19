// client/src/services/api.js
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const API = axios.create({
  baseURL: `${API_BASE}/api`,
});

// const API = axios.create({
//   baseURL: 'http://localhost:5000/api'
// });

// Attach JWT to every outgoing request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('nivesh_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle expired/invalid tokens automatically
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('nivesh_token');
      localStorage.removeItem('nivesh_user');
    }
    return Promise.reject(error);
  }
);

export default API;