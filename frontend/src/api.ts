import axios, { AxiosError } from 'axios';
import type {
  LoginRequest,
  TokenResponse,
  MenuItem,
  OrderRequest,
  OrderResponse,
} from './types';

// Create axios instance with base configuration
// In development, Vite proxy rewrites /api/* to http://localhost:8000/*
// In production, VITE_API_BASE_URL should point to the deployed backend
const api = axios.create({
  baseURL: (import.meta as any).env?.VITE_API_BASE_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add JWT token to every request
// The token is retrieved from localStorage and added as a Bearer token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for global error handling
// Automatically logout on 401 (expired/invalid token)
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Token expired or invalid - clear auth state and redirect to login
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Authentication API
export const authAPI = {
  login: async (credentials: LoginRequest): Promise<TokenResponse> => {
    // OAuth2 password flow requires form data, not JSON
    const formData = new URLSearchParams();
    formData.append('username', credentials.username);
    formData.append('password', credentials.password);

    const response = await api.post<TokenResponse>('/auth/token', formData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
    return response.data;
  },
};

// Menu API
export const menuAPI = {
  getMenu: async (): Promise<MenuItem[]> => {
    const response = await api.get<MenuItem[]>('/menu');
    return response.data;
  },
};

// Orders API
export const ordersAPI = {
  placeOrder: async (order: OrderRequest): Promise<OrderResponse> => {
    const response = await api.post<OrderResponse>('/orders', order);
    return response.data;
  },

  getOrder: async (orderId: number): Promise<OrderResponse> => {
    const response = await api.get<OrderResponse>(`/orders/${orderId}`);
    return response.data;
  },

  advanceOrderStatus: async (orderId: number): Promise<OrderResponse> => {
    const response = await api.patch<OrderResponse>(`/orders/${orderId}/status`);
    return response.data;
  },

  // Note: The backend doesn't have a "list all orders" endpoint yet
  // In a production system, we'd add GET /orders with pagination and filtering
  // For now, customers will only see orders they've placed via direct ID lookup
};

export default api;
