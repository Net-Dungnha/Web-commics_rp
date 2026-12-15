import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { Platform, SafeAreaView, StyleSheet } from 'react-native';
import { AuthProvider } from './src/context/AuthContext';
import { CartProvider } from './src/context/CartContext';
import { AdminDashboardScreen } from './src/screens/AdminDashboardScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { COLORS } from './src/theme/theme';

type RoutePage = 'store' | 'admin';

function readInitialRoute(): RoutePage {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const path = window.location.pathname;
    const hash = window.location.hash;
    if (path.startsWith('/admin') || hash.startsWith('#/admin') || hash === '#admin') {
      return 'admin';
    }
  }
  return 'store';
}

/**
 * COMPONENT GỐC CỦA ỨNG DỤNG REACT NATIVE (WEB + MOBILE).
 * Hỗ trợ chuyển trang mượt mà giữa Cửa hàng (/) và Trang Quản Trị Riêng (/admin).
 */
export default function App() {
  const [route, setRoute] = useState<RoutePage>(readInitialRoute);

  const navigate = (next: RoutePage) => {
    setRoute(next);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.location.hash = next === 'admin' ? '#/admin' : '#/';
    }
  };

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onHashChange = () => setRoute(readInitialRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return (
    <AuthProvider>
      <CartProvider>
        <SafeAreaView style={styles.container}>
          <StatusBar style="light" />
          {route === 'admin' ? (
            <AdminDashboardScreen onBackToStore={() => navigate('store')} />
          ) : (
            <HomeScreen onNavigateAdmin={() => navigate('admin')} />
          )}
        </SafeAreaView>
      </CartProvider>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.paper,
  },
});
