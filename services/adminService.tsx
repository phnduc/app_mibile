// ========== ADMIN SERVICE ==========
// Quản lý Dashboard, Đơn Hàng, Tồn Kho, Nhân Viên, Voucher

export interface Order {
  orderId: string;
  items: any[];
  totalAmount: number;
  paymentMethod: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  assignedTo: { id: number; name: string } | null;
  notes: string;
}

export interface Employee {
  id: number;
  name: string;
  role: string;
  status: 'ONLINE' | 'OFFLINE';
  ordersCompleted: number;
  statusColor?: string;
}

export interface Voucher {
  id: number;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  active: boolean;
  usedCount: number;
  createdAt?: string;
}

interface AdminDatabase {
  orders: Order[];
  employees: Employee[];
  vouchers: Voucher[];
  revenue: { today: number; thisWeek: number; thisMonth: number; totalOrders: number; };
}

const adminDatabase: AdminDatabase = {
  orders: [],
  employees: [
    { id: 1, name: 'Nguyễn Văn A', role: 'Barista', status: 'ONLINE', ordersCompleted: 24 },
    { id: 2, name: 'Trần Thị B', role: 'Barista', status: 'ONLINE', ordersCompleted: 18 },
    { id: 3, name: 'Phạm Minh C', role: 'Barista', status: 'OFFLINE', ordersCompleted: 12 },
  ] as Employee[],
  vouchers: [
    { id: 1, code: 'COFFEE20', type: 'percent', value: 20, active: true, usedCount: 45 },
    { id: 2, code: 'NEWUSER', type: 'fixed', value: 50000, active: true, usedCount: 32 },
    { id: 3, code: 'FREESHIP', type: 'fixed', value: 15000, active: true, usedCount: 67 },
  ] as Voucher[],
  revenue: {
    today: 0,
    thisWeek: 0,
    thisMonth: 0,
    totalOrders: 0
  }
};

// ========== DASHBOARD STATS ==========
export const getDashboardStats = () => {
  return {
    totalRevenue: adminDatabase.revenue.today,
    totalOrders: adminDatabase.revenue.totalOrders,
    totalEmployees: adminDatabase.employees.length,
    onlineEmployees: adminDatabase.employees.filter(e => e.status === 'ONLINE').length,
    activeVouchers: adminDatabase.vouchers.filter(v => v.active).length,
    stats: {
      today: adminDatabase.revenue.today,
      week: adminDatabase.revenue.thisWeek,
      month: adminDatabase.revenue.thisMonth,
      orders: adminDatabase.revenue.totalOrders
    }
  };
};

// ========== QUẢN LÝ ĐƠN HÀNG ==========
export const getOrders = (filter: string = 'all'): Order[] => {
  if (filter === 'all') return adminDatabase.orders;
  return adminDatabase.orders.filter(o => o.status === filter);
};

export const updateOrderStatus = (orderId: string, newStatus: string): { success: boolean; message: string; order?: Order } => {
  const order = adminDatabase.orders.find(o => o.orderId === orderId);
  if (order) {
    order.status = newStatus;
    order.updatedAt = new Date().toLocaleString('vi-VN');
    
    if (newStatus === 'DELIVERED') {
      adminDatabase.revenue.totalOrders += 1;
    }
    
    return { success: true, message: 'Cập nhật trạng thái thành công', order };
  }
  return { success: false, message: 'Không tìm thấy đơn hàng' };
};

export const assignOrderToEmployee = (orderId: string, employeeId: number): { success: boolean; message: string; } => {
  const order = adminDatabase.orders.find(o => o.orderId === orderId);
  const employee = adminDatabase.employees.find(e => e.id === employeeId);
  
  if (order && employee) {
    order.assignedTo = {
      id: employee.id,
      name: employee.name
    };
    order.status = 'ASSIGNED';
    return { success: true, message: `Giao cho ${employee.name}` };
  }
  return { success: false, message: 'Lỗi gán đơn hàng' };
};

