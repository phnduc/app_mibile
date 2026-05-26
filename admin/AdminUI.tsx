// ========== ADMIN UI COMPONENTS ==========
// Các component UI cho Admin Dashboard

import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, FlatList, Image, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// ========== ADMIN DASHBOARD ==========
export const renderAdminDashboard = (stats: any) => {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#111', paddingBottom: 100 }}>
      <View style={{ padding: 20 }}>
        <Text style={{ fontSize: 28, fontWeight: 'bold', color: '#fff', marginBottom: 20 }}>📊 Dashboard</Text>
        
        {/* STAT CARDS */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 }}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Doanh Thu Hôm Nay</Text>
            <Text style={styles.statValue}>{stats.stats.today?.toLocaleString() || '0'}đ</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Đơn Hàng</Text>
            <Text style={styles.statValue}>{stats.stats.orders || 0}</Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 }}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Nhân Viên Online</Text>
            <Text style={styles.statValue}>{stats.onlineEmployees || 0}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Voucher Hoạt Động</Text>
            <Text style={styles.statValue}>{stats.activeVouchers || 0}</Text>
          </View>
        </View>

        {/* WEEKLY REVENUE */}
        <View style={styles.sectionCard}>
          <Text style={{ color: '#fff', fontSize: 18, fontWeight: 'bold', marginBottom: 10 }}>📈 Doanh Thu Tuần</Text>
          <Text style={{ color: '#C67C4E', fontSize: 20, fontWeight: 'bold' }}>
            {stats.stats.week?.toLocaleString() || '0'}đ
          </Text>
        </View>

        {/* MONTHLY REVENUE */}
        <View style={styles.sectionCard}>
          <Text style={{ color: '#fff', fontSize: 18, fontWeight: 'bold', marginBottom: 10 }}>📅 Doanh Thu Tháng</Text>
          <Text style={{ color: '#C67C4E', fontSize: 20, fontWeight: 'bold' }}>
            {stats.stats.month?.toLocaleString() || '0'}đ
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

