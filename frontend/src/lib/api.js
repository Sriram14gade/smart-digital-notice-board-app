import axios from 'axios';

export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');
export const api = axios.create({ baseURL: `${API_URL}/api`, timeout: 12000 });
export const authHeader = (token) => ({ Authorization: `Bearer ${token}` });
export const emptyNoticeForm = {
  title: '', content: '', category: 'General', department: 'All Departments', expiryDate: '', attachmentUrl: ''
};
