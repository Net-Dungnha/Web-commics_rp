import React, { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { createOrderApi, resolveImageUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { FREE_SHIPPING_THRESHOLD, useCart } from '../context/CartContext';
import { COLORS, comicShadow, formatVND } from '../theme/theme';
import { Order } from '../types/comic';

interface CartDrawerModalProps {
  visible: boolean;
  onClose: () => void;
  onOrderSuccess: () => void;
}

/**
 * CỬA SỔ GIỎ HÀNG VÀ THANH TOÁN (CHECKOUT).
 *
 * Chia làm 3 trạng thái:
 * 1. Giỏ hàng trống
 * 2. Danh sách truyện đã chọn + Form nhập địa chỉ giao hàng
 * 3. Màn hình chúc mừng khi đặt hàng thành công kèm mã đơn hàng
 */
export const CartDrawerModal: React.FC<CartDrawerModalProps> = ({
  visible,
  onClose,
  onOrderSuccess,
}) => {
  const { items, subtotal, shippingFee, grandTotal, updateQuantity, removeFromCart, clearCart } =
    useCart();
  const { user, token } = useAuth();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'BANK_TRANSFER'>('COD');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (user && !customerName) {
      setCustomerName(user.fullName);
    }
  }, [user, customerName]);

  const handleClose = () => {
    setPlacedOrder(null);
    setErrorMsg(null);
    onClose();
  };

  const handleCheckout = async () => {
    setErrorMsg(null);
    if (!customerName.trim() || !phone.trim() || !shippingAddress.trim()) {
      setErrorMsg('Vui lòng điền đầy đủ Họ tên, Số điện thoại và Địa chỉ nhận hàng.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await createOrderApi(
        {
          customerName: customerName.trim(),
          phone: phone.trim(),
          shippingAddress: shippingAddress.trim(),
          paymentMethod,
          note: note.trim() || undefined,
          items: items.map((i) => ({ comicId: i.comic.id, quantity: i.quantity })),
        },
        token
      );
      setPlacedOrder(order);
      clearCart();
      onOrderSuccess();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể đặt hàng. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const remainingForFreeship = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const freeshipProgress = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <View style={[styles.dialog, comicShadow(6)]}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>🛒 GIỎ HÀNG &amp; ĐẶT MUA</Text>
            <Pressable onPress={handleClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            {placedOrder ? (
              /* Màn hình đặt hàng thành công */
              <View style={styles.successBox}>
                <Text style={styles.successIcon}>🎉</Text>
                <Text style={styles.successTitle}>ĐẶT HÀNG THÀNH CÔNG!</Text>
                <Text style={styles.successSub}>
                  Cảm ơn <Text style={styles.bold}>{placedOrder.customerName}</Text> đã ủng hộ
                  KomaVerse.
                </Text>
                <View style={styles.orderCodePill}>
                  <Text style={styles.orderCodeLabel}>MÃ ĐƠN HÀNG</Text>
                  <Text style={styles.orderCodeVal}>{placedOrder.orderCode}</Text>
                </View>
                <Text style={styles.successSub}>
                  Tổng thanh toán:{' '}
                  <Text style={[styles.bold, { color: COLORS.red }]}>
                    {formatVND(placedOrder.totalAmount)}
                  </Text>{' '}
                  ({placedOrder.paymentMethod === 'COD' ? 'Thanh toán khi nhận' : 'Chuyển khoản'})
                </Text>
                <Pressable onPress={handleClose} style={[styles.primaryBtn, comicShadow(3)]}>
                  <Text style={styles.primaryBtnText}>Tiếp tục khám phá truyện</Text>
                </Pressable>
              </View>
            ) : items.length === 0 ? (
              /* Màn hình giỏ trống */
              <View style={styles.emptyBox}>
                <Text style={styles.emptyIcon}>📚</Text>
                <Text style={styles.emptyTitle}>Giỏ hàng của bạn đang trống</Text>
                <Text style={styles.emptySub}>
                  Hãy chọn vài tập Manga hoặc Siêu anh hùng yêu thích để bắt đầu nhé!
                </Text>
                <Pressable onPress={handleClose} style={[styles.primaryBtn, comicShadow(3)]}>
                  <Text style={styles.primaryBtnText}>Quay lại chọn truyện</Text>
                </Pressable>
              </View>
            ) : (
              /* Danh sách sản phẩm + Form thanh toán */
              <View style={styles.contentStack}>
                {/* Thanh tiến trình miễn phí vận chuyển */}
                <View style={styles.freeshipBox}>
                  <Text style={styles.freeshipText}>
                    {remainingForFreeship === 0
                      ? '✨ Tuyệt vời! Đơn hàng của bạn được MIỄN PHÍ GIAO HÀNG!'
                      : `🚚 Mua thêm ${formatVND(remainingForFreeship)} để được Freeship!`}
                  </Text>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${freeshipProgress}%` }]} />
                  </View>
                </View>

                {/* Từng sản phẩm trong giỏ */}
                {items.map(({ comic, quantity }) => (
                  <View key={comic.id} style={styles.cartItem}>
                    <Image
                      source={{ uri: resolveImageUrl(comic.coverUrl) }}
                      style={styles.thumb}
                    />
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemTitle} numberOfLines={2}>
                        {comic.title}
                      </Text>
                      <Text style={styles.itemPrice}>{formatVND(comic.price)} / cuốn</Text>
                      <View style={styles.itemControls}>
                        <View style={styles.miniStepper}>
                          <Pressable
                            onPress={() => updateQuantity(comic.id, quantity - 1)}
                            style={styles.miniStepBtn}
                          >
                            <Text style={styles.bold}>-</Text>
                          </Pressable>
                          <Text style={styles.miniQty}>{quantity}</Text>
                          <Pressable
                            onPress={() => updateQuantity(comic.id, quantity + 1)}
                            style={styles.miniStepBtn}
                          >
                            <Text style={styles.bold}>+</Text>
                          </Pressable>
                        </View>
                        <Pressable onPress={() => removeFromCart(comic.id)}>
                          <Text style={styles.removeText}>Xóa</Text>
                        </Pressable>
                      </View>
                    </View>
                    <Text style={styles.lineTotal}>{formatVND(comic.price * quantity)}</Text>
                  </View>
                ))}

                {/* Tổng kết tiền */}
                <View style={styles.summaryCard}>
                  <View style={styles.sumRow}>
                    <Text style={styles.sumLabel}>Tạm tính</Text>
                    <Text style={styles.sumValue}>{formatVND(subtotal)}</Text>
                  </View>
                  <View style={styles.sumRow}>
                    <Text style={styles.sumLabel}>Phí giao hàng</Text>
                    <Text style={[styles.sumValue, shippingFee === 0 && { color: COLORS.emerald }]}>
                      {shippingFee === 0 ? 'Miễn phí' : formatVND(shippingFee)}
                    </Text>
                  </View>
                  <View style={[styles.sumRow, styles.sumTotalRow]}>
                    <Text style={styles.totalLabel}>TỔNG CỘNG</Text>
                    <Text style={styles.totalValue}>{formatVND(grandTotal)}</Text>
                  </View>
                </View>

                {/* Form thông tin giao hàng */}
                <Text style={styles.sectionTitle}>Thông tin giao hàng</Text>

                {errorMsg && (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{errorMsg}</Text>
                  </View>
                )}

                <TextInput
                  value={customerName}
                  onChangeText={setCustomerName}
                  placeholder="Họ và tên người nhận *"
                  placeholderTextColor={COLORS.mutedInk}
                  style={styles.input}
                />
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="Số điện thoại liên hệ *"
                  placeholderTextColor={COLORS.mutedInk}
                  keyboardType="phone-pad"
                  style={styles.input}
                />
                <TextInput
                  value={shippingAddress}
                  onChangeText={setShippingAddress}
                  placeholder="Địa chỉ nhận hàng chi tiết (Số nhà, đường, quận/huyện...) *"
                  placeholderTextColor={COLORS.mutedInk}
                  style={styles.input}
                />

                <View style={styles.paymentRow}>
                  <Pressable
                    onPress={() => setPaymentMethod('COD')}
                    style={[
                      styles.payChip,
                      paymentMethod === 'COD' && styles.payChipActive,
                    ]}
                  >
                    <Text style={styles.payChipText}>💵 Tiền mặt (COD)</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setPaymentMethod('BANK_TRANSFER')}
                    style={[
                      styles.payChip,
                      paymentMethod === 'BANK_TRANSFER' && styles.payChipActive,
                    ]}
                  >
                    <Text style={styles.payChipText}>🏦 Chuyển khoản</Text>
                  </Pressable>
                </View>

                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder="Ghi chú cho người giao (VD: Bọc chống sốc kỹ, giao giờ hành chính)"
                  placeholderTextColor={COLORS.mutedInk}
                  style={styles.input}
                />

                <Pressable
                  disabled={submitting}
                  onPress={handleCheckout}
                  style={[styles.checkoutBtn, comicShadow(4), submitting && { opacity: 0.7 }]}
                >
                  <Text style={styles.checkoutBtnText}>
                    {submitting
                      ? 'Đang gửi đơn hàng...'
                      : `Xác nhận đặt hàng • ${formatVND(grandTotal)}`}
                  </Text>
                </Pressable>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 20, 31, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  dialog: {
    width: '100%',
    maxWidth: 620,
    maxHeight: '92%',
    backgroundColor: COLORS.paper,
    borderWidth: 3,
    borderColor: COLORS.ink,
    borderRadius: 16,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.ink,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  headerTitle: {
    color: COLORS.yellow,
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  closeBtn: {
    backgroundColor: COLORS.white,
    borderRadius: 6,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: COLORS.ink,
    fontWeight: '900',
  },
  body: {
    padding: 18,
  },
  contentStack: {
    gap: 12,
  },
  freeshipBox: {
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  freeshipText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
  },
  progressTrack: {
    height: 8,
    backgroundColor: COLORS.softCream,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.ink,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.emerald,
  },
  cartItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
    padding: 10,
  },
  thumb: {
    width: 56,
    height: 78,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
  },
  itemInfo: {
    flex: 1,
    gap: 4,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.ink,
  },
  itemPrice: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.mutedInk,
  },
  itemControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 2,
  },
  miniStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 6,
    backgroundColor: COLORS.paper,
  },
  miniStepBtn: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniQty: {
    minWidth: 24,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '900',
  },
  removeText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.red,
  },
  lineTotal: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.ink,
  },
  summaryCard: {
    backgroundColor: COLORS.softCream,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
    padding: 12,
    gap: 6,
  },
  sumRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sumLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.mutedInk,
  },
  sumValue: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
  },
  sumTotalRow: {
    borderTopWidth: 1.5,
    borderTopColor: COLORS.ink,
    paddingTop: 8,
    marginTop: 4,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.ink,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.red,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.ink,
    marginTop: 4,
  },
  input: {
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.ink,
  },
  paymentRow: {
    flexDirection: 'row',
    gap: 10,
  },
  payChip: {
    flex: 1,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  payChipActive: {
    backgroundColor: COLORS.cyan,
  },
  payChipText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
  },
  checkoutBtn: {
    backgroundColor: COLORS.red,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  checkoutBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '900',
  },
  errorBox: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: COLORS.red,
    borderRadius: 8,
    padding: 10,
  },
  errorText: {
    color: COLORS.redDark,
    fontSize: 13,
    fontWeight: '700',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 10,
  },
  emptyIcon: { fontSize: 44 },
  emptyTitle: { fontSize: 18, fontWeight: '900', color: COLORS.ink },
  emptySub: { fontSize: 14, color: COLORS.mutedInk, textAlign: 'center', maxWidth: 340 },
  primaryBtn: {
    marginTop: 8,
    backgroundColor: COLORS.yellow,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 11,
  },
  primaryBtnText: { fontSize: 14, fontWeight: '900', color: COLORS.ink },
  successBox: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 10,
  },
  successIcon: { fontSize: 48 },
  successTitle: { fontSize: 20, fontWeight: '900', color: COLORS.emerald },
  successSub: { fontSize: 14, color: COLORS.ink, textAlign: 'center' },
  bold: { fontWeight: '900' },
  orderCodePill: {
    backgroundColor: COLORS.yellow,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
    alignItems: 'center',
    marginVertical: 4,
  },
  orderCodeLabel: { fontSize: 10, fontWeight: '900', color: COLORS.mutedInk },
  orderCodeVal: { fontSize: 18, fontWeight: '900', color: COLORS.ink, letterSpacing: 1 },
});
