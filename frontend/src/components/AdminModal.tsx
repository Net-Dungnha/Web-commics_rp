import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { createComicApi, deleteComicApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { COLORS, comicShadow, formatVND } from '../theme/theme';
import { Comic } from '../types/comic';

interface AdminModalProps {
  visible: boolean;
  comics: Comic[];
  onClose: () => void;
  onChanged: () => void;
}

const CATEGORY_PRESETS = ['Manga', 'Siêu anh hùng', 'Trinh thám', 'Sci-Fi', 'Hài hước'];

/**
 * BẢNG QUẢN LÝ KHO TRUYỆN NHANH (DÀNH CHO ADMIN).
 *
 * Cho phép Admin thêm đầu truyện mới hoặc xóa truyện ngay trên giao diện web
 * mà không cần mở công cụ database.
 */
export const AdminModal: React.FC<AdminModalProps> = ({
  visible,
  comics,
  onClose,
  onChanged,
}) => {
  const { token } = useAuth();

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [publisher, setPublisher] = useState('NXB Kim Đồng');
  const [category, setCategory] = useState('Manga');
  const [volume, setVolume] = useState('Tập 1');
  const [price, setPrice] = useState('45000');
  const [stock, setStock] = useState('50');
  const [badge, setBadge] = useState('MỚI');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!token) return;
    if (!title.trim() || !author.trim()) {
      setFeedback('Vui lòng nhập tên truyện và tác giả.');
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await createComicApi(
        {
          title: title.trim(),
          author: author.trim(),
          publisher: publisher.trim(),
          category,
          volume: volume.trim(),
          price: Number(price) || 35000,
          originalPrice: Math.round((Number(price) || 35000) * 1.15),
          stock: Number(stock) || 30,
          badge: badge.trim() || undefined,
          featured: false,
          coverUrl: '/api/covers/default-comic.png',
          description:
            description.trim() || 'Ấn bản mới nhất tại KomaVerse Comics, giấy in sắc nét.',
        },
        token
      );
      setTitle('');
      setAuthor('');
      setDescription('');
      setFeedback('✅ Đã thêm truyện mới vào cửa hàng!');
      onChanged();
    } catch (err: any) {
      setFeedback(`❌ ${err?.message || 'Lỗi khi thêm truyện'}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!token) return;
    try {
      await deleteComicApi(id, token);
      onChanged();
    } catch (err: any) {
      setFeedback(`❌ ${err?.message || 'Không thể xóa'}`);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.dialog, comicShadow(6)]}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>🛠️ QUẢN LÝ KHO TRUYỆN (ADMIN)</Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            <Text style={styles.sectionTitle}>Thêm đầu truyện mới</Text>

            {feedback && (
              <View style={styles.feedbackBox}>
                <Text style={styles.feedbackText}>{feedback}</Text>
              </View>
            )}

            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Tên truyện (VD: Naruto - Tập 72) *"
              placeholderTextColor={COLORS.mutedInk}
              style={styles.input}
            />
            <View style={styles.row2}>
              <TextInput
                value={author}
                onChangeText={setAuthor}
                placeholder="Tác giả *"
                placeholderTextColor={COLORS.mutedInk}
                style={[styles.input, { flex: 1 }]}
              />
              <TextInput
                value={publisher}
                onChangeText={setPublisher}
                placeholder="Nhà xuất bản"
                placeholderTextColor={COLORS.mutedInk}
                style={[styles.input, { flex: 1 }]}
              />
            </View>

            <View style={styles.catRow}>
              {CATEGORY_PRESETS.map((cat) => (
                <Pressable
                  key={cat}
                  onPress={() => setCategory(cat)}
                  style={[styles.catChip, category === cat && styles.catChipActive]}
                >
                  <Text style={styles.catText}>{cat}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.row2}>
              <TextInput
                value={volume}
                onChangeText={setVolume}
                placeholder="Số tập"
                placeholderTextColor={COLORS.mutedInk}
                style={[styles.input, { flex: 1 }]}
              />
              <TextInput
                value={price}
                onChangeText={setPrice}
                placeholder="Giá bán (VNĐ)"
                keyboardType="numeric"
                placeholderTextColor={COLORS.mutedInk}
                style={[styles.input, { flex: 1 }]}
              />
              <TextInput
                value={stock}
                onChangeText={setStock}
                placeholder="Tồn kho"
                keyboardType="numeric"
                placeholderTextColor={COLORS.mutedInk}
                style={[styles.input, { width: 90 }]}
              />
            </View>

            <TextInput
              value={badge}
              onChangeText={setBadge}
              placeholder="Nhãn góc ảnh (VD: MỚI, HOT, LIMITED)"
              placeholderTextColor={COLORS.mutedInk}
              style={styles.input}
            />

            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Mô tả ngắn nội dung truyện..."
              placeholderTextColor={COLORS.mutedInk}
              multiline
              style={[styles.input, { minHeight: 68 }]}
            />

            <Pressable
              disabled={saving}
              onPress={handleCreate}
              style={[styles.saveBtn, comicShadow(3)]}
            >
              <Text style={styles.saveBtnText}>
                {saving ? 'Đang lưu...' : '+ Thêm truyện vào kho'}
              </Text>
            </Pressable>

            {/* Danh sách truyện hiện có */}
            <Text style={[styles.sectionTitle, { marginTop: 12 }]}>
              Danh sách hiện có ({comics.length})
            </Text>
            {comics.map((item) => (
              <View key={item.id} style={styles.listItem}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.itemMeta}>
                    {item.category} • {formatVND(item.price)} • Kho: {item.stock}
                  </Text>
                </View>
                <Pressable onPress={() => handleDelete(item.id)} style={styles.deleteBtn}>
                  <Text style={styles.deleteBtnText}>Xóa</Text>
                </Pressable>
              </View>
            ))}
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
    maxWidth: 640,
    maxHeight: '90%',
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
  headerTitle: { color: COLORS.yellow, fontSize: 14, fontWeight: '900' },
  closeBtn: {
    backgroundColor: COLORS.white,
    borderRadius: 6,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { color: COLORS.ink, fontWeight: '900' },
  body: { padding: 16, gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '900', color: COLORS.ink },
  feedbackBox: {
    backgroundColor: COLORS.yellow,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 8,
    padding: 10,
  },
  feedbackText: { fontSize: 13, fontWeight: '800', color: COLORS.ink },
  row2: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  input: {
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.ink,
  },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  catChip: {
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: COLORS.white,
  },
  catChipActive: { backgroundColor: COLORS.cyan },
  catText: { fontSize: 12, fontWeight: '800', color: COLORS.ink },
  saveBtn: {
    backgroundColor: COLORS.red,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '900' },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 8,
    padding: 10,
  },
  itemTitle: { fontSize: 13, fontWeight: '900', color: COLORS.ink },
  itemMeta: { fontSize: 12, fontWeight: '600', color: COLORS.mutedInk },
  deleteBtn: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: COLORS.red,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  deleteBtnText: { color: COLORS.redDark, fontSize: 12, fontWeight: '800' },
});
