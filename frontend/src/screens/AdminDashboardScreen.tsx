import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  createComicApi,
  deleteComicApi,
  fetchAdminStatsApi,
  fetchComics,
  fetchCoverPresets,
  fetchDbOverviewApi,
  fetchDbTableRowsApi,
  fetchMyOrdersApi,
  resolveImageUrl,
  updateComicApi,
  updateOrderStatusApi,
  uploadCoverFileApi,
} from '../api/client';
import { useAuth } from '../context/AuthContext';
import { COLORS, comicShadow, formatVND } from '../theme/theme';
import {
  AdminStats,
  Comic,
  DbOverview,
  DbTableRowsResponse,
  Order,
} from '../types/comic';

interface AdminDashboardScreenProps {
  onBackToStore: () => void;
}

type AdminTab = 'overview' | 'comics' | 'orders' | 'database';

const CATEGORY_PRESETS = ['Manga', 'Siêu anh hùng', 'Trinh thám', 'Sci-Fi', 'Hài hước'];
const ORDER_STATUSES = ['CONFIRMED', 'SHIPPING', 'COMPLETED', 'CANCELLED'];

/**
 * TRANG QUẢN TRỊ VIÊN RIÊNG BIỆT (/admin).
 *
 * Giao diện tách biệt hoàn toàn với trang bán hàng, gồm 4 phân khu:
 * 1. Tổng quan doanh thu & tồn kho
 * 2. Quản lý Truyện tranh (Thêm / Sửa / Xóa / Upload ảnh bìa thật)
 * 3. Quản lý Đơn hàng (Xem & đổi trạng thái giao hàng)
 * 4. Xem trước Cơ sở dữ liệu MySQL (Sơ đồ bảng, cấu trúc cột và dữ liệu thật)
 */
