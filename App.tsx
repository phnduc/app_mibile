import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet, Text, View, FlatList, Image,
  TextInput, TouchableOpacity, SafeAreaView, ScrollView, Alert, Modal,
  Animated, Dimensions, KeyboardAvoidingView, Platform, Linking
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import * as Location from 'expo-location';
import { processPayment, sendNotificationToBarista, sendCustomerNotification } from './services/paymentService';
import type { CustomerInfo } from './services/paymentService';
import { saveCart, loadCart, savePreferences, loadPreferences, saveAddresses, loadAddresses, savePaymentMethods, loadPaymentMethods } from './utils/storageHelper';
import { handleCopyVoucher } from './utils/clipboardHelper';
import { ProductDetailPage } from './components/ProductDetailPage';
import { CoffeeBannersCarousel } from './components/CoffeeBannersCarousel';
import { createOrder, fetchOrders, fetchVouchers, loginUser, registerUser } from './services/backendApi';
import type { Order, Voucher } from './services/backendApi';

export interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  rating: number;
  img: string;
  desc?: string;
}

export interface CartItem extends Product {
  quantity: number;
}

// Thêm Helper Component để render Gradient giả lập (vì không có thư viện Expo Linear Gradient sẵn)
const LinearGradientContainer = () => (
  <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 100, backgroundColor: 'transparent' }}>
    <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 20, backgroundColor: 'rgba(0,0,0,0.5)' }} />
    <View style={{ position: 'absolute', bottom: 20, left: 0, right: 0, height: 20, backgroundColor: 'rgba(0,0,0,0.3)' }} />
    <View style={{ position: 'absolute', bottom: 40, left: 0, right: 0, height: 20, backgroundColor: 'rgba(0,0,0,0.1)' }} />
  </View>
);

export interface User {
  email: string;
  password?: string;
  name?: string;
  phone?: string;
  joinDate?: string;
}

export interface ChatMessage {
  id: number;
  text: string;
  sender: 'bot' | 'user';
}

export interface Address {
  id: string;
  text: string;
}

export interface PaymentMethod {
  id: string;
  text: string;
}

export interface KnowledgeItem {
  q: string;
  a: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  time: string;
  read: boolean;
}

const { height, width } = Dimensions.get('window');

const CATEGORIES = ['Tất cả', 'Cà phê Máy', 'Cà phê Việt', 'Trà trái cây', 'Bánh ngọt'];

const COLORS_LIGHT = {
  background: '#E8D9C9',
  surface: '#F5EEE3',
  surfaceLight: '#ffffff',
  surfaceMuted: '#E8DDD0',
  text: '#2D1F18',
  textMuted: '#6B5A4F',
  accent: '#9B6F3E',
  accentLight: '#C9985F',
  accentDark: '#7A4D2A',
  border: '#D9C4B3',
  overlay: 'rgba(0,0,0,0.15)',
  danger: '#D64545',
  success: '#4A7C59',
  rating: '#D2A152',
};

const COLORS_DARK = {
  background: '#1A0F08',
  surface: '#2A1810',
  surfaceLight: '#3A2415',
  surfaceMuted: '#4A3020',
  text: '#F5E6D3',
  textMuted: '#B8A895',
  accent: '#D9985F',
  accentLight: '#E8B87F',
  accentDark: '#8A5A35',
  border: '#4A3020',
  overlay: 'rgba(255,255,255,0.1)',
  danger: '#FF6B6B',
  success: '#51CF66',
  rating: '#FFD700',
};

const COLORS = COLORS_LIGHT;

const COFFEE_DATA: Product[] = [
  // ===== CÀ PHÊ VIỆT =====
  { id: '1', name: 'Cà phê Muối', price: 35000, category: 'Cà phê Việt', rating: 4.8, img: 'https://images.pexels.com/photos/2067628/pexels-photo-2067628.jpeg?auto=compress&w=200', desc: 'Sự kết hợp hoàn hảo giữa vị đắng của cà phê, vị béo của kem và một chút mặn nhẹ của muối biển.' },
  { id: '2', name: 'Bạc Xỉu', price: 29000, category: 'Cà phê Việt', rating: 4.7, img: 'https://images.pexels.com/photos/4264049/pexels-photo-4264049.jpeg?auto=compress&w=200', desc: 'Vị ngọt ngào của sữa đặc hòa quyện cùng hương thơm cà phê truyền thống Việt Nam.' },
  { id: '5', name: 'Cà phê Đen Đá', price: 25000, category: 'Cà phê Việt', rating: 4.5, img: 'https://images.pexels.com/photos/2836945/pexels-photo-2836945.jpeg?auto=compress&w=200', desc: 'Cà phê pha phin nguyên chất, đậm đà, mang lại sự tỉnh táo tức thì cho ngày mới.' },
  { id: '6', name: 'Cà phê Sữa Đá', price: 29000, category: 'Cà phê Việt', rating: 4.6, img: 'https://images.pexels.com/photos/2074122/pexels-photo-2074122.jpeg?auto=compress&w=200', desc: 'Hương vị quen thuộc của cà phê Việt Nam với sữa đặc và đá mát lạnh.' },
  { id: '19', name: 'Cà phê Cốt Dừa', price: 42000, category: 'Cà phê Việt', rating: 4.7, img: 'https://images.pexels.com/photos/2638019/pexels-photo-2638019.jpeg?auto=compress&w=200', desc: 'Cà phê pha phin kết hợp với nước cốt dừa tươi, vị ngọt thanh đặc trưng.' },
  { id: '24', name: 'Cà phê Trứng', price: 45000, category: 'Cà phê Việt', rating: 4.9, img: 'https://images.pexels.com/photos/3879495/pexels-photo-3879495.jpeg?auto=compress&w=200', desc: 'Cà phê Hà Nội kết hợp với trứng gà đánh bông, lớp kem trứng béo ngậy đặc biệt.' },
  { id: '33', name: 'Cà phê Nâu Đá', price: 32000, category: 'Cà phê Việt', rating: 4.4, img: 'https://images.pexels.com/photos/1193335/pexels-photo-1193335.jpeg?auto=compress&w=200', desc: 'Cà phê pha phin với đường nâu, vị ngọt tự nhiên.' },
  { id: '36', name: 'Cà phê Băng', price: 48000, category: 'Cà phê Việt', rating: 4.8, img: 'https://images.pexels.com/photos/2615323/pexels-photo-2615323.jpeg?auto=compress&w=200', desc: 'Cà phê pha phin với đá và kem tươi, vị mát lạnh đặc trưng.' },
  { id: '45', name: 'Cà phê Phin Truyền Thống', price: 27000, category: 'Cà phê Việt', rating: 4.6, img: 'https://images.pexels.com/photos/6413538/pexels-photo-6413538.jpeg?auto=compress&w=200', desc: 'Cà phê pha phin truyền thống với đá, hương vị thuần Việt.' },
  // ===== CÀ PHÊ MÁY =====
  { id: '3', name: 'Caramel Macchiato', price: 55000, category: 'Cà phê Máy', rating: 4.9, img: 'https://images.pexels.com/photos/3020919/pexels-photo-3020919.jpeg?auto=compress&w=200', desc: 'Vị ngọt của caramel kết hợp cùng lớp bọt sữa mịn màng và Espresso đậm đặc.' },
  { id: '4', name: 'Espresso', price: 40000, category: 'Cà phê Máy', rating: 4.5, img: 'https://images.pexels.com/photos/302899/pexels-photo-302899.jpeg?auto=compress&w=200', desc: 'Cà phê được chiết xuất dưới áp suất cao, giữ trọn vẹn hương vị tinh túy nhất.' },
  { id: '7', name: 'Cappuccino', price: 45000, category: 'Cà phê Máy', rating: 4.8, img: 'https://images.pexels.com/photos/350478/pexels-photo-350478.jpeg?auto=compress&w=200', desc: 'Tỉ lệ hoàn hảo giữa Espresso, sữa nóng và lớp bọt sữa dày xốp.' },
  { id: '8', name: 'Latte Art', price: 45000, category: 'Cà phê Máy', rating: 4.7, img: 'https://images.pexels.com/photos/894695/pexels-photo-894695.jpeg?auto=compress&w=200', desc: 'Ly cà phê đầy tính nghệ thuật với lớp bọt sữa vẽ tay tinh tế.' },
  { id: '17', name: 'Americano', price: 38000, category: 'Cà phê Máy', rating: 4.6, img: 'https://images.pexels.com/photos/2396220/pexels-photo-2396220.jpeg?auto=compress&w=200', desc: 'Espresso pha loãng với nước nóng, hương vị đậm đà và tinh tế.' },
  { id: '18', name: 'Mocha', price: 52000, category: 'Cà phê Máy', rating: 4.8, img: 'https://images.pexels.com/photos/3847454/pexels-photo-3847454.jpeg?auto=compress&w=200', desc: 'Sự kết hợp hoàn hảo giữa Espresso, sô-cô-la và sữa nóng.' },
  { id: '25', name: 'Affogato', price: 58000, category: 'Cà phê Máy', rating: 4.8, img: 'https://images.pexels.com/photos/2067396/pexels-photo-2067396.jpeg?auto=compress&w=200', desc: 'Kem vani phủ lên Espresso nóng, sự kết hợp hoàn hảo giữa nóng và lạnh.' },
  { id: '26', name: 'Flat White', price: 48000, category: 'Cà phê Máy', rating: 4.7, img: 'https://images.pexels.com/photos/1727123/pexels-photo-1727123.jpeg?auto=compress&w=200', desc: 'Espresso với sữa nóng hơi, tỉ lệ hoàn hảo cho vị cân bằng.' },
  { id: '37', name: 'Irish Coffee', price: 65000, category: 'Cà phê Máy', rating: 4.9, img: 'https://images.pexels.com/photos/2396220/pexels-photo-2396220.jpeg?auto=compress&w=200', desc: 'Espresso kết hợp với whiskey và kem tươi, thức uống cổ điển.' },
  { id: '41', name: 'Cappuccino Nóng', price: 47000, category: 'Cà phê Máy', rating: 4.7, img: 'https://images.pexels.com/photos/585750/pexels-photo-585750.jpeg?auto=compress&w=200', desc: 'Cappuccino nóng với lớp bọt sữa dày, hương vị cổ điển.' },
  // ===== TRÀ TRÁI CÂY =====
  { id: '9', name: 'Trà Đào Cam Sả', price: 45000, category: 'Trà trái cây', rating: 4.6, img: 'https://images.pexels.com/photos/3622479/pexels-photo-3622479.jpeg?auto=compress&w=200', desc: 'Thức uống giải nhiệt với trà đào thơm nức, cam tươi và hương sả nồng nàn.' },
  { id: '10', name: 'Trà Vải', price: 45000, category: 'Trà trái cây', rating: 4.5, img: 'https://images.pexels.com/photos/792613/pexels-photo-792613.jpeg?auto=compress&w=200', desc: 'Vị ngọt thanh của vải hòa cùng trà xanh nhẹ nhàng, quý phái.' },
  { id: '11', name: 'Trà Dâu', price: 42000, category: 'Trà trái cây', rating: 4.7, img: 'https://images.pexels.com/photos/4551977/pexels-photo-4551977.jpeg?auto=compress&w=200', desc: 'Trà dâu tươi mát, chua ngọt hài hòa, kích thích vị giác.' },
  { id: '20', name: 'Trà Ô Long', price: 38000, category: 'Trà trái cây', rating: 4.4, img: 'https://images.pexels.com/photos/1417945/pexels-photo-1417945.jpeg?auto=compress&w=200', desc: 'Trà Ô Long hảo hạng với hương thơm tinh tế và vị ngọt nhẹ.' },
  { id: '21', name: 'Matcha Đá Xay', price: 48000, category: 'Trà trái cây', rating: 4.6, img: 'https://images.pexels.com/photos/5946645/pexels-photo-5946645.jpeg?auto=compress&w=200', desc: 'Trà xanh matcha xay nhuyễn với đá, mang lại cảm giác sảng khoái.' },
  { id: '22', name: 'Sinh Tố Bơ', price: 35000, category: 'Trà trái cây', rating: 4.5, img: 'https://images.pexels.com/photos/1346347/pexels-photo-1346347.jpeg?auto=compress&w=200', desc: 'Sinh tố bơ tươi ngon với vị béo ngậy tự nhiên.' },
  { id: '23', name: 'Sinh Tố Xoài', price: 38000, category: 'Trà trái cây', rating: 4.7, img: 'https://images.pexels.com/photos/5946648/pexels-photo-5946648.jpeg?auto=compress&w=200', desc: 'Sinh tố xoài chín ngọt lịm, bổ dưỡng và đầy năng lượng.' },
  { id: '27', name: 'Trà Chanh Mật Ong', price: 42000, category: 'Trà trái cây', rating: 4.6, img: 'https://images.pexels.com/photos/1493080/pexels-photo-1493080.jpeg?auto=compress&w=200', desc: 'Trà chanh kết hợp mật ong nguyên chất, vị chua ngọt thanh mát.' },
  { id: '28', name: 'Trà Đào', price: 46000, category: 'Trà trái cây', rating: 4.8, img: 'https://images.pexels.com/photos/1638280/pexels-photo-1638280.jpeg?auto=compress&w=200', desc: 'Trà đào thơm ngọt, vị mát lạnh sảng khoái.' },
  { id: '34', name: 'Trà Gừng Mật Ong', price: 36000, category: 'Trà trái cây', rating: 4.5, img: 'https://images.pexels.com/photos/1417950/pexels-photo-1417950.jpeg?auto=compress&w=200', desc: 'Trà gừng ấm áp với mật ong, giúp tăng cường sức khỏe.' },
  { id: '35', name: 'Sinh Tố Dừa', price: 40000, category: 'Trà trái cây', rating: 4.6, img: 'https://images.pexels.com/photos/3727250/pexels-photo-3727250.jpeg?auto=compress&w=200', desc: 'Sinh tố dừa tươi với nước cốt dừa nguyên chất.' },
  { id: '38', name: 'Matcha Latte', price: 55000, category: 'Trà trái cây', rating: 4.7, img: 'https://images.pexels.com/photos/5946630/pexels-photo-5946630.jpeg?auto=compress&w=200', desc: 'Trà xanh matcha pha latte với sữa nóng, vị đắng ngọt tinh tế.' },
  { id: '42', name: 'Trà Hoa Hồng', price: 39000, category: 'Trà trái cây', rating: 4.4, img: 'https://images.pexels.com/photos/3625372/pexels-photo-3625372.jpeg?auto=compress&w=200', desc: 'Trà hoa hồng với vị thơm nhẹ nhàng, giàu vitamin C.' },
  { id: '43', name: 'Sinh Tố Kiwi', price: 41000, category: 'Trà trái cây', rating: 4.5, img: 'https://images.pexels.com/photos/3020919/pexels-photo-3020919.jpeg?auto=compress&w=200', desc: 'Sinh tố kiwi tươi mát với vị chua ngọt đặc trưng.' },
  // ===== BÁNH NGỌT =====
  { id: '12', name: 'Croissant Bơ', price: 30000, category: 'Bánh ngọt', rating: 4.4, img: 'https://images.pexels.com/photos/3892469/pexels-photo-3892469.jpeg?auto=compress&w=200', desc: 'Bánh sừng bò với lớp vỏ giòn rụm và mùi bơ thơm lừng đặc trưng.' },
  { id: '13', name: 'Tiramisu', price: 49000, category: 'Bánh ngọt', rating: 4.9, img: 'https://images.pexels.com/photos/6880219/pexels-photo-6880219.jpeg?auto=compress&w=200', desc: 'Món bánh ý nổi tiếng với hương vị cà phê và rượu nhẹ nhàng.' },
  { id: '14', name: 'Mousse Chanh Dây', price: 45000, category: 'Bánh ngọt', rating: 4.7, img: 'https://images.pexels.com/photos/3026804/pexels-photo-3026804.jpeg?auto=compress&w=200', desc: 'Lớp kem mềm mịn với vị chua đặc trưng của chanh dây tự nhiên.' },
  { id: '15', name: 'Bánh Phô Mai', price: 52000, category: 'Bánh ngọt', rating: 4.8, img: 'https://images.pexels.com/photos/1126359/pexels-photo-1126359.jpeg?auto=compress&w=200', desc: 'Cheesecake béo ngậy, tan ngay trong miệng, sự lựa chọn của các tín đồ đồ ngọt.' },
  { id: '16', name: 'Bánh Quy Bơ', price: 15000, category: 'Bánh ngọt', rating: 4.5, img: 'https://images.pexels.com/photos/890577/pexels-photo-890577.jpeg?auto=compress&w=200', desc: 'Bánh quy bơ thơm ngon, giòn tan, hoàn hảo để thưởng thức cùng cà phê.' },
  { id: '29', name: 'Bánh Mì Bơ Tỏi', price: 25000, category: 'Bánh ngọt', rating: 4.3, img: 'https://images.pexels.com/photos/1775043/pexels-photo-1775043.jpeg?auto=compress&w=200', desc: 'Bánh mì nướng với bơ tỏi thơm ngon, giòn tan.' },
  { id: '30', name: 'Bánh Su Kem', price: 18000, category: 'Bánh ngọt', rating: 4.6, img: 'https://images.pexels.com/photos/2693447/pexels-photo-2693447.jpeg?auto=compress&w=200', desc: 'Bánh su với nhân kem tươi ngon, vỏ giòn.' },
  { id: '31', name: 'Macaron', price: 35000, category: 'Bánh ngọt', rating: 4.9, img: 'https://images.pexels.com/photos/3776947/pexels-photo-3776947.jpeg?auto=compress&w=200', desc: 'Bánh macaron Pháp với nhiều hương vị đa dạng.' },
  { id: '32', name: 'Bánh Tart Chanh', price: 42000, category: 'Bánh ngọt', rating: 4.7, img: 'https://images.pexels.com/photos/4109998/pexels-photo-4109998.jpeg?auto=compress&w=200', desc: 'Bánh tart với nhân chanh chua ngọt, vỏ giòn.' },
  { id: '39', name: 'Bánh Brownie', price: 38000, category: 'Bánh ngọt', rating: 4.8, img: 'https://images.pexels.com/photos/45202/brownie-dessert-cake-sweet-45202.jpeg?auto=compress&w=200', desc: 'Bánh brownie sô-cô-la với nhân mềm ẩm, vị ngọt đậm đà.' },
  { id: '40', name: 'Bánh Pancake', price: 45000, category: 'Bánh ngọt', rating: 4.6, img: 'https://images.pexels.com/photos/376464/pexels-photo-376464.jpeg?auto=compress&w=200', desc: 'Bánh pancake với siro và bơ, bữa sáng hoàn hảo.' },
  { id: '44', name: 'Bánh Donut', price: 22000, category: 'Bánh ngọt', rating: 4.4, img: 'https://images.pexels.com/photos/1854652/pexels-photo-1854652.jpeg?auto=compress&w=200', desc: 'Bánh donut chiên giòn với nhiều loại phủ khác nhau.' },
];


