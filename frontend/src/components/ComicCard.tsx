import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { resolveImageUrl } from '../api/client';
import { COLORS, comicShadow, formatVND } from '../theme/theme';
import { Comic } from '../types/comic';

interface ComicCardProps {
  comic: Comic;
  onPress: (comic: Comic) => void;
  onAddToCart: (comic: Comic) => void;
}

/**
 * THẺ HIỂN THỊ TỪNG CUỐN TRUYỆN TRÊN LƯỚI SẢN PHẨM.
 *
 * Bố cục rõ ràng:
 * - Ảnh bìa (tỷ lệ chuẩn sách 0.72) kèm nhãn HOT/MỚI và % giảm giá
 * - Thể loại + Số tập
 * - Tên truyện + Tác giả
 * - Đánh giá sao + Trạng thái kho
 * - Giá bán + Nút "Thêm vào giỏ"
 */
export const ComicCard: React.FC<ComicCardProps> = ({
  comic,
  onPress,
  onAddToCart,
}) => {
  const hasDiscount =
    comic.originalPrice != null && comic.originalPrice > comic.price;
  const discountPercent = hasDiscount
    ? Math.round(((comic.originalPrice! - comic.price) / comic.originalPrice!) * 100)
    : 0;

  const outOfStock = comic.stock <= 0;

  return (
    <Pressable
      onPress={() => onPress(comic)}
      style={({ pressed }) => [
        styles.card,
        comicShadow(pressed ? 2 : 4),
        pressed && { transform: [{ translateX: 2 }, { translateY: 2 }] },
      ]}
    >
      {/* Khung ảnh bìa */}
      <View style={styles.imageBox}>
        <Image
          source={{ uri: resolveImageUrl(comic.coverUrl) }}
          style={styles.cover}
          resizeMode="cover"
        />

        {comic.badge && (
          <View style={styles.badgePill}>
            <Text style={styles.badgeText}>{comic.badge}</Text>
          </View>
        )}

        {hasDiscount && (
          <View style={styles.discountPill}>
            <Text style={styles.discountText}>-{discountPercent}%</Text>
          </View>
        )}
      </View>

      {/* Thông tin sách */}
      <View style={styles.body}>
        <View style={styles.metaRow}>
          <Text style={styles.categoryTag}>{comic.category}</Text>
          {comic.volume ? <Text style={styles.volumeText}>{comic.volume}</Text> : null}
        </View>

        <Text style={styles.title} numberOfLines={2}>
          {comic.title}
        </Text>

        <Text style={styles.author} numberOfLines={1}>
          {comic.author}
        </Text>

        <View style={styles.ratingRow}>
          <Text style={styles.ratingText}>★ {comic.rating?.toFixed(1) ?? '4.8'}</Text>
          <Text style={[styles.stockText, outOfStock && { color: COLORS.danger }]}>
            {outOfStock ? 'Tạm hết hàng' : `Còn ${comic.stock} cuốn`}
          </Text>
        </View>

        {/* Giá bán */}
        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatVND(comic.price)}</Text>
          {hasDiscount && (
            <Text style={styles.originalPrice}>{formatVND(comic.originalPrice!)}</Text>
          )}
        </View>

        {/* Nút thêm vào giỏ hàng */}
        <Pressable
          disabled={outOfStock}
          onPress={(e) => {
            // Ngăn sự kiện bấm nút lan ra thẻ cha (tránh mở nhầm modal chi tiết)
            e.stopPropagation?.();
            onAddToCart(comic);
          }}
          style={[styles.addBtn, outOfStock && styles.addBtnDisabled]}
        >
          <Text style={styles.addBtnText}>
            {outOfStock ? 'Hết hàng' : '+ Thêm vào giỏ'}
          </Text>
        </Pressable>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 14,
    overflow: 'hidden',
  },
  imageBox: {
    width: '100%',
    aspectRatio: 0.78,
    backgroundColor: COLORS.softCream,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.ink,
    position: 'relative',
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  badgePill: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: COLORS.yellow,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.ink,
  },
  discountPill: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: COLORS.red,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  discountText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.white,
  },
  body: {
    padding: 12,
    gap: 6,
    flex: 1,
    justifyContent: 'space-between',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  categoryTag: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.cyan,
    textTransform: 'uppercase',
  },
  volumeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.mutedInk,
  },
  title: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '900',
    color: COLORS.ink,
    minHeight: 40,
  },
  author: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.mutedInk,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#B45309',
  },
  stockText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.emerald,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 2,
  },
  price: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.red,
  },
  originalPrice: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.mutedInk,
    textDecorationLine: 'line-through',
  },
  addBtn: {
    marginTop: 4,
    backgroundColor: COLORS.yellow,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 8,
    paddingVertical: 9,
    alignItems: 'center',
  },
  addBtnDisabled: {
    backgroundColor: COLORS.softCream,
    opacity: 0.65,
  },
  addBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.ink,
  },
});
