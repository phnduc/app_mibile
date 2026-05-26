import axios from 'axios';
import type { Voucher } from './backendApi';
import type { CartItem } from '../App';

// ========== INTERFACES ==========
interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
}

interface InventoryLog {
  productId: string;
  productName: string;
  action: 'SOLD';
  quantity: number;
  timestamp: string;
}

export interface CustomerInfo {
  name: string;
  phone: string;
  address: string;
  orderNote: string;
  email: string;
}

interface CustomerHistoryItem {
  customerName: string;
  totalSpent: number;
  orderId: string;
  timestamp: string;
}

interface Order {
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
  status: string;
  createdAt: string;
  estimatedDeliveryTime: string;
}

// Giả lập Database
const mockDatabase = {
  orders: [] as Order[],
  payments: [] as any[],
  inventory: [
    { id: '1', name: 'Cà phê Muối', quantity: 50 },
    { id: '2', name: 'Bạc Xỉu', quantity: 45 },
    { id: '3', name: 'Caramel Macchiato', quantity: 30 },
    { id: '4', name: 'Espresso', quantity: 60 },
    { id: '5', name: 'Cà phê Đen Đá', quantity: 40 },
    { id: '6', name: 'Cà phê Sữa Đá', quantity: 35 },
    { id: '7', name: 'Cappuccino', quantity: 25 },
    { id: '8', name: 'Latte Art', quantity: 20 },
    { id: '9', name: 'Trà Đào Cam Sả', quantity: 50 },
    { id: '10', name: 'Trà Vải Sen', quantity: 40 },
    { id: '11', name: 'Trà Dâu Đông Du', quantity: 35 },
    { id: '12', name: 'Croissant Bơ', quantity: 30 },
    { id: '13', name: 'Tiramisu', quantity: 20 },
    { id: '14', name: 'Mousse Chanh Dây', quantity: 25 },
    { id: '15', name: 'Bánh Phô Mai', quantity: 15 },
    { id: '16', name: 'Bánh Quy Bơ', quantity: 50 }
  ] as InventoryItem[],
  inventoryLogs: [] as InventoryLog[],
  customerHistory: [] as CustomerHistoryItem[]
};

// ========== HỘI THOẠI KIỂM TRA TỒN KHO ==========
const validateAndReserveInventory = (products: CartItem[]): { success: boolean; message?: string } => {
  const aggregated: { [key: string]: number } = {};
  for (let item of products) {
    aggregated[item.id] = (aggregated[item.id] || 0) + item.quantity;
  }
  for (let id in aggregated) {
    const stock = mockDatabase.inventory.find(inv => inv.id === id);
    if (!stock || stock.quantity < aggregated[id]) {
      return {
        success: false,
        message: `Sản phẩm "${stock?.name || id}" không đủ tồn kho. Chỉ còn ${stock?.quantity || 0}`
      };
    }
  }
  return { success: true };
};

// ========== TÍNH TOÁN GIẢM GIÁ ==========
const calculateDiscount = (
  voucherCode: string,
  vouchers: Voucher[]
): Voucher | { type: string; value: number } => {
  if (!voucherCode) return { type: 'none', value: 0 };
  const cleanCode = voucherCode.trim().toUpperCase();
  const activeVouchers = vouchers.filter(v => v.active);
  const v = activeVouchers.find(v => v.code === cleanCode);
  return v || { type: 'none', value: 0 };
};

