import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, TextInput, FlatList, Modal, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getRating, saveRating } from '../utils/storageHelper';

// ========== INTERFACES ==========
interface RatingData {
  productId: any;
  stars: number;
  review: string;
  date: string;
}

// ========== PRODUCT DETAIL PAGE ==========
interface ProductDetailPageProps {
  product: any;
  onClose: () => void;
  onAddToCart: (product: any, event?: any) => void;
  COLORS: any;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ product, onClose, onAddToCart, COLORS }) => {
  const [selectedRating, setSelectedRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [userRating, setUserRating] = useState<RatingData | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [quantity, setQuantity] = useState<number>(1);

  useEffect(() => {
    loadUserRating();
  }, [product.id]);

  const loadUserRating = async () => {
    const rating = await getRating(product.id);
    if (rating) {
      setUserRating(rating);
      setSelectedRating(rating.stars);
      setReviewText(rating.review);
    }
  };

  const handleSubmitRating = async () => {
    if (selectedRating === 0) {
      Alert.alert('Thông báo', 'Vui lòng chọn số sao đánh giá!');
      return;
    }

    const ratingData = {
      productId: product.id,
      stars: selectedRating,
      review: reviewText,
      date: new Date().toLocaleDateString('vi-VN'),
    };

    const success = await saveRating(product.id, ratingData);
    if (success) {
      Alert.alert('Thành công', 'Đánh giá của bạn đã được lưu!');
      setUserRating(ratingData);
    }
  };

  const handleAddToCart = () => {
    for (let i = 0; i < quantity; i++) {
      onAddToCart(product);
    }
    Alert.alert('Thành công', `Đã thêm ${quantity}x ${product.name} vào giỏ hàng!`);
    onClose();
  };

  interface StarRatingProps {
    rating: number;
    onRate: (rate: number) => void;
    editable?: boolean;
  }
  const StarRating: React.FC<StarRatingProps> = ({ rating, onRate, editable = false }) => {
    return (
      <View style={{ flexDirection: 'row', marginVertical: 10 }}>
        {[1, 2, 3, 4, 5].map(star => (
          <TouchableOpacity
            key={star}
            onPress={() => editable && onRate(star)}
            disabled={!editable}
            style={{ marginHorizontal: 5 }}
          >
            <Ionicons
              name={star <= rating ? 'star' : 'star-outline'}
              size={28}
              color={star <= rating ? COLORS.rating : COLORS.border}
            />
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  return (
    <Modal visible animationType="slide">
      <KeyboardAvoidingView 
        style={{ flex: 1, backgroundColor: COLORS.background }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* HEADER */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, backgroundColor: COLORS.surfaceLight, borderBottomWidth: 1, borderBottomColor: COLORS.border }}>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={{ fontSize: 18, fontWeight: 'bold', color: COLORS.text }}>Chi tiết sản phẩm</Text>
          <TouchableOpacity onPress={() => setIsFavorite(!isFavorite)}>
            <Ionicons name={isFavorite ? 'heart' : 'heart-outline'} size={24} color={isFavorite ? COLORS.danger : COLORS.text} />
          </TouchableOpacity>
        </View>

        <ScrollView style={{ flex: 1, padding: 15 }} keyboardShouldPersistTaps="handled">
          {/* PRODUCT IMAGE */}
          <Image source={{ uri: product.img }} style={{ width: '100%', height: 250, borderRadius: 15, marginBottom: 20 }} resizeMode="cover" />

          {/* PRODUCT INFO */}
          <Text style={{ fontSize: 24, fontWeight: 'bold', color: COLORS.text, marginBottom: 10 }}>{product.name}</Text>
          
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 15 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 20 }}>
              <Ionicons name="star" size={20} color={COLORS.rating} />
              <Text style={{ color: COLORS.text, fontWeight: 'bold', marginLeft: 5 }}>{product.rating}</Text>
            </View>
            <Text style={{ color: COLORS.accent, fontSize: 24, fontWeight: 'bold' }}>{product.price.toLocaleString()}đ</Text>
          </View>

          <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: 'bold', marginBottom: 10 }}>Mô tả sản phẩm</Text>
          <Text style={{ color: COLORS.textMuted, fontSize: 14, lineHeight: 22, marginBottom: 20 }}>{product.desc}</Text>

          <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: 'bold', marginBottom: 10 }}>Danh mục</Text>
          <View style={{ backgroundColor: COLORS.surfaceLight, padding: 10, borderRadius: 10, marginBottom: 20, borderWidth: 1, borderColor: COLORS.border }}>
            <Text style={{ color: COLORS.accent, fontWeight: 'bold' }}>{product.category}</Text>
          </View>

          {/* QUANTITY SELECTOR */}
          <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: 'bold', marginBottom: 10 }}>Số lượng</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surfaceLight, borderRadius: 10, padding: 10, marginBottom: 20, width: 150, borderWidth: 1, borderColor: COLORS.border }}>
            <TouchableOpacity onPress={() => quantity > 1 && setQuantity(quantity - 1)} style={{ padding: 5 }}>
              <Ionicons name="remove" size={24} color={COLORS.accent} />
            </TouchableOpacity>
            <Text style={{ flex: 1, textAlign: 'center', fontWeight: 'bold', color: COLORS.text, fontSize: 16 }}>{quantity}</Text>
            <TouchableOpacity onPress={() => setQuantity(quantity + 1)} style={{ padding: 5 }}>
              <Ionicons name="add" size={24} color={COLORS.accent} />
            </TouchableOpacity>
          </View>

          {/* RATING SECTION */}
          <View style={{ backgroundColor: COLORS.surfaceLight, padding: 15, borderRadius: 15, marginBottom: 20, borderWidth: 1, borderColor: COLORS.border }}>
            <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: 'bold', marginBottom: 10 }}>Đánh giá sản phẩm</Text>
            
            <StarRating rating={selectedRating} onRate={setSelectedRating} editable={true} />

            <TextInput
              style={{
                backgroundColor: COLORS.background,
                borderRadius: 10,
                padding: 10,
                borderWidth: 1,
                borderColor: COLORS.border,
                marginBottom: 10,
                minHeight: 80,
                textAlignVertical: 'top',
                color: COLORS.text,
              }}
              placeholder="Viết review của bạn..."
              placeholderTextColor={COLORS.textMuted}
              value={reviewText}
              onChangeText={setReviewText}
              multiline
            />

            <TouchableOpacity
              style={{
                backgroundColor: COLORS.accent,
                padding: 12,
                borderRadius: 10,
                alignItems: 'center',
              }}
              onPress={handleSubmitRating}
            >
              <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16 }}>
                {userRating ? 'Cập nhật đánh giá' : 'Gửi đánh giá'}
              </Text>
            </TouchableOpacity>

            {userRating && (
              <View style={{ marginTop: 10, padding: 10, backgroundColor: COLORS.success + '20', borderRadius: 10 }}>
                <Text style={{ color: COLORS.success, fontSize: 12, fontWeight: 'bold' }}>✓ Đánh giá của bạn đã được lưu</Text>
              </View>
            )}
          </View>
        </ScrollView>

        {/* BOTTOM ACTION BUTTONS */}
        <View style={{ flexDirection: 'row', padding: 15, gap: 10, backgroundColor: COLORS.surfaceLight, borderTopWidth: 1, borderTopColor: COLORS.border }}>
          <TouchableOpacity
            onPress={onClose}
            style={{
              flex: 1,
              borderWidth: 2,
              borderColor: COLORS.accent,
              borderRadius: 12,
              padding: 15,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: COLORS.accent, fontWeight: 'bold', fontSize: 16 }}>Đóng</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleAddToCart}
            style={{
              flex: 1,
              backgroundColor: COLORS.accent,
              borderRadius: 12,
              padding: 15,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16 }}>Thêm vào giỏ</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>

  );
};

const styles = StyleSheet.create({
  // Add styles here if needed
});
