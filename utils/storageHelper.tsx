import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CartItem, Address, PaymentMethod } from '../App';

// ========== INTERFACES ==========
interface UserPreferences {
  darkMode: boolean;
  language: string;
}

export interface RatingData {
  productId: string;
  stars: number;
  review: string;
  date: string;
}

interface RatingsList {
  [productId: string]: RatingData;
}

interface UserProfile {
  name: string;
  email: string;
  // add other profile fields here
}


// ========== STORAGE KEYS ==========
const STORAGE_KEYS = {
  CART: 'coffeeapp_cart',
  USER_PROFILE: 'coffeeapp_user_profile',
  USER_PREFERENCES: 'coffeeapp_user_preferences',
  USER_RATINGS: 'coffeeapp_user_ratings',
  USER_ADDRESSES: 'coffeeapp_user_addresses',
  USER_PAYMENTS: 'coffeeapp_user_payments',
  ORDERS_HISTORY: 'coffeeapp_orders_history',
  DARK_MODE: 'coffeeapp_dark_mode',
  LANGUAGE: 'coffeeapp_language',
};

// ========== CART OPERATIONS ==========
export const saveCart = async (cart: CartItem[]): Promise<boolean> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
    return true;
  } catch (error) {
    console.error('Lỗi lưu giỏ hàng:', error);
    return false;
  }
};

export const loadCart = async (): Promise<CartItem[]> => {
  try {
    const cartJSON = await AsyncStorage.getItem(STORAGE_KEYS.CART);
    return cartJSON ? JSON.parse(cartJSON) : [];
  } catch (error) {
    console.error('Lỗi tải giỏ hàng:', error);
    return [];
  }
};

// ========== USER PROFILE OPERATIONS ==========
export const saveUserProfile = async (profile: UserProfile): Promise<boolean> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(profile));
    return true;
  } catch (error) {
    console.error('Lỗi lưu profile:', error);
    return false;
  }
};

export const loadUserProfile = async (): Promise<UserProfile | null> => {
  try {
    const profileJSON = await AsyncStorage.getItem(STORAGE_KEYS.USER_PROFILE);
    return profileJSON ? JSON.parse(profileJSON) : null;
  } catch (error) {
    console.error('Lỗi tải profile:', error);
    return null;
  }
};

// ========== USER PREFERENCES ==========
export const savePreferences = async (preferences: UserPreferences): Promise<boolean> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.USER_PREFERENCES, JSON.stringify(preferences));
    return true;
  } catch (error) {
    console.error('Lỗi lưu preferences:', error);
    return false;
  }
};

export const loadPreferences = async (): Promise<UserPreferences> => {
  try {
    const prefsJSON = await AsyncStorage.getItem(STORAGE_KEYS.USER_PREFERENCES);
    const defaultPrefs = { darkMode: false, language: 'Tiếng Việt' };
    return prefsJSON ? { ...defaultPrefs, ...JSON.parse(prefsJSON) } : defaultPrefs;
  } catch (error) {
    console.error('Lỗi tải preferences:', error);
    return { darkMode: false, language: 'Tiếng Việt' };
  }
};

// ========== RATINGS OPERATIONS ==========
export const saveRating = async (productId: string, rating: RatingData): Promise<boolean> => {
  try {
    const ratingsJSON = await AsyncStorage.getItem(STORAGE_KEYS.USER_RATINGS);
    const ratingsList: RatingsList = ratingsJSON ? JSON.parse(ratingsJSON) : {};
    ratingsList[productId] = rating;
    await AsyncStorage.setItem(STORAGE_KEYS.USER_RATINGS, JSON.stringify(ratingsList));
    return true;
  } catch (error) {
    console.error('Lỗi lưu đánh giá:', error);
    return false;
  }
};

export const loadRatings = async (): Promise<RatingsList> => {
  try {
    const ratingsJSON = await AsyncStorage.getItem(STORAGE_KEYS.USER_RATINGS);
    return ratingsJSON ? JSON.parse(ratingsJSON) : {};
  } catch (error) {
    console.error('Lỗi tải đánh giá:', error);
    return {};
  }
};

export const getRating = async (productId: string): Promise<RatingData | null> => {
  try {
    const ratingsJSON = await AsyncStorage.getItem(STORAGE_KEYS.USER_RATINGS);
    const ratingsList: RatingsList = ratingsJSON ? JSON.parse(ratingsJSON) : {};
    return ratingsList[productId] || null;
  } catch (error) {
    console.error('Lỗi lấy đánh giá:', error);
    return null;
  }
};

// ========== ADDRESSES OPERATIONS ==========
export const saveAddresses = async (addresses: Address[]): Promise<boolean> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.USER_ADDRESSES, JSON.stringify(addresses));
    return true;
  } catch (error) {
    console.error('Lỗi lưu địa chỉ:', error);
    return false;
  }
};

export const loadAddresses = async (): Promise<Address[]> => {
  try {
    const addressesJSON = await AsyncStorage.getItem(STORAGE_KEYS.USER_ADDRESSES);
    return addressesJSON ? JSON.parse(addressesJSON) : [];
  } catch (error) {
    console.error('Lỗi tải địa chỉ:', error);
    return [];
  }
};

// ========== PAYMENT METHODS OPERATIONS ==========
export const savePaymentMethods = async (methods: PaymentMethod[]): Promise<boolean> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.USER_PAYMENTS, JSON.stringify(methods));
    return true;
  } catch (error) {
    console.error('Lỗi lưu phương thức thanh toán:', error);
    return false;
  }
};

export const loadPaymentMethods = async (): Promise<PaymentMethod[]> => {
  try {
    const methodsJSON = await AsyncStorage.getItem(STORAGE_KEYS.USER_PAYMENTS);
    return methodsJSON ? JSON.parse(methodsJSON) : [];
  } catch (error) {
    console.error('Lỗi tải phương thức thanh toán:', error);
    return [];
  }
};

// ========== CLEAR ALL DATA ==========
export const clearAllData = async () => {
  try {
    await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
    return true;
  } catch (error) {
    console.error('Lỗi xóa dữ liệu:', error);
    return false;
  }
};
