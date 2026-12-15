import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { COLORS, comicShadow } from '../theme/theme';

interface NavbarProps {
  searchQuery: string;
  onSearchChange: (text: string) => void;
  onOpenCart: () => void;
  onOpenAuth: () => void;
  onOpenOrders: () => void;
  onNavigateAdmin: () => void;
}

/**
 * THANH ĐIỀU HƯỚNG TRÊN CÙNG (NAVBAR) CỦA CỬA HÀNG.
 * Có thêm nút chuyển thẳng sang Trang Quản Trị Riêng (/admin).
 */
export const Navbar: React.FC<NavbarProps> = ({
  searchQuery,
  onSearchChange,
  onOpenCart,
  onOpenAuth,
  onOpenOrders,
  onNavigateAdmin,
}) => {
  const { user, logout } = useAuth();
  const { totalCount } = useCart();
  const { width } = useWindowDimensions();
  const isCompact = width < 860;

  return (
    <View style={styles.wrapper}>
      <View style={styles.promoBar}>
        <Text style={styles.promoText} numberOfLines={1}>
          ⚡ FREESHIP ĐƠN TỪ 200.000đ  •  ĐỌC THỬ MIỄN PHÍ TRƯỚC KHI MUA  •  BỌC CHỐNG SỐC 3 LỚP ⚡
        </Text>
      </View>

      <View style={[styles.navContainer, isCompact && styles.navContainerCompact]}>
        <View style={styles.topRow}>
          <View style={styles.brandBox}>
            <View style={styles.logoBadge}>
              <Text style={styles.logoBadgeText}>KV</Text>
            </View>
            <View>
              <Text style={styles.brandTitle}>KOMAVERSE</Text>
              <Text style={styles.brandSub}>MANGA &amp; COMIC BOOKSTORE</Text>
            </View>
          </View>

          {!isCompact && (
            <View style={styles.searchBoxDesktop}>
              <Text style={styles.searchIcon}>🔍</Text>
              <TextInput
                value={searchQuery}
                onChangeText={onSearchChange}
                placeholder="Tìm tên truyện, tác giả, NXB..."
                placeholderTextColor={COLORS.mutedInk}
                style={styles.searchInput}
              />
              {searchQuery.length > 0 && (
                <Pressable onPress={() => onSearchChange('')} style={styles.clearBtn}>
                  <Text style={styles.clearBtnText}>✕</Text>
                </Pressable>
              )}
            </View>
          )}

          <View style={styles.actionsRow}>
            {/* Nút chuyển sang trang Admin riêng (cũng có thể xem Database trong đây) */}
            <Pressable
              onPress={onNavigateAdmin}
              style={[
                styles.actionBtn,
                { backgroundColor: user?.role === 'ADMIN' ? COLORS.cyan : COLORS.softCream },
              ]}
            >
              <Text style={styles.actionBtnText}>⚙️ Trang Admin</Text>
            </Pressable>

            {user ? (
              <>
                <Pressable
                  onPress={onOpenOrders}
                  style={[styles.actionBtn, { backgroundColor: COLORS.white }]}
                >
                  <Text style={styles.actionBtnText}>📦 Đơn hàng</Text>
                </Pressable>
                <Pressable
                  onPress={logout}
                  style={[styles.actionBtn, { backgroundColor: COLORS.white }]}
                >
                  <Text style={styles.actionBtnText} numberOfLines={1}>
                    {user.fullName.split(' ')[0]} • Thoát
                  </Text>
                </Pressable>
              </>
            ) : (
              <Pressable
                onPress={onOpenAuth}
                style={[styles.actionBtn, { backgroundColor: COLORS.white }]}
              >
                <Text style={styles.actionBtnText}>👤 Đăng nhập</Text>
              </Pressable>
            )}

            <Pressable onPress={onOpenCart} style={[styles.cartBtn, comicShadow(3)]}>
              <Text style={styles.cartBtnText}>🛒 Giỏ ({totalCount})</Text>
            </Pressable>
          </View>
        </View>

        {isCompact && (
          <View style={styles.searchBoxMobile}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              value={searchQuery}
              onChangeText={onSearchChange}
              placeholder="Tìm tên truyện, tác giả..."
              placeholderTextColor={COLORS.mutedInk}
              style={styles.searchInput}
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => onSearchChange('')} style={styles.clearBtn}>
                <Text style={styles.clearBtnText}>✕</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: COLORS.paper,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.ink,
  },
  promoBar: {
    backgroundColor: COLORS.ink,
    paddingVertical: 7,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  promoText: {
    color: COLORS.yellow,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  navContainer: {
    maxWidth: 1320,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 12,
  },
  navContainerCompact: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  brandBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBadge: {
    width: 42,
    height: 42,
    backgroundColor: COLORS.red,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    ...comicShadow(3),
  },
  logoBadgeText: {
    color: COLORS.yellow,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 1,
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.ink,
    letterSpacing: 1,
  },
  brandSub: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.mutedInk,
    letterSpacing: 0.8,
  },
  searchBoxDesktop: {
    flex: 1,
    maxWidth: 400,
    minWidth: 200,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
  },
  searchBoxMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
  },
  searchIcon: { fontSize: 15, marginRight: 8 },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.ink, fontWeight: '600' },
  clearBtn: { padding: 4 },
  clearBtnText: { fontSize: 14, fontWeight: '800', color: COLORS.mutedInk },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  actionBtn: {
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
  },
  cartBtn: {
    backgroundColor: COLORS.yellow,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  cartBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.ink,
  },
});
