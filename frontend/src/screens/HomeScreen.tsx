import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { fetchCategories, fetchComics, resolveImageUrl } from '../api/client';
import { AuthModal } from '../components/AuthModal';
import { CartDrawerModal } from '../components/CartDrawerModal';
import { CategoryBar, SortOption } from '../components/CategoryBar';
import { ComicCard } from '../components/ComicCard';
import { ComicDetailModal } from '../components/ComicDetailModal';
import { HeroBanner } from '../components/HeroBanner';
import { Navbar } from '../components/Navbar';
import { OrdersModal } from '../components/OrdersModal';
import { useCart } from '../context/CartContext';
import { COLORS, comicShadow, formatVND } from '../theme/theme';
import { Comic } from '../types/comic';

interface HomeScreenProps {
  onNavigateAdmin: () => void;
}

/**
 * MÀN HÌNH CỬA HÀNG TRUYỆN TRANH KOMAVERSE.
 */
export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigateAdmin }) => {
  const { width } = useWindowDimensions();
  const { addToCart } = useCart();

  const [comics, setComics] = useState<Comic[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('default');

  const [selectedComic, setSelectedComic] = useState<Comic | null>(null);
  const [openPreview, setOpenPreview] = useState(false);
  const [cartVisible, setCartVisible] = useState(false);
  const [authVisible, setAuthVisible] = useState(false);
  const [ordersVisible, setOrdersVisible] = useState(false);

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [comicList, catList] = await Promise.all([
        fetchComics(),
        fetchCategories(),
      ]);
      setComics(comicList);
      setCategories(catList);
    } catch (err: any) {
      setErrorMsg(
        err?.message ||
          'Chưa kết nối được tới máy chủ Backend. Vui lòng kiểm tra Docker hoặc Spring Boot!'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((current) => (current === msg ? null : current));
    }, 2400);
  };

  const handleAddToCart = (comic: Comic, quantity = 1) => {
    addToCart(comic, quantity);
    showToast(`✓ Đã thêm "${comic.title}" vào giỏ hàng`);
  };

  const openComicModal = (comic: Comic, preview = false) => {
    setOpenPreview(preview);
    setSelectedComic(comic);
  };

  const featuredComics = useMemo(
    () => comics.filter((c) => c.featured),
    [comics]
  );

  // Dải Flash Sale / Hot deals cuộn ngang
  const hotDeals = useMemo(
    () =>
      comics
        .filter((c) => c.originalPrice && c.originalPrice > c.price)
        .slice(0, 6),
    [comics]
  );

  const displayedComics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = comics.filter((item) => {
      const matchCat =
        selectedCategory === 'Tất cả' ||
        item.category.toLowerCase() === selectedCategory.toLowerCase();
      const matchQuery =
        q.length === 0 ||
        item.title.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q) ||
        (item.publisher ?? '').toLowerCase().includes(q);
      return matchCat && matchQuery;
    });

    if (sortBy === 'price_asc') {
      return [...filtered].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price_desc') {
      return [...filtered].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'rating_desc') {
      return [...filtered].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    }
    return filtered;
  }, [comics, selectedCategory, searchQuery, sortBy]);

  const numColumns = width >= 1140 ? 4 : width >= 800 ? 3 : width >= 480 ? 2 : 1;
  const cardWidthPercent = `${100 / numColumns}%` as const;

  return (
    <View style={styles.root}>
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenCart={() => setCartVisible(true)}
        onOpenAuth={() => setAuthVisible(true)}
        onOpenOrders={() => setOrdersVisible(true)}
        onNavigateAdmin={onNavigateAdmin}
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.mainContainer}>
          {searchQuery.trim().length === 0 && (
            <HeroBanner
              featuredComics={featuredComics}
              onSelectComic={openComicModal}
            />
          )}

          {/* Dải Truyện Giảm Giá Sốc cuộn ngang */}
          {searchQuery.trim().length === 0 && hotDeals.length > 0 && (
            <View style={styles.dealSection}>
              <View style={styles.dealHeader}>
                <Text style={styles.dealTitle}>🔥 ĐANG GIẢM GIÁ SỐC TRONG TUẦN</Text>
                <Text style={styles.dealSub}>Số lượng bản in có hạn</Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.dealScroll}
              >
                {hotDeals.map((deal) => (
                  <Pressable
                    key={deal.id}
                    onPress={() => openComicModal(deal, false)}
                    style={[styles.dealCard, comicShadow(3)]}
                  >
                    <Image
                      source={{ uri: resolveImageUrl(deal.coverUrl) }}
                      style={styles.dealThumb}
                    />
                    <View style={styles.dealInfo}>
                      <Text style={styles.dealBadge}>{deal.badge || 'SALE'}</Text>
                      <Text style={styles.dealName} numberOfLines={2}>
                        {deal.title}
                      </Text>
                      <Text style={styles.dealPrice}>{formatVND(deal.price)}</Text>
                      {deal.originalPrice && (
                        <Text style={styles.dealOldPrice}>{formatVND(deal.originalPrice)}</Text>
                      )}
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          <CategoryBar
            categories={categories}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            sortBy={sortBy}
            onSortChange={setSortBy}
            totalResults={displayedComics.length}
          />

          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={COLORS.red} />
              <Text style={styles.loadingText}>Đang mở kho truyện KomaVerse...</Text>
            </View>
          ) : errorMsg ? (
            <View style={[styles.errorCard, comicShadow(4)]}>
              <Text style={styles.errorTitle}>⚠️ Không tải được dữ liệu</Text>
              <Text style={styles.errorSub}>{errorMsg}</Text>
              <Pressable onPress={loadData} style={[styles.retryBtn, comicShadow(2)]}>
                <Text style={styles.retryText}>Thử kết nối lại</Text>
              </Pressable>
            </View>
          ) : displayedComics.length === 0 ? (
            <View style={styles.emptySearchBox}>
              <Text style={{ fontSize: 40 }}>🔎</Text>
              <Text style={styles.emptyTitle}>Không tìm thấy truyện phù hợp</Text>
              <Text style={styles.emptySub}>
                Thử đổi từ khóa hoặc chọn lại thể loại "Tất cả" nhé.
              </Text>
              <Pressable
                onPress={() => {
                  setSearchQuery('');
                  setSelectedCategory('Tất cả');
                }}
                style={[styles.retryBtn, comicShadow(2)]}
              >
                <Text style={styles.retryText}>Xem tất cả truyện</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.grid}>
              {displayedComics.map((comic) => (
                <View key={comic.id} style={[styles.gridItem, { width: cardWidthPercent }]}>
                  <ComicCard
                    comic={comic}
                    onPress={(c) => openComicModal(c, false)}
                    onAddToCart={(c) => handleAddToCart(c, 1)}
                  />
                </View>
              ))}
            </View>
          )}

          <View style={styles.footer}>
            <Text style={styles.footerBrand}>KOMAVERSE COMICS STORE</Text>
            <Text style={styles.footerDesc}>
              Giao hàng toàn quốc • Bọc chống sốc 3 lớp • Bảo hành đổi trả truyện lỗi in ấn trong 7 ngày
            </Text>
            <Pressable onPress={onNavigateAdmin} style={styles.footerAdminLink}>
              <Text style={styles.footerAdminText}>
                Truy cập Trang Quản Trị &amp; Cơ Sở Dữ Liệu →
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {toastMsg && (
        <View style={[styles.toast, comicShadow(3)]}>
          <Text style={styles.toastText}>{toastMsg}</Text>
        </View>
      )}

      <ComicDetailModal
        comic={selectedComic}
        initialPreviewMode={openPreview}
        onClose={() => setSelectedComic(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawerModal
        visible={cartVisible}
        onClose={() => setCartVisible(false)}
        onOrderSuccess={loadData}
      />

      <AuthModal
        visible={authVisible}
        onClose={() => setAuthVisible(false)}
      />

      <OrdersModal
        visible={ordersVisible}
        onClose={() => setOrdersVisible(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.paper },
  scrollContent: { paddingBottom: 40 },
  mainContainer: {
    maxWidth: 1320,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingTop: 22,
  },
  dealSection: {
    marginBottom: 24,
    gap: 10,
  },
  dealHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  dealTitle: { fontSize: 16, fontWeight: '900', color: COLORS.ink },
  dealSub: { fontSize: 12, fontWeight: '700', color: COLORS.red },
  dealScroll: { gap: 14, paddingVertical: 4 },
  dealCard: {
    width: 265,
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 12,
    padding: 10,
    gap: 10,
    alignItems: 'center',
  },
  dealThumb: {
    width: 68,
    height: 98,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
  },
  dealInfo: { flex: 1, gap: 3 },
  dealBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.red,
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '900',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  dealName: { fontSize: 13, fontWeight: '900', color: COLORS.ink },
  dealPrice: { fontSize: 15, fontWeight: '900', color: COLORS.red },
  dealOldPrice: {
    fontSize: 11,
    color: COLORS.mutedInk,
    textDecorationLine: 'line-through',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -8 },
  gridItem: { padding: 8 },
  centerBox: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  loadingText: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
  errorCard: {
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    gap: 10,
    marginVertical: 20,
  },
  errorTitle: { fontSize: 18, fontWeight: '900', color: COLORS.red },
  errorSub: { fontSize: 14, color: COLORS.mutedInk, textAlign: 'center', maxWidth: 480 },
  retryBtn: {
    marginTop: 6,
    backgroundColor: COLORS.yellow,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  retryText: { fontSize: 14, fontWeight: '900', color: COLORS.ink },
  emptySearchBox: { alignItems: 'center', paddingVertical: 50, gap: 8 },
  emptyTitle: { fontSize: 18, fontWeight: '900', color: COLORS.ink },
  emptySub: { fontSize: 14, color: COLORS.mutedInk },
  footer: {
    marginTop: 44,
    paddingTop: 22,
    borderTopWidth: 2,
    borderTopColor: COLORS.ink,
    alignItems: 'center',
    gap: 6,
  },
  footerBrand: { fontSize: 15, fontWeight: '900', color: COLORS.ink, letterSpacing: 1 },
  footerDesc: { fontSize: 13, color: COLORS.mutedInk, textAlign: 'center' },
  footerAdminLink: { marginTop: 4, paddingVertical: 4 },
  footerAdminText: { fontSize: 13, fontWeight: '900', color: COLORS.red },
  toast: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: COLORS.ink,
    borderWidth: 2,
    borderColor: COLORS.yellow,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  toastText: { color: COLORS.yellow, fontSize: 13, fontWeight: '900' },
});
