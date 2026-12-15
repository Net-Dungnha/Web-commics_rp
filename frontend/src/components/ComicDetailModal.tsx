import React, { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { resolveImageUrl } from '../api/client';
import { COLORS, comicShadow, formatVND } from '../theme/theme';
import { Comic } from '../types/comic';

interface ComicDetailModalProps {
  comic: Comic | null;
  initialPreviewMode?: boolean;
  onClose: () => void;
  onAddToCart: (comic: Comic, quantity: number) => void;
}

const PREVIEW_PAGES = [
  '/api/covers/preview-1.png',
  '/api/covers/preview-2.png',
  '/api/covers/preview-3.png',
];

/**
 * CỬA SỔ CHI TIẾT TRUYỆN & ĐỌC THỬ 3 TRANG ĐẦU.
 */
export const ComicDetailModal: React.FC<ComicDetailModalProps> = ({
  comic,
  initialPreviewMode = false,
  onClose,
  onAddToCart,
}) => {
  const [quantity, setQuantity] = useState(1);
  const [tab, setTab] = useState<'info' | 'preview'>('info');
  const [pageIdx, setPageIdx] = useState(0);
  const { width } = useWindowDimensions();
  const isCompact = width < 680;

  useEffect(() => {
    setQuantity(1);
    setPageIdx(0);
    setTab(initialPreviewMode ? 'preview' : 'info');
  }, [comic?.id, initialPreviewMode]);

  if (!comic) return null;

  const outOfStock = comic.stock <= 0;

  return (
    <Modal visible={!!comic} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.dialog, comicShadow(6)]}>
          <View style={styles.header}>
            <View style={styles.headerTabs}>
              <Pressable
                onPress={() => setTab('info')}
                style={[styles.hTab, tab === 'info' && styles.hTabActive]}
              >
                <Text style={[styles.hTabText, tab === 'info' && styles.hTabTextActive]}>
                  ℹ️ Thông tin truyện
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setTab('preview')}
                style={[styles.hTab, tab === 'preview' && styles.hTabActive]}
              >
                <Text style={[styles.hTabText, tab === 'preview' && styles.hTabTextActive]}>
                  📖 Đọc thử (3 trang)
                </Text>
              </Pressable>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.scrollBody}>
            {tab === 'info' ? (
              <View style={[styles.layoutRow, isCompact && styles.layoutColumn]}>
                <View style={[styles.coverBox, isCompact && styles.coverBoxMobile]}>
                  <Image
                    source={{ uri: resolveImageUrl(comic.coverUrl) }}
                    style={styles.coverImage}
                    resizeMode="cover"
                  />
                </View>

                <View style={styles.detailsCol}>
                  <View style={styles.tagsRow}>
                    <View style={styles.tagChip}>
                      <Text style={styles.tagText}>{comic.category}</Text>
                    </View>
                    {comic.volume && (
                      <View style={[styles.tagChip, { backgroundColor: COLORS.yellow }]}>
                        <Text style={styles.tagText}>{comic.volume}</Text>
                      </View>
                    )}
                    <Text style={styles.ratingBadge}>★ {comic.rating?.toFixed(1) ?? '4.8'}/5</Text>
                  </View>

                  <Text style={styles.title}>{comic.title}</Text>

                  <Text style={styles.metaLine}>
                    Tác giả: <Text style={styles.bold}>{comic.author}</Text>
                  </Text>
                  <Text style={styles.metaLine}>
                    Nhà xuất bản:{' '}
                    <Text style={styles.bold}>{comic.publisher || 'NXB KomaVerse'}</Text>
                  </Text>
                  <Text style={styles.metaLine}>
                    Kho hàng:{' '}
                    <Text
                      style={[
                        styles.bold,
                        { color: outOfStock ? COLORS.danger : COLORS.emerald },
                      ]}
                    >
                      {outOfStock ? 'Hết hàng' : `Còn ${comic.stock} cuốn sẵn sàng giao`}
                    </Text>
                  </Text>

                  <View style={styles.priceBox}>
                    <Text style={styles.price}>{formatVND(comic.price)}</Text>
                    {comic.originalPrice && comic.originalPrice > comic.price && (
                      <Text style={styles.originalPrice}>{formatVND(comic.originalPrice)}</Text>
                    )}
                  </View>

                  <Text style={styles.descHeading}>Tóm tắt nội dung</Text>
                  <Text style={styles.description}>
                    {comic.description ||
                      'Bản in chất lượng cao, giấy chống lóa bảo vệ mắt, kèm bookmark sưu tầm chính hãng KomaVerse.'}
                  </Text>

                  <View style={styles.buyRow}>
                    <View style={styles.stepper}>
                      <Pressable
                        onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                        style={styles.stepBtn}
                      >
                        <Text style={styles.stepBtnText}>-</Text>
                      </Pressable>
                      <Text style={styles.stepVal}>{quantity}</Text>
                      <Pressable
                        onPress={() =>
                          setQuantity((q) => Math.min(Math.max(1, comic.stock), q + 1))
                        }
                        style={styles.stepBtn}
                      >
                        <Text style={styles.stepBtnText}>+</Text>
                      </Pressable>
                    </View>

                    <Pressable
                      disabled={outOfStock}
                      onPress={() => {
                        onAddToCart(comic, quantity);
                        onClose();
                      }}
                      style={[styles.buyBtn, comicShadow(3), outOfStock && { opacity: 0.5 }]}
                    >
                      <Text style={styles.buyBtnText}>
                        {outOfStock
                          ? 'Tạm hết hàng'
                          : `Thêm ${quantity} cuốn • ${formatVND(comic.price * quantity)}`}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ) : (
              /* Giao diện đọc thử 3 trang truyện */
              <View style={styles.previewWrap}>
                <View style={styles.previewControls}>
                  <Pressable
                    disabled={pageIdx === 0}
                    onPress={() => setPageIdx((p) => Math.max(0, p - 1))}
                    style={[styles.pageBtn, pageIdx === 0 && { opacity: 0.4 }]}
                  >
                    <Text style={styles.pageBtnText}>← Trang trước</Text>
                  </Pressable>
                  <Text style={styles.pageIndicator}>
                    Trang {pageIdx + 1} / {PREVIEW_PAGES.length}
                  </Text>
                  <Pressable
                    disabled={pageIdx === PREVIEW_PAGES.length - 1}
                    onPress={() =>
                      setPageIdx((p) => Math.min(PREVIEW_PAGES.length - 1, p + 1))
                    }
                    style={[
                      styles.pageBtn,
                      pageIdx === PREVIEW_PAGES.length - 1 && { opacity: 0.4 },
                    ]}
                  >
                    <Text style={styles.pageBtnText}>Trang sau →</Text>
                  </Pressable>
                </View>

                <View style={[styles.comicPageFrame, comicShadow(4)]}>
                  <Image
                    source={{ uri: resolveImageUrl(PREVIEW_PAGES[pageIdx]) }}
                    style={styles.comicPageImage}
                    resizeMode="contain"
                  />
                </View>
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
    backgroundColor: 'rgba(20, 20, 31, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  dialog: {
    width: '100%',
    maxWidth: 820,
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
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  headerTabs: {
    flexDirection: 'row',
    gap: 8,
  },
  hTab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  hTabActive: {
    backgroundColor: COLORS.yellow,
  },
  hTabText: { color: COLORS.white, fontSize: 13, fontWeight: '800' },
  hTabTextActive: { color: COLORS.ink },
  closeBtn: {
    backgroundColor: COLORS.white,
    borderRadius: 6,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { color: COLORS.ink, fontWeight: '900', fontSize: 15 },
  scrollBody: { padding: 20 },
  layoutRow: { flexDirection: 'row', gap: 22 },
  layoutColumn: { flexDirection: 'column' },
  coverBox: {
    width: 235,
    height: 340,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: COLORS.white,
  },
  coverBoxMobile: { alignSelf: 'center', width: 195, height: 280 },
  coverImage: { width: '100%', height: '100%' },
  detailsCol: { flex: 1, gap: 8 },
  tagsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  tagChip: {
    backgroundColor: COLORS.cyan,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagText: { fontSize: 11, fontWeight: '900', color: COLORS.ink },
  ratingBadge: { fontSize: 13, fontWeight: '900', color: '#B45309' },
  title: { fontSize: 22, fontWeight: '900', color: COLORS.ink, marginTop: 2 },
  metaLine: { fontSize: 14, color: COLORS.mutedInk },
  bold: { fontWeight: '800', color: COLORS.ink },
  priceBox: { flexDirection: 'row', alignItems: 'baseline', gap: 10, marginVertical: 6 },
  price: { fontSize: 24, fontWeight: '900', color: COLORS.red },
  originalPrice: {
    fontSize: 15,
    color: COLORS.mutedInk,
    textDecorationLine: 'line-through',
    fontWeight: '600',
  },
  descHeading: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.ink,
    textTransform: 'uppercase',
    marginTop: 4,
  },
  description: { fontSize: 14, lineHeight: 21, color: COLORS.ink },
  buyRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12, flexWrap: 'wrap' },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
  },
  stepBtn: { width: 36, height: 40, alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { fontSize: 18, fontWeight: '900', color: COLORS.ink },
  stepVal: { minWidth: 32, textAlign: 'center', fontSize: 15, fontWeight: '900', color: COLORS.ink },
  buyBtn: {
    flex: 1,
    minWidth: 190,
    backgroundColor: COLORS.red,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 11,
    alignItems: 'center',
  },
  buyBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '900' },
  previewWrap: { alignItems: 'center', gap: 14 },
  previewControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 460,
  },
  pageBtn: {
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  pageBtnText: { fontSize: 13, fontWeight: '900', color: COLORS.ink },
  pageIndicator: { fontSize: 14, fontWeight: '900', color: COLORS.ink },
  comicPageFrame: {
    width: '100%',
    maxWidth: 460,
    height: 580,
    backgroundColor: COLORS.white,
    borderWidth: 2.5,
    borderColor: COLORS.ink,
    borderRadius: 12,
    overflow: 'hidden',
  },
  comicPageImage: { width: '100%', height: '100%' },
});
