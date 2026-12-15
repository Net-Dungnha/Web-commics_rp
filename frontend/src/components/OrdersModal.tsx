import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { fetchMyOrdersApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { COLORS, comicShadow, formatVND } from '../theme/theme';
import { Order } from '../types/comic';

interface OrdersModalProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * CỬA SỔ XEM LỊCH SỬ ĐƠN HÀNG.
 * Tài khoản khách hàng xem các đơn mình đã đặt; tài khoản Admin xem toàn bộ đơn của shop.
 */
export const OrdersModal: React.FC<OrdersModalProps> = ({ visible, onClose }) => {
  const { token, user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!visible || !token) return;
    setLoading(true);
    setErrorMsg(null);
    fetchMyOrdersApi(token)
      .then(setOrders)
      .catch((err) => setErrorMsg(err?.message || 'Không tải được danh sách đơn hàng'))
      .finally(() => setLoading(false));
  }, [visible, token]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.dialog, comicShadow(6)]}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>
              {user?.role === 'ADMIN' ? '📦 TẤT CẢ ĐƠN HÀNG CỦA SHOP' : '📦 ĐƠN HÀNG CỦA BẠN'}
            </Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            {loading ? (
              <ActivityIndicator size="large" color={COLORS.red} style={{ marginVertical: 30 }} />
            ) : errorMsg ? (
              <Text style={styles.errorText}>{errorMsg}</Text>
            ) : orders.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>Chưa có đơn hàng nào</Text>
                <Text style={styles.emptySub}>
                  Khi bạn đặt mua truyện, thông tin đơn hàng sẽ hiển thị tại đây.
                </Text>
              </View>
            ) : (
              orders.map((order) => (
                <View key={order.id} style={styles.orderCard}>
                  <View style={styles.orderTop}>
                    <Text style={styles.orderCode}>{order.orderCode}</Text>
                    <View style={styles.statusPill}>
                      <Text style={styles.statusText}>{order.status}</Text>
                    </View>
                  </View>

                  <Text style={styles.metaText}>
                    Người nhận: <Text style={styles.bold}>{order.customerName}</Text> ({order.phone})
                  </Text>
                  <Text style={styles.metaText}>Địa chỉ: {order.shippingAddress}</Text>

                  <View style={styles.itemsList}>
                    {order.items.map((item) => (
                      <View key={item.id} style={styles.itemRow}>
                        <Text style={styles.itemName} numberOfLines={1}>
                          • {item.comicTitle} (x{item.quantity})
                        </Text>
                        <Text style={styles.itemTotal}>
                          {formatVND(item.unitPrice * item.quantity)}
                        </Text>
                      </View>
                    ))}
                  </View>

                  <View style={styles.orderFooter}>
                    <Text style={styles.metaText}>
                      {order.paymentMethod === 'COD' ? 'Thanh toán COD' : 'Chuyển khoản'}
                    </Text>
                    <Text style={styles.totalAmount}>{formatVND(order.totalAmount)}</Text>
                  </View>
                </View>
              ))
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
    maxHeight: '88%',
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
  },
  closeBtn: {
    backgroundColor: COLORS.white,
    borderRadius: 6,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { color: COLORS.ink, fontWeight: '900' },
  body: { padding: 16, gap: 12 },
  errorText: { color: COLORS.red, fontWeight: '700', textAlign: 'center' },
  emptyBox: { alignItems: 'center', paddingVertical: 30, gap: 6 },
  emptyTitle: { fontSize: 16, fontWeight: '900', color: COLORS.ink },
  emptySub: { fontSize: 13, color: COLORS.mutedInk, textAlign: 'center' },
  orderCard: {
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 12,
    padding: 14,
    gap: 6,
  },
  orderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderCode: { fontSize: 15, fontWeight: '900', color: COLORS.ink },
  statusPill: {
    backgroundColor: COLORS.emerald,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  statusText: { fontSize: 11, fontWeight: '900', color: COLORS.white },
  metaText: { fontSize: 13, color: COLORS.mutedInk },
  bold: { fontWeight: '800', color: COLORS.ink },
  itemsList: {
    backgroundColor: COLORS.softCream,
    borderRadius: 8,
    padding: 10,
    gap: 4,
    marginTop: 4,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemName: { flex: 1, fontSize: 13, fontWeight: '700', color: COLORS.ink },
  itemTotal: { fontSize: 13, fontWeight: '800', color: COLORS.ink },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.softCream,
  },
  totalAmount: { fontSize: 17, fontWeight: '900', color: COLORS.red },
});
