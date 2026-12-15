import { Platform, ViewStyle } from 'react-native';

/**
 * BẢNG MÀU VÀ QUY CHUẨN GIAO DIỆN "POP-INK COMIC PANEL".
 *
 * Lấy cảm hứng từ tạp chí truyện tranh: nền giấy kem ấm áp,
 * viền mực đen sắc nét và các mảng màu nổi bật (đỏ, vàng, xanh ngọc).
 */
export const COLORS = {
  paper: '#FAF7F0',       // Nền trang kiểu giấy truyện tranh
  softCream: '#F1ECE0',   // Nền phụ dịu mắt
  card: '#FFFFFF',        // Nền các thẻ truyện / modal
  ink: '#14141F',         // Màu mực đen dùng cho chữ chính và viền khung
  mutedInk: '#5B5B70',    // Chữ phụ (tác giả, mô tả nhẹ)
  border: '#14141F',      // Viền comic 2px đậm
  red: '#FF3B30',         // Màu đỏ nổi bật cho nút mua / nhãn giảm giá
  redDark: '#D92B21',
  yellow: '#FFD60A',      // Màu vàng rực cho giỏ hàng, sao đánh giá, banner
  cyan: '#00B4D8',        // Màu xanh dương tươi cho tag / điểm nhấn
  emerald: '#10B981',     // Màu xanh lá cho trạng thái thành công / freeship
  danger: '#DC2626',
  white: '#FFFFFF',
};

/**
 * Tạo hiệu ứng bóng đổ cứng đặc trưng của truyện tranh (Pop-Art Shadow).
 * Trên Web dùng CSS boxShadow cho sắc nét; trên Mobile dùng shadow/elevation chuẩn của React Native.
 */
export function comicShadow(offset = 4): ViewStyle {
  if (Platform.OS === 'web') {
    return {
      // @ts-ignore: React Native Web hỗ trợ thuộc tính boxShadow trực tiếp
      boxShadow: `${offset}px ${offset}px 0px ${COLORS.ink}`,
    };
  }
  return {
    shadowColor: COLORS.ink,
    shadowOffset: { width: offset, height: offset },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: offset + 2,
  };
}

/**
 * Định dạng số tiền sang chuẩn Việt Nam (ví dụ: 35000 -> "35.000đ").
 */
export function formatVND(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')}đ`;
}
