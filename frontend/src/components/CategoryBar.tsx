import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS, comicShadow } from '../theme/theme';

export type SortOption = 'default' | 'price_asc' | 'price_desc' | 'rating_desc';

interface CategoryBarProps {
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  totalResults: number;
}

const SORT_ITEMS: { key: SortOption; label: string }[] = [
  { key: 'default', label: 'Nổi bật' },
  { key: 'price_asc', label: 'Giá thấp → cao' },
  { key: 'price_desc', label: 'Giá cao → thấp' },
  { key: 'rating_desc', label: 'Đánh giá ★' },
];

/**
 * THANH LỌC THỂ LOẠI VÀ SẮP XẾP TRUYỆN.
 */
export const CategoryBar: React.FC<CategoryBarProps> = ({
  categories,
  selectedCategory,
  onSelectCategory,
  sortBy,
  onSortChange,
  totalResults,
}) => {
  const allCategories = ['Tất cả', ...categories];

  return (
    <View style={styles.wrapper}>
      {/* Danh sách nút thể loại (cuộn ngang được trên điện thoại) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryScroll}
      >
        {allCategories.map((cat) => {
          const isActive = selectedCategory === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => onSelectCategory(cat)}
              style={[
                styles.catChip,
                isActive ? [styles.catChipActive, comicShadow(2)] : null,
              ]}
            >
              <Text style={[styles.catText, isActive && styles.catTextActive]}>
                {cat}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Hàng thống kê số lượng + nút sắp xếp */}
      <View style={styles.sortRow}>
        <Text style={styles.countText}>
          Đang hiển thị <Text style={{ fontWeight: '900', color: COLORS.ink }}>{totalResults}</Text> đầu truyện
        </Text>

        <View style={styles.sortGroup}>
          {SORT_ITEMS.map((item) => {
            const active = sortBy === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => onSortChange(item.key)}
                style={[styles.sortChip, active && styles.sortChipActive]}
              >
                <Text style={[styles.sortText, active && styles.sortTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 18,
    gap: 12,
  },
  categoryScroll: {
    gap: 10,
    paddingVertical: 4,
  },
  catChip: {
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  catChipActive: {
    backgroundColor: COLORS.cyan,
  },
  catText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
  },
  catTextActive: {
    color: COLORS.ink,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  countText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.mutedInk,
  },
  sortGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  sortChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.white,
  },
  sortChipActive: {
    backgroundColor: COLORS.ink,
  },
  sortText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink,
  },
  sortTextActive: {
    color: COLORS.yellow,
  },
});
