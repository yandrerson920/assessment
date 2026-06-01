// TypeScript interfaces matching the backend API contracts
// This ensures type safety across the frontend-backend boundary

export interface LoginRequest {
  username: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface User {
  username: string;
  role: 'manager' | 'customer';
}

export interface MenuVariation {
  name: string;
  price_change: number;
}

export interface MenuItem {
  product: string;
  base_price: number;
  variations: MenuVariation[];
}

export interface OrderItemRequest {
  product: string;
  variation: string;
}

export interface OrderRequest {
  items: OrderItemRequest[];
}

export interface OrderItemResponse {
  product_name: string;
  variation: string;
  base_price: number;
  variation_price: number;
  item_price: number;
}

export type OrderStatus = 'Waiting' | 'Preparation' | 'Ready' | 'Delivered';

export interface OrderResponse {
  id: number;
  status: OrderStatus;
  items: OrderItemResponse[];
  total_price: number;
  created_at: string;
}

// Frontend-only types for cart management
export interface CartItem {
  product: string;
  variation: string;
  basePrice: number;
  variationPrice: number;
  itemPrice: number;
}
