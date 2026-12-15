import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { COLORS, comicShadow } from '../theme/theme';

interface AuthModalProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * CỬA SỔ ĐĂNG NHẬP / ĐĂNG KÝ TÀI KHOẢN.
 *
 * Có tích hợp sẵn 2 nút "Đăng nhập nhanh Demo" (Khách hàng & Admin)
 * để bạn dùng thử ngay mọi tính năng mà không cần tự gõ lại mật khẩu.
 */
export const AuthModal: React.FC<AuthModalProps> = ({ visible, onClose }) => {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(fullName, email, password);
      }
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Thao tác thất bại, vui lòng kiểm tra lại');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPass: string) => {
    setErrorMsg(null);
    setLoading(true);
    try {
      await login(demoEmail, demoPass);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không kết nối được tới máy chủ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.dialog, comicShadow(6)]}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>
              {mode === 'login' ? 'ĐĂNG NHẬP KOMAVERSE' : 'TẠO TÀI KHOẢN MỚI'}
            </Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <View style={styles.body}>
            {/* Tab chuyển đổi */}
            <View style={styles.tabRow}>
              <Pressable
                onPress={() => {
                  setMode('login');
                  setErrorMsg(null);
                }}
                style={[styles.tabBtn, mode === 'login' && styles.tabBtnActive]}
              >
                <Text style={styles.tabText}>Đăng nhập</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setMode('register');
                  setErrorMsg(null);
                }}
                style={[styles.tabBtn, mode === 'register' && styles.tabBtnActive]}
              >
                <Text style={styles.tabText}>Đăng ký</Text>
              </Pressable>
            </View>

            {errorMsg && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            )}

            {mode === 'register' && (
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder="Họ và tên của bạn"
                placeholderTextColor={COLORS.mutedInk}
                style={styles.input}
              />
            )}

            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="Email (VD: reader@komaverse.vn)"
              placeholderTextColor={COLORS.mutedInk}
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.input}
            />

            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Mật khẩu (tối thiểu 6 ký tự)"
              placeholderTextColor={COLORS.mutedInk}
              secureTextEntry
              style={styles.input}
            />

            <Pressable
              disabled={loading}
              onPress={handleSubmit}
              style={[styles.submitBtn, comicShadow(3), loading && { opacity: 0.7 }]}
            >
              <Text style={styles.submitText}>
                {loading
                  ? 'Đang xử lý...'
                  : mode === 'login'
                  ? 'Đăng nhập ngay'
                  : 'Đăng ký tài khoản'}
              </Text>
            </Pressable>

            {/* Nút đăng nhập nhanh để test dễ dàng */}
            <View style={styles.demoBox}>
              <Text style={styles.demoTitle}>⚡ DÙNG THỬ NHANH (1 CHẠM)</Text>
              <View style={styles.demoRow}>
                <Pressable
                  disabled={loading}
                  onPress={() => quickLogin('reader@komaverse.vn', 'reader123')}
                  style={styles.demoBtn}
                >
                  <Text style={styles.demoBtnText}>Khách hàng mẫu</Text>
                </Pressable>
                <Pressable
                  disabled={loading}
                  onPress={() => quickLogin('admin@komaverse.vn', 'admin123')}
                  style={[styles.demoBtn, { backgroundColor: COLORS.cyan }]}
                >
                  <Text style={styles.demoBtnText}>Admin (Quản lý kho)</Text>
                </Pressable>
              </View>
            </View>
          </View>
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
    maxWidth: 430,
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
  closeText: { color: COLORS.ink, fontWeight: '900' },
  body: {
    padding: 18,
    gap: 12,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 8,
    paddingVertical: 9,
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  tabBtnActive: {
    backgroundColor: COLORS.yellow,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.ink,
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
  submitBtn: {
    backgroundColor: COLORS.red,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  submitText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '900',
  },
  demoBox: {
    marginTop: 6,
    backgroundColor: COLORS.softCream,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  demoTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.ink,
    letterSpacing: 0.5,
  },
  demoRow: {
    flexDirection: 'row',
    gap: 8,
  },
  demoBtn: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  demoBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.ink,
  },
});
