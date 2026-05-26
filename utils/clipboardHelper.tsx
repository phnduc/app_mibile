import * as Clipboard from 'expo-clipboard';
import { Alert } from 'react-native';

// ========== CLIPBOARD OPERATIONS ==========
export const copyToClipboard = async (text: string, successMessage: string = 'Đã sao chép vào clipboard!'): Promise<boolean> => {
  try {
    await Clipboard.setStringAsync(text);
    Alert.alert('Thành công', successMessage);
    return true;
  } catch (error) {
    console.error('Lỗi sao chép:', error);
    Alert.alert('Lỗi', 'Không thể sao chép nội dung!');
    return false;
  }
};

export const pasteFromClipboard = async (): Promise<string | null> => {
  try {
    const text = await Clipboard.getStringAsync();
    return text;
  } catch (error) {
    console.error('Lỗi dán:', error);
    return null;
  }
};

// ========== VOUCHER COPY HANDLER ==========
export const handleCopyVoucher = (voucherCode: string): Promise<boolean> => {
  return copyToClipboard(voucherCode, `Mã voucher "${voucherCode}" đã được sao chép!`);
};