// ========== XỬ LÝ THANH TOÁN ==========
export const processPayment = async (
  cart: CartItem[],
  customerInfo: CustomerInfo,
  paymentMethod: string,
  voucherCode: string,
  vouchers: Voucher[] = []
): Promise<{ success: boolean; orderId?: string; totalAmount?: number; message?: string; error?: string }> => {
  try {
    // Bước 1: Kiểm tra tồn kho
    const inventoryCheck = validateAndReserveInventory(cart);
    if (!inventoryCheck.success) {
      return { success: false, error: inventoryCheck.message };
    }

    // Bước 2: Tính toán chi phí
    const rawTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const coffeeCount = cart.filter(item => item.category && item.category.includes('Cà phê')).reduce((sum, item) => sum + item.quantity, 0);
    const freePastryCount = Math.floor(coffeeCount / 2);
    const specificPastryQty = cart.filter(item => item.id === '16' && item.price > 0).reduce((sum, item) => sum + item.quantity, 0);
    const discountedPastries = Math.min(freePastryCount, specificPastryQty);
    const pastryDiscount = discountedPastries * 15000;

    const subtotalAfterPastry = rawTotal - pastryDiscount;
    const onlineDiscount = Math.floor(subtotalAfterPastry * 0.1);
    const subtotalAfterOnline = Math.max(0, subtotalAfterPastry - onlineDiscount);

    const voucherDiscount = calculateDiscount(voucherCode, vouchers);
    let discountAmount: number = 0;

    if (voucherDiscount.type === 'percent') {
      discountAmount = Math.floor(subtotalAfterOnline * voucherDiscount.value / 100);
    } else if (voucherDiscount.type === 'fixed') {
      discountAmount = voucherDiscount.value > subtotalAfterOnline
        ? subtotalAfterOnline
        : (voucherDiscount.value as number);
    }

    const shippingFee = rawTotal > 0 ? 15000 : 0;
    const finalTotal = subtotalAfterOnline - discountAmount + shippingFee;

    // Bước 3: Xử lý thanh toán
    // MoMo và VietQR: user đã xác nhận chuyển khoản thủ công → luôn thành công
    // COD: thanh toán khi nhận hàng → luôn thành công
    const paymentSuccessMsg =
      paymentMethod === 'momo'   ? 'Đã xác nhận thanh toán qua Ví MoMo' :
      paymentMethod === 'vietqr' ? 'Đã xác nhận thanh toán qua QR Code' :
                                   'Chờ thanh toán khi giao hàng (COD)';

    // Bước 4: TRỪ TỒN KHO
    for (let item of cart) {
      const stockIndex = mockDatabase.inventory.findIndex(inv => inv.id === item.id);
      if (stockIndex >= 0) {
        mockDatabase.inventory[stockIndex].quantity -= item.quantity;
        mockDatabase.inventoryLogs.push({
          productId: item.id,
          productName: item.name,
          action: 'SOLD',
          quantity: item.quantity,
          timestamp: new Date().toLocaleString('vi-VN')
        });
      }
    }

    // Bước 5: LƯU LỊCH SỬ ĐƠN HÀNG
    const now = new Date();
    const dateStr = now.getDate().toString().padStart(2, '0') + (now.getMonth() + 1).toString().padStart(2, '0');
    const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    const orderId = `CF-${dateStr}-${randomSuffix}`;
    const order: Order = {
      orderId,
      items: cart,
      subtotal: rawTotal,
      onlineDiscount,
      pastryDiscount,
      voucherCode,
      discount: discountAmount,
      shippingFee,
      totalAmount: finalTotal,
      paymentMethod,
      customerInfo,
      status: 'CONFIRMED',
      createdAt: new Date().toLocaleString('vi-VN'),
      estimatedDeliveryTime: '30 phút'
    };

    mockDatabase.orders.push(order);

    mockDatabase.customerHistory.push({
      customerName: customerInfo.name,
      totalSpent: finalTotal,
      orderId,
      timestamp: new Date().toLocaleString('vi-VN')
    });

    return {
      success: true,
      orderId,
      totalAmount: finalTotal,
      message: paymentSuccessMsg
    };

  } catch (error) {
    console.error('Lỗi thanh toán:', error);
    return { success: false, error: 'Có lỗi xảy ra khi xử lý thanh toán' };
  }
};

// ========== GỬI THÔNG BÁO CHO NHÂN VIÊN PHA CHẾ ==========
interface BaristaOrderInfo {
  orderId: string;
  items: CartItem[];
  customerInfo: CustomerInfo;
  createdAt: string;
}

export const sendNotificationToBarista = (order: BaristaOrderInfo) => {
  const itemsSummary = order.items.map(item => `${item.quantity}x ${item.name}`).join(', ');
  const notification = {
    title: `🆕 ĐƠN HÀNG MỚI #${order.orderId}`,
    body: itemsSummary,
    data: {
      orderId: order.orderId,
      totalItems: order.items.reduce((sum, item) => sum + item.quantity, 0),
      customerName: order.customerInfo.name,
      customerNote: order.customerInfo.orderNote || 'Không có ghi chú',
      timestamp: order.createdAt
    }
  };
  console.log('📢 THÔNG BÁO NHÂN VIÊN PHA CHẾ:', notification);
  return notification;
};

// ========== GỬI THÔNG BÁO CHO KHÁCH HÀNG ==========
interface CustomerOrderInfo {
  orderId: string;
  items: CartItem[];
  totalAmount: number;
  estimatedDeliveryTime: string;
}

export const sendCustomerNotification = (order: CustomerOrderInfo) => {
  const notification = {
    title: '✅ ĐƠN HÀNG ĐÃ XÁC NHẬN',
    body: `Đơn hàng #${order.orderId} sẽ được giao trong ${order.estimatedDeliveryTime}`,
    message: `SMS: Coffee Shop: Đơn hàng #${order.orderId} đã được xác nhận. Sẽ giao trong 30 phút. Cảm ơn bạn!`,
    email: `Email: Xác nhận đơn hàng #${order.orderId} - Tổng tiền: ${order.totalAmount.toLocaleString()}đ`
  };
  console.log('📧 THÔNG BÁO KHÁCH HÀNG:', notification);
  return notification;
};

// ========== LẤY LỊCH SỬ ĐƠN HÀNG ==========
export const getOrderHistory = () => {
  return mockDatabase.orders;
};

// ========== LẤY LỊCH SỬ TỒN KHO ==========
export const getInventoryLogs = () => {
  return mockDatabase.inventoryLogs;
};

// ========== LẤY THÔNG TIN KHÁCH HÀNG ==========
export const getCustomerHistory = () => {
  return mockDatabase.customerHistory;
};

// ========== LẤY TỒNG KHO HIỆN TẠI ==========
export const getCurrentInventory = () => {
  return mockDatabase.inventory;
};
