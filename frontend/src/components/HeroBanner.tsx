import React, { useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { resolveImageUrl } from '../api/client';
import { useCart } from '../context/CartContext';
import { COLORS, comicShadow, formatVND } from '../theme/theme';
import { Comic } from '../types/comic';

interface HeroBannerProps {
  featuredComics: Comic[];
  onSelectComic: (comic: Comic, openPreview?: boolean) => void;
}

/**
 * BANNER TRUYỆN NỔI BẬT PHONG CÁCH EDITORIAL COMIC SHOWCASE.
 * Hiển thị bìa truyện nổi bật dạng xếp lớp 3D, nút "Đọc thử" và chuyển đổi nhanh giữa các tập hot.
 */
export const HeroBanner: React.FC<HeroBannerProps> = ({ featuredComics, onSelectComic }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const { addToCart } = useCart();
  const { width } = useWindowDimensions();
  const isMobile = width < 820;

  if (featuredComics.length === 0) {
    return null;
  }

  const safeIndex = activeIndex % featuredComics.length;
  const comic = featuredComics[safeIndex];
  const nextComic = featuredComics[(safeIndex + 1) % featuredComics.length];

  return (
    <View style={[styles.container, comicShadow(6)]}>
      <View style={[styles.contentRow, isMobile && styles.contentColumn]}>
        {/* Cột trái: Thông tin & Nút hành động */}
        <View style={styles.infoCol}>
          <View style={styles.badgeRow}>
            <View style={styles.spotlightTag}>
              <Text style={styles.spotlightText}>★ TUYỂN CHỌN BÁN CHẠY TUẦN NÀY</Text>
            </View>
            {comic.volume && (
              <View style={styles.volumeTag}>
                <Text style={styles.volumeText}>{comic.volume}</Text>
              </View>
            )}
          </View>

          <Text style={[styles.title, isMobile && styles.titleMobile]} numberOfLines={2}>
            {comic.title}
          </Text>

          <Text style={styles.authorLine}>
            Tác giả: <Text style={{ fontWeight: '900', color: COLORS.ink }}>{comic.author}</Text> •{' '}
            {comic.publisher || 'NXB Kim Đồng'} • ★ {comic.rating?.toFixed(1) ?? '4.9'}
          </Text>

          <Text style={styles.description} numberOfLines={3}>
            {comic.description ||
              'Ấn bản chính hãng giấy in sắc nét, quà tặng bookmark sưu tầm kèm theo.'}
          </Text>

          {/* Giá & CTA */}
          <View style={styles.priceActionRow}>
            <View>
              <Text style={styles.price}>{formatVND(comic.price)}</Text>
              {comic.originalPrice && comic.originalPrice > comic.price && (
                <Text style={styles.originalPrice}>{formatVND(comic.originalPrice)}</Text>
              )}
            </View>

            <View style={styles.ctaGroup}>
              <Pressable
                onPress={() => addToCart(comic, 1)}
                style={[styles.primaryBtn, comicShadow(3)]}
              >
                <Text style={styles.primaryBtnText}>+ Thêm vào giỏ</Text>
              </Pressable>

              <Pressable
                onPress={() => onSelectComic(comic, true)}
                style={[styles.previewBtn, comicShadow(3)]}
              >
                <Text style={styles.previewBtnText}>📖 Đọc thử</Text>
              </Pressable>

              <Pressable
                onPress={() => onSelectComic(comic, false)}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>Chi tiết</Text>
              </Pressable>
            </View>
          </View>

          {/* Dải cam kết chất lượng */}
          <View style={styles.trustRow}>
            <Text style={styles.trustItem}>✓ 100% Bản quyền</Text>
            <Text style={styles.trustItem}>✓ Bọc chống sốc 3 lớp</Text>
            <Text style={styles.trustItem}>✓ Đổi trả lỗi in 7 ngày</Text>
          </View>

          {/* Nút chuyển nhanh tiêu điểm */}
          {featuredComics.length > 1 && (
            <View style={styles.switcherRow}>
              {featuredComics.map((item, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setActiveIndex(idx)}
                    style={[styles.switcherPill, isActive && styles.switcherPillActive]}
                  >
                    <Text
                      style={[
                        styles.switcherPillText,
                        isActive && styles.switcherPillTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      0{idx + 1}. {item.title.split(' - ')[0]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        {/* Cột phải: Bìa truyện xếp lớp 3D */}
        <View style={styles.coverStage}>
          {featuredComics.length > 1 && !isMobile && (
            <Pressable
              onPress={() => setActiveIndex((safeIndex + 1) % featuredComics.length)}
              style={[styles.backCoverFrame, comicShadow(3)]}
            >
              <Image
                source={{ uri: resolveImageUrl(nextComic.coverUrl) }}
                style={styles.coverImage}
                resizeMode="cover"
              />
            </Pressable>
          )}

          <Pressable
            onPress={() => onSelectComic(comic, false)}
            style={[styles.coverFrame, isMobile && styles.coverFrameMobile, comicShadow(6)]}
          >
            <Image
              source={{ uri: resolveImageUrl(comic.coverUrl) }}
              style={styles.coverImage}
              resizeMode="cover"
            />
            {comic.badge && (
              <View style={styles.cornerSticker}>
                <Text style={styles.cornerStickerText}>{comic.badge}</Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.yellow,
    borderWidth: 2.5,
    borderColor: COLORS.ink,
    borderRadius: 18,
    padding: 24,
    marginBottom: 24,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 28,
  },
  contentColumn: {
    flexDirection: 'column-reverse',
    gap: 20,
  },
  infoCol: {
    flex: 1,
    gap: 11,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  spotlightTag: {
    backgroundColor: COLORS.ink,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  spotlightText: {
    color: COLORS.yellow,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  volumeTag: {
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.ink,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
  },
  volumeText: {
    color: COLORS.ink,
    fontSize: 12,
    fontWeight: '800',
  },
  title: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '900',
    color: COLORS.ink,
  },
  titleMobile: {
    fontSize: 24,
    lineHeight: 30,
  },
  authorLine: {
    fontSize: 14,
    color: COLORS.mutedInk,
    fontWeight: '700',
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.ink,
    fontWeight: '500',
    maxWidth: 620,
  },
  priceActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 16,
    marginTop: 4,
  },
  price: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.redDark,
  },
  originalPrice: {
    fontSize: 14,
    color: COLORS.mutedInk,
    textDecorationLine: 'line-through',
    fontWeight: '700',
  },
  ctaGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  primaryBtn: {
    backgroundColor: COLORS.red,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  primaryBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '900' },
  previewBtn: {
    backgroundColor: COLORS.cyan,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  previewBtnText: { color: COLORS.ink, fontSize: 14, fontWeight: '900' },
  secondaryBtn: {
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  secondaryBtnText: { color: COLORS.ink, fontSize: 14, fontWeight: '800' },
  trustRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginTop: 2,
  },
  trustItem: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.ink,
  },
  switcherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  switcherPill: {
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
    maxWidth: 190,
  },
  switcherPillActive: { backgroundColor: COLORS.ink },
  switcherPillText: { fontSize: 12, fontWeight: '800', color: COLORS.ink },
  switcherPillTextActive: { color: COLORS.yellow },
  coverStage: {
    position: 'relative',
    paddingRight: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backCoverFrame: {
    position: 'absolute',
    right: 0,
    top: 18,
    width: 195,
    height: 275,
    borderRadius: 12,
    borderWidth: 2.5,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.white,
    overflow: 'hidden',
    transform: [{ rotate: '6deg' }],
    opacity: 0.9,
  },
  coverFrame: {
    width: 215,
    height: 310,
    borderRadius: 12,
    borderWidth: 3,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.white,
    overflow: 'hidden',
    position: 'relative',
  },
  coverFrameMobile: {
    width: 180,
    height: 260,
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  cornerSticker: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: COLORS.red,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  cornerStickerText: { color: COLORS.white, fontSize: 11, fontWeight: '900' },
});