// ========== QUẢN LÝ TỒN KHO ==========
export interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  minStock: number;
  category: string;
}
export const getInventory = (): InventoryItem[] => {
  return [
    { id: '1', name: 'Cà phê Muối', quantity: 45, minStock: 20, category: 'Cà phê Việt' },
    { id: '2', name: 'Bạc Xỉu', quantity: 38, minStock: 20, category: 'Cà phê Việt' },
    { id: '3', name: 'Caramel Macchiato', quantity: 25, minStock: 15, category: 'Cà phê Máy' },
    { id: '4', name: 'Espresso', quantity: 55, minStock: 30, category: 'Cà phê Máy' },
    { id: '5', name: 'Cà phê Đen Đá', quantity: 38, minStock: 20, category: 'Cà phê Việt' },
    { id: '6', name: 'Cà phê Sữa Đá', quantity: 32, minStock: 20, category: 'Cà phê Việt' },
    { id: '7', name: 'Cappuccino', quantity: 20, minStock: 15, category: 'Cà phê Máy' },
    { id: '8', name: 'Latte Art', quantity: 18, minStock: 15, category: 'Cà phê Máy' },
    { id: '9', name: 'Trà Đào Cam Sả', quantity: 45, minStock: 20, category: 'Trà' },
    { id: '10', name: 'Trà Vải Sen', quantity: 38, minStock: 20, category: 'Trà' },
    { id: '16', name: 'Bánh Quy Bơ', quantity: 50, minStock: 20, category: 'Bánh ngọt' }
  ];
};

export const updateInventory = (productId: string, newQuantity: number): { success: boolean; warning?: string; message: string; } => {
  const inventory = getInventory();
  const product = inventory.find(p => p.id === productId);
  
  if (product) {
    product.quantity = newQuantity;
    
    if (newQuantity < product.minStock) {
      return { 
        success: true, 
        warning: `⚠️ ${product.name} sắp hết hàng!`,
        message: 'Cập nhật tồn kho'
      };
    }
    
    return { success: true, message: 'Cập nhật tồn kho thành công' };
  }
  return { success: false, message: 'Sản phẩm không tìm thấy' };
};

export const getLowStockProducts = (): InventoryItem[] => {
  return getInventory().filter(p => p.quantity <= p.minStock);
};

// ========== QUẢN LÝ NHÂN VIÊN ==========
export const getEmployees = (): Employee[] => {
  return adminDatabase.employees.map(emp => ({
    ...emp,
    statusColor: emp.status === 'ONLINE' ? '#4CAF50' : '#FF9800'
  }));
};

export const updateEmployeeStatus = (employeeId: number, status: 'ONLINE' | 'OFFLINE'): { success: boolean; message: string; } => {
  const employee = adminDatabase.employees.find(e => e.id === employeeId);
  if (employee) {
    employee.status = status;
    return { success: true, message: `${employee.name} - ${status === 'ONLINE' ? 'Đi làm' : 'Nghỉ'}` };
  }
  return { success: false, message: 'Không tìm thấy nhân viên' };
};

export const completeOrderByEmployee = (employeeId: number): { success: boolean; message?: string; } => {
  const employee = adminDatabase.employees.find(e => e.id === employeeId);
  if (employee) {
    employee.ordersCompleted += 1;
    return { success: true, message: `${employee.name}: +1 đơn` };
  }
  return { success: false };
};

// ========== CÀI ĐẶT VOUCHER ==========
export const getVouchers = (): Voucher[] => {
  return adminDatabase.vouchers;
};

export const createVoucher = (code: string, type: 'percent' | 'fixed', value: number): { success: boolean; message: string; voucher?: Voucher } => {
  const exists = adminDatabase.vouchers.find(v => v.code === code);
  
  if (exists) {
    return { success: false, message: 'Mã voucher đã tồn tại' };
  }
  
  const newVoucher: Voucher = {
    id: (adminDatabase.vouchers.length > 0 ? Math.max(...adminDatabase.vouchers.map(v => v.id)) : 0) + 1,
    code: code,
    type: type, // 'percent' hoặc 'fixed'
    value: value,
    active: true,
    createdAt: new Date().toLocaleString('vi-VN'),
    usedCount: 0
  };
  
  adminDatabase.vouchers.push(newVoucher);
  return { success: true, message: `Tạo voucher ${code} thành công`, voucher: newVoucher };
};

