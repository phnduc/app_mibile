import { NativeModules, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CartItem } from '../App';
import type { CustomerInfo } from './paymentService';

export interface Voucher {
  id: number;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  active: boolean;
  usedCount: number;
  createdAt?: string;
}

export interface AuthUser {
  email: string;
  name: string;
  joinDate?: string;
}

const DEFAULT_VOUCHERS: Voucher[] = [
  { id: 1, code: 'COFFEE20', type: 'percent', value: 20, active: true, usedCount: 45 },
  { id: 2, code: 'NEWUSER', type: 'fixed', value: 50000, active: true, usedCount: 32 },
  { id: 3, code: 'FREESHIP', type: 'fixed', value: 15000, active: true, usedCount: 67 },
];

const LOCAL_ORDERS_KEY = 'coffeeapp_local_orders';

export interface Order {
  orderId: string;
  items: CartItem[];
  subtotal: number;
  onlineDiscount: number;
  pastryDiscount: number;
  voucherCode: string;
  discount: number;
  shippingFee: number;
  totalAmount: number;
  paymentMethod: string;
  customerInfo: CustomerInfo;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  status: string;
  createdAt: string;
  estimatedDeliveryTime: string;
}

export interface CreateOrderPayload {
  orderId: string;
  items: CartItem[];
  subtotal: number;
  onlineDiscount: number;
  pastryDiscount: number;
  voucherCode: string;
  discount: number;
  shippingFee: number;
  totalAmount: number;
  paymentMethod: string;
  customerInfo: CustomerInfo;
  status?: string;
  estimatedDeliveryTime?: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  name: string;
}

async function loadLocalOrders(): Promise<Order[]> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_ORDERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

const expoApiBaseUrl = (globalThis as any)?.process?.env?.EXPO_PUBLIC_API_BASE_URL;

function getDevServerHost(): string | null {
  const scriptURL =
    NativeModules?.SourceCode?.scriptURL ||
    NativeModules?.PlatformConstants?.scriptURL ||
    '';

  if (typeof scriptURL !== 'string' || scriptURL.length === 0) {
    return null;
  }

  const match = scriptURL.match(/https?:\/\/([^/:]+)/i);
  return match?.[1] || null;
}

function resolveApiBaseUrl(): string {
  if (typeof expoApiBaseUrl === 'string' && expoApiBaseUrl.trim().length > 0) {
    return expoApiBaseUrl.trim();
  }

  if (Platform.OS === 'android') {
    const host = getDevServerHost();
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:3001/api`;
    }
    return 'http://10.0.2.2:3001/api';
  }

  if (Platform.OS === 'ios') {
    const host = getDevServerHost();
    if (host) {
      return `http://${host}:3001/api`;
    }
  }

  return 'http://localhost:3001/api';
}

export const API_BASE_URL = resolveApiBaseUrl();
console.log('CoffeeApp API_BASE_URL:', API_BASE_URL);

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  let response: Response;

  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
      ...options,
    });
  } catch (error) {
    throw new Error(`Cannot reach backend at ${url}: ${(error as Error).message}`);
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const errorData = await response.json();
      message = errorData.message || message;
    } catch {
      // Ignore non-JSON error bodies.
    }
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export async function fetchVouchers(): Promise<Voucher[]> {
  try {
    return await request<Voucher[]>('/vouchers');
  } catch (error) {
    console.warn('Falling back to local vouchers:', error);
    return DEFAULT_VOUCHERS;
  }
}

export async function fetchOrders(customerName?: string): Promise<Order[]> {
  const query = customerName
    ? `?customerName=${encodeURIComponent(customerName)}`
    : '';

  try {
    return await request<Order[]>(`/orders${query}`);
  } catch (error) {
    console.warn('Falling back to local orders:', error);
    const localOrders = await loadLocalOrders();
    if (!customerName) {
      return localOrders;
    }
    return localOrders.filter((order) => order.customerName === customerName);
  }
}

export async function createOrder(payload: CreateOrderPayload): Promise<{ success: boolean; orderId: string }> {
  return request<{ success: boolean; orderId: string }>('/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function registerUser(payload: RegisterPayload): Promise<{ success: boolean; user: AuthUser }> {
  return request<{ success: boolean; user: AuthUser }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginUser(email: string, password: string): Promise<{ success: boolean; user: AuthUser }> {
  return request<{ success: boolean; user: AuthUser }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}