export const AdminDashboardScreen: React.FC<AdminDashboardScreenProps> = ({
  onBackToStore,
}) => {
  const { user, token, login, logout } = useAuth();
  const { width } = useWindowDimensions();
  const isCompact = width < 920;

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  // Form đăng nhập Admin nếu chưa đăng nhập đúng quyền
  const [loginEmail, setLoginEmail] = useState('admin@komaverse.vn');
  const [loginPassword, setLoginPassword] = useState('admin123');
  const [loginErr, setLoginErr] = useState<string | null>(null);

  // Dữ liệu các tab
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [comics, setComics] = useState<Comic[]>([]);
  const [coverPresets, setCoverPresets] = useState<string[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [dbOverview, setDbOverview] = useState<DbOverview | null>(null);
  const [selectedTable, setSelectedTable] = useState<string>('comics');
  const [tableData, setTableData] = useState<DbTableRowsResponse | null>(null);

  // State form Thêm / Sửa truyện
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [publisher, setPublisher] = useState('NXB Kim Đồng');
  const [category, setCategory] = useState('Manga');
  const [volume, setVolume] = useState('Tập 1');
  const [price, setPrice] = useState('45000');
  const [originalPrice, setOriginalPrice] = useState('52000');
  const [stock, setStock] = useState('50');
  const [badge, setBadge] = useState('MỚI');
  const [featured, setFeatured] = useState(false);
  const [coverUrl, setCoverUrl] = useState('/api/covers/one-piece.png');
  const [description, setDescription] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);

  const isAdmin = user?.role === 'ADMIN' && !!token;

  const loadTabData = useCallback(async () => {
    if (!isAdmin || !token) return;
    setLoading(true);
    try {
      if (activeTab === 'overview') {
        const s = await fetchAdminStatsApi(token);
        setStats(s);
      } else if (activeTab === 'comics') {
        const [list, presets] = await Promise.all([fetchComics(), fetchCoverPresets()]);
        setComics(list);
        setCoverPresets(presets);
      } else if (activeTab === 'orders') {
        const list = await fetchMyOrdersApi(token);
        setOrders(list);
      } else if (activeTab === 'database') {
        const [ov, rows] = await Promise.all([
          fetchDbOverviewApi(token),
          fetchDbTableRowsApi(selectedTable, token),
        ]);
        setDbOverview(ov);
        setTableData(rows);
      }
    } catch (err: any) {
      setBannerMsg(`❌ ${err?.message || 'Lỗi tải dữ liệu Admin'}`);
    } finally {
      setLoading(false);
    }
  }, [isAdmin, token, activeTab, selectedTable]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  const resetComicForm = () => {
    setEditingId(null);
    setTitle('');
    setAuthor('');
    setPublisher('NXB Kim Đồng');
    setCategory('Manga');
    setVolume('Tập 1');
    setPrice('45000');
    setOriginalPrice('52000');
    setStock('50');
    setBadge('MỚI');
    setFeatured(false);
    setCoverUrl('/api/covers/one-piece.png');
    setDescription('');
  };

  const startEditComic = (c: Comic) => {
    setEditingId(c.id);
    setTitle(c.title);
    setAuthor(c.author);
    setPublisher(c.publisher || 'NXB Kim Đồng');
    setCategory(c.category);
    setVolume(c.volume || '');
    setPrice(String(c.price));
    setOriginalPrice(c.originalPrice ? String(c.originalPrice) : '');
    setStock(String(c.stock));
    setBadge(c.badge || '');
    setFeatured(!!c.featured);
    setCoverUrl(c.coverUrl || '/api/covers/default-comic.png');
    setDescription(c.description || '');
    setBannerMsg(`✏️ Đang chỉnh sửa: ${c.title}`);
  };

  const handleSaveComic = async () => {
    if (!token) return;
    if (!title.trim() || !author.trim()) {
      setBannerMsg('⚠️ Vui lòng nhập Tên truyện và Tác giả.');
      return;
    }

    const payload = {
      title: title.trim(),
      author: author.trim(),
      publisher: publisher.trim() || 'NXB KomaVerse',
      category,
      volume: volume.trim() || 'Tập 1',
      price: Number(price) || 35000,
      originalPrice: originalPrice.trim() ? Number(originalPrice) : null,
      stock: Number(stock) || 0,
      badge: badge.trim() || null,
      featured,
      coverUrl: coverUrl.trim() || '/api/covers/default-comic.png',
      description:
        description.trim() || 'Ấn bản chính hãng KomaVerse Comics, giấy in chống lóa.',
    };

    try {
      if (editingId) {
        await updateComicApi(editingId, payload, token);
        setBannerMsg('✅ Đã cập nhật thông tin truyện thành công!');
      } else {
        await createComicApi(payload, token);
        setBannerMsg('✅ Đã thêm đầu truyện mới vào cơ sở dữ liệu!');
      }
      resetComicForm();
      loadTabData();
    } catch (err: any) {
      setBannerMsg(`❌ ${err?.message || 'Không lưu được truyện'}`);
    }
  };

  const handleDeleteComic = async (id: number) => {
    if (!token) return;
    try {
      await deleteComicApi(id, token);
      setBannerMsg('🗑️ Đã xóa truyện khỏi kho.');
      if (editingId === id) resetComicForm();
      loadTabData();
    } catch (err: any) {
      setBannerMsg(`❌ ${err?.message || 'Không xóa được truyện'}`);
    }
  };

  /** Chọn ảnh từ máy tính trên trình duyệt Web và upload lên Backend */
  const handlePickWebFile = () => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || !token) return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/webp,image/gif';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      setUploadingCover(true);
      try {
        const uploadedPath = await uploadCoverFileApi(file, token);
        setCoverUrl(uploadedPath);
        setBannerMsg('✅ Đã upload ảnh bìa mới lên máy chủ!');
      } catch (err: any) {
        setBannerMsg(`❌ ${err?.message || 'Upload ảnh thất bại'}`);
      } finally {
        setUploadingCover(false);
      }
    };
    input.click();
  };

  const handleUpdateOrderStatus = async (orderId: number, status: string) => {
    if (!token) return;
    try {
      await updateOrderStatusApi(orderId, status, token);
      setBannerMsg(`✅ Đã cập nhật đơn #${orderId} → ${status}`);
      loadTabData();
    } catch (err: any) {
      setBannerMsg(`❌ ${err?.message || 'Lỗi cập nhật đơn'}`);
    }
  };

  // Nếu chưa đăng nhập Admin -> Hiện cổng đăng nhập Admin riêng
  if (!isAdmin) {
    return (
      <View style={styles.gateRoot}>
        <View style={[styles.gateCard, comicShadow(6)]}>
          <Text style={styles.gateTag}>KOMAVERSE ADMIN PORTAL</Text>
          <Text style={styles.gateTitle}>Đăng nhập Trang Quản Trị</Text>
          <Text style={styles.gateSub}>
            Quản lý kho truyện, upload ảnh bìa, xử lý đơn hàng và xem trước dữ liệu MySQL trực tiếp.
          </Text>

          {user && user.role !== 'ADMIN' && (
            <View style={styles.warnBox}>
              <Text style={styles.warnText}>
                Bạn đang đăng nhập bằng tài khoản Khách hàng ({user.email}). Vui lòng đăng nhập bằng tài khoản Admin.
              </Text>
            </View>
          )}

          {loginErr && (
            <View style={styles.warnBox}>
              <Text style={styles.warnText}>{loginErr}</Text>
            </View>
          )}

          <TextInput
            value={loginEmail}
            onChangeText={setLoginEmail}
            placeholder="Email Admin"
            style={styles.input}
            autoCapitalize="none"
          />
          <TextInput
            value={loginPassword}
            onChangeText={setLoginPassword}
            placeholder="Mật khẩu"
            secureTextEntry
            style={styles.input}
          />

          <Pressable
            onPress={async () => {
              setLoginErr(null);
              try {
                await login(loginEmail, loginPassword);
              } catch (err: any) {
                setLoginErr(err?.message || 'Đăng nhập thất bại');
              }
            }}
            style={[styles.primaryBtn, comicShadow(3)]}
          >
            <Text style={styles.primaryBtnText}>🔐 Vào Trang Quản Trị</Text>
          </Pressable>

          <Pressable onPress={onBackToStore} style={styles.backLinkBtn}>
            <Text style={styles.backLinkText}>← Quay lại Trang Cửa Hàng</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, isCompact && styles.rootCompact]}>
      {/* Thanh Sidebar trái (hoặc thanh menu trên ở mobile) */}
      <View style={[styles.sidebar, isCompact && styles.sidebarCompact]}>
        <View style={styles.sidebarBrand}>
          <View style={styles.logoBox}>
            <Text style={styles.logoText}>KV</Text>
          </View>
          <View>
            <Text style={styles.sidebarTitle}>ADMIN PANEL</Text>
            <Text style={styles.sidebarSub}>{user.email}</Text>
          </View>
        </View>

        <View style={[styles.navMenu, isCompact && styles.navMenuCompact]}>
          {(
            [
              ['overview', '📊 Tổng quan'],
              ['comics', '📚 Kho truyện & Bìa'],
              ['orders', '📦 Đơn hàng'],
              ['database', '🗄️ Cơ sở dữ liệu'],
            ] as [AdminTab, string][]
          ).map(([key, label]) => {
            const active = activeTab === key;
            return (
              <Pressable
                key={key}
                onPress={() => setActiveTab(key)}
                style={[styles.navItem, active && styles.navItemActive]}
              >
                <Text style={[styles.navItemText, active && styles.navItemTextActive]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.sidebarFooter}>
          <Pressable onPress={onBackToStore} style={[styles.storeBtn, comicShadow(2)]}>
            <Text style={styles.storeBtnText}>🏪 Về Trang Bán Hàng</Text>
          </Pressable>
          <Pressable onPress={logout} style={styles.logoutBtn}>
            <Text style={styles.logoutBtnText}>Đăng xuất</Text>
          </Pressable>
        </View>
      </View>

      {/* Vùng nội dung chính bên phải */}
      <ScrollView style={styles.mainScroll} contentContainerStyle={styles.mainContent}>
        {bannerMsg && (
          <View style={styles.bannerBox}>
            <Text style={styles.bannerText}>{bannerMsg}</Text>
            <Pressable onPress={() => setBannerMsg(null)}>
              <Text style={{ fontWeight: '900' }}>✕</Text>
            </Pressable>
          </View>
        )}

        {loading && (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={COLORS.red} />
            <Text style={{ fontWeight: '700', color: COLORS.ink }}>Đang đồng bộ dữ liệu...</Text>
          </View>
        )}

        {/* ==================== TAB 1: TỔNG QUAN ==================== */}
        {activeTab === 'overview' && stats && (
          <View style={styles.sectionStack}>
            <Text style={styles.pageTitle}>📊 Tổng quan hoạt động cửa hàng</Text>

            <View style={styles.kpiGrid}>
              <View style={[styles.kpiCard, { backgroundColor: COLORS.yellow }, comicShadow(4)]}>
                <Text style={styles.kpiLabel}>TỔNG DOANH THU</Text>
                <Text style={styles.kpiVal}>{formatVND(stats.totalRevenue)}</Text>
              </View>
              <View style={[styles.kpiCard, { backgroundColor: COLORS.cyan }, comicShadow(4)]}>
                <Text style={styles.kpiLabel}>ĐƠN HÀNG</Text>
                <Text style={styles.kpiVal}>
                  {stats.totalOrders} ({stats.activeOrders} đang xử lý)
                </Text>
              </View>
              <View style={[styles.kpiCard, { backgroundColor: COLORS.white }, comicShadow(4)]}>
                <Text style={styles.kpiLabel}>ĐẦU TRUYỆN ĐANG BÁN</Text>
                <Text style={styles.kpiVal}>{stats.totalComics} bộ</Text>
              </View>
              <View style={[styles.kpiCard, { backgroundColor: COLORS.softCream }, comicShadow(4)]}>
                <Text style={styles.kpiLabel}>TỔNG TỒN KHO / KHÁCH</Text>
                <Text style={styles.kpiVal}>
                  {stats.totalStock} cuốn • {stats.totalUsers} user
                </Text>
              </View>
            </View>

            {/* Biểu đồ thanh theo thể loại */}
            <View style={[styles.panelCard, comicShadow(4)]}>
              <Text style={styles.panelHeading}>Phân bố kho truyện theo thể loại</Text>
              {stats.categoryStats.map((cat) => {
                const pct = Math.min(
                  100,
                  Math.round((cat.stock / Math.max(1, stats.totalStock)) * 100)
                );
                return (
                  <View key={cat.category} style={styles.barRow}>
                    <Text style={styles.barLabel}>
                      {cat.category} ({cat.count} đầu truyện • {cat.stock} cuốn)
                    </Text>
                    <View style={styles.barTrack}>
                      <View style={[styles.barFill, { width: `${pct}%` }]} />
                    </View>
                  </View>
                );
              })}
            </View>

            {/* Đơn hàng mới nhất */}
            <View style={[styles.panelCard, comicShadow(4)]}>
              <Text style={styles.panelHeading}>Đơn hàng gần đây</Text>
              {stats.recentOrders.length === 0 ? (
                <Text style={{ color: COLORS.mutedInk }}>Chưa có đơn hàng nào được đặt.</Text>
              ) : (
                stats.recentOrders.map((o) => (
                  <View key={o.id} style={styles.recentOrderRow}>
                    <View>
                      <Text style={{ fontWeight: '900', color: COLORS.ink }}>{o.orderCode}</Text>
                      <Text style={{ fontSize: 12, color: COLORS.mutedInk }}>
                        {o.customerName} • {o.phone}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ fontWeight: '900', color: COLORS.red }}>
                        {formatVND(o.totalAmount)}
                      </Text>
                      <Text style={{ fontSize: 11, fontWeight: '800', color: COLORS.emerald }}>
                        {o.status}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          </View>
        )}

        {/* ==================== TAB 2: QUẢN LÝ TRUYỆN & ẢNH BÌA ==================== */}
        {activeTab === 'comics' && (
          <View style={styles.sectionStack}>
            <Text style={styles.pageTitle}>📚 Quản lý Kho Truyện &amp; Ảnh Bìa</Text>

            {/* Form Thêm / Sửa truyện kèm Xem trước & Upload ảnh bìa */}
            <View style={[styles.panelCard, comicShadow(4)]}>
              <View style={styles.panelHeaderRow}>
                <Text style={styles.panelHeading}>
                  {editingId ? `✏️ Sửa truyện #${editingId}` : '➕ Thêm đầu truyện mới'}
                </Text>
                {editingId && (
                  <Pressable onPress={resetComicForm} style={styles.smallBtn}>
                    <Text style={styles.smallBtnText}>Hủy sửa</Text>
                  </Pressable>
                )}
              </View>

              <View style={[styles.editorSplit, isCompact && { flexDirection: 'column' }]}>
                {/* Cột xem trước & chọn ảnh bìa */}
                <View style={styles.coverEditorCol}>
                  <Text style={styles.fieldLabel}>Ảnh bìa xem trước</Text>
                  <View style={[styles.coverPreviewFrame, comicShadow(3)]}>
                    <Image
                      source={{ uri: resolveImageUrl(coverUrl) }}
                      style={styles.coverPreviewImg}
                      resizeMode="cover"
                    />
                  </View>

                  {Platform.OS === 'web' && (
                    <Pressable
                      disabled={uploadingCover}
                      onPress={handlePickWebFile}
                      style={[styles.uploadBtn, comicShadow(2)]}
                    >
                      <Text style={styles.uploadBtnText}>
                        {uploadingCover ? 'Đang tải ảnh lên...' : '📤 Upload ảnh từ máy tính'}
                      </Text>
                    </Pressable>
                  )}

                  <TextInput
                    value={coverUrl}
                    onChangeText={setCoverUrl}
                    placeholder="Hoặc dán link ảnh URL..."
                    style={styles.input}
                  />
                </View>

                {/* Cột nhập thông tin */}
                <View style={styles.formEditorCol}>
                  <TextInput
                    value={title}
                    onChangeText={setTitle}
                    placeholder="Tên truyện (VD: Naruto - Tập 72) *"
                    style={styles.input}
                  />
                  <View style={styles.rowGap}>
                    <TextInput
                      value={author}
                      onChangeText={setAuthor}
                      placeholder="Tác giả *"
                      style={[styles.input, { flex: 1 }]}
                    />
                    <TextInput
                      value={publisher}
                      onChangeText={setPublisher}
                      placeholder="Nhà xuất bản"
                      style={[styles.input, { flex: 1 }]}
                    />
                  </View>

                  <View style={styles.rowGap}>
                    {CATEGORY_PRESETS.map((cat) => (
                      <Pressable
                        key={cat}
                        onPress={() => setCategory(cat)}
                        style={[styles.chip, category === cat && styles.chipActive]}
                      >
                        <Text style={styles.chipText}>{cat}</Text>
                      </Pressable>
                    ))}
                  </View>

                  <View style={styles.rowGap}>
                    <TextInput
                      value={volume}
                      onChangeText={setVolume}
                      placeholder="Số tập"
                      style={[styles.input, { flex: 1 }]}
                    />
                    <TextInput
                      value={price}
                      onChangeText={setPrice}
                      placeholder="Giá bán (VNĐ)"
                      keyboardType="numeric"
                      style={[styles.input, { flex: 1 }]}
                    />
                    <TextInput
                      value={originalPrice}
                      onChangeText={setOriginalPrice}
                      placeholder="Giá gốc"
                      keyboardType="numeric"
                      style={[styles.input, { flex: 1 }]}
                    />
                    <TextInput
                      value={stock}
                      onChangeText={setStock}
                      placeholder="Kho"
                      keyboardType="numeric"
                      style={[styles.input, { width: 80 }]}
                    />
                  </View>

                  <View style={styles.rowGap}>
                    <TextInput
                      value={badge}
                      onChangeText={setBadge}
                      placeholder="Nhãn (HOT, MỚI, LIMITED...)"
                      style={[styles.input, { flex: 1 }]}
                    />
                    <Pressable
                      onPress={() => setFeatured((f) => !f)}
                      style={[styles.chip, featured && { backgroundColor: COLORS.yellow }]}
                    >
                      <Text style={styles.chipText}>
                        {featured ? '★ Đang hiện trên Banner' : '☆ Hiện lên Banner'}
                      </Text>
                    </Pressable>
                  </View>

                  <TextInput
                    value={description}
                    onChangeText={setDescription}
                    placeholder="Mô tả tóm tắt nội dung truyện..."
                    multiline
                    style={[styles.input, { minHeight: 72 }]}
                  />

                  {/* Thư viện ảnh bìa có sẵn */}
                  <Text style={styles.fieldLabel}>Hoặc chọn nhanh từ thư viện bìa có sẵn:</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
                  >
                    {coverPresets.map((preset) => {
                      const active = coverUrl === preset;
                      return (
                        <Pressable
                          key={preset}
                          onPress={() => setCoverUrl(preset)}
                          style={[
                            styles.presetThumbBox,
                            active && { borderColor: COLORS.red, borderWidth: 3 },
                          ]}
                        >
                          <Image
                            source={{ uri: resolveImageUrl(preset) }}
                            style={{ width: '100%', height: '100%' }}
                          />
                        </Pressable>
                      );
                    })}
                  </ScrollView>

                  <Pressable onPress={handleSaveComic} style={[styles.primaryBtn, comicShadow(3)]}>
                    <Text style={styles.primaryBtnText}>
                      {editingId ? '💾 Lưu thay đổi' : '➕ Thêm truyện vào kho'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>

            {/* Danh sách toàn bộ truyện trong kho */}
            <View style={[styles.panelCard, comicShadow(4)]}>
              <Text style={styles.panelHeading}>Danh sách truyện ({comics.length})</Text>
              {comics.map((c) => (
                <View key={c.id} style={styles.comicRow}>
                  <Image
                    source={{ uri: resolveImageUrl(c.coverUrl) }}
                    style={styles.rowThumb}
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.rowTitle}>
                      {c.title} {c.featured ? '★' : ''}
                    </Text>
                    <Text style={styles.rowSub}>
                      {c.author} • {c.category} • {c.volume || 'Tập 1'}
                    </Text>
                    <Text style={styles.rowSub}>
                      Giá: <Text style={{ color: COLORS.red, fontWeight: '900' }}>{formatVND(c.price)}</Text>{' '}
                      • Kho: <Text style={{ fontWeight: '900' }}>{c.stock}</Text>
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <Pressable onPress={() => startEditComic(c)} style={styles.editBtn}>
                      <Text style={styles.smallBtnText}>✏️ Sửa</Text>
                    </Pressable>
                    <Pressable onPress={() => handleDeleteComic(c.id)} style={styles.delBtn}>
                      <Text style={[styles.smallBtnText, { color: COLORS.redDark }]}>Xóa</Text>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ==================== TAB 3: QUẢN LÝ ĐƠN HÀNG ==================== */}
        {activeTab === 'orders' && (
          <View style={styles.sectionStack}>
            <Text style={styles.pageTitle}>📦 Quản lý Đơn hàng ({orders.length})</Text>
            {orders.length === 0 ? (
              <View style={[styles.panelCard, comicShadow(4)]}>
                <Text style={{ color: COLORS.mutedInk }}>Chưa có đơn hàng nào trong hệ thống.</Text>
              </View>
            ) : (
              orders.map((order) => (
                <View key={order.id} style={[styles.panelCard, comicShadow(3)]}>
                  <View style={styles.panelHeaderRow}>
                    <Text style={styles.panelHeading}>{order.orderCode}</Text>
                    <Text style={{ fontSize: 18, fontWeight: '900', color: COLORS.red }}>
                      {formatVND(order.totalAmount)}
                    </Text>
                  </View>
                  <Text style={styles.rowSub}>
                    Khách: <Text style={{ fontWeight: '900', color: COLORS.ink }}>{order.customerName}</Text> •{' '}
                    SĐT: {order.phone} • Thanh toán: {order.paymentMethod}
                  </Text>
                  <Text style={styles.rowSub}>Địa chỉ: {order.shippingAddress}</Text>
                  {order.items.map((it) => (
                    <Text key={it.id} style={{ fontSize: 13, fontWeight: '700', color: COLORS.ink }}>
                      • {it.comicTitle} × {it.quantity} ({formatVND(it.unitPrice * it.quantity)})
                    </Text>
                  ))}

                  <View style={styles.statusRow}>
                    <Text style={{ fontSize: 12, fontWeight: '900', color: COLORS.mutedInk }}>
                      TRẠNG THÁI:
                    </Text>
                    {ORDER_STATUSES.map((st) => {
                      const active = order.status === st;
                      return (
                        <Pressable
                          key={st}
                          onPress={() => handleUpdateOrderStatus(order.id, st)}
                          style={[styles.chip, active && { backgroundColor: COLORS.emerald }]}
                        >
                          <Text style={[styles.chipText, active && { color: COLORS.white }]}>
                            {st}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {/* ==================== TAB 4: XEM CƠ SỞ DỮ LIỆU (MYSQL PREVIEW) ==================== */}
        {activeTab === 'database' && (
          <View style={styles.sectionStack}>
            <View style={styles.panelHeaderRow}>
              <Text style={styles.pageTitle}>🗄️ Xem trước Cơ sở dữ liệu (Database Viewer)</Text>
              <Pressable onPress={loadTabData} style={styles.smallBtn}>
                <Text style={styles.smallBtnText}>🔄 Làm mới</Text>
              </Pressable>
            </View>

            {dbOverview && (
              <>
                <View style={[styles.panelCard, comicShadow(4)]}>
                  <Text style={styles.panelHeading}>
                    Engine: {dbOverview.engine} • Database: {dbOverview.database}
                  </Text>
                  <Text style={styles.fieldLabel}>Quan hệ giữa các bảng (ER Relations):</Text>
                  <View style={styles.relGrid}>
                    {dbOverview.relations.map((r, i) => (
                      <View key={i} style={styles.relPill}>
                        <Text style={styles.relCode}>
                          {r.from} ➔ {r.to}
                        </Text>
                        <Text style={styles.relDesc}>{r.type}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Chọn bảng để xem cấu trúc & dữ liệu */}
                <View style={styles.rowGap}>
                  {dbOverview.tables.map((t) => {
                    const active = selectedTable === t.name;
                    return (
                      <Pressable
                        key={t.name}
                        onPress={() => setSelectedTable(t.name)}
                        style={[
                          styles.tableTab,
                          active && styles.tableTabActive,
                          comicShadow(active ? 3 : 1),
                        ]}
                      >
                        <Text style={styles.tableTabName}>📋 {t.name}</Text>
                        <Text style={styles.tableTabCount}>{t.rowCount} dòng</Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Cấu trúc cột của bảng đang chọn */}
                {dbOverview.tables
                  .filter((t) => t.name === selectedTable)
                  .map((t) => (
                    <View key={t.name} style={[styles.panelCard, comicShadow(3)]}>
                      <Text style={styles.panelHeading}>Cấu trúc cột bảng `{t.name}`</Text>
                      <View style={styles.schemaWrap}>
                        {t.columns.map((col) => (
                          <View key={col.name} style={styles.colBadge}>
                            <Text style={styles.colName}>
                              {col.primaryKey ? '🔑 ' : ''}
                              {col.name}
                            </Text>
                            <Text style={styles.colType}>{col.type}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  ))}

                {/* Dữ liệu thực tế trong bảng */}
                {tableData && (
                  <View style={[styles.panelCard, comicShadow(4)]}>
                    <Text style={styles.panelHeading}>
                      Dữ liệu bảng `{tableData.tableName}` ({tableData.rows.length} dòng gần nhất)
                    </Text>
                    {tableData.rows.length === 0 ? (
                      <Text style={{ color: COLORS.mutedInk }}>Bảng hiện chưa có dữ liệu.</Text>
                    ) : (
                      <ScrollView horizontal showsHorizontalScrollIndicator>
                        <View>
                          {/* Hàng tiêu đề cột */}
                          <View style={styles.dbHeaderRow}>
                            {tableData.columns.map((col) => (
                              <View key={col} style={styles.dbCellHeader}>
                                <Text style={styles.dbCellHeaderText} numberOfLines={1}>
                                  {col}
                                </Text>
                              </View>
                            ))}
                          </View>
                          {/* Từng dòng dữ liệu */}
                          {tableData.rows.map((row, rIdx) => (
                            <View
                              key={rIdx}
                              style={[
                                styles.dbDataRow,
                                rIdx % 2 === 1 && { backgroundColor: COLORS.softCream },
                              ]}
                            >
                              {tableData.columns.map((col) => {
                                const val = row[col];
                                const strVal =
                                  val === null || val === undefined ? 'NULL' : String(val);
                                return (
                                  <View key={col} style={styles.dbCell}>
                                    <Text style={styles.dbCellText} numberOfLines={2}>
                                      {strVal}
                                    </Text>
                                  </View>
                                );
                              })}
                            </View>
                          ))}
                        </View>
                      </ScrollView>
                    )}
                  </View>
                )}
              </>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  gateRoot: {
    flex: 1,
    backgroundColor: COLORS.paper,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  gateCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: COLORS.white,
    borderWidth: 3,
    borderColor: COLORS.ink,
    borderRadius: 16,
    padding: 24,
    gap: 12,
  },
  gateTag: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.ink,
    color: COLORS.yellow,
    fontSize: 11,
    fontWeight: '900',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  gateTitle: { fontSize: 22, fontWeight: '900', color: COLORS.ink },
  gateSub: { fontSize: 13, color: COLORS.mutedInk, lineHeight: 19 },
  warnBox: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: COLORS.red,
    borderRadius: 8,
    padding: 10,
  },
  warnText: { fontSize: 12, fontWeight: '700', color: COLORS.redDark },
  backLinkBtn: { alignItems: 'center', paddingVertical: 8 },
  backLinkText: { fontSize: 13, fontWeight: '800', color: COLORS.ink },
  root: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: COLORS.paper,
  },
  rootCompact: {
    flexDirection: 'column',
  },
  sidebar: {
    width: 250,
    backgroundColor: COLORS.ink,
    padding: 18,
    justifyContent: 'space-between',
    gap: 18,
  },
  sidebarCompact: {
    width: '100%',
    padding: 14,
    gap: 12,
  },
  sidebarBrand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoBox: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: COLORS.red,
    borderWidth: 2,
    borderColor: COLORS.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { color: COLORS.yellow, fontSize: 16, fontWeight: '900' },
  sidebarTitle: { color: COLORS.yellow, fontSize: 15, fontWeight: '900', letterSpacing: 0.8 },
  sidebarSub: { color: '#CBD5E1', fontSize: 11, fontWeight: '600' },
  navMenu: { gap: 8, flex: 1 },
  navMenuCompact: { flexDirection: 'row', flexWrap: 'wrap', flex: 0 },
  navItem: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  navItemActive: { backgroundColor: COLORS.yellow },
  navItemText: { color: COLORS.white, fontSize: 13, fontWeight: '800' },
  navItemTextActive: { color: COLORS.ink },
  sidebarFooter: { gap: 8 },
  storeBtn: {
    backgroundColor: COLORS.cyan,
    borderWidth: 2,
    borderColor: COLORS.white,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  storeBtnText: { color: COLORS.ink, fontSize: 13, fontWeight: '900' },
  logoutBtn: { alignItems: 'center', paddingVertical: 6 },
  logoutBtnText: { color: '#94A3B8', fontSize: 12, fontWeight: '700' },
  mainScroll: { flex: 1 },
  mainContent: { padding: 22, gap: 16, maxWidth: 1180, width: '100%', alignSelf: 'center' },
  bannerBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.yellow,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bannerText: { fontSize: 13, fontWeight: '800', color: COLORS.ink, flex: 1 },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionStack: { gap: 16 },
  pageTitle: { fontSize: 22, fontWeight: '900', color: COLORS.ink },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  kpiCard: {
    flex: 1,
    minWidth: 200,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 12,
    padding: 16,
    gap: 6,
  },
  kpiLabel: { fontSize: 11, fontWeight: '900', color: COLORS.ink, opacity: 0.75 },
  kpiVal: { fontSize: 20, fontWeight: '900', color: COLORS.ink },
  panelCard: {
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },
  panelHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  panelHeading: { fontSize: 16, fontWeight: '900', color: COLORS.ink },
  barRow: { gap: 4 },
  barLabel: { fontSize: 13, fontWeight: '700', color: COLORS.ink },
  barTrack: {
    height: 10,
    backgroundColor: COLORS.softCream,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    overflow: 'hidden',
  },
  barFill: { height: '100%', backgroundColor: COLORS.red },
  recentOrderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.softCream,
  },
  editorSplit: { flexDirection: 'row', gap: 18 },
  coverEditorCol: { width: 210, gap: 10, alignItems: 'stretch' },
  coverPreviewFrame: {
    width: 190,
    height: 270,
    alignSelf: 'center',
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: COLORS.softCream,
  },
  coverPreviewImg: { width: '100%', height: '100%' },
  uploadBtn: {
    backgroundColor: COLORS.cyan,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 8,
    paddingVertical: 9,
    alignItems: 'center',
  },
  uploadBtnText: { fontSize: 12, fontWeight: '900', color: COLORS.ink },
  formEditorCol: { flex: 1, gap: 10 },
  fieldLabel: { fontSize: 12, fontWeight: '900', color: COLORS.mutedInk },
  rowGap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  input: {
    backgroundColor: COLORS.paper,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.ink,
  },
  chip: {
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
    backgroundColor: COLORS.white,
  },
  chipActive: { backgroundColor: COLORS.cyan },
  chipText: { fontSize: 12, fontWeight: '800', color: COLORS.ink },
  presetThumbBox: {
    width: 52,
    height: 74,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    overflow: 'hidden',
  },
  primaryBtn: {
    backgroundColor: COLORS.red,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '900' },
  comicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.softCream,
  },
  rowThumb: {
    width: 48,
    height: 68,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
  },
  rowTitle: { fontSize: 14, fontWeight: '900', color: COLORS.ink },
  rowSub: { fontSize: 12, color: COLORS.mutedInk, fontWeight: '600' },
  smallBtn: {
    backgroundColor: COLORS.softCream,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  editBtn: {
    backgroundColor: COLORS.yellow,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  delBtn: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: COLORS.red,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  smallBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.ink },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  relGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  relPill: {
    backgroundColor: COLORS.softCream,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 8,
    padding: 10,
    gap: 2,
  },
  relCode: { fontSize: 12, fontWeight: '900', color: COLORS.ink },
  relDesc: { fontSize: 11, color: COLORS.mutedInk },
  tableTab: {
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 2,
  },
  tableTabActive: { backgroundColor: COLORS.yellow },
  tableTabName: { fontSize: 13, fontWeight: '900', color: COLORS.ink },
  tableTabCount: { fontSize: 11, fontWeight: '700', color: COLORS.mutedInk },
  schemaWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  colBadge: {
    backgroundColor: COLORS.paper,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  colName: { fontSize: 12, fontWeight: '900', color: COLORS.ink },
  colType: { fontSize: 10, fontWeight: '700', color: COLORS.mutedInk },
  dbHeaderRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.ink,
  },
  dbCellHeader: {
    width: 150,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRightWidth: 1,
    borderRightColor: '#334155',
  },
  dbCellHeaderText: { color: COLORS.yellow, fontSize: 12, fontWeight: '900' },
  dbDataRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: COLORS.white,
  },
  dbCell: {
    width: 150,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
  },
  dbCellText: { fontSize: 12, color: COLORS.ink, fontWeight: '600' },
});
