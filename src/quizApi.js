import axios from 'axios';
import { API_URL } from './Constants/File';

export const api = axios.create({ baseURL: API_URL });
api.interceptors.request.use((config) => {
  const path = config.url || '';
  const token = path.startsWith('/admin/') || path.startsWith('/auth/admin/') ? localStorage.getItem('adminToken') : path.startsWith('/student/') ? sessionStorage.getItem('studentToken') : null;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
export const message = (error) => {
  if (error.response?.status === 404) {
    const path = `${error.config?.baseURL || API_URL}${error.config?.url || ''}`;
    return `The backend endpoint was not found (${path}). Point REACT_APP_API_URL at the updated Assignment Hub backend and redeploy it.`;
  }
  return error.response?.data?.Error || error.message || 'Request failed';
};
