export type UserRole = "user" | "admin" | "owner";

export interface User {
  id: string;
  email: string;
  username: string;
  role: UserRole;
  is_verified: boolean;
  auth_provider?: string;
  created_at?: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface RegisterResponse {
  message: string;
  id: string;
  email: string;
  username: string;
  email_token: string;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  description?: string | null;
  category_id?: number | null;
  stock_quantity?: number | null;
  image_url?: string | null;
  is_active?: boolean | null;
}

export interface ProductCreateInput {
  name: string;
  description: string;
  price: number;
  category_id: number;
  stock_quantity: number;
  image_url: string;
}

export interface ProductUpdateInput {
  name?: string;
  description?: string;
  price?: number;
  image_url?: string;
  stock_quantity?: number;
  category_id?: number;
  is_active?: boolean;
}

export interface Category {
  id: number;
  name: string;
  description?: string | null;
  is_archived: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "FAILED";

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  price_at_purchase: number;
}

export interface Order {
  id: string;
  user_id: string;
  status: OrderStatus;
  total_amount: number;
  created_at: string;
  updated_at?: string;
  items?: OrderItem[];
}

export type PageView = "shop" | "orders" | "account" | "admin";