export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [search, setSearch] = useState('');
  const [activeCat, setActiveCat] = useState<string>('Tất cả');

  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [showMomoModal, setShowMomoModal] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null); // Để hiện chi tiết

  const [paymentMethod, setPaymentMethod] = useState<string>('vietqr');
  const [orderNote, setOrderNote] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [activeTab, setActiveTab] = useState<string>('Home');

  const [mood, setMood] = useState('');
  const [weather, setWeather] = useState<any>(null);
  const [suggestions, setSuggestions] = useState<Product[]>([]);

  const [isProcessing, setIsProcessing] = useState(false);
  const [voucherCode, setVoucherCode] = useState('');
  const [userPoints, setUserPoints] = useState(150); // Tặng sẵn 150 điểm cho tài khoản
  const [notifications, setNotifications] = useState<AppNotification[]>([
    {
      id: 'welcome_1',
      title: 'Chào mừng thành viên mới!',
      message: 'Bạn vừa tham gia chương trình thành viên. Nhận ngay 100 điểm tích lũy và mã giảm 50.000đ cho đơn hàng đầu tiên!',
      type: 'welcome',
      time: new Date().toLocaleString('vi-VN'),
      read: false
    }
  ]);
  const [userAddresses, setUserAddresses] = useState<Address[]>([]); // Quản lý danh sách địa chỉ
  const [userPaymentMethods, setUserPaymentMethods] = useState<PaymentMethod[]>([]); // Quản lý phương thức thanh toán
  const [tempPayment, setTempPayment] = useState(''); // Nội dung nhập thanh toán
  const [tempAddress, setTempAddress] = useState(''); // Quản lý nội dung đang nhập
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null); // ID địa chỉ đang chỉnh sửa
  const [editingAddressText, setEditingAddressText] = useState(''); // Nội dung đang chỉnh sửa
  const [isEditingInfo, setIsEditingInfo] = useState(false); // Chế độ sửa thông tin cá nhân
  const [editInfoName, setEditInfoName] = useState(''); // Tên đang sửa
  const [editInfoPhone, setEditInfoPhone] = useState(''); // Số điện thoại đang sửa
  const [pendingOrderId, setPendingOrderId] = useState(''); // Mã đơn hàng tạm cho QR

  // CHATBOT STATES - Phải khai báo ở đây
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([{ id: 1, text: 'Xin chào! Tôi là trợ lý ảo của Coffee Shop. Tôi có thể giúp gì cho bạn?', sender: 'bot' }]);
  const [isTrainingMode, setIsTrainingMode] = useState(false);
  const [trainQuestion, setTrainQuestion] = useState('');
  const [trainAnswer, setTrainAnswer] = useState('');
  const [chatbotKnowledge, setChatbotKnowledge] = useState<KnowledgeItem[]>([
    { q: 'giờ mở cửa', a: 'Cửa hàng mở cửa từ 7:00 đến 22:00 hàng ngày bạn nhé!' },
    { q: 'địa chỉ', a: 'Chúng tôi có nhiều chi nhánh. Bạn có thể kiểm tra mục "Sổ địa chỉ" trong hồ sơ để biết thêm.' },
    { q: 'khuyến mãi', a: 'Hiện tại đang có chương trình Mua 2 tặng 1 bánh quy bơ đó ạ!' },
  ]);

  // SETTINGS STATES
  const [pushEnabled, setPushEnabled] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState('Tiếng Việt');

  const [profileModalVisible, setProfileModalVisible] = useState(false);
  const [currentProfileSection, setCurrentProfileSection] = useState('');

  // Registration states
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [registerConfirmPassword, setRegisterConfirmPassword] = useState('');
  const [registerName, setRegisterName] = useState('');
  const [users, setUsers] = useState<User[]>([
    { email: 'user', password: '123', name: 'User Demo', joinDate: new Date().toLocaleDateString('vi-VN') },
    { email: 'admin', password: '123', name: 'Admin', joinDate: new Date().toLocaleDateString('vi-VN') },
    { email: 'phanduc', password: '123', name: 'Phan Duc', joinDate: new Date().toLocaleDateString('vi-VN') }
  ]); // Default users

  // Favorites State
  const [favorites, setFavorites] = useState<string[]>(['3', '13', '21', '31', '1', '10', '7']); // IDs of favorite products

  // Product Detail Page State
  const [showProductDetail, setShowProductDetail] = useState(false);
  const [detailedProduct, setDetailedProduct] = useState<Product | null>(null);
  const [selectedOrderDetail, setSelectedOrderDetail] = useState<Order | null>(null);
  const [currentColors, setCurrentColors] = useState(COLORS_LIGHT);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [isExternalLogin, setIsExternalLogin] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);

  const moveAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const chatScrollViewRef = useRef<ScrollView>(null); // Khai báo Ref ở cấp cao nhất

  // Tự động cuộn xuống khi có tin nhắn mới
  useEffect(() => {
    if (chatScrollViewRef.current && currentProfileSection === 'support') {
      chatScrollViewRef.current.scrollToEnd({ animated: true });
    }
  }, [chatHistory, currentProfileSection]);

  // Load data from storage when app starts
  useEffect(() => {
    const loadAppData = async () => {
      // Load cart
      const savedCart = await loadCart();
      if (savedCart.length > 0) {
        setCart(savedCart);
      }

      // Load preferences
      const prefs = await loadPreferences();
      setIsDarkMode(prefs.darkMode);
      setCurrentLanguage(prefs.language);

      // Load addresses
      const addrs = await loadAddresses();
      if (addrs.length > 0) {
        setUserAddresses(addrs);
      }

      // Load payment methods
      const methods = await loadPaymentMethods();
      if (methods.length > 0) {
        setUserPaymentMethods(methods);
      }

      try {
        const remoteVouchers = await fetchVouchers();
        setVouchers(remoteVouchers);
      } catch (error) {
        console.error('Không tải được vouchers từ backend:', error);
      }
    };
    loadAppData();
  }, []);

  useEffect(() => {
    const loadUserOrders = async () => {
      if (!isLoggedIn || !email) {
        setOrders([]);
        return;
      }

      try {
        const remoteOrders = await fetchOrders(email);
        setOrders(remoteOrders);
      } catch (error) {
        console.error('Không tải được đơn hàng từ backend:', error);
      }
    };

    loadUserOrders();
  }, [email, isLoggedIn]);

  // Update colors when dark mode changes
  useEffect(() => {
    setCurrentColors(isDarkMode ? COLORS_DARK : COLORS_LIGHT);
    savePreferences({ darkMode: isDarkMode, language: currentLanguage });
  }, [isDarkMode, currentLanguage]);

  const [animatingImg, setAnimatingImg] = useState<string | null>(null);

  const handleLogin = async () => {
    try {
      const result = await loginUser(email.trim(), password);
      const loggedInUser: User = {
        email: result.user.email,
        name: result.user.name,
        joinDate: result.user.joinDate ? new Date(result.user.joinDate).toLocaleDateString('vi-VN') : undefined,
      };
      setUsers(prev => {
        const others = prev.filter(u => u.email !== loggedInUser.email);
        return [...others, loggedInUser];
      });
      setEmail(result.user.email);
      setIsLoggedIn(true);
      setShowLoginModal(false);
    } catch (error) {
      Alert.alert('Thong bao', (error as Error).message || 'Tai khoan hoac mat khau khong chinh xac!');
    }
  };

  const handleRegister = async () => {
    if (!registerEmail || !registerPassword || !registerName) {
      Alert.alert('Loi', 'Vui long dien day du thong tin!');
      return;
    }
    if (registerPassword !== registerConfirmPassword) {
      Alert.alert('Loi', 'Mat khau xac nhan khong khop!');
      return;
    }

    try {
      const result = await registerUser({
        email: registerEmail.trim(),
        password: registerPassword,
        name: registerName.trim(),
      });
      const registeredUser: User = {
        email: result.user.email,
        name: result.user.name,
        joinDate: result.user.joinDate ? new Date(result.user.joinDate).toLocaleDateString('vi-VN') : new Date().toLocaleDateString('vi-VN'),
      };
      setUsers(prev => {
        const others = prev.filter(u => u.email !== registeredUser.email);
        return [...others, registeredUser];
      });
      Alert.alert('Thanh cong', 'Dang ky thanh cong! Vui long dang nhap.');
      setIsRegisterMode(false);
      setRegisterEmail('');
      setRegisterPassword('');
      setRegisterConfirmPassword('');
      setRegisterName('');
    } catch (error) {
      Alert.alert('Loi', (error as Error).message || 'Khong the dang ky tai khoan.');
    }
  };

  // Open product detail page
  const openProductDetail = (product: Product) => {
    setDetailedProduct(product);
    setShowProductDetail(true);
  };

  // Close product detail page
  const closeProductDetail = () => {
    setShowProductDetail(false);
    setDetailedProduct(null);
  };

  const addToCart = (product: Product, event?: any) => {
    if (event) {
      const { pageX, pageY } = event.nativeEvent;
      setStartPos({ x: pageX - 30, y: pageY - 30 });
    }
    let updatedCart: CartItem[];
    const existingItem = cart.find(item => item.id === product.id);
    if (existingItem) {
      updatedCart = cart.map(item =>
        item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
      );
    } else {
      updatedCart = [...cart, { ...product, quantity: 1 }];
    }
    setCart(updatedCart);
    // Save cart to storage
    saveCart(updatedCart);

    setAnimatingImg(product.img);
    moveAnim.setValue(0);
    Animated.parallel([
      Animated.timing(moveAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.sequence([
        Animated.delay(600),
        Animated.timing(scaleAnim, { toValue: 1.15, duration: 100, useNativeDriver: true }),
        Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
      ])
    ]).start(() => setAnimatingImg(null));
  };

  const updateQuantity = (id: string, type: 'plus' | 'minus') => {
    const updatedCart = cart.map(item => {
      if (item.id === id) {
        let newQty = type === 'plus' ? item.quantity + 1 : item.quantity - 1;
        return { ...item, quantity: newQty };
      }
      return item;
    }).filter(item => item.quantity > 0);
    setCart(updatedCart);
    // Save cart to storage
    saveCart(updatedCart);
  };

  const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  // TÍNH TOÁN ƯU ĐÃI TỰ ĐỘNG
  const coffeeCount = cart.filter(item => item.category && item.category.includes('Cà phê')).reduce((sum, item) => sum + item.quantity, 0);
  const freePastryCount = Math.floor(coffeeCount / 2);
  const specificPastryInCart = cart.find(item => item.id === '16');
  const specificPastryQty = specificPastryInCart ? specificPastryInCart.quantity : 0;
  const discountedPastries = Math.min(freePastryCount, specificPastryQty);
  const pastryDiscount = discountedPastries * 15000;
  const missingPastries = freePastryCount - discountedPastries;

  const subtotalAfterPastry = totalPrice - pastryDiscount;
  const onlineDiscount = Math.floor(subtotalAfterPastry * 0.1); // Giảm 10% đặt online sau khi trừ bánh
  const subtotalAfterOnline = Math.max(0, subtotalAfterPastry - onlineDiscount);

  const getVoucherDiscount = (code: string, total: number) => {
    if (!code) return 0;
    const cleanCode = code.trim().toUpperCase();
    const activeVouchers = vouchers.filter(v => v.active);
    const v = activeVouchers.find(v => v.code === cleanCode);
    if (!v) return 0;
    if (v.type === 'percent') return Math.floor(total * v.value / 100);
    if (v.type === 'fixed') return v.value > total ? total : v.value;
    return 0;
  };

  const voucherDiscount = getVoucherDiscount(voucherCode, subtotalAfterOnline);
  const shippingFee = totalPrice > 0 ? 15000 : 0;
  const finalTotal = subtotalAfterOnline - voucherDiscount + shippingFee;
  const earnedPoints = Math.floor(finalTotal / 1000); // 1 điểm cho mỗi 1.000đ

  const handleCheckoutProcess = () => {
    if (cart.length === 0) {
      Alert.alert("Thông báo", "Đã thêm cc gì đâu mà thanh toán!!!");
    } else {
      // Nếu đã đăng nhập, tự động điền thông tin từ tài khoản
      if (isLoggedIn) {
        const currentUser = users.find(u => u.email === email);
        if (currentUser) {
          if (!recipientName) setRecipientName(currentUser.name || '');
          if (!recipientPhone) setRecipientPhone(currentUser.phone || '');
          if (!recipientAddress && userAddresses.length > 0) {
            setRecipientAddress(userAddresses[0].text);
          }
        }
      }
      setShowCart(false);
      setShowCheckout(true);
    }
  };

  // ========== HÀM XỬ LÝ THANH TOÁN CHÍNH ==========
  const handlePaymentClick = () => {
    if (cart.length === 0) return;
    if (paymentMethod === 'vietqr') {
      const tempId = Date.now().toString().slice(-6);
      setPendingOrderId(tempId);
      setShowQRModal(true);
    } else if (paymentMethod === 'momo') {
      const tempId = Date.now().toString().slice(-6);
      setPendingOrderId(tempId);
      setShowMomoModal(true);
    } else {
      handlePayment();
    }
  };

  const handlePayment = async () => {
    setIsProcessing(true);

    try {
      const normalizedCustomerName = recipientName.trim();
      const normalizedCustomerPhone = recipientPhone.trim();
      const normalizedCustomerAddress = recipientAddress.trim();
      const normalizedCustomerEmail = email.trim() || 'guest@coffeeapp.local';

      if (!normalizedCustomerName || !normalizedCustomerPhone || !normalizedCustomerAddress) {
        Alert.alert('Thiếu thông tin', 'Vui lòng nhập đầy đủ tên người nhận, số điện thoại và địa chỉ giao hàng.');
        return;
      }
      // Tự động thêm bánh tặng kèm vào đơn hàng nếu có
      let finalCart: CartItem[] = [...cart];
      if (missingPastries > 0) {
        finalCart.push({
          id: '16', // ID của Bánh Quy Bơ
          name: 'Bánh Quy Bơ (Quà tặng)',
          price: 0,
          quantity: missingPastries,
          category: 'Bánh ngọt',
          img: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?q=80&w=200',
          rating: 4.5, // default rating
          desc: 'Bánh quy bơ thơm ngon, giòn tan, hoàn hảo để thưởng thức cùng cà phê.'
        });
      }

      // Lấy thông tin khách hàng từ form
      const customerInfo: CustomerInfo = {
        name: normalizedCustomerName,
        phone: normalizedCustomerPhone,
        address: normalizedCustomerAddress,
        orderNote: orderNote,
        email: normalizedCustomerEmail
      };

      // Gọi hàm xử lý thanh toán
      const paymentResult = await processPayment(
        finalCart,
        customerInfo,
        paymentMethod,
        voucherCode,
        vouchers
      );

      if (paymentResult.success) {
        // Gửi thông báo cho nhân viên pha chế
        const baristaNoti = sendNotificationToBarista({
          orderId: paymentResult.orderId!,
          items: finalCart,
          customerInfo: customerInfo,
          createdAt: new Date().toLocaleString('vi-VN')
        });

        // Gửi thông báo cho khách hàng
        const customerNoti = sendCustomerNotification({
          orderId: paymentResult.orderId!,
          items: finalCart,
          totalAmount: paymentResult.totalAmount!,
          estimatedDeliveryTime: '30 phút'
        });

        await createOrder({
          orderId: paymentResult.orderId!,
          items: finalCart,
          subtotal: totalPrice,
          onlineDiscount: onlineDiscount,
          pastryDiscount: pastryDiscount,
          voucherCode: voucherCode,
          discount: voucherDiscount,
          shippingFee: shippingFee,
          totalAmount: paymentResult.totalAmount!,
          paymentMethod: paymentMethod,
          customerInfo: customerInfo,
          status: 'CONFIRMED',
          estimatedDeliveryTime: '30 phút'
        });

        // Tạo object đơn hàng đầy đủ để thêm ngay vào state
        const newOrderObj = {
          orderId: paymentResult.orderId!,
          items: finalCart,
          subtotal: totalPrice,
          onlineDiscount: onlineDiscount,
          pastryDiscount: pastryDiscount,
          voucherCode: voucherCode,
          discount: voucherDiscount,
          shippingFee: shippingFee,
          totalAmount: paymentResult.totalAmount!,
          paymentMethod: paymentMethod,
          customerInfo: customerInfo,
          customerName: customerInfo.name,
          customerPhone: customerInfo.phone,
          customerAddress: customerInfo.address,
          status: 'CONFIRMED',
          createdAt: new Date().toLocaleString('vi-VN'),
          estimatedDeliveryTime: '30 phút'
        };
        // Đặt đơn mới lên đầu danh sách người dùng
        setOrders(prev => [newOrderObj, ...prev.filter(o => o.orderId !== newOrderObj.orderId)]);

        // Add to notifications
        const newNotif: AppNotification = {
          id: `order_${paymentResult.orderId}`,
          title: `Đơn hàng #${paymentResult.orderId} đã đặt thành công`,
          message: `Cảm ơn bạn đã đặt hàng. Tổng tiền: ${paymentResult.totalAmount!.toLocaleString()}đ. Dự kiến giao: ${paymentResult.message}`,
          type: 'order',
          time: new Date().toLocaleString('vi-VN'),
          read: false
        };
        setNotifications(prev => [newNotif, ...prev]);

        // Cộng điểm sau khi hoàn tất
        setUserPoints(prev => prev + earnedPoints);

        const getPaymentMethodLabel = (method: string) => {
          if (method === 'vietqr') return 'Chuyển khoản';
          if (method === 'cod') return 'Thanh toán khi nhận hàng (COD)';
          return 'Ví MoMo';
        };

        // Hiển thị thông báo thành công
        Alert.alert(
          '✅ ĐẶT HÀNG THÀNH CÔNG',
          `Cảm ơn bạn! Đơn hàng #${paymentResult.orderId} đã được xác nhận.\n\n` +
          `📦 Chi tiết đơn hàng:\n` +
          `• Thanh toán: ${getPaymentMethodLabel(paymentMethod)}\n` +
          `• Tổng tiền: ${paymentResult.totalAmount!.toLocaleString()}đ\n` +
          `• Thời gian dự kiến: 30 phút\n\n` +
          `⭐ Bạn đã tích lũy thêm ${earnedPoints} điểm!`,
          [
            {
              text: '📋 Xem đơn hàng', onPress: () => {
                setShowCheckout(false);
                setCart([]);
                setRecipientName('');
                setRecipientPhone('');
                setRecipientAddress('');
                setOrderNote('');
                setVoucherCode('');
                setActiveTab('Orders');
              }
            },
            {
              text: 'Trang chủ', style: 'cancel', onPress: () => {
                setShowCheckout(false);
                setCart([]);
                setRecipientName('');
                setRecipientPhone('');
                setRecipientAddress('');
                setOrderNote('');
                setVoucherCode('');
                setActiveTab('Home');
              }
            }
          ]
        );
      } else {
        Alert.alert('❌ LỖI THANH TOÁN', paymentResult.error);
      }
    } catch (error) {
      Alert.alert('❌ LỖI', 'Có lỗi xảy ra: ' + (error as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  // Hàm trợ giúp hiển thị trạng thái đơn hàng
  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      'PENDING': '#FF9800', 'CONFIRMED': '#2196F3', 'ASSIGNED': '#9C27B0',
      'COOKING': '#FF5722', 'READY': '#4CAF50', 'DELIVERING': '#00BCD4',
      'DELIVERED': '#8BC34A', 'CANCELLED': '#F44336'
    };
    return colors[status] || COLORS.textMuted;
  };

  const getStatusLabel = (status: string) => {
    const labels: { [key: string]: string } = {
      'PENDING': '⏳ Chờ xác nhận', 'CONFIRMED': '✅ Đã xác nhận',
      'ASSIGNED': '👨‍🍳 Đã tiếp nhận', 'COOKING': '🔥 Đang pha chế',
      'READY': '📦 Sẵn sàng giao', 'DELIVERING': '🚗 Đang giao',
      'DELIVERED': '✨ Đã giao', 'CANCELLED': '❌ Đã hủy'
    };
    return labels[status] || status;
  };

  const getWeatherDescription = (code: number) => {
    if (code === 0) return 'Trời nắng';
    if (code >= 1 && code <= 3) return 'Mây';
    if (code >= 45 && code <= 48) return 'Sương mù';
    if (code >= 51 && code <= 55) return 'Mưa nhỏ';
    if (code >= 56 && code <= 57) return 'Mưa đá';
    if (code >= 61 && code <= 65) return 'Mưa';
    if (code >= 66 && code <= 67) return 'Mưa tuyết';
    if (code >= 71 && code <= 75) return 'Tuyết';
    if (code >= 77) return 'Mưa đá';
    if (code >= 80 && code <= 82) return 'Mưa rào';
    if (code >= 85 && code <= 86) return 'Tuyết rơi';
    if (code === 95) return 'Bão';
    if (code >= 96) return 'Bão với mưa đá';
    return 'Không xác định';
  };

  const generateSuggestions = (selectedMood: string, weatherCode: number) => {
    let suggested: Product[] = [];
    const isSunny = weatherCode === 0;
    const isRainy = (weatherCode >= 51 && weatherCode <= 82) || (weatherCode >= 95);
    const isCloudy = weatherCode >= 1 && weatherCode <= 3;
    if (selectedMood === 'Vui vẻ') {
      if (isSunny) suggested = COFFEE_DATA.filter(c => c.category === 'Cà phê Việt' && c.name.includes('Đá'));
      else suggested = COFFEE_DATA.filter(c => c.category === 'Cà phê Máy');
    } else if (selectedMood === 'Buồn') {
      if (isRainy) suggested = COFFEE_DATA.filter(c => c.category === 'Cà phê Việt' && !c.name.includes('Đá'));
      else suggested = COFFEE_DATA.filter(c => c.name.includes('Latte') || c.name.includes('Cappuccino'));
    } else if (selectedMood === 'Năng động') {
      suggested = COFFEE_DATA.filter(c => c.category === 'Cà phê Máy' && c.name.includes('Espresso'));
    } else if (selectedMood === 'Thư giãn') {
      suggested = COFFEE_DATA.filter(c => c.name.includes('Latte') || c.name.includes('Cappuccino'));
    } else if (selectedMood === 'Stress') {
      suggested = COFFEE_DATA.filter(c => c.category === 'Trà trái cây');
    }
    setSuggestions(suggested.slice(0, 4));
  };

  const getWeather = async () => {
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Quyền bị từ chối', 'Cần quyền vị trí để lấy thời tiết.');
        return;
      }
      let location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      // Thêm timeout 10 giây cho axios request
      const response = await axios.get(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`,
        { timeout: 10000 } // 10 giây timeout
      );
      const data = response.data;
      const weatherCode = data.current_weather.weathercode;
      setWeather({
        temperature: data.current_weather.temperature,
        weathercode: weatherCode,
        description: getWeatherDescription(weatherCode)
      });
      if (mood) {
        generateSuggestions(mood, weatherCode);
      }
    } catch (error: any) {
      if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
        Alert.alert('Timeout', 'Kết nối mất quá lâu. Vui lòng kiểm tra kết nối mạng của bạn.');
      } else if (error.response?.status === 404 || error.message.includes('Network')) {
        Alert.alert('Lỗi mạng', 'Không thể kết nối. Vui lòng kiểm tra kết nối Internet.');
      } else {
        Alert.alert('Lỗi', 'Không thể lấy thời tiết. Vui lòng thử lại sau.');
      }
      console.error('Weather API Error:', error);
    }
  };

  // Hàm xử lý khi nhấn "Lưu địa chỉ" trong trang cá nhân
  const handleAddAddress = () => {
    if (tempAddress.trim() === '') return;
    const newAddresses = [...userAddresses, { id: Date.now().toString(), text: tempAddress }];
    setUserAddresses(newAddresses);
    saveAddresses(newAddresses);
    setTempAddress('');
  };

  // Hàm cập nhật địa chỉ đã có
  const handleUpdateAddress = () => {
    if (!editingAddressId || editingAddressText.trim() === '') return;
    const newAddresses = userAddresses.map(a =>
      a.id === editingAddressId ? { ...a, text: editingAddressText.trim() } : a
    );
    setUserAddresses(newAddresses);
    saveAddresses(newAddresses);
    setEditingAddressId(null);
    setEditingAddressText('');
  };

  // Hàm xử lý thêm phương thức thanh toán
  const handleAddPayment = () => {
    if (tempPayment.trim() === '') return;
    const newMethods = [...userPaymentMethods, { id: Date.now().toString(), text: tempPayment }];
    setUserPaymentMethods(newMethods);
    savePaymentMethods(newMethods);
    setTempPayment('');
  };

  // Hàm xóa phương thức thanh toán
  const removePayment = async (id: string) => {
    const newMethods = userPaymentMethods.filter(p => p.id !== id);
    setUserPaymentMethods(newMethods);
    await savePaymentMethods(newMethods);
  };

  // Hàm xóa địa chỉ
  const removeAddress = async (id: string) => {
    const newAddresses = userAddresses.filter(a => a.id !== id);
    setUserAddresses(newAddresses);
    await saveAddresses(newAddresses);
  };

  // Xử lý chatbot trả lời
  const handleChatbot = (directInput?: string) => {
    const textToProcess = typeof directInput === 'string' ? directInput : chatInput;
    if (!textToProcess.trim()) return;

    const userMsg = { id: Date.now(), text: textToProcess, sender: 'user' as const };
    setChatHistory(prev => [...prev, userMsg]);

    const inputLower = textToProcess.toLowerCase();
    setChatInput('');

    setTimeout(() => {
      let botReply = '';

      // 1. Nhận diện tình huống
      if (inputLower === 'chào' || inputLower.includes('chào bạn') || inputLower.includes('xin chào') || inputLower === 'hi' || inputLower === 'hello' || inputLower === 'alo' || inputLower === 'chào shop') {
        botReply = "Chào bạn! 👋 Mình là Trợ lý AI của Coffee Shop. Hôm nay bạn muốn gọi món gì hay cần hỗ trợ về đơn hàng không?";
      } else if (inputLower.includes('đơn hàng') || inputLower.includes('order') || inputLower.includes('kiểm tra') || inputLower.includes('trạng thái')) {
        // 3. Tra cứu đơn hàng của người dùng
        const userOrders = orders.filter(o => o.customerInfo?.email === email);
        if (userOrders.length > 0) {
          const latestOrder = userOrders[userOrders.length - 1]; // Lấy đơn mới nhất
          const statusText = getStatusLabel(latestOrder.status);
          botReply = `Bạn hiện có ${userOrders.length} đơn hàng. Đơn gần nhất là #${latestOrder.orderId} đang ở trạng thái: ${statusText}. Đơn được đặt lúc ${latestOrder.createdAt}.`;

          if (latestOrder.status === 'DELIVERING') {
            botReply += "\n🚗 Shipper đang trên đường giao tới bạn rồi đó, hãy chú ý điện thoại nhé!";
          } else if (latestOrder.status === 'READY') {
            botReply += "\n📦 Đơn hàng đã sẵn sàng và sẽ được giao đi ngay lập tức.";
          }
        } else {
          botReply = "Hiện tại bạn chưa có đơn hàng nào trong hệ thống. Hãy đặt món ngay để mình hỗ trợ theo dõi nhé! ☕";
        }
      } else if (inputLower.includes('giao trễ') || inputLower.includes('chậm') || inputLower.includes('lâu quá') || inputLower.includes('chưa thấy')) {
        botReply = "Thành thật xin lỗi bạn vì sự chậm trễ này. Bạn vui lòng cung cấp mã đơn hàng để tôi kiểm tra với shipper ngay nhé!";
      } else if (inputLower.includes('đổ') || inputLower.includes('hư') || inputLower.includes('sai') || inputLower.includes('thiếu') || inputLower.includes('dở')) {
        botReply = "Xin lỗi bạn về trải nghiệm không tốt. Cửa hàng sẽ tiến hành đổi trả và đền bù cho bạn. Vui lòng cho tôi biết mã đơn hàng để hỗ trợ ngay.";
      } else if (inputLower.includes('ngon') || inputLower.includes('tuyệt') || inputLower.includes('tốt') || inputLower.includes('đẹp')) {
        botReply = "Cảm ơn bạn đã khen ngợi! Sự hài lòng của bạn là động lực lớn nhất cho đội ngũ Coffee Shop ☕❤️.";
      } else {
        // 2. Tra cứu sản phẩm trong menu
        const productMatches = COFFEE_DATA.filter(p => inputLower.includes(p.name.toLowerCase()));
        if (productMatches.length > 0) {
          const p = productMatches[0];
          botReply = `Sản phẩm "${p.name}" hiện đang có giá ${p.price.toLocaleString()}đ. Đây là món thuộc nhóm ${p.category}. ${p.desc || ''}`;
        } else {
          // 3. Fallback vào kiến thức đã train
          const match = chatbotKnowledge.find(item => inputLower.includes(item.q.toLowerCase()));
          botReply = match
            ? match.a
            : "Xin lỗi, tôi chưa hiểu rõ ý của bạn. Hãy thử hỏi về thông tin sản phẩm (VD: giá cà phê sữa), khuyến mãi, hoặc vấn đề đơn hàng nhé.";
        }
      }

      setChatHistory(prev => [...prev, { id: Date.now() + 1, text: botReply, sender: 'bot' }]);
    }, 500);
  };

  // Huấn luyện chatbot
  const handleTrainBot = () => {
    if (!trainQuestion || !trainAnswer) {
      Alert.alert('Lỗi', 'Vui lòng nhập cả câu hỏi và câu trả lời!');
      return;
    }
    setChatbotKnowledge(prev => [...prev, { q: trainQuestion, a: trainAnswer }]);
    setTrainQuestion('');
    setTrainAnswer('');
    Alert.alert('Thành công', 'Chatbot đã được học thêm kiến thức mới!');
  };

  const renderProfileSubContent = () => {
    switch (currentProfileSection) {
      case 'info':
        const currentUser = users.find(u => u.email === email);
        return (
          <View style={{ padding: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={styles.sectionTitle}>Thông tin cá nhân</Text>
              {!isEditingInfo && (
                <TouchableOpacity
                  onPress={() => {
                    setEditInfoName(currentUser?.name || '');
                    setEditInfoPhone(currentUser?.phone || '090 123 4567');
                    setIsEditingInfo(true);
                  }}
                  style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(155,111,62,0.12)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 }}
                >
                  <Ionicons name="pencil-outline" size={15} color={COLORS.accent} />
                  <Text style={{ color: COLORS.accent, fontSize: 13, fontWeight: '600', marginLeft: 4 }}>Chỉnh sửa</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Họ và tên */}
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Họ và tên</Text>
              {isEditingInfo ? (
                <TextInput
                  style={[styles.detailValue, { borderBottomWidth: 1, borderBottomColor: COLORS.accent, paddingBottom: 2, minWidth: 160, color: COLORS.text }]}
                  value={editInfoName}
                  onChangeText={setEditInfoName}
                  placeholder="Nhập họ tên..."
                  placeholderTextColor={COLORS.textMuted}
                  autoFocus
                />
              ) : (
                <Text style={styles.detailValue}>{currentUser?.name || 'Khách hàng'}</Text>
              )}
            </View>

            {/* Email - chỉ đọc */}
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Email</Text>
              <Text style={[styles.detailValue, { color: COLORS.textMuted }]}>{email}</Text>
            </View>

            {/* Số điện thoại */}
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Số điện thoại</Text>
              {isEditingInfo ? (
                <TextInput
                  style={[styles.detailValue, { borderBottomWidth: 1, borderBottomColor: COLORS.accent, paddingBottom: 2, minWidth: 160, color: COLORS.text }]}
                  value={editInfoPhone}
                  onChangeText={setEditInfoPhone}
                  placeholder="Nhập số điện thoại..."
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="phone-pad"
                />
              ) : (
                <Text style={styles.detailValue}>{currentUser?.phone || '090 123 4567'}</Text>
              )}
            </View>

            {/* Ngày tham gia - chỉ đọc */}
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Ngày tham gia</Text>
              <Text style={[styles.detailValue, { color: COLORS.textMuted }]}>{currentUser?.joinDate || 'Chưa xác định'}</Text>
            </View>

            {isEditingInfo ? (
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
                <TouchableOpacity
                  style={[styles.loginButton, { flex: 1, paddingVertical: 12, backgroundColor: COLORS.accent }]}
                  onPress={() => {
                    if (!editInfoName.trim()) {
                      Alert.alert('Lỗi', 'Họ tên không được để trống!');
                      return;
                    }
                    setUsers(prev => prev.map(u =>
                      u.email === email
                        ? { ...u, name: editInfoName.trim(), phone: editInfoPhone.trim() }
                        : u
                    ));
                    setIsEditingInfo(false);
                    Alert.alert('✅ Thành công', 'Thông tin cá nhân đã được cập nhật!');
                  }}
                >
                  <Text style={styles.loginButtonText}>💾 Lưu thay đổi</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.loginButton, { flex: 1, paddingVertical: 12, backgroundColor: COLORS.border }]}
                  onPress={() => setIsEditingInfo(false)}
                >
                  <Text style={[styles.loginButtonText, { color: COLORS.text }]}>Hủy</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>
        );
      case 'address':
        return (
          <View style={{ padding: 10 }}>
            <Text style={styles.sectionTitle}>Địa chỉ</Text>

            {userAddresses.length === 0 ? (
              <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                <Ionicons name="location-outline" size={40} color={COLORS.border} />
                <Text style={{ color: COLORS.textMuted, marginTop: 10 }}>Bạn chưa có địa chỉ nào được lưu.</Text>
              </View>
            ) : (
              userAddresses.map((addr: Address) => (
                <View key={addr.id} style={styles.addressBox}>
                  {editingAddressId === addr.id ? (
                    <View>
                      <TextInput
                        style={[styles.checkoutInput, { marginBottom: 10 }]}
                        value={editingAddressText}
                        onChangeText={setEditingAddressText}
                        placeholder="Nhập địa chỉ mới..."
                        placeholderTextColor={COLORS.textMuted}
                        autoFocus
                      />
                      <View style={{ flexDirection: 'row', gap: 10 }}>
                        <TouchableOpacity
                          style={[styles.loginButton, { flex: 1, paddingVertical: 10, backgroundColor: COLORS.accent }]}
                          onPress={handleUpdateAddress}
                        >
                          <Text style={[styles.loginButtonText, { fontSize: 14 }]}>💾 Lưu</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.loginButton, { flex: 1, paddingVertical: 10, backgroundColor: COLORS.border }]}
                          onPress={() => { setEditingAddressId(null); setEditingAddressText(''); }}
                        >
                          <Text style={[styles.loginButtonText, { fontSize: 14, color: COLORS.text }]}>Hủy</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                        <Ionicons name="location" size={20} color={COLORS.accent} />
                        <Text style={[styles.infoText, { marginLeft: 10, flex: 1, marginBottom: 0 }]}>{addr.text}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 12 }}>
                        <TouchableOpacity onPress={() => { setEditingAddressId(addr.id); setEditingAddressText(addr.text); }}>
                          <Ionicons name="pencil-outline" size={20} color={COLORS.accent} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => removeAddress(addr.id)}>
                          <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}
                </View>
              ))
            )}

            <View style={{ marginTop: 20, borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 20 }}>
              <Text style={[styles.sectionTitle, { fontSize: 14 }]}>Thêm địa chỉ mới</Text>
              <TextInput
                style={styles.checkoutInput}
                placeholder="Nhập địa chỉ của bạn (VD: 123 Lê Lợi...)"
                placeholderTextColor={COLORS.textMuted}
                value={tempAddress}
                onChangeText={setTempAddress}
              />
              <TouchableOpacity
                style={[styles.loginButton, { marginTop: 15, backgroundColor: tempAddress.trim() ? COLORS.accent : COLORS.border }]}
                onPress={handleAddAddress}
                disabled={!tempAddress.trim()}
              >
                <Text style={styles.loginButtonText}>Lưu địa chỉ</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      case 'payment':
        return (
          <View style={{ padding: 10 }}>
            <Text style={styles.sectionTitle}>Phương thức thanh toán</Text>

            {userPaymentMethods.length === 0 ? (
              <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                <Ionicons name="card-outline" size={40} color={COLORS.border} />
                <Text style={{ color: COLORS.textMuted, marginTop: 10 }}>Chưa có phương thức thanh toán nào.</Text>
              </View>
            ) : (
              userPaymentMethods.map((pm: PaymentMethod) => (
                <View key={pm.id} style={styles.paymentMethodItem}>
                  <Ionicons name="card" size={24} color={COLORS.accent} />
                  <Text style={[styles.momoText, { flex: 1 }]}>{pm.text}</Text>
                  <TouchableOpacity onPress={() => removePayment(pm.id)}>
                    <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
                  </TouchableOpacity>
                </View>
              ))
            )}

            <View style={{ marginTop: 20, borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 20 }}>
              <Text style={[styles.sectionTitle, { fontSize: 14 }]}>Liên kết phương thức mới</Text>
              <TextInput
                style={styles.checkoutInput}
                placeholder="VD: Ví MoMo - 090xxx, Visa - ****1234..."
                placeholderTextColor={COLORS.textMuted}
                value={tempPayment}
                onChangeText={setTempPayment}
              />
              <TouchableOpacity
                style={[styles.loginButton, { marginTop: 15, backgroundColor: tempPayment.trim() ? COLORS.accent : COLORS.border }]}
                onPress={handleAddPayment}
                disabled={!tempPayment.trim()}
              >
                <Text style={styles.loginButtonText}>Thêm phương thức</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      case 'order_detail':
        if (!selectedOrderDetail) return null;
        return (
          <View style={{ padding: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
              <TouchableOpacity onPress={() => setProfileModalVisible(false)} style={{ marginRight: 15 }}>
                <Ionicons name="arrow-back" size={24} color={COLORS.text} />
              </TouchableOpacity>
              <Text style={styles.sectionTitle}>Chi tiết đơn hàng #{selectedOrderDetail.orderId}</Text>
            </View>

            <View style={[styles.sectionCard, { backgroundColor: COLORS.surfaceLight }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 }}>
                <Text style={{ color: COLORS.textMuted }}>Trạng thái:</Text>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedOrderDetail.status) }]}>
                  <Text style={{ color: '#fff', fontSize: 12, fontWeight: 'bold' }}>{getStatusLabel(selectedOrderDetail.status)}</Text>
                </View>
              </View>
              <Text style={{ color: COLORS.textMuted, fontSize: 12, marginBottom: 5 }}>Thời gian đặt: {selectedOrderDetail.createdAt}</Text>
              <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>Mã vận đơn: VN-{selectedOrderDetail.orderId}-FAST</Text>
            </View>

            {/* TIẾN TRÌNH ĐƠN HÀNG (3 TRẠNG THÁI) */}
            {selectedOrderDetail.status !== 'CANCELLED' && (
              <View style={[styles.sectionCard, { backgroundColor: COLORS.surfaceLight, paddingVertical: 20 }]}>
                {(() => {
                  const s = selectedOrderDetail.status;
                  const step2Active = s === 'DELIVERING' || s === 'DELIVERED';
                  const step3Active = s === 'DELIVERED';

                  return (
                    <View>
                      <View style={{ flexDirection: 'row', marginBottom: 8, position: 'relative' }}>
                        {/* Lines in background */}
                        <View style={{ position: 'absolute', top: 16, left: '16.6%', width: '33.4%', height: 3, backgroundColor: step2Active ? COLORS.accent : COLORS.border, zIndex: 1 }} />
                        <View style={{ position: 'absolute', top: 16, left: '50%', width: '33.4%', height: 3, backgroundColor: step3Active ? COLORS.accent : COLORS.border, zIndex: 1 }} />

                        {/* Step 1 */}
                        <View style={{ flex: 1, alignItems: 'center', zIndex: 2 }}>
                          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: COLORS.accent, justifyContent: 'center', alignItems: 'center' }}>
                            <Ionicons name="cafe" size={16} color="#fff" />
                          </View>
                        </View>

                        {/* Step 2 */}
                        <View style={{ flex: 1, alignItems: 'center', zIndex: 2 }}>
                          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: step2Active ? COLORS.accent : COLORS.border, justifyContent: 'center', alignItems: 'center' }}>
                            <Ionicons name="bicycle" size={18} color="#fff" />
                          </View>
                        </View>

                        {/* Step 3 */}
                        <View style={{ flex: 1, alignItems: 'center', zIndex: 2 }}>
                          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: step3Active ? COLORS.accent : COLORS.border, justifyContent: 'center', alignItems: 'center' }}>
                            <Ionicons name="checkmark-done" size={18} color="#fff" />
                          </View>
                        </View>
                      </View>

                      {/* Texts */}
                      <View style={{ flexDirection: 'row' }}>
                        <Text style={{ flex: 1, color: COLORS.accent, fontSize: 11, textAlign: 'center', fontWeight: 'bold' }}>Quán đang{'\n'}làm món</Text>
                        <Text style={{ flex: 1, color: step2Active ? COLORS.accent : COLORS.textMuted, fontSize: 11, textAlign: 'center', fontWeight: step2Active ? 'bold' : 'normal' }}>Shipper đã{'\n'}nhận đơn</Text>
                        <Text style={{ flex: 1, color: step3Active ? COLORS.accent : COLORS.textMuted, fontSize: 11, textAlign: 'center', fontWeight: step3Active ? 'bold' : 'normal' }}>Đơn hàng{'\n'}đã giao</Text>
                      </View>
                    </View>
                  );
                })()}
              </View>
            )}

            <View style={[styles.sectionCard, { backgroundColor: COLORS.surfaceLight }]}>
              <Text style={[styles.sectionTitle, { fontSize: 15, marginBottom: 15 }]}>Sản phẩm đã đặt</Text>
              {selectedOrderDetail.items?.map((item, idx) => (
                <View key={idx} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                  <Text style={{ color: COLORS.text, flex: 1 }}>{item.quantity}x {item.name}</Text>
                  <Text style={{ color: COLORS.text, fontWeight: '500' }}>{(item.price * item.quantity).toLocaleString()}đ</Text>
                </View>
              ))}

              <View style={{ marginTop: 10, paddingTop: 15, borderTopWidth: 0.5, borderTopColor: COLORS.border }}>
                <View style={styles.rowBetween}>
                  <Text style={styles.infoText}>Tổng cộng</Text>
                  <Text style={styles.infoText}>{(selectedOrderDetail.totalAmount - 15000).toLocaleString()}đ</Text>
                </View>
                <View style={styles.rowBetween}>
                  <Text style={styles.infoText}>Phí giao hàng</Text>
                  <Text style={styles.infoText}>15.000đ</Text>
                </View>
                <View style={[styles.rowBetween, { marginTop: 10 }]}>
                  <Text style={{ color: COLORS.text, fontWeight: 'bold', fontSize: 18 }}>Tổng thanh toán</Text>
                  <Text style={{ color: COLORS.accent, fontWeight: 'bold', fontSize: 20 }}>{selectedOrderDetail.totalAmount.toLocaleString()}đ</Text>
                </View>
              </View>
            </View>

            <View style={[styles.sectionCard, { backgroundColor: COLORS.surfaceLight, marginBottom: 30 }]}>
              <Text style={[styles.sectionTitle, { fontSize: 15, marginBottom: 15 }]}>Thông tin giao hàng</Text>
              <View style={{ marginBottom: 10 }}>
                <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>Người nhận</Text>
                <Text style={{ color: COLORS.text, fontWeight: '500' }}>{selectedOrderDetail.customerInfo?.name || 'Chưa cập nhật'}</Text>
              </View>
              <View style={{ marginBottom: 10 }}>
                <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>Số điện thoại</Text>
                <Text style={{ color: COLORS.text, fontWeight: '500' }}>{selectedOrderDetail.customerInfo?.phone || '090 123 4567'}</Text>
              </View>
              <View style={{ marginBottom: 10 }}>
                <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>Địa chỉ</Text>
                <Text style={{ color: COLORS.text, fontWeight: '500' }}>{selectedOrderDetail.customerInfo?.address || 'Địa chỉ đã lưu'}</Text>
              </View>
              {selectedOrderDetail.customerInfo?.orderNote && (
                <View>
                  <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>Ghi chú</Text>
                  <Text style={{ color: COLORS.text, fontStyle: 'italic' }}>"{selectedOrderDetail.customerInfo.orderNote}"</Text>
                </View>
              )}
            </View>
          </View>
        );
      case 'support':
        return (
          <View style={{ flex: 1, backgroundColor: COLORS.background, borderRadius: 20, overflow: 'hidden' }}>
            {/* Header AI */}
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surfaceLight, padding: 15, borderBottomWidth: 1, borderBottomColor: COLORS.border }}>
              <View style={{ position: 'relative' }}>
                <Image
                  source={{ uri: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?q=80&w=200' }}
                  style={{ width: 50, height: 50, borderRadius: 25, borderWidth: 2, borderColor: COLORS.accent }}
                />
                <View style={{ position: 'absolute', bottom: 0, right: 0, width: 14, height: 14, backgroundColor: '#4CAF50', borderRadius: 7, borderWidth: 2, borderColor: COLORS.surfaceLight }} />
              </View>
              <View style={{ flex: 1, marginLeft: 15 }}>
                <Text style={{ fontSize: 18, fontWeight: 'bold', color: COLORS.text }}>Coffee AI Assistant</Text>
                <Text style={{ fontSize: 12, color: COLORS.textMuted }}>Luôn sẵn sàng hỗ trợ bạn 24/7</Text>
              </View>
              <TouchableOpacity
                onPress={() => setIsTrainingMode(!isTrainingMode)}
                style={{ backgroundColor: isTrainingMode ? COLORS.danger : 'rgba(182, 120, 67, 0.1)', padding: 8, borderRadius: 12 }}
              >
                <Ionicons name={isTrainingMode ? "close" : "school"} size={22} color={isTrainingMode ? "#fff" : COLORS.accent} />
              </TouchableOpacity>
            </View>

            {isTrainingMode ? (
              <ScrollView style={{ padding: 20 }}>
                <View style={{ alignItems: 'center', marginBottom: 20 }}>
                  <Ionicons name="library" size={40} color={COLORS.accent} />
                  <Text style={{ fontSize: 16, fontWeight: 'bold', color: COLORS.text, marginTop: 10 }}>Huấn luyện AI</Text>
                  <Text style={{ fontSize: 13, color: COLORS.textMuted, textAlign: 'center', marginTop: 5 }}>Thêm kiến thức mới để trợ lý ảo có thể trả lời khách hàng tốt hơn.</Text>
                </View>

                <View style={[styles.sectionCard, { backgroundColor: COLORS.surfaceLight }]}>
                  <Text style={{ color: COLORS.text, fontWeight: 'bold', marginBottom: 5 }}>Từ khóa (Ví dụ: wifi, giờ mở cửa)</Text>
                  <TextInput
                    style={[styles.checkoutInput, { marginTop: 0, marginBottom: 15 }]}
                    placeholder="Nhập từ khóa..."
                    placeholderTextColor={COLORS.textMuted}
                    value={trainQuestion}
                    onChangeText={setTrainQuestion}
                  />

                  <Text style={{ color: COLORS.text, fontWeight: 'bold', marginBottom: 5 }}>Câu trả lời của Bot</Text>
                  <TextInput
                    style={[styles.checkoutInput, { height: 100, textAlignVertical: 'top', marginTop: 0 }]}
                    placeholder="Nhập câu trả lời..."
                    placeholderTextColor={COLORS.textMuted}
                    multiline
                    value={trainAnswer}
                    onChangeText={setTrainAnswer}
                  />

                  <TouchableOpacity
                    style={[styles.loginButton, { marginTop: 20, shadowColor: COLORS.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 }]}
                    onPress={handleTrainBot}
                  >
                    <Text style={styles.loginButtonText}>Cập nhật kiến thức</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            ) : (
              <View style={{ height: 450, backgroundColor: COLORS.surface }}>
                <ScrollView
                  style={{ flex: 1, padding: 15 }}
                  ref={chatScrollViewRef}
                  showsVerticalScrollIndicator={false}
                >
                  {chatHistory.map(chat => (
                    <View key={chat.id} style={{
                      flexDirection: chat.sender === 'user' ? 'row-reverse' : 'row',
                      marginBottom: 15,
                      alignItems: 'flex-end'
                    }}>
                      {chat.sender === 'bot' && (
                        <Image
                          source={{ uri: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?q=80&w=200' }}
                          style={{ width: 30, height: 30, borderRadius: 15, marginRight: 10 }}
                        />
                      )}
                      <View style={{
                        backgroundColor: chat.sender === 'user' ? COLORS.accent : COLORS.surfaceLight,
                        padding: 12,
                        borderRadius: 20,
                        borderBottomRightRadius: chat.sender === 'user' ? 4 : 20,
                        borderBottomLeftRadius: chat.sender === 'bot' ? 4 : 20,
                        maxWidth: '75%',
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 1 },
                        shadowOpacity: 0.1,
                        shadowRadius: 2,
                        elevation: 2
                      }}>
                        <Text style={{ color: chat.sender === 'user' ? '#fff' : COLORS.text, fontSize: 14, lineHeight: 20 }}>{chat.text}</Text>
                      </View>
                    </View>
                  ))}
                  <View style={{ height: 10 }} />
                </ScrollView>

                {/* Quick Replies */}
                <View style={{ paddingHorizontal: 15, paddingBottom: 10 }}>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {['Giờ mở cửa?', 'Địa chỉ ở đâu?', 'Có khuyến mãi gì không?'].map((q, idx) => (
                      <TouchableOpacity
                        key={idx}
                        style={{ backgroundColor: COLORS.surfaceLight, paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20, marginRight: 10, borderWidth: 1, borderColor: COLORS.border }}
                        onPress={() => {
                          handleChatbot(q);
                        }}
                      >
                        <Text style={{ color: COLORS.accent, fontSize: 13, fontWeight: '500' }}>{q}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                {/* Input Area */}
                <View style={{ flexDirection: 'row', padding: 15, backgroundColor: COLORS.surfaceLight, borderTopWidth: 1, borderTopColor: COLORS.border, alignItems: 'center' }}>
                  <TextInput
                    style={{ flex: 1, backgroundColor: COLORS.surface, borderRadius: 25, paddingHorizontal: 20, paddingVertical: 12, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border }}
                    placeholder="Nhập câu hỏi của bạn..."
                    placeholderTextColor={COLORS.textMuted}
                    value={chatInput}
                    onChangeText={setChatInput}
                    onSubmitEditing={() => handleChatbot()}
                    blurOnSubmit={false}
                  />
                  <TouchableOpacity
                    style={{ backgroundColor: chatInput.trim() ? COLORS.accent : COLORS.border, width: 46, height: 46, borderRadius: 23, justifyContent: 'center', alignItems: 'center', marginLeft: 10 }}
                    onPress={() => handleChatbot()}
                    disabled={!chatInput.trim()}
                  >
                    <Ionicons name="send" size={20} color="#fff" style={{ marginLeft: 3 }} />
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        );
      case 'settings':
        return (
          <View style={{ padding: 10 }}>
            <Text style={styles.sectionTitle}>Cài đặt hệ thống</Text>

            <TouchableOpacity style={styles.settingRow} onPress={() => setPushEnabled(!pushEnabled)}>
              <Text style={styles.profileOptionText}>Thông báo đẩy</Text>
              <Ionicons
                name={pushEnabled ? "toggle" : "toggle-outline"}
                size={32}
                color={pushEnabled ? COLORS.accent : COLORS.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity style={styles.settingRow} onPress={() => setIsDarkMode(!isDarkMode)}>
              <Text style={styles.profileOptionText}>Chế độ tối (Dark Mode)</Text>
              <Ionicons
                name={isDarkMode ? "toggle" : "toggle-outline"}
                size={32}
                color={isDarkMode ? COLORS.accent : COLORS.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity style={styles.settingRow} onPress={() => {
              Alert.alert("Ngôn ngữ", "Chọn ngôn ngữ của bạn", [
                { text: "Tiếng Việt", onPress: () => setCurrentLanguage("Tiếng Việt") },
                { text: "English", onPress: () => setCurrentLanguage("English") }
              ]);
            }}>
              <Text style={styles.profileOptionText}>Ngôn ngữ</Text>
              <Text style={styles.detailValue}>{currentLanguage}</Text>
            </TouchableOpacity>

            <View style={styles.settingRow}>
              <Text style={styles.profileOptionText}>Phiên bản ứng dụng</Text>
              <TouchableOpacity onPress={() => Alert.alert("Cập nhật", "Bạn đang sử dụng phiên bản mới nhất v2.4.0")}>
                <Text style={{ color: COLORS.textMuted, fontSize: 14 }}>v2.4.0 (Kiểm tra)</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'Notify':
        const unreadCount = notifications.filter(n => !n.read).length;
        if (unreadCount > 0) {
          setTimeout(() => {
            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
          }, 1000);
        }

        return (
          <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }}>
            <View style={{ padding: 20 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <Text style={styles.mainTitle}>🔔 Thông Báo</Text>
                {unreadCount > 0 && (
                  <View style={{ backgroundColor: COLORS.danger, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 }}>
                    <Text style={{ color: '#fff', fontSize: 12, fontWeight: 'bold' }}>{unreadCount} chưa đọc</Text>
                  </View>
                )}
              </View>

              {notifications.length === 0 ? (
                <View style={{ alignItems: 'center', marginTop: 40 }}>
                  <Ionicons name="notifications-off-outline" size={60} color={COLORS.border} />
                  <Text style={{ color: COLORS.textMuted, marginTop: 10 }}>Chưa có thông báo nào.</Text>
                </View>
              ) : (
                notifications.map(notif => (
                  <View key={notif.id} style={[styles.sectionCard, {
                    backgroundColor: notif.read ? COLORS.surfaceLight : 'rgba(182, 120, 67, 0.1)',
                    borderLeftWidth: 4,
                    borderLeftColor: notif.type === 'order' ? COLORS.success : COLORS.accent
                  }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5 }}>
                      <Text style={{ fontSize: 24, marginRight: 10 }}>
                        {notif.type === 'order' ? '✅' : notif.type === 'welcome' ? '👋' : '🔔'}
                      </Text>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.sectionTitle, { marginBottom: 2 }]}>{notif.title}</Text>
                        <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>{notif.time}</Text>
                      </View>
                      {!notif.read && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.danger }} />}
                    </View>
                    <Text style={[styles.infoText, { marginTop: 8 }]}>{notif.message}</Text>
                    {notif.type === 'order' && (
                      <TouchableOpacity style={{ marginTop: 10, backgroundColor: COLORS.success, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, alignSelf: 'flex-start' }} onPress={() => setActiveTab('Orders')}>
                        <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 12 }}>Xem đơn hàng</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ))
              )}
              <View style={{ height: 20 }} />
            </View>
          </ScrollView>
        );
      case 'Gift':
        return (
          <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }}>
            <View style={{ padding: 20 }}>
              <Text style={styles.mainTitle}>🎁 Ưu Đãi & Khuyến Mãi</Text>
              <Text style={{ color: COLORS.textMuted, marginBottom: 20, fontSize: 14 }}>Các mã giảm giá và ưu đãi đặc biệt dành cho bạn</Text>

              {/* Vouchers Section */}
              <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: 'bold', marginBottom: 12, marginTop: 10 }}>💳 Mã Giảm Giá Của Bạn</Text>

              {/* Voucher 1 */}
              <View style={[styles.sectionCard, { backgroundColor: 'rgba(212, 153, 0, 0.08)', borderLeftWidth: 4, borderLeftColor: '#D49900' }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <View>
                    <Text style={{ color: COLORS.accent, fontSize: 18, fontWeight: 'bold' }}>COFFEE20</Text>
                    <Text style={styles.infoText}>Giảm 20% tất cả sản phẩm</Text>
                  </View>
                  <TouchableOpacity
                    style={{ backgroundColor: COLORS.accent, paddingVertical: 8, paddingHorizontal: 15, borderRadius: 8 }}
                    onPress={() => handleCopyVoucher('COFFEE20')}
                  >
                    <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 12 }}>Sao chép</Text>
                  </TouchableOpacity>
                </View>
                <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>Hạn sử dụng: 31/12/2026</Text>
              </View>

              {/* Voucher 2 */}
              <View style={[styles.sectionCard, { backgroundColor: 'rgba(76, 175, 80, 0.08)', borderLeftWidth: 4, borderLeftColor: COLORS.success }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <View>
                    <Text style={{ color: COLORS.success, fontSize: 18, fontWeight: 'bold' }}>FREESHIP</Text>
                    <Text style={styles.infoText}>Miễn phí vận chuyển</Text>
                  </View>
                  <TouchableOpacity
                    style={{ backgroundColor: COLORS.success, paddingVertical: 8, paddingHorizontal: 15, borderRadius: 8 }}
                    onPress={() => handleCopyVoucher('FREESHIP')}
                  >
                    <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 12 }}>Sao chép</Text>
                  </TouchableOpacity>
                </View>
                <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>Áp dụng cho đơn từ 200.000đ</Text>
              </View>

              {/* Voucher 3 */}
              <View style={[styles.sectionCard, { backgroundColor: 'rgba(233, 30, 99, 0.08)', borderLeftWidth: 4, borderLeftColor: '#E91E63' }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <View>
                    <Text style={{ color: '#E91E63', fontSize: 18, fontWeight: 'bold' }}>NEWUSER</Text>
                    <Text style={styles.infoText}>Giảm 50.000đ cho lần đầu</Text>
                  </View>
                  <TouchableOpacity
                    style={{ backgroundColor: '#E91E63', paddingVertical: 8, paddingHorizontal: 15, borderRadius: 8 }}
                    onPress={() => handleCopyVoucher('NEWUSER')}
                  >
                    <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 12 }}>Sao chép</Text>
                  </TouchableOpacity>
                </View>
                <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>Chỉ dành cho thành viên mới</Text>
              </View>

              {/* Active Promotions */}
              <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: 'bold', marginBottom: 12, marginTop: 20 }}>🏷️ Chương Trình Ưu Đãi Đang Diễn Ra</Text>

              <View style={[styles.sectionCard, { backgroundColor: 'rgba(63, 81, 181, 0.1)' }]}>
                <Text style={{ color: COLORS.accent, fontSize: 14, fontWeight: 'bold', marginBottom: 8 }}>🎯 Mua 2 Tặng 1</Text>
                <Text style={styles.infoText}>• Mua 2 ly cà phê bất kỳ, tặng 1 Bánh Quy Bơ miễn phí</Text>
                <Text style={styles.infoText}>• Áp dụng từ thứ 2 đến thứ 6</Text>
                <Text style={{ color: COLORS.textMuted, fontSize: 11, marginTop: 8 }}>⏰ Còn 15 ngày nữa</Text>
              </View>

              <View style={[styles.sectionCard, { backgroundColor: 'rgba(255, 152, 0, 0.1)' }]}>
                <Text style={{ color: COLORS.accent, fontSize: 14, fontWeight: 'bold', marginBottom: 8 }}>💰 Đặt Hàng Online</Text>
                <Text style={styles.infoText}>• Tất cả đơn hàng online được giảm 10% thêm</Text>
                <Text style={styles.infoText}>• Không cần mã, tự động áp dụng</Text>
                <Text style={{ color: COLORS.textMuted, fontSize: 11, marginTop: 8 }}>⏰ Áp dụng hàng ngày</Text>
              </View>

              {/* Member Benefits */}
              <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: 'bold', marginBottom: 12, marginTop: 20 }}>👑 Quyền Lợi Thành Viên</Text>

              <View style={[styles.sectionCard]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <Text style={{ fontSize: 24, marginRight: 10 }}>⭐</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: COLORS.text, fontWeight: 'bold' }}>Tích Điểm Mua Hàng</Text>
                    <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>1 điểm = 1.000đ chi tiêu</Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <Text style={{ fontSize: 24, marginRight: 10 }}>🎁</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: COLORS.text, fontWeight: 'bold' }}>Đổi Điểm Lấy Quà</Text>
                    <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>100 điểm = 1 ly cà phê miễn phí</Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <Text style={{ fontSize: 24, marginRight: 10 }}>🎂</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: COLORS.text, fontWeight: 'bold' }}>Sinh Nhật Đặc Biệt</Text>
                    <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>Nhận voucher 50.000đ vào ngày sinh nhật</Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ fontSize: 24, marginRight: 10 }}>🚀</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: COLORS.text, fontWeight: 'bold' }}>Ưu Tiên VIP</Text>
                    <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>Hỗ trợ khách hàng ưu tiên 24/7</Text>
                  </View>
                </View>
              </View>

              {/* Upcoming Events */}
              <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: 'bold', marginBottom: 12, marginTop: 20 }}>📅 Sự Kiện Sắp Tới</Text>

              <View style={[styles.sectionCard, { backgroundColor: 'rgba(156, 39, 176, 0.1)' }]}>
                <Text style={{ color: '#9C27B0', fontSize: 14, fontWeight: 'bold', marginBottom: 8 }}>☕ Ngày Quốc Tế Cà Phê - 29/9</Text>
                <Text style={styles.infoText}>Giảm giá 30% toàn bộ menu cà phê</Text>
                <Text style={{ color: COLORS.textMuted, fontSize: 11, marginTop: 8 }}>⏰ Còn 160 ngày nữa</Text>
              </View>

              <View style={[styles.sectionCard, { backgroundColor: 'rgba(244, 67, 54, 0.1)' }]}>
                <Text style={{ color: '#F44336', fontSize: 14, fontWeight: 'bold', marginBottom: 8 }}>🔥 Flash Sale Cuối Tuần</Text>
                <Text style={styles.infoText}>Giảm giá từ 20-50% mỗi thứ 6 và chủ nhật</Text>
                <Text style={{ color: COLORS.textMuted, fontSize: 11, marginTop: 8 }}>⏰ Diễn ra định kỳ</Text>
              </View>

              {/* How to Redeem */}
              <View style={{ backgroundColor: COLORS.surface, borderRadius: 15, padding: 15, marginTop: 20, marginBottom: 30 }}>
                <Text style={{ color: COLORS.text, fontSize: 14, fontWeight: 'bold', marginBottom: 10 }}>❓ Cách Sử Dụng Mã Giảm Giá</Text>
                <Text style={{ color: COLORS.textMuted, fontSize: 12, marginBottom: 8 }}>1. Sao chép mã từ phần "Mã Giảm Giá"</Text>
                <Text style={{ color: COLORS.textMuted, fontSize: 12, marginBottom: 8 }}>2. Thêm sản phẩm vào giỏ hàng</Text>
                <Text style={{ color: COLORS.textMuted, fontSize: 12, marginBottom: 8 }}>3. Chọn "Thanh Toán" và dán mã vào ô voucher</Text>
                <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>4. Xác nhận và thanh toán</Text>
              </View>
            </View>
          </ScrollView>
        );
      case 'Profile':
        const rank = userPoints < 500 ? 'Thành viên Bạc' : userPoints < 2000 ? 'Thành viên Vàng' : 'Thành viên Kim Cương';
        const rankColor = userPoints < 500 ? '#C0C0C0' : userPoints < 2000 ? '#FFD700' : '#b9f2ff';

        return (
          <ScrollView style={{ flex: 1, padding: 20 }}>
            {isLoggedIn ? (
              <View style={{ alignItems: 'center', marginBottom: 30, marginTop: 10 }}>
                <View style={{ width: 90, height: 90, borderRadius: 45, backgroundColor: COLORS.accent, justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: rankColor }}>
                  <Text style={{ fontSize: 36, color: '#fff', fontWeight: 'bold' }}>{email.charAt(0).toUpperCase()}</Text>
                </View>
                <Text style={[styles.mainTitle, { marginTop: 15 }]}>{email}</Text>
                <View style={{ backgroundColor: rankColor, paddingHorizontal: 15, paddingVertical: 6, borderRadius: 20, marginTop: 10, flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="trophy" size={16} color={COLORS.text} />
                  <Text style={{ color: COLORS.text, fontWeight: 'bold', marginLeft: 5 }}>{rank} • {userPoints} điểm</Text>
                </View>
              </View>
            ) : (
              <View style={{ alignItems: 'center', marginBottom: 30, marginTop: 10 }}>
                <View style={{ width: 90, height: 90, borderRadius: 45, backgroundColor: COLORS.border, justifyContent: 'center', alignItems: 'center' }}>
                  <Ionicons name="person" size={45} color={COLORS.textMuted} />
                </View>
                <TouchableOpacity
                  onPress={() => setShowLoginModal(true)}
                  style={{ marginTop: 15, backgroundColor: COLORS.accent, paddingHorizontal: 25, paddingVertical: 10, borderRadius: 20 }}
                >
                  <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16 }}>Đăng nhập / Đăng ký</Text>
                </TouchableOpacity>
                <Text style={{ color: COLORS.textMuted, fontSize: 13, marginTop: 8 }}>Đăng nhập để nhận nhiều ưu đãi hơn</Text>
              </View>
            )}

            <Text style={{ color: COLORS.textMuted, fontSize: 14, fontWeight: 'bold', marginBottom: 10, marginLeft: 5 }}>TÀI KHOẢN</Text>
            <View style={{ backgroundColor: COLORS.surface, borderRadius: 15, marginBottom: 20 }}>
              <TouchableOpacity
                style={[styles.profileOption, { borderBottomWidth: 0.5, borderBottomColor: COLORS.border }]}
                onPress={() => {
                  if (!isLoggedIn) { setShowLoginModal(true); return; }
                  setCurrentProfileSection('info');
                  setProfileModalVisible(true);
                }}
              >
                <View style={styles.profileOptionLeft}>
                  <View style={styles.profileIconBg}><Ionicons name="person-outline" size={20} color={COLORS.accent} /></View>
                  <Text style={styles.profileOptionText}>Thông tin cá nhân</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.profileOption, { borderBottomWidth: 0.5, borderBottomColor: COLORS.border }]}
                onPress={() => {
                  if (!isLoggedIn) { setShowLoginModal(true); return; }
                  setCurrentProfileSection('address');
                  setProfileModalVisible(true);
                }}
              >
                <View style={styles.profileOptionLeft}>
                  <View style={styles.profileIconBg}><Ionicons name="location-outline" size={20} color={COLORS.accent} /></View>
                  <Text style={styles.profileOptionText}>Địa chỉ</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.profileOption}
                onPress={() => {
                  if (!isLoggedIn) { setShowLoginModal(true); return; }
                  setCurrentProfileSection('payment');
                  setProfileModalVisible(true);
                }}
              >
                <View style={styles.profileOptionLeft}>
                  <View style={styles.profileIconBg}><Ionicons name="card-outline" size={20} color={COLORS.accent} /></View>
                  <Text style={styles.profileOptionText}>Phương thức thanh toán</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>

            <Text style={{ color: COLORS.textMuted, fontSize: 14, fontWeight: 'bold', marginBottom: 10, marginLeft: 5 }}>HỖ TRỢ & CÀI ĐẶT</Text>
            <View style={{ backgroundColor: COLORS.surface, borderRadius: 15, marginBottom: 20 }}>
              <TouchableOpacity
                style={[styles.profileOption, { borderBottomWidth: 0.5, borderBottomColor: COLORS.border }]}
                onPress={() => { setCurrentProfileSection('support'); setProfileModalVisible(true); }}
              >
                <View style={styles.profileOptionLeft}>
                  <View style={styles.profileIconBg}><Ionicons name="headset-outline" size={20} color={COLORS.accent} /></View>
                  <Text style={styles.profileOptionText}>Trung tâm trợ giúp</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.profileOption, { borderBottomWidth: 0.5, borderBottomColor: COLORS.border }]}
                onPress={() => { setCurrentProfileSection('settings'); setProfileModalVisible(true); }}
              >
                <View style={styles.profileOptionLeft}>
                  <View style={styles.profileIconBg}><Ionicons name="settings-outline" size={20} color={COLORS.accent} /></View>
                  <Text style={styles.profileOptionText}>Cài đặt</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
              </TouchableOpacity>
              {isLoggedIn && (
                <TouchableOpacity
                  style={styles.profileOption}
                  onPress={() => {
                    Alert.alert("Xác nhận", "Bạn có chắc chắn muốn đăng xuất không?", [
                      { text: "Hủy", style: "cancel" },
                      {
                        text: "Đăng xuất", onPress: () => {
                          setIsLoggedIn(false);
                          setCart([]);
                          setActiveTab('Home');
                          setRecipientName('');
                          setRecipientPhone('');
                          setRecipientAddress('');
                          setChatHistory([{ id: 1, text: 'Xin chào! Tôi là trợ lý ảo của Coffee Shop. Tôi có thể giúp gì cho bạn?', sender: 'bot' }]);
                        }, style: "destructive"
                      }
                    ]);
                  }}
                >
                  <View style={styles.profileOptionLeft}>
                    <View style={[styles.profileIconBg, { backgroundColor: 'rgba(214,69,69,0.15)' }]}><Ionicons name="log-out-outline" size={20} color={COLORS.danger} /></View>
                    <Text style={[styles.profileOptionText, { color: COLORS.danger }]}>Đăng xuất</Text>
                  </View>
                </TouchableOpacity>
              )}
            </View>
          </ScrollView>
        );
      case 'Suggest':
        return (
          <View style={{ flex: 1, padding: 20 }}>
            <FlatList
              data={suggestions}
              keyExtractor={item => item.id}
              numColumns={2}
              contentContainerStyle={styles.listContent}
              ListHeaderComponent={() => (
                <>
                  <Text style={styles.mainTitle}>Gợi ý cà phê cho bạn</Text>
                  <Text style={{ color: COLORS.textMuted, marginBottom: 20 }}>Dựa trên thời tiết và tâm trạng</Text>
                  <View style={{ marginBottom: 20 }}>
                    <Text style={{ color: COLORS.text, fontSize: 18, fontWeight: 'bold', marginBottom: 10 }}>Tâm trạng của bạn?</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                      {['Vui vẻ', 'Buồn', 'Năng động', 'Thư giãn', 'Stress'].map(m => (
                        <TouchableOpacity key={m} onPress={() => { setMood(m); if (weather) generateSuggestions(m, weather.weathercode); }} style={[styles.moodBtn, mood === m && styles.moodBtnActive]}>
                          <Text style={[styles.moodText, mood === m && styles.moodTextActive]}>{m}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                  <View style={{ marginBottom: 20 }}>
                    <Text style={{ color: COLORS.text, fontSize: 18, fontWeight: 'bold', marginBottom: 10 }}>Thời tiết hiện tại</Text>
                    {weather ? (
                      <Text style={{ color: COLORS.accent }}>Nhiệt độ: {weather.temperature}°C, {weather.description}</Text>
                    ) : (
                      <TouchableOpacity onPress={getWeather} style={styles.loginButton}>
                        <Text style={styles.loginButtonText}>Lấy thời tiết</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  {suggestions.length > 0 && (
                    <Text style={{ color: COLORS.text, fontSize: 18, fontWeight: 'bold', marginBottom: 10 }}>Gợi ý cho bạn:</Text>
                  )}
                </>
              )}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.coffeeCard} onPress={() => setSelectedProduct(item)}>
                  <Image source={{ uri: item.img }} style={styles.image} />
                  <View style={styles.ratingTag}>
                    <Ionicons name="star" size={12} color={COLORS.rating} />
                    <Text style={styles.ratingText}>{item.rating}</Text>
                  </View>
                  <Text style={styles.coffeeName}>{item.name}</Text>
                  <View style={styles.cardFooter}>
                    <Text style={styles.price}>{item.price.toLocaleString()}đ</Text>
                    <TouchableOpacity style={styles.addButton} onPress={(e) => addToCart(item, e)}>
                      <Ionicons name="add" size={20} color="#fff" />
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              )}
            />
          </View>
        );
      case 'Orders':
        const userOrders: Order[] = [...orders]
          .filter(o => o.customerInfo?.email === email)
          .sort((a, b) => {
            // Ưu tiên so sánh theo orderId — CF-DDMM-XXXX, mới hơn ở sau
            // so sánh ngược để mới nhất lên đầu
            return b.orderId.localeCompare(a.orderId);
          });

        return (
          <View style={{ flex: 1, padding: 20 }}>
            <Text style={styles.mainTitle}>Đơn hàng của tôi</Text>
            <Text style={{ color: COLORS.textMuted, marginBottom: 20 }}>Theo dõi trạng thái các đơn hàng</Text>

            {userOrders.length === 0 ? (
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <Ionicons name="receipt-outline" size={60} color={COLORS.border} />
                <Text style={{ color: COLORS.textMuted, marginTop: 15, fontSize: 16 }}>Bạn chưa có đơn hàng nào.</Text>
              </View>
            ) : (
              <FlatList
                data={userOrders}
                keyExtractor={item => item.orderId}
                renderItem={({ item }) => (
                  <View style={styles.orderCard}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <Text style={{ color: COLORS.text, fontWeight: 'bold', fontSize: 16, flex: 1 }} numberOfLines={1}>Đơn #{item.orderId}</Text>
                      <Text style={{ color: COLORS.accent, fontWeight: 'bold', fontSize: 16 }}>{item.totalAmount?.toLocaleString()}đ</Text>
                    </View>
                    <Text style={{ color: COLORS.textMuted, fontSize: 12, marginBottom: 10 }}>{item.createdAt}</Text>

                    <View style={{ marginBottom: 15, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: COLORS.border }}>
                      {item.items?.map((prod, idx) => (
                        <Text key={idx} style={{ color: COLORS.textMuted, fontSize: 13, marginBottom: 4 }}>
                          {prod.quantity}x {prod.name}
                        </Text>
                      ))}
                    </View>

                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 15, borderTopWidth: 0.5, borderTopColor: COLORS.border, paddingTop: 15 }}>
                      <TouchableOpacity
                        style={{ flexDirection: 'row', alignItems: 'center' }}
                        onPress={() => {
                          setCurrentProfileSection('order_detail');
                          setSelectedOrderDetail(item);
                          setProfileModalVisible(true);
                        }}
                      >
                        <Ionicons name="information-circle-outline" size={18} color={COLORS.accent} />
                        <Text style={{ color: COLORS.accent, fontWeight: 'bold', marginLeft: 5, fontSize: 13 }}>XEM CHI TIẾT</Text>
                      </TouchableOpacity>

                      <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
                        <Text style={{ color: '#fff', fontSize: 12, fontWeight: 'bold' }}>{getStatusLabel(item.status)}</Text>
                      </View>
                    </View>
                  </View>
                )}
                contentContainerStyle={{ paddingBottom: 100 }}
                showsVerticalScrollIndicator={false}
              />
            )}
          </View>
        );
      case 'Cart':
        return (
          <View style={{ flex: 1, padding: 20 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, alignItems: 'center', marginTop: 10 }}>
              <Text style={styles.mainTitle}>Giỏ hàng của bạn</Text>
            </View>
            {cart.length === 0 ? (
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <Ionicons name="cart-outline" size={80} color={COLORS.border} />
                <Text style={{ color: COLORS.textMuted, marginTop: 15, fontSize: 16 }}>Giỏ hàng của bạn đang trống.</Text>
                <TouchableOpacity style={[styles.loginButton, { marginTop: 20, paddingHorizontal: 30 }]} onPress={() => setActiveTab('Home')}>
                  <Text style={styles.loginButtonText}>Mua sắm ngay</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <FlatList
                  data={cart}
                  keyExtractor={item => item.id}
                  showsVerticalScrollIndicator={false}
                  renderItem={({ item }) => (
                    <View style={styles.cartItem}>
                      <Image source={{ uri: item.img }} style={styles.cartItemImg} />
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <Text style={styles.cartItemName}>{item.name}</Text>
                        <Text style={styles.cartItemPrice}>{item.price.toLocaleString()}đ</Text>
                      </View>
                      <View style={styles.quantityContainer}>
                        <TouchableOpacity onPress={() => updateQuantity(item.id, 'minus')}><Ionicons name="remove-circle-outline" size={26} color={COLORS.accent} /></TouchableOpacity>
                        <Text style={styles.quantityText}>{item.quantity}</Text>
                        <TouchableOpacity onPress={() => updateQuantity(item.id, 'plus')}><Ionicons name="add-circle" size={26} color={COLORS.accent} /></TouchableOpacity>
                      </View>
                    </View>
                  )}
                />
                <View style={styles.modalFooter}>
                  <Text style={styles.totalLabel}>Tạm tính</Text>
                  <Text style={styles.totalPriceText}>{totalPrice.toLocaleString()}đ</Text>
                  <TouchableOpacity style={styles.finalPayButton} onPress={handleCheckoutProcess}>
                    <Text style={styles.payText}>TIẾP TỤC THANH TOÁN</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        );
      default:
        const filteredData = COFFEE_DATA.filter(c => {
          const matchSearch = c.name.toLowerCase().includes(search.toLowerCase());
          const matchCat = activeCat === 'Tất cả' || c.category === activeCat;
          return matchSearch && matchCat;
        });
        const SECTION_ORDER = ['Cà phê Việt', 'Cà phê Máy', 'Trà trái cây', 'Bánh ngọt'];
        const SECTION_ICONS: { [key: string]: string } = { 'Cà phê Việt': '☕', 'Cà phê Máy': '🥤', 'Trà trái cây': '🍵', 'Bánh ngọt': '🧁' };
        const groupedData: { [key: string]: Product[] } = {};
        filteredData.forEach(item => {
          if (!groupedData[item.category]) groupedData[item.category] = [];
          groupedData[item.category].push(item);
        });

        const renderProductCard = (item: Product) => (
          <TouchableOpacity key={item.id} style={activeCat === 'Tất cả' ? [styles.coffeeCard, { width: 170, flex: undefined }] : styles.coffeeCard} onPress={() => openProductDetail(item)}>
            <Image source={{ uri: item.img }} style={styles.image} />
            <View style={styles.ratingTag}>
              <Ionicons name="star" size={12} color={COLORS.rating} />
              <Text style={styles.ratingText}>{item.rating}</Text>
            </View>
            <Text style={styles.coffeeName} numberOfLines={1}>{item.name}</Text>
            <View style={styles.cardFooter}>
              <Text style={styles.price}>{item.price.toLocaleString()}đ</Text>
              <TouchableOpacity style={styles.addButton} onPress={(e) => addToCart(item, e)}>
                <Ionicons name="add" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        );

        const renderTopSection = (
          <View style={[styles.topSection, { paddingBottom: 10 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={styles.welcomeText}>Chào, {email || 'Khách'}! 👋</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TouchableOpacity onPress={() => setActiveTab('Notify')} style={{ marginRight: 20 }}>
                  <Ionicons name="notifications-outline" size={26} color={COLORS.accent} />
                  {notifications.filter(n => !n.read).length > 0 && (
                    <View style={{ position: 'absolute', top: -4, right: -6, backgroundColor: COLORS.danger, borderRadius: 10, minWidth: 18, height: 18, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4 }}>
                      <Text style={{ color: 'white', fontSize: 10, fontWeight: 'bold' }}>{notifications.filter(n => !n.read).length}</Text>
                    </View>
                  )}
                </TouchableOpacity>
                {isLoggedIn ? (
                  <TouchableOpacity onPress={() => {
                    Alert.alert("Xác nhận", "Bạn có chắc chắn muốn đăng xuất không?", [
                      { text: "Hủy", style: "cancel" },
                      {
                        text: "Đăng xuất", onPress: () => {
                          setIsLoggedIn(false);
                          setCart([]);
                          setRecipientName('');
                          setRecipientPhone('');
                          setRecipientAddress('');
                          setChatHistory([{ id: 1, text: 'Xin chào! Tôi là trợ lý ảo của Coffee Shop. Tôi có thể giúp gì cho bạn?', sender: 'bot' }]);
                        }, style: "destructive"
                      }
                    ]);
                  }}>
                    <Ionicons name="log-out-outline" size={26} color={COLORS.accent} />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity onPress={() => setShowLoginModal(true)} style={{ backgroundColor: COLORS.accent, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 15 }}>
                    <Text style={{ color: '#fff', fontSize: 12, fontWeight: 'bold' }}>Đăng nhập</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
            <Text style={styles.mainTitle}>Chọn cà phê của bạn</Text>
          </View>
        );

        const renderSearchSticky = (
          <View style={{ paddingHorizontal: 20, paddingBottom: 10, backgroundColor: COLORS.background }}>
            <View style={[styles.searchContainer, { marginTop: 0 }]}>
              <Ionicons name="search" color={COLORS.textMuted} size={20} />
              <TextInput placeholder="Tìm kiếm sản phẩm..." style={styles.input} placeholderTextColor={COLORS.textMuted} value={search} onChangeText={setSearch} />
            </View>
          </View>
        );

        const renderBannersAndCats = (
          <>
            <View style={{ height: 220 }}>
              <CoffeeBannersCarousel colors={COLORS} />
            </View>
            <View style={{ height: 60, marginBottom: 5 }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20 }}>
                {CATEGORIES.map(cat => (
                  <TouchableOpacity key={cat} onPress={() => setActiveCat(cat)} style={[styles.catBtn, activeCat === cat && styles.catBtnActive]}>
                    <Text style={[styles.catText, activeCat === cat && styles.catTextActive]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </>
        );

        return (
          <View style={{ flex: 1 }}>
            {/* PHẦN CỐ ĐỊNH Ở TRÊN (BANNER VÀ TÌM KIẾM) */}
            <View style={{ backgroundColor: COLORS.background }}>
              {renderTopSection}
              {renderSearchSticky}
            </View>

            {/* PHẦN NỘI DUNG CÓ THỂ CUỘN */}
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ paddingBottom: 100 }}
              showsVerticalScrollIndicator={false}
            >
              {renderBannersAndCats}

              {activeCat === 'Tất cả' && search === '' ? (
                <>
                  {SECTION_ORDER.map(section => {
                    const items = groupedData[section];
                    if (!items || items.length === 0) return null;
                    const limitedItems = items.slice(0, 3);
                    return (
                      <View key={section} style={{ marginBottom: 20 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 10 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Text style={{ fontSize: 22 }}>{SECTION_ICONS[section] || '📦'}</Text>
                            <Text style={{ color: COLORS.text, fontSize: 18, fontWeight: 'bold', marginLeft: 8 }}>{section}</Text>
                          </View>
                          <TouchableOpacity onPress={() => setActiveCat(section)}>
                            <Text style={{ color: COLORS.accent, fontSize: 13, fontWeight: '600' }}>Xem tất cả →</Text>
                          </TouchableOpacity>
                        </View>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12 }}>
                          {limitedItems.map(item => renderProductCard(item))}
                        </ScrollView>
                      </View>
                    );
                  })}

                  <View style={{ marginBottom: 20, marginTop: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 10 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={{ fontSize: 22 }}>❤️</Text>
                        <Text style={{ color: COLORS.text, fontSize: 18, fontWeight: 'bold', marginLeft: 8 }}>Yêu thích của tôi</Text>
                      </View>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12 }}>
                      {COFFEE_DATA.filter(p => favorites.includes(p.id)).map(item => renderProductCard(item))}
                    </ScrollView>
                  </View>

                  <View style={{ marginBottom: 30, paddingHorizontal: 20 }}>
                    <Text style={{ color: COLORS.text, fontSize: 18, fontWeight: 'bold', marginBottom: 15 }}>🎯 Quảng bá đặc biệt</Text>

                    <TouchableOpacity style={{ backgroundColor: COLORS.accent, borderRadius: 15, padding: 20, marginBottom: 12, overflow: 'hidden' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: COLORS.surfaceLight, fontSize: 16, fontWeight: 'bold' }}>Mua 2 Tặng 1</Text>
                          <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 5 }}>Bánh quy bơ miễn phí cho đơn hàng từ 100k</Text>
                        </View>
                        <Text style={{ fontSize: 40 }}>🎁</Text>
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity style={{ backgroundColor: '#D2691E', borderRadius: 15, padding: 20, marginBottom: 12, overflow: 'hidden' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: COLORS.surfaceLight, fontSize: 16, fontWeight: 'bold' }}>Thành viên VIP</Text>
                          <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 5 }}>Giảm 20% tất cả sản phẩm Cà phê Máy</Text>
                        </View>
                        <Text style={{ fontSize: 40 }}>👑</Text>
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity style={{ backgroundColor: '#8B4513', borderRadius: 15, padding: 20, overflow: 'hidden' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: COLORS.surfaceLight, fontSize: 16, fontWeight: 'bold' }}>Sinh nhật được tặng</Text>
                          <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 5 }}>Nhận cà phê miễn phí vào ngày sinh nhật</Text>
                        </View>
                        <Text style={{ fontSize: 40 }}>🎂</Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                </>
              ) : (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 10, justifyContent: 'space-between' }}>
                  {filteredData.map(item => (
                    <TouchableOpacity key={item.id} style={[styles.coffeeCard, { width: '47%', flex: undefined, marginHorizontal: '1.5%', marginBottom: 15 }]} onPress={() => openProductDetail(item)}>
                      <Image source={{ uri: item.img }} style={styles.image} />
                      <View style={styles.ratingTag}>
                        <Ionicons name="star" size={12} color={COLORS.rating} />
                        <Text style={styles.ratingText}>{item.rating}</Text>
                      </View>
                      <Text style={styles.coffeeName} numberOfLines={1}>{item.name}</Text>
                      <View style={styles.cardFooter}>
                        <Text style={styles.price}>{item.price.toLocaleString()}đ</Text>
                        <TouchableOpacity style={styles.addButton} onPress={(e) => addToCart(item, e)}>
                          <Ionicons name="add" size={20} color="#fff" />
                        </TouchableOpacity>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </ScrollView>
          </View>
        );
    }
  };

  // Dynamic COLORS based on dark mode
  const COLORS = isDarkMode ? COLORS_DARK : COLORS_LIGHT;



  return (
    <SafeAreaView style={styles.container}>
      {animatingImg && (
        <Animated.Image
          source={{ uri: animatingImg }}
          style={[
            styles.animatingImage,
            {
              left: startPos.x,
              top: startPos.y,
              opacity: moveAnim.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
              transform: [
                { translateY: moveAnim.interpolate({ inputRange: [0, 1], outputRange: [0, height - startPos.y - 120] }) },
                { translateX: moveAnim.interpolate({ inputRange: [0, 1], outputRange: [0, (width / 2) - startPos.x - 30] }) },
                { scale: moveAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.3] }) },
              ],
            },
          ]}
        />
      )}

      <View style={{ flex: 1 }}>
        {renderTabContent()}
      </View>

      <View style={styles.taskbar}>
        <TouchableOpacity onPress={() => setActiveTab('Home')} style={styles.taskItem}>
          <Ionicons name={activeTab === 'Home' ? "home" : "home-outline"} size={24} color={activeTab === 'Home' ? COLORS.accent : COLORS.textMuted} />
          <Text style={[styles.taskText, activeTab === 'Home' && { color: COLORS.accent }]}>Trang chủ</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setActiveTab('Cart')} style={styles.taskItem}>
          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <Ionicons name={activeTab === 'Cart' ? "cart" : "cart-outline"} size={24} color={activeTab === 'Cart' ? COLORS.accent : COLORS.textMuted} />
            {cart.length > 0 && (
              <View style={{ position: 'absolute', top: -5, right: -10, backgroundColor: COLORS.danger, borderRadius: 10, minWidth: 16, height: 16, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4 }}>
                <Text style={{ color: 'white', fontSize: 10, fontWeight: 'bold' }}>{cart.length}</Text>
              </View>
            )}
          </Animated.View>
          <Text style={[styles.taskText, activeTab === 'Cart' && { color: COLORS.accent }]}>Giỏ hàng</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setActiveTab('Gift')} style={styles.taskItem}>
          <Ionicons name={activeTab === 'Gift' ? "gift" : "gift-outline"} size={24} color={activeTab === 'Gift' ? COLORS.accent : COLORS.textMuted} />
          <Text style={[styles.taskText, activeTab === 'Gift' && { color: COLORS.accent }]}>Ưu đãi</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setActiveTab('Suggest')} style={styles.taskItem}>
          <Ionicons name={activeTab === 'Suggest' ? "bulb" : "bulb-outline"} size={24} color={activeTab === 'Suggest' ? COLORS.accent : COLORS.textMuted} />
          <Text style={[styles.taskText, activeTab === 'Suggest' && { color: COLORS.accent }]}>Gợi ý</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setActiveTab('Orders')} style={styles.taskItem}>
          <Ionicons name={activeTab === 'Orders' ? "receipt" : "receipt-outline"} size={24} color={activeTab === 'Orders' ? COLORS.accent : COLORS.textMuted} />
          <Text style={[styles.taskText, activeTab === 'Orders' && { color: COLORS.accent }]}>Đơn hàng</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setActiveTab('Profile')} style={styles.taskItem}>
          <Ionicons name={activeTab === 'Profile' ? "person" : "person-outline"} size={24} color={activeTab === 'Profile' ? COLORS.accent : COLORS.textMuted} />
          <Text style={[styles.taskText, activeTab === 'Profile' && { color: COLORS.accent }]}>Tôi</Text>
        </TouchableOpacity>
      </View>

      {/* MODAL CHI TIẾT TRONG TRANG CÁ NHÂN */}
      <Modal visible={profileModalVisible} animationType="slide" transparent={true}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalOverlay}>
            <View style={[styles.cartModal, { height: 'auto', minHeight: 300, paddingBottom: 40, maxHeight: '90%' }]}>
              <View style={styles.cartHeader}>
                <Text style={styles.cartTitle}>Chi tiết</Text>
                <TouchableOpacity onPress={() => setProfileModalVisible(false)}><Ionicons name="close" size={28} color={COLORS.text} /></TouchableOpacity>
              </View>
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                {renderProfileSubContent()}
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      {/* MODAL ĐĂNG NHẬP / ĐĂNG KÝ (FULL SCREEN VỚI BANNER) */}
      <Modal visible={showLoginModal} animationType="slide" transparent={false}>
        <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
              {/* Header Banner & Logo Section */}
              <View style={{ width: '100%', height: height * 0.4, backgroundColor: COLORS.accent, overflow: 'hidden' }}>
                <Image
                  source={{ uri: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=600' }}
                  style={{ width: '100%', height: '100%', opacity: 0.75 }}
                  resizeMode="cover"
                />
                <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center' }}>
                  {/* Logo hình tròn dạng ly cà phê - Loại bỏ nền trắng để tránh bị 'dính' khoảng trống */}
                  <View style={{ elevation: 25, shadowColor: '#000', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.5, shadowRadius: 18, marginBottom: 15 }}>
                    <Image
                      source={{ uri: 'file:///C:/Users/Admin/.gemini/antigravity/brain/de7c3689-45cc-4a35-802b-43ab26cd9f74/coffee_cup_circular_logo_1776783396996.png' }}
                      style={{ width: 120, height: 120, borderRadius: 60 }}
                    />
                  </View>
                  {/* App Name */}
                  <Text style={{ color: '#fff', fontSize: 28, fontWeight: '900', letterSpacing: 4, textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 10 }}>
                    COFFEE APP
                  </Text>
                  {/* Title Đăng nhập / Đăng ký nằm trên nền nâu */}
                  <Text style={{ color: '#fff', fontSize: 18, fontWeight: '600', marginTop: 10, opacity: 0.9, letterSpacing: 1 }}>
                    {isRegisterMode ? 'ĐĂNG KÝ TÀI KHOẢN' : 'ĐĂNG NHẬP HỆ THỐNG'}
                  </Text>
                </View>

                {/* Close Button */}
                <TouchableOpacity
                  onPress={() => setShowLoginModal(false)}
                  style={{ position: 'absolute', top: 40, right: 20, backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: 25, padding: 10 }}
                >
                  <Ionicons name="close" size={24} color="#fff" />
                </TouchableOpacity>
              </View>

              {/* Form Section */}
              <View style={{ padding: 35, marginTop: -40, backgroundColor: COLORS.background, borderTopLeftRadius: 40, borderTopRightRadius: 40, flex: 1, alignItems: 'center', justifyContent: 'center' }}>

                {isRegisterMode ? (
                  /* REGISTER FORM - MỤC ĐĂNG KÝ RIÊNG BIỆT */
                  <View style={{ width: '100%' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 25, alignSelf: 'flex-start' }}>
                      <TouchableOpacity onPress={() => setIsRegisterMode(false)} style={{ marginRight: 15 }}>
                        <Ionicons name="arrow-back" size={24} color={COLORS.text} />
                      </TouchableOpacity>
                    </View>

                    <View style={[styles.loginInput, { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, borderRadius: 12, backgroundColor: COLORS.surface, marginBottom: 15, height: 50 }]}>
                      <Ionicons name="person-outline" size={20} color={COLORS.accent} style={{ marginRight: 10 }} />
                      <TextInput
                        placeholder="Họ và tên"
                        placeholderTextColor={COLORS.textMuted}
                        style={{ flex: 1, height: 50, color: COLORS.text, fontSize: 15 }}
                        value={registerName}
                        onChangeText={setRegisterName}
                      />
                    </View>
                    <View style={[styles.loginInput, { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, borderRadius: 12, backgroundColor: COLORS.surface, marginBottom: 15, height: 50 }]}>
                      <Ionicons name="mail-outline" size={20} color={COLORS.accent} style={{ marginRight: 10 }} />
                      <TextInput
                        placeholder="Tên đăng nhập / Email"
                        placeholderTextColor={COLORS.textMuted}
                        style={{ flex: 1, height: 50, color: COLORS.text, fontSize: 15 }}
                        value={registerEmail}
                        onChangeText={setRegisterEmail}
                        autoCapitalize="none"
                      />
                    </View>
                    <View style={[styles.loginInput, { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, borderRadius: 12, backgroundColor: COLORS.surface, marginBottom: 15, height: 50 }]}>
                      <Ionicons name="lock-closed-outline" size={20} color={COLORS.accent} style={{ marginRight: 10 }} />
                      <TextInput
                        placeholder="Mật khẩu"
                        placeholderTextColor={COLORS.textMuted}
                        secureTextEntry
                        style={{ flex: 1, height: 50, color: COLORS.text, fontSize: 15 }}
                        value={registerPassword}
                        onChangeText={setRegisterPassword}
                      />
                    </View>
                    <View style={[styles.loginInput, { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, borderRadius: 12, backgroundColor: COLORS.surface, marginBottom: 25, height: 50 }]}>
                      <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.accent} style={{ marginRight: 10 }} />
                      <TextInput
                        placeholder="Xác nhận mật khẩu"
                        placeholderTextColor={COLORS.textMuted}
                        secureTextEntry
                        style={{ flex: 1, height: 50, color: COLORS.text, fontSize: 15 }}
                        value={registerConfirmPassword}
                        onChangeText={setRegisterConfirmPassword}
                      />
                    </View>

                    <TouchableOpacity
                      style={[styles.loginButton, { width: '100%', height: 55, borderRadius: 12, backgroundColor: COLORS.accent, elevation: 5, shadowColor: COLORS.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 }]}
                      onPress={handleRegister}
                    >
                      <Text style={{ color: '#fff', fontSize: 17, fontWeight: 'bold' }}>ĐĂNG KÝ NGAY</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  /* LOGIN FORM - PHẦN ĐĂNG NHẬP BÌNH THƯỜNG */
                  <View style={{ width: '100%' }}>

                    <View style={[styles.loginInput, { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, borderRadius: 12, backgroundColor: COLORS.surface, marginBottom: 20, height: 55 }]}>
                      <Ionicons name="person-outline" size={22} color={COLORS.accent} style={{ marginRight: 10 }} />
                      <TextInput
                        placeholder="Tên đăng nhập"
                        placeholderTextColor={COLORS.textMuted}
                        style={{ flex: 1, height: 55, color: COLORS.text, fontSize: 16 }}
                        value={email}
                        onChangeText={setEmail}
                        autoCapitalize="none"
                      />
                    </View>

                    <View style={[styles.loginInput, { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, borderRadius: 12, backgroundColor: COLORS.surface, marginBottom: 40, height: 55 }]}>
                      <Ionicons name="lock-closed-outline" size={22} color={COLORS.accent} style={{ marginRight: 10 }} />
                      <TextInput
                        placeholder="Mật khẩu"
                        placeholderTextColor={COLORS.textMuted}
                        secureTextEntry
                        style={{ flex: 1, height: 55, color: COLORS.text, fontSize: 16 }}
                        value={password}
                        onChangeText={setPassword}
                      />
                    </View>

                    <TouchableOpacity
                      style={[styles.loginButton, { width: '100%', height: 55, borderRadius: 12, backgroundColor: COLORS.accent, elevation: 5, shadowColor: COLORS.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 }]}
                      onPress={handleLogin}
                    >
                      <Text style={{ color: '#fff', fontSize: 17, fontWeight: 'bold' }}>ĐĂNG NHẬP</Text>
                    </TouchableOpacity>

                    {/* Dòng đăng ký ngay dưới phần đăng nhập */}
                    <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 20 }}>
                      <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>Bạn chưa có tài khoản? </Text>
                      <TouchableOpacity onPress={() => setIsRegisterMode(true)}>
                        <Text style={{ color: COLORS.accent, fontWeight: 'bold', fontSize: 13 }}>Đăng ký ngay</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* MODAL GIẢ LẬP TRÌNH DUYỆT BÊN NGOÀI (EXTERNAL LOGIN) */}
      <Modal visible={isExternalLogin} animationType="fade" transparent={false}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#f5f5f5' }}>
          {/* Browser Bar */}
          <View style={{ height: 60, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#ddd', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15 }}>
            <TouchableOpacity onPress={() => setIsExternalLogin(false)}>
              <Ionicons name="close" size={24} color="#555" />
            </TouchableOpacity>
            <View style={{ flex: 1, height: 35, backgroundColor: '#eee', borderRadius: 10, marginHorizontal: 15, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10 }}>
              <Ionicons name="lock-closed" size={12} color="green" />
              <Text style={{ fontSize: 12, color: '#555', marginLeft: 5 }} numberOfLines={1}>https://auth.coffeeshop.vn/login?client_id=app</Text>
            </View>
            <Ionicons name="ellipsis-vertical" size={20} color="#555" />
          </View>

          {/* Web Content Simulation */}
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 }}>
            <View style={{ backgroundColor: '#fff', padding: 30, borderRadius: 20, width: '100%', elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 10 }}>
              <View style={{ alignItems: 'center', marginBottom: 30 }}>
                <View style={{ width: 60, height: 60, backgroundColor: COLORS.accent, borderRadius: 15, justifyContent: 'center', alignItems: 'center', marginBottom: 15 }}>
                  <Ionicons name="cafe" size={35} color="#fff" />
                </View>
                <Text style={{ fontSize: 22, fontWeight: 'bold', color: '#333' }}>Coffee Shop ID</Text>
                <Text style={{ fontSize: 14, color: '#666', marginTop: 5 }}>Đăng nhập để tiếp tục ứng dụng</Text>
              </View>

              <TextInput
                style={{ height: 50, borderBottomWidth: 1, borderBottomColor: '#ddd', marginBottom: 20, fontSize: 16 }}
                placeholder="Email hoặc số điện thoại"
                value={email}
                onChangeText={setEmail}
              />
              <TextInput
                style={{ height: 50, borderBottomWidth: 1, borderBottomColor: '#ddd', marginBottom: 30, fontSize: 16 }}
                placeholder="Mật khẩu"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />

              <TouchableOpacity
                onPress={() => {
                  // Giả lập xử lý đăng nhập thành công
                  setIsLoggedIn(true);
                  setIsExternalLogin(false);
                  Alert.alert("Thành công", "Đăng nhập thành công! Đang quay lại ứng dụng...");
                }}
                style={{ backgroundColor: COLORS.accent, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center' }}
              >
                <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16 }}>Đăng nhập ngay</Text>
              </TouchableOpacity>

              <View style={{ marginTop: 20, alignItems: 'center' }}>
                <Text style={{ color: COLORS.accent, fontSize: 14 }}>Quên mật khẩu?</Text>
              </View>
            </View>

            <View style={{ marginTop: 40, alignItems: 'center' }}>
              <Text style={{ color: '#999', fontSize: 12 }}>Bảo mật bởi Coffee Auth System</Text>
              <View style={{ flexDirection: 'row', marginTop: 10 }}>
                <Text style={{ color: '#999', fontSize: 12, marginHorizontal: 10 }}>Điều khoản</Text>
                <Text style={{ color: '#999', fontSize: 12, marginHorizontal: 10 }}>Quyền riêng tư</Text>
              </View>
            </View>
          </View>
        </SafeAreaView>
      </Modal>

      {/* MODAL CHI TIẾT SẢN PHẨM - Product Detail Page */}
      {showProductDetail && detailedProduct && (
        <ProductDetailPage
          product={detailedProduct}
          onClose={closeProductDetail}
          onAddToCart={addToCart}
          COLORS={currentColors}
        />
      )}

      {/* MODAL GIỎ HÀNG ĐÃ ĐƯỢC CHUYỂN THÀNH TRANG RIÊNG (TAB) */}

      <Modal visible={showCheckout} animationType="fade">
        <SafeAreaView style={styles.checkoutContainer}>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={[styles.cartHeader, { paddingHorizontal: 20 }]}>
              <TouchableOpacity onPress={() => setShowCheckout(false)}><Ionicons name="arrow-back" size={28} color={COLORS.text} /></TouchableOpacity>
              <Text style={styles.cartTitle}>Thông tin đơn hàng</Text>
              <View style={{ width: 28 }} />
            </View>
            <ScrollView style={{ padding: 20 }} keyboardShouldPersistTaps="handled">
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}><Ionicons name="location" size={18} color={COLORS.accent} /> Thông tin người nhận</Text>
                <TextInput
                  style={styles.checkoutInput}
                  placeholder="Tên người nhận..."
                  placeholderTextColor={COLORS.textMuted}
                  value={recipientName}
                  onChangeText={setRecipientName}
                />
                <TextInput
                  style={styles.checkoutInput}
                  placeholder="Số điện thoại..."
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="phone-pad"
                  value={recipientPhone}
                  onChangeText={setRecipientPhone}
                />

                {/* Địa chỉ: nếu có sổ địa chỉ thì hiện dropdown gợi ý */}
                {isLoggedIn && userAddresses.length > 0 && (
                  <View style={{ marginBottom: 4 }}>
                    <Text style={{ color: COLORS.textMuted, fontSize: 11, marginBottom: 6 }}>Chọn từ sổ địa chỉ đã lưu:</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      {userAddresses.map((addr) => (
                        <TouchableOpacity
                          key={addr.id}
                          onPress={() => setRecipientAddress(addr.text)}
                          style={[
                            { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginRight: 8, borderWidth: 1 },
                            recipientAddress === addr.text
                              ? { backgroundColor: COLORS.accent, borderColor: COLORS.accent }
                              : { backgroundColor: COLORS.surface, borderColor: COLORS.border }
                          ]}
                        >
                          <Text
                            style={{ fontSize: 12, color: recipientAddress === addr.text ? '#fff' : COLORS.text }}
                            numberOfLines={1}
                          >
                            📍 {addr.text.length > 25 ? addr.text.slice(0, 25) + '...' : addr.text}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}

                <TextInput
                  style={styles.checkoutInput}
                  placeholder="Địa chỉ giao hàng..."
                  placeholderTextColor={COLORS.textMuted}
                  value={recipientAddress}
                  onChangeText={setRecipientAddress}
                />
              </View>
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}><Ionicons name="bicycle" size={18} color={COLORS.accent} /> Phương thức vận chuyển</Text>
                <View style={styles.rowBetween}>
                  <Text style={styles.infoText}>Giao hàng nhanh (20-30 phút)</Text>
                  <Ionicons name="checkmark-circle" size={20} color={COLORS.accent} />
                </View>
              </View>
              <View style={styles.sectionCard}>
                <View style={[styles.rowBetween, { marginBottom: 10 }]}>
                  <Text style={styles.sectionTitle}><Ionicons name="pricetag" size={18} color={COLORS.accent} /> Voucher của Shop</Text>
                  {voucherDiscount > 0 && <View style={styles.voucherBadge}><Text style={styles.voucherText}>Đã áp dụng</Text></View>}
                </View>
                <TextInput
                  style={styles.checkoutInput}
                  placeholder="Nhập mã voucher (nếu có): COFFEE20, NEWUSER, FREESHIP"
                  placeholderTextColor={COLORS.textMuted}
                  value={voucherCode}
                  onChangeText={setVoucherCode}
                />
                <Text style={styles.sectionTitle}><Ionicons name="chatbubble-ellipses" size={18} color={COLORS.accent} /> Lời nhắn cho Shop</Text>
                <TextInput
                  style={[styles.checkoutInput, { height: 60, textAlignVertical: 'top' }]}
                  placeholder="Ghi chú thêm (VD: Ít đường, ít đá...)"
                  placeholderTextColor={COLORS.textMuted}
                  multiline={true}
                  value={orderNote}
                  onChangeText={setOrderNote}
                />
              </View>
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}><Ionicons name="card" size={18} color={COLORS.accent} /> Phương thức thanh toán</Text>
                <TouchableOpacity style={styles.paymentOption} onPress={() => setPaymentMethod('cod')}>
                  <Ionicons name="cash-outline" size={26} color={COLORS.accent} style={{ marginLeft: 2 }} />
                  <Text style={[styles.momoText, { marginLeft: 14 }]}>Thanh toán khi nhận hàng (COD)</Text>
                  <Ionicons name={paymentMethod === 'cod' ? "radio-button-on" : "radio-button-off"} size={22} color={COLORS.accent} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.paymentOption} onPress={() => setPaymentMethod('vietqr')}>
                  <Ionicons name="qr-code-outline" size={26} color={COLORS.accent} style={{ marginLeft: 2 }} />
                  <Text style={[styles.momoText, { marginLeft: 14 }]}>Chuyển khoản</Text>
                  <Ionicons name={paymentMethod === 'vietqr' ? "radio-button-on" : "radio-button-off"} size={22} color={COLORS.accent} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.paymentOption} onPress={() => setPaymentMethod('momo')}>
                  <View style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: '#ae2070', justifyContent: 'center', alignItems: 'center', marginLeft: 0 }}>
                    <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 11 }}>M</Text>
                  </View>
                  <Text style={[styles.momoText, { marginLeft: 10 }]}>Ví MoMo</Text>
                  <Ionicons name={paymentMethod === 'momo' ? "radio-button-on" : "radio-button-off"} size={22} color={COLORS.accent} />
                </TouchableOpacity>
              </View>
              <View style={[styles.sectionCard, { marginBottom: 100 }]}>
                <Text style={styles.sectionTitle}>Chi tiết thanh toán</Text>
                <View style={styles.rowBetween}><Text style={styles.infoText}>Tổng tiền hàng</Text><Text style={styles.infoText}>{totalPrice.toLocaleString()}đ</Text></View>
                {onlineDiscount > 0 && (
                  <View style={styles.rowBetween}><Text style={styles.infoText}>Giảm 10% đặt online</Text><Text style={[styles.infoText, { color: COLORS.danger }]}>- {onlineDiscount.toLocaleString()}đ</Text></View>
                )}
                {pastryDiscount > 0 && (
                  <View style={styles.rowBetween}><Text style={styles.infoText}>Tặng Bánh Quy Bơ (Mua 2 cà phê)</Text><Text style={[styles.infoText, { color: COLORS.danger }]}>- {pastryDiscount.toLocaleString()}đ</Text></View>
                )}
                {missingPastries > 0 && (
                  <View style={styles.rowBetween}><Text style={styles.infoText}>Quà tặng kèm (Mua 2 cà phê)</Text><Text style={[styles.infoText, { color: COLORS.danger }]}>{missingPastries}x Bánh Quy Bơ (0đ)</Text></View>
                )}
                {voucherDiscount > 0 && (
                  <View style={styles.rowBetween}><Text style={styles.infoText}>Voucher giảm giá</Text><Text style={[styles.infoText, { color: COLORS.danger }]}>- {voucherDiscount.toLocaleString()}đ</Text></View>
                )}
                <View style={styles.rowBetween}><Text style={styles.infoText}>Phí vận chuyển</Text><Text style={styles.infoText}>{shippingFee.toLocaleString()}đ</Text></View>
                <View style={[styles.rowBetween, { marginTop: 10, borderTopWidth: 0.5, borderTopColor: COLORS.border, paddingTop: 10 }]}>
                  <Text style={{ fontWeight: 'bold', color: COLORS.text, fontSize: 16 }}>Tổng thanh toán</Text>
                  <Text style={[styles.totalPriceText, { fontSize: 20 }]}>{finalTotal.toLocaleString()}đ</Text>
                </View>
                <Text style={{ color: COLORS.success, fontSize: 12, textAlign: 'right', marginTop: 5 }}>⭐ Nhận {earnedPoints} điểm sau khi giao hàng</Text>
              </View>
            </ScrollView>
            <View style={styles.checkoutFooter}>
              <TouchableOpacity
                style={[styles.momoFinalButton, { backgroundColor: COLORS.accent, opacity: isProcessing ? 0.5 : 1 }]}
                onPress={handlePaymentClick}
                disabled={isProcessing}
              >
                <Text style={styles.payText}>{isProcessing ? '⏳ ĐANG XỬ LÝ...' : `ĐẶT HÀNG - ${finalTotal.toLocaleString()}đ`}</Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>

          {/* QR PAYMENT OVERLAY */}
          {showQRModal && (() => {
            // Cấu hình tài khoản nhận tiền
            const BANK_ID = 'MB'; // MB Bank
            const ACCOUNT_NO = '0333513487'; // Số tài khoản
            const ACCOUNT_NAME = 'PHAN MINH DUC'; // Tên chủ tài khoản
            const TEMPLATE = 'compact2'; // Kiểu QR: compact, compact2, print, qr_only
            const addInfo = encodeURIComponent(`DH${pendingOrderId} CoffeeApp`);
            const qrUrl = `https://img.vietqr.io/image/${BANK_ID}-${ACCOUNT_NO}-${TEMPLATE}.png?amount=${finalTotal}&addInfo=${addInfo}&accountName=${encodeURIComponent(ACCOUNT_NAME)}`;

            return (
              <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', zIndex: 1000, elevation: 10 }}>
                <View style={{ backgroundColor: COLORS.surface, borderRadius: 24, padding: 20, width: '95%', maxWidth: 440 }}>

                  {/* Header */}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: '#005BAA', justifyContent: 'center', alignItems: 'center', marginRight: 10 }}>
                        <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 11 }}>VQR</Text>
                      </View>
                      <View>
                        <Text style={{ fontSize: 16, fontWeight: 'bold', color: COLORS.text }}>Thanh toán</Text>
                        <Text style={{ fontSize: 11, color: COLORS.textMuted }}>{BANK_ID} • {ACCOUNT_NO}</Text>
                      </View>
                    </View>
                    <TouchableOpacity onPress={() => setShowQRModal(false)} style={{ padding: 4 }}>
                      <Ionicons name="close-circle" size={28} color={COLORS.textMuted} />
                    </TouchableOpacity>
                  </View>

                  {/* QR Code tự động tạo qua VietQR API */}
                  <View style={{ alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, padding: 12, marginBottom: 14 }}>
                    <Image
                      source={{ uri: qrUrl }}
                      style={{ width: 280, height: 320, borderRadius: 8 }}
                      resizeMode="contain"
                    />
                  </View>

                  {/* Thông tin chuyển khoản */}
                  <View style={{ backgroundColor: COLORS.surfaceLight, borderRadius: 12, padding: 12, marginBottom: 14 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                      <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>Ngân hàng</Text>
                      <Text style={{ color: COLORS.text, fontWeight: '600', fontSize: 13 }}>MB Bank</Text>
                    </View>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                      <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>Số tài khoản</Text>
                      <Text style={{ color: COLORS.text, fontWeight: '600', fontSize: 13 }}>{ACCOUNT_NO}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                      <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>Chủ TK</Text>
                      <Text style={{ color: COLORS.text, fontWeight: '600', fontSize: 13 }}>{ACCOUNT_NAME}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                      <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>Nội dung</Text>
                      <Text style={{ color: COLORS.accent, fontWeight: '700', fontSize: 13 }}>DH{pendingOrderId} CoffeeApp</Text>
                    </View>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8, borderTopWidth: 1, borderTopColor: COLORS.border }}>
                      <Text style={{ color: COLORS.textMuted, fontSize: 14, fontWeight: '600' }}>Số tiền</Text>
                      <Text style={{ color: COLORS.accent, fontWeight: 'bold', fontSize: 18 }}>{finalTotal.toLocaleString()}đ</Text>
                    </View>
                  </View>

                  {/* Hướng dẫn ngắn */}
                  <Text style={{ color: COLORS.textMuted, fontSize: 12, textAlign: 'center', marginBottom: 14, lineHeight: 18 }}>
                    Mở app ngân hàng → Quét QR → Kiểm tra thông tin → Xác nhận{"\n"}
                    (Nhớ ghi đúng nội dung <Text style={{ color: COLORS.accent, fontWeight: '600' }}>DH{pendingOrderId} CoffeeApp</Text>)
                  </Text>

                  {/* Nút xác nhận */}
                  <TouchableOpacity
                    style={{ backgroundColor: COLORS.success, padding: 14, borderRadius: 12, alignItems: 'center' }}
                    onPress={() => {
                      setShowQRModal(false);
                      handlePayment();
                    }}
                  >
                    <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 15 }}>✅ Tôi đã chuyển khoản xong</Text>
                  </TouchableOpacity>

                </View>
              </View>
            );
          })()}

          {/* MOMO PAYMENT OVERLAY */}
          {showMomoModal && (() => {
            const MOMO_PHONE = '0333513487';
            const MOMO_NAME = 'PHAN MINH DUC';
            const momoDeepLink = `momo://transfer?phone=${MOMO_PHONE}&amount=${finalTotal}&memo=DH${pendingOrderId}%20CoffeeApp&fromApp=true`;
            return (
              <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', alignItems: 'center', zIndex: 1000, elevation: 10 }}>
                <View style={{ backgroundColor: COLORS.surface, borderRadius: 24, padding: 20, width: '95%', maxWidth: 440 }}>

                  {/* Header MoMo */}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: '#ae2070', justifyContent: 'center', alignItems: 'center', marginRight: 12 }}>
                        <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 20 }}>M</Text>
                      </View>
                      <View>
                        <Text style={{ fontSize: 17, fontWeight: 'bold', color: COLORS.text }}>Ví MoMo</Text>
                        <Text style={{ fontSize: 12, color: COLORS.textMuted }}>Thanh toán nhanh chóng</Text>
                      </View>
                    </View>
                    <TouchableOpacity onPress={() => setShowMomoModal(false)} style={{ padding: 4 }}>
                      <Ionicons name="close-circle" size={28} color={COLORS.textMuted} />
                    </TouchableOpacity>
                  </View>

                  {/* Số tiền nổi bật */}
                  <View style={{ backgroundColor: '#ae207015', borderRadius: 16, padding: 16, alignItems: 'center', marginBottom: 16 }}>
                    <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>Số tiền cần thanh toán</Text>
                    <Text style={{ color: '#ae2070', fontWeight: 'bold', fontSize: 28, marginTop: 4 }}>{finalTotal.toLocaleString()}đ</Text>
                    <Text style={{ color: COLORS.textMuted, fontSize: 12, marginTop: 4 }}>Nội dung: DH{pendingOrderId} CoffeeApp</Text>
                  </View>

                  {/* Nút mở app MoMo */}
                  <TouchableOpacity
                    style={{ backgroundColor: '#ae2070', borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}
                    onPress={() => {
                      Linking.openURL(momoDeepLink).catch(() => {
                        Linking.openURL('https://momo.vn').catch(() =>
                          Alert.alert('Thông báo', 'Vui lòng cài ứng dụng MoMo trước khi sử dụng.')
                        );
                      });
                    }}
                  >
                    <View style={{ width: 26, height: 26, borderRadius: 6, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', marginRight: 10 }}>
                      <Text style={{ color: '#ae2070', fontWeight: 'bold', fontSize: 14 }}>M</Text>
                    </View>
                    <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 15 }}>Mở ứng dụng MoMo</Text>
                  </TouchableOpacity>

                  {/* Thông tin chuyển thủ công */}
                  <View style={{ backgroundColor: COLORS.surfaceLight, borderRadius: 12, padding: 12, marginBottom: 14 }}>
                    <Text style={{ color: COLORS.textMuted, fontSize: 12, marginBottom: 8, textAlign: 'center' }}>Hoặc chuyển thủ công qua số điện thoại</Text>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 }}>
                      <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>Số điện thoại</Text>
                      <Text style={{ color: COLORS.text, fontWeight: '700', fontSize: 13 }}>{MOMO_PHONE}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 }}>
                      <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>Tên tài khoản</Text>
                      <Text style={{ color: COLORS.text, fontWeight: '600', fontSize: 13 }}>{MOMO_NAME}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8, borderTopWidth: 1, borderTopColor: COLORS.border }}>
                      <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>Nội dung</Text>
                      <Text style={{ color: '#ae2070', fontWeight: '700', fontSize: 13 }}>DH{pendingOrderId} CoffeeApp</Text>
                    </View>
                  </View>

                  {/* Nút xác nhận */}
                  <TouchableOpacity
                    style={{ backgroundColor: COLORS.success, padding: 14, borderRadius: 12, alignItems: 'center' }}
                    onPress={() => {
                      setShowMomoModal(false);
                      handlePayment();
                    }}
                  >
                    <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 15 }}>✅ Tôi đã thanh toán MoMo xong</Text>
                  </TouchableOpacity>

                </View>
              </View>
            );
          })()}

        </SafeAreaView>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loginContainer: { flex: 1, backgroundColor: COLORS.background },
  loginBanner: { width: '100%', height: '45%' },
  loginForm: { padding: 30, marginTop: -30, backgroundColor: COLORS.surface, borderTopLeftRadius: 30, borderTopRightRadius: 30, flex: 1 },
  loginTitle: { color: COLORS.text, fontSize: 32, fontWeight: 'bold', textAlign: 'center' },
  loginSubtitle: { color: COLORS.textMuted, textAlign: 'center', marginBottom: 30 },
  loginInput: { backgroundColor: COLORS.surfaceLight, color: COLORS.text, padding: 15, borderRadius: 15, marginBottom: 15, borderWidth: 1, borderColor: COLORS.border },
  loginButton: { backgroundColor: COLORS.accent, padding: 18, borderRadius: 15, marginTop: 10, justifyContent: 'center', alignItems: 'center' },
  loginButtonText: { color: COLORS.surfaceLight, textAlign: 'center', fontWeight: 'bold', fontSize: 16 },
  switchModeText: { color: COLORS.accent, textAlign: 'center', marginTop: 20, fontWeight: 'bold' },
  topSection: { padding: 20 },
  welcomeText: { color: COLORS.textMuted, fontSize: 14 },
  mainTitle: { color: COLORS.text, fontSize: 24, fontWeight: 'bold', marginTop: 5 },
  searchContainer: { flexDirection: 'row', backgroundColor: COLORS.surfaceLight, marginTop: 20, borderRadius: 15, alignItems: 'center', paddingHorizontal: 15, borderWidth: 1, borderColor: COLORS.border },
  input: { color: COLORS.text, flex: 1, paddingVertical: 12, marginLeft: 10, borderWidth: 0 } as any,
  listContent: { padding: 10, paddingBottom: 150 },
  catBtn: { marginRight: 20, height: 35, justifyContent: 'center' },
  catBtnActive: { borderBottomWidth: 3, borderBottomColor: COLORS.accent },
  catText: { color: COLORS.textMuted, fontWeight: '600' },
  catTextActive: { color: COLORS.accent },
  coffeeCard: { flex: 1, backgroundColor: COLORS.surfaceLight, margin: 8, padding: 12, borderRadius: 20, borderWidth: 1, borderColor: COLORS.border },
  image: { width: '100%', height: 120, borderRadius: 15 },
  ratingTag: { position: 'absolute', top: 20, right: 20, backgroundColor: 'rgba(182,120,67,0.18)', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, borderRadius: 10 },
  ratingText: { color: COLORS.text, fontSize: 12, marginLeft: 4 },
  coffeeName: { color: COLORS.text, fontSize: 16, fontWeight: 'bold', marginTop: 10 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  price: { color: COLORS.accent, fontSize: 15, fontWeight: 'bold' },
  addButton: { backgroundColor: COLORS.accent, padding: 5, borderRadius: 8 },
  bottomContainer: { position: 'absolute', bottom: 0, width: '100%', zIndex: 100 },
  bottomBar: { backgroundColor: COLORS.surface, padding: 12, borderTopLeftRadius: 20, borderTopRightRadius: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 8, borderWidth: 1, borderColor: COLORS.border },
  totalLabel: { color: COLORS.textMuted, fontSize: 12 },
  totalPriceText: { color: COLORS.accent, fontSize: 20, fontWeight: 'bold' },
  payButton: { backgroundColor: COLORS.accent, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12 },
  payText: { color: COLORS.surfaceLight, fontWeight: 'bold' },
  animatingImage: { position: 'absolute', width: 60, height: 60, borderRadius: 30, zIndex: 9999 },
  modalOverlay: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'flex-end' },
  cartModal: { backgroundColor: COLORS.surface, height: '75%', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 20 },
  cartHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, alignItems: 'center' },
  cartTitle: { color: COLORS.text, fontSize: 22, fontWeight: 'bold' },
  cartItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 15, backgroundColor: COLORS.surfaceLight, padding: 10, borderRadius: 15, borderWidth: 1, borderColor: COLORS.border },
  cartItemImg: { width: 60, height: 60, borderRadius: 10 },
  cartItemName: { color: COLORS.text, fontWeight: 'bold', fontSize: 16 },
  cartItemPrice: { color: COLORS.accent },
  quantityContainer: { flexDirection: 'row', alignItems: 'center' },
  quantityText: { color: COLORS.text, marginHorizontal: 10, fontSize: 16, fontWeight: 'bold' },
  modalFooter: { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 20 },
  finalPayButton: { backgroundColor: COLORS.accent, padding: 15, borderRadius: 15, alignItems: 'center', marginTop: 15 },
  checkoutContainer: { flex: 1, backgroundColor: COLORS.background },
  sectionCard: { backgroundColor: COLORS.surfaceLight, padding: 15, borderRadius: 15, marginBottom: 15, borderWidth: 1, borderColor: COLORS.border },
  sectionTitle: { color: COLORS.text, fontSize: 16, fontWeight: 'bold', marginBottom: 10 },
  infoText: { color: COLORS.textMuted, fontSize: 14, marginBottom: 5 },
  checkoutInput: { backgroundColor: COLORS.surface, color: COLORS.text, padding: 12, borderRadius: 10, marginTop: 8, borderWidth: 1, borderColor: COLORS.border },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  paymentOption: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, padding: 12, borderRadius: 10, marginTop: 10, borderWidth: 1, borderColor: COLORS.border },
  momoIcon: { width: 30, height: 30, borderRadius: 5 },
  momoText: { color: COLORS.text, flex: 1, marginLeft: 10, fontSize: 14 },
  voucherBadge: { backgroundColor: COLORS.accent, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  voucherText: { color: COLORS.surfaceLight, fontSize: 12, fontWeight: 'bold' },
  checkoutFooter: { position: 'absolute', bottom: 0, width: '100%', backgroundColor: COLORS.surface, padding: 20, borderTopWidth: 0.5, borderTopColor: COLORS.border },
  momoFinalButton: { padding: 18, borderRadius: 15, alignItems: 'center' },
  taskbar: { flexDirection: 'row', backgroundColor: COLORS.surface, height: 75, borderTopWidth: 0.5, borderTopColor: COLORS.border, justifyContent: 'space-around', alignItems: 'center' },
  taskItem: { alignItems: 'center', flex: 1 },
  taskText: { color: COLORS.textMuted, fontSize: 10, marginTop: 4 },
  tabContentContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  tabTitle: { color: COLORS.text, fontSize: 24, fontWeight: 'bold', marginTop: 20 },
  tabSub: { color: COLORS.textMuted, marginTop: 10 },
  detailImage: { width: '100%', height: 250, borderRadius: 20, marginBottom: 15 },
  detailName: { color: COLORS.text, fontSize: 24, fontWeight: 'bold' },
  detailTitle: { color: COLORS.text, fontSize: 18, fontWeight: 'bold', marginTop: 20 },
  detailDesc: { color: COLORS.textMuted, fontSize: 14, lineHeight: 22, marginTop: 10 },
  moodBtn: { backgroundColor: COLORS.surface, padding: 10, borderRadius: 10, margin: 5, borderWidth: 1, borderColor: COLORS.border },
  moodBtnActive: { backgroundColor: COLORS.accent },
  moodText: { color: COLORS.textMuted },
  moodTextActive: { color: COLORS.surfaceLight },
  orderCard: { backgroundColor: COLORS.surfaceLight, padding: 15, borderRadius: 15, marginBottom: 15, borderWidth: 1, borderColor: COLORS.border },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  profileOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 15 },
  profileOptionLeft: { flexDirection: 'row', alignItems: 'center' },
  profileIconBg: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(182,120,67,0.12)', justifyContent: 'center', alignItems: 'center' },
  profileOptionText: { color: COLORS.text, fontSize: 16, marginLeft: 15 },
  detailItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 0.5, borderBottomColor: COLORS.border },
  detailLabel: { color: COLORS.textMuted, fontSize: 14 },
  detailValue: { color: COLORS.text, fontSize: 14, fontWeight: '500' },
  addressBox: { backgroundColor: COLORS.surface, padding: 15, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  paymentMethodItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, padding: 12, borderRadius: 10, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  supportItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 0.5, borderBottomColor: COLORS.border },
  settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 15 },
});