export const toggleVoucher = (voucherId: number): { success: boolean; message: string; } => {
  const voucher = adminDatabase.vouchers.find(v => v.id === voucherId);
  
  if (voucher) {
    voucher.active = !voucher.active;
    return { success: true, message: `Voucher ${voucher.code} ${voucher.active ? 'kích hoạt' : 'tắt'}` };
  }
  return { success: false, message: 'Voucher không tìm thấy' };
};

export const deleteVoucher = (voucherId: number): { success: boolean; message: string; } => {
  const index = adminDatabase.vouchers.findIndex(v => v.id === voucherId);
  
  if (index > -1) {
    const deleted = adminDatabase.vouchers.splice(index, 1);
    return { success: true, message: `Xóa voucher ${deleted[0].code}` };
  }
  return { success: false, message: 'Voucher không tìm thấy' };
};

// ========== BÁO CÁO DOANH THU ==========
export const getRevenueReport = () => {
  return {
    today: { revenue: 2450000, orders: 12, avgOrder: 204167 },
    thisWeek: { revenue: 15680000, orders: 78, avgOrder: 201027 },
    thisMonth: { revenue: 58900000, orders: 289, avgOrder: 203804 },
    topProducts: [
      { name: 'Cà phê Đen Đá', sold: 89, revenue: 2225000 },
      { name: 'Cappuccino', sold: 65, revenue: 2925000 },
      { name: 'Bạc Xỉu', sold: 58, revenue: 1682000 },
      { name: 'Latte Art', sold: 45, revenue: 2025000 },
      { name: 'Tiramisu', sold: 38, revenue: 1862000 }
    ],
    topVouchers: [
      { code: 'FREESHIP', used: 67, revenue: 1005000 },
      { code: 'COFFEE20', used: 45, revenue: 1350000 },
      { code: 'NEWUSER', used: 32, revenue: 1600000 }
    ]
  };
};

// ========== QUẢN LÝ TRẠNG THÁI ĐƠN HÀNG ==========
export interface OrderStatus {
  value: string;
  label: string;
  color: string;
}

export const getOrderStatuses = (): OrderStatus[] => {
  return [
    { value: 'PENDING', label: '⏳ Chờ xác nhận', color: '#FF9800' },
    { value: 'CONFIRMED', label: '✅ Đã xác nhận', color: '#2196F3' },
    { value: 'ASSIGNED', label: '👨‍🍳 Giao cho nhân viên', color: '#9C27B0' },
    { value: 'COOKING', label: '🔥 Đang pha', color: '#FF5722' },
    { value: 'READY', label: '📦 Sẵn sàng giao', color: '#4CAF50' },
    { value: 'DELIVERING', label: '🚗 Đang giao', color: '#00BCD4' },
    { value: 'DELIVERED', label: '✨ Đã giao', color: '#8BC34A' },
    { value: 'CANCELLED', label: '❌ Hủy', color: '#F44336' }
  ];
};

// ========== THÊM ĐƠN HÀNG VÀO DATABASE ==========
export const addOrderToDatabase = (order: any): Order => {
  const adminOrder: Order = {
    orderId: order.orderId,
    items: order.items,
    totalAmount: order.totalAmount,
    paymentMethod: order.paymentMethod,
    customerName: order.customerInfo.name,
    customerPhone: order.customerInfo.phone,
    customerAddress: order.customerInfo.address,
    status: 'CONFIRMED',
    createdAt: new Date().toLocaleString('vi-VN'),
    updatedAt: new Date().toLocaleString('vi-VN'),
    assignedTo: null,
    notes: order.customerInfo.orderNote || ''
  };
  
  adminDatabase.orders.push(adminOrder);
  
  // Cập nhật doanh thu
  adminDatabase.revenue.today += order.totalAmount;
  
  return adminOrder;
};