// ========== ADMIN ORDERS ==========
export const renderAdminOrders = (orders: any[], onStatusChange: (id: string, status: string) => void, orderFilter: string, setOrderFilter: (f: string) => void, getOrderStatuses: () => any[]) => {
  const statusOptions = getOrderStatuses();
  const filteredOrders = orderFilter === 'all' ? orders : orders.filter(o => o.status === orderFilter);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#111', paddingBottom: 100 }}>
      <View style={{ padding: 20 }}>
        <Text style={{ fontSize: 28, fontWeight: 'bold', color: '#fff', marginBottom: 15 }}>📦 Quản Lý Đơn Hàng</Text>

        {/* FILTER BUTTONS */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 15 }}>
          {[
            { label: 'Tất cả', value: 'all' },
            { label: 'Chờ xác nhận', value: 'PENDING' },
            { label: 'Đang pha', value: 'COOKING' },
            { label: 'Sẵn sàng', value: 'READY' }
          ].map(filter => (
            <TouchableOpacity 
              key={filter.value}
              onPress={() => setOrderFilter(filter.value)}
              style={[styles.filterBtn, orderFilter === filter.value && styles.filterBtnActive]}
            >
              <Text style={orderFilter === filter.value ? styles.filterTextActive : styles.filterText}>
                {filter.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ORDERS LIST */}
        {filteredOrders.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 40 }}>
            <Text style={{ color: '#888', fontSize: 16 }}>Không có đơn hàng nào</Text>
          </View>
        ) : (
          filteredOrders.map((order) => (
            <View key={order.orderId} style={styles.orderCard}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
                <Text style={{ color: '#fff', fontWeight: 'bold', flex: 1 }} numberOfLines={1}>Đơn #{order.orderId}</Text>
                <Text style={{ color: '#C67C4E', fontWeight: 'bold' }}>{order.totalAmount?.toLocaleString()}đ</Text>
              </View>

              <Text style={{ color: '#ccc', fontSize: 12, marginBottom: 5 }}>👤 {order.customerName}</Text>
              <Text style={{ color: '#ccc', fontSize: 12, marginBottom: 10 }}>📞 {order.customerPhone}</Text>

              {/* ITEMS */}
              <View style={{ marginBottom: 10, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#333' }}>
                {order.items?.map((item: any, idx: number) => (
                  <Text key={idx} style={{ color: '#999', fontSize: 11 }}>
                    • {item.name} x{item.quantity}
                  </Text>
                ))}
              </View>

              {/* STATUS SELECTOR */}
              <View style={{ marginBottom: 10 }}>
                <Text style={{ color: '#888', fontSize: 11, marginBottom: 5 }}>Cập nhật trạng thái:</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
                  {statusOptions.slice(0, 4).map((status) => (
                    <TouchableOpacity
                      key={status.value}
                      onPress={() => onStatusChange(order.orderId, status.value)}
                      style={[
                        styles.statusBtn,
                        order.status === status.value && { backgroundColor: status.color }
                      ]}
                    >
                      <Text style={{ color: '#fff', fontSize: 10, fontWeight: 'bold' }}>
                        {status.label.split(' ')[0]}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <Text style={{ color: '#666', fontSize: 11 }}>{order.createdAt}</Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
};

// ========== ADMIN INVENTORY ==========
export const renderAdminInventory = (inventory: any[], onUpdateInventory: (id: string, qty: number) => void) => {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#111', paddingBottom: 100 }}>
      <View style={{ padding: 20 }}>
        <Text style={{ fontSize: 28, fontWeight: 'bold', color: '#fff', marginBottom: 15 }}>📚 Quản Lý Tồn Kho</Text>

        {inventory.map((product) => {
          const isLow = product.quantity <= product.minStock;
          return (
            <View key={product.id} style={[styles.inventoryItem, isLow && { borderLeftWidth: 4, borderLeftColor: '#FF6B6B' }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text style={{ color: '#fff', fontWeight: 'bold', flex: 1 }}>{product.name}</Text>
                {isLow && <Text style={{ color: '#FF6B6B', fontWeight: 'bold', fontSize: 12 }}>⚠️ SẮP HẾT</Text>}
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text style={{ color: '#999', fontSize: 13 }}>Tồn kho: {product.quantity}</Text>
                <Text style={{ color: '#888', fontSize: 13 }}>Tối thiểu: {product.minStock}</Text>
              </View>

              {/* QUANTITY CONTROL */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <TouchableOpacity 
                  onPress={() => onUpdateInventory(product.id, product.quantity - 1)}
                  style={styles.quantityBtn}
                >
                  <Text style={{ color: '#fff', fontWeight: 'bold' }}>−</Text>
                </TouchableOpacity>
                <Text style={{ color: '#fff', minWidth: 30, textAlign: 'center' }}>{product.quantity}</Text>
                <TouchableOpacity 
                  onPress={() => onUpdateInventory(product.id, product.quantity + 1)}
                  style={styles.quantityBtn}
                >
                  <Text style={{ color: '#fff', fontWeight: 'bold' }}>+</Text>
                </TouchableOpacity>
                <Text style={{ color: '#999', fontSize: 12, marginLeft: 'auto' }}>({product.category})</Text>
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
};

// ========== ADMIN EMPLOYEES ==========
export const renderAdminEmployees = (employees: any[], onStatusChange: (id: number, status: string) => void) => {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#111', paddingBottom: 100 }}>
      <View style={{ padding: 20 }}>
        <Text style={{ fontSize: 28, fontWeight: 'bold', color: '#fff', marginBottom: 15 }}>👥 Quản Lý Nhân Viên</Text>

        {employees.map((emp) => (
          <View key={emp.id} style={styles.employeeCard}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <View>
                <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16 }}>{emp.name}</Text>
                <Text style={{ color: '#999', fontSize: 12 }}>{emp.role}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: emp.statusColor }]}>
                <Text style={{ color: '#fff', fontSize: 11, fontWeight: 'bold' }}>
                  {emp.status === 'ONLINE' ? '🟢 Online' : '🔴 Offline'}
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
              <Text style={{ color: '#C67C4E', fontWeight: 'bold' }}>📊 {emp.ordersCompleted} đơn hoàn thành</Text>
            </View>

            {/* STATUS TOGGLE */}
            <TouchableOpacity 
              onPress={() => onStatusChange(emp.id, emp.status === 'ONLINE' ? 'OFFLINE' : 'ONLINE')}
              style={styles.toggleBtn}
            >
              <Text style={{ color: '#fff', fontWeight: 'bold', textAlign: 'center' }}>
                {emp.status === 'ONLINE' ? '🛑 Chuyển Offline' : '✅ Chuyển Online'}
              </Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

// ========== ADMIN VOUCHERS ==========
export const renderAdminVouchers = (
  vouchers: any[], 
  newVoucherCode: string, 
  setNewVoucherCode: (code: string) => void, 
  newVoucherType: string, 
  setNewVoucherType: (type: string) => void,
  newVoucherValue: string, 
  setNewVoucherValue: (val: string) => void, 
  onCreateVoucher: () => void, 
  onToggleVoucher: (id: number) => void, 
  onDeleteVoucher: (id: number) => void
) => {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#111', paddingBottom: 100 }}>
      <View style={{ padding: 20 }}>
        <Text style={{ fontSize: 28, fontWeight: 'bold', color: '#fff', marginBottom: 15 }}>🎟️ Quản Lý Voucher</Text>

        {/* CREATE NEW VOUCHER */}
        <View style={styles.createVoucherCard}>
          <Text style={{ color: '#fff', fontWeight: 'bold', marginBottom: 10 }}>Tạo Voucher Mới</Text>
          
          <View style={{ marginBottom: 10 }}>
            <Text style={{ color: '#999', fontSize: 12, marginBottom: 5 }}>Mã Voucher</Text>
            <View style={styles.voucherInput}>
              <Text style={{ color: '#fff', fontWeight: 'bold' }}>VOUCHER_</Text>
              <TextInput 
                style={{ flex: 1, color: '#fff' }}
                placeholder="NEW"
                placeholderTextColor="#666"
                value={newVoucherCode}
                onChangeText={setNewVoucherCode}
              />
            </View>
          </View>

          {/* TYPE SELECTOR */}
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
            <TouchableOpacity 
              onPress={() => setNewVoucherType('percent')}
              style={[styles.typeBtn, newVoucherType === 'percent' && styles.typeBtnActive]}
            >
              <Text style={newVoucherType === 'percent' ? styles.typeBtnTextActive : styles.typeBtnText}>
                % Phần trăm
              </Text>
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => setNewVoucherType('fixed')}
              style={[styles.typeBtn, newVoucherType === 'fixed' && styles.typeBtnActive]}
            >
              <Text style={newVoucherType === 'fixed' ? styles.typeBtnTextActive : styles.typeBtnText}>
                💰 Cố định
              </Text>
            </TouchableOpacity>
          </View>

          {/* VALUE INPUT */}
          <View style={{ marginBottom: 10 }}>
            <Text style={{ color: '#999', fontSize: 12, marginBottom: 5 }}>Giá trị</Text>
            <View style={styles.voucherInput}>
              <TextInput 
                style={{ flex: 1, color: '#fff' }}
                placeholder={newVoucherType === 'percent' ? '20' : '50000'}
                placeholderTextColor="#666"
                value={newVoucherValue}
                onChangeText={setNewVoucherValue}
                keyboardType="numeric"
              />
              <Text style={{ color: '#999' }}>{newVoucherType === 'percent' ? '%' : 'đ'}</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.createBtn} onPress={onCreateVoucher}>
            <Text style={{ color: '#fff', fontWeight: 'bold', textAlign: 'center' }}>➕ Tạo Voucher</Text>
          </TouchableOpacity>
        </View>

        {/* VOUCHERS LIST */}
        <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16, marginTop: 20, marginBottom: 10 }}>Voucher Hiện Có</Text>
        {vouchers.map((voucher) => (
          <View key={voucher.id} style={[styles.voucherCard, !voucher.active && { opacity: 0.6 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={{ color: '#C67C4E', fontWeight: 'bold', fontSize: 16 }}>{voucher.code}</Text>
              <Text style={{ color: '#999', fontSize: 11 }}>Dùng: {voucher.usedCount} lần</Text>
            </View>

            <Text style={{ color: '#fff', marginBottom: 8 }}>
              {voucher.type === 'percent' ? `Giảm ${voucher.value}%` : `Giảm ${voucher.value.toLocaleString()}đ`}
            </Text>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity 
                onPress={() => onToggleVoucher(voucher.id)}
                style={[styles.voucherActionBtn, { flex: 1, backgroundColor: voucher.active ? '#FF6B6B' : '#4CAF50' }]}
              >
                <Text style={{ color: '#fff', fontSize: 12, fontWeight: 'bold', textAlign: 'center' }}>
                  {voucher.active ? '🔒 Tắt' : '🔓 Bật'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={() => onDeleteVoucher(voucher.id)}
                style={[styles.voucherActionBtn, { backgroundColor: '#333' }]}
              >
                <Text style={{ color: '#FF6B6B', fontSize: 12, fontWeight: 'bold' }}>🗑️</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

// ========== ADMIN REVENUE REPORT ==========
export const renderAdminRevenue = (report: any) => {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#111', paddingBottom: 100 }}>
      <View style={{ padding: 20 }}>
        <Text style={{ fontSize: 28, fontWeight: 'bold', color: '#fff', marginBottom: 15 }}>💹 Báo Cáo Doanh Thu</Text>

        {/* PERIOD STATS */}
        <View style={styles.revenueCard}>
          <Text style={{ color: '#999', fontSize: 12, marginBottom: 5 }}>HÔM NAY</Text>
          <Text style={{ color: '#C67C4E', fontSize: 22, fontWeight: 'bold', marginBottom: 8 }}>
            {report.today?.revenue?.toLocaleString()}đ
          </Text>
          <Text style={{ color: '#888', fontSize: 12 }}>
            {report.today?.orders || 0} đơn • Avg: {report.today?.avgOrder?.toLocaleString()}đ
          </Text>
        </View>

        <View style={styles.revenueCard}>
          <Text style={{ color: '#999', fontSize: 12, marginBottom: 5 }}>TUẦN NÀY</Text>
          <Text style={{ color: '#4CAF50', fontSize: 22, fontWeight: 'bold', marginBottom: 8 }}>
            {report.thisWeek?.revenue?.toLocaleString()}đ
          </Text>
          <Text style={{ color: '#888', fontSize: 12 }}>
            {report.thisWeek?.orders || 0} đơn • Avg: {report.thisWeek?.avgOrder?.toLocaleString()}đ
          </Text>
        </View>

        <View style={styles.revenueCard}>
          <Text style={{ color: '#999', fontSize: 12, marginBottom: 5 }}>THÁNG NÀY</Text>
          <Text style={{ color: '#2196F3', fontSize: 22, fontWeight: 'bold', marginBottom: 8 }}>
            {report.thisMonth?.revenue?.toLocaleString()}đ
          </Text>
          <Text style={{ color: '#888', fontSize: 12 }}>
            {report.thisMonth?.orders || 0} đơn • Avg: {report.thisMonth?.avgOrder?.toLocaleString()}đ
          </Text>
        </View>

        {/* TOP PRODUCTS */}
        <View style={{ marginTop: 20 }}>
          <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16, marginBottom: 10 }}>🏆 Sản Phẩm Bán Chạy</Text>
          {report.topProducts?.map((product: any, idx: number) => (
            <View key={idx} style={styles.topProductItem}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#fff', fontWeight: 'bold' }}>#{idx + 1} {product.name}</Text>
                <Text style={{ color: '#999', fontSize: 12 }}>{product.sold} bán • {product.revenue.toLocaleString()}đ</Text>
              </View>
            </View>
          ))}
        </View>

        {/* TOP VOUCHERS */}
        <View style={{ marginTop: 20 }}>
          <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16, marginBottom: 10 }}>🎟️ Voucher Được Dùng</Text>
          {report.topVouchers?.map((voucher: any, idx: number) => (
            <View key={idx} style={styles.topVoucherItem}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#C67C4E', fontWeight: 'bold' }}>{voucher.code}</Text>
                <Text style={{ color: '#999', fontSize: 12 }}>{voucher.used} lần • Tiết kiệm: {voucher.revenue.toLocaleString()}đ</Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
};

// ========== STYLES ==========
const styles = StyleSheet.create({
  statCard: {
    flex: 1,
    backgroundColor: '#1e1e1e',
    padding: 15,
    borderRadius: 12,
    marginHorizontal: 5,
    borderLeftWidth: 4,
    borderLeftColor: '#C67C4E'
  },
  statLabel: { color: '#999', fontSize: 12, marginBottom: 5 },
  statValue: { color: '#C67C4E', fontSize: 20, fontWeight: 'bold' },

  sectionCard: {
    backgroundColor: '#1e1e1e',
    padding: 15,
    borderRadius: 12,
    marginBottom: 15
  },

  orderCard: {
    backgroundColor: '#1e1e1e',
    padding: 15,
    borderRadius: 10,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#C67C4E'
  },
  statusBtn: {
    backgroundColor: '#333',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#444'
  },

  inventoryItem: {
    backgroundColor: '#1e1e1e',
    padding: 12,
    borderRadius: 10,
    marginBottom: 10
  },
  quantityBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#C67C4E',
    justifyContent: 'center',
    alignItems: 'center'
  },

  employeeCard: {
    backgroundColor: '#1e1e1e',
    padding: 15,
    borderRadius: 10,
    marginBottom: 12
  },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6 },
  toggleBtn: {
    backgroundColor: '#C67C4E',
    paddingVertical: 10,
    borderRadius: 8
  },

  filterBtn: {
    backgroundColor: '#333',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 6,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#444'
  },
  filterBtnActive: { backgroundColor: '#C67C4E', borderColor: '#C67C4E' },
  filterText: { color: '#999', fontWeight: '600' },
  filterTextActive: { color: '#fff', fontWeight: '600' },

  createVoucherCard: {
    backgroundColor: '#1e1e1e',
    padding: 15,
    borderRadius: 12,
    marginBottom: 15
  },
  voucherInput: {
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#C67C4E',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center'
  },
  typeBtn: {
    flex: 1,
    backgroundColor: '#333',
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#444'
  },
  typeBtnActive: { backgroundColor: '#C67C4E', borderColor: '#C67C4E' },
  typeBtnText: { color: '#999', fontWeight: '600', textAlign: 'center' },
  typeBtnTextActive: { color: '#fff', fontWeight: '600', textAlign: 'center' },
  createBtn: {
    backgroundColor: '#C67C4E',
    paddingVertical: 12,
    borderRadius: 8
  },

  voucherCard: {
    backgroundColor: '#1e1e1e',
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#C67C4E'
  },
  voucherActionBtn: {
    paddingVertical: 8,
    borderRadius: 6,
    justifyContent: 'center'
  },

  revenueCard: {
    backgroundColor: '#1e1e1e',
    padding: 15,
    borderRadius: 10,
    marginBottom: 12
  },
  topProductItem: {
    backgroundColor: '#1e1e1e',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center'
  },
  topVoucherItem: {
    backgroundColor: '#1e1e1e',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8
  }
});

export default {
  renderAdminDashboard,
  renderAdminOrders,
  renderAdminInventory,
  renderAdminEmployees,
  renderAdminVouchers,
  renderAdminRevenue
};
