import React, { createContext, useContext, useMemo, useState } from 'react';
import { CartItem, Comic } from '../types/comic';

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotal: number;
  shippingFee: number;
  grandTotal: number;
  addToCart: (comic: Comic, quantity?: number) => void;
  updateQuantity: (comicId: number, quantity: number) => void;
  removeFromCart: (comicId: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

// Ngưỡng miễn phí giao hàng: 200.000đ
export const FREE_SHIPPING_THRESHOLD = 200_000;
export const STANDARD_SHIPPING_FEE = 25_000;

/**
 * QUẢN LÝ GIỎ HÀNG TOÀN ỨNG DỤNG.
 * Cho phép mọi màn hình và thẻ truyện đều có thể thêm/sửa/xóa sản phẩm dễ dàng.
 */
export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>([]);

  const addToCart = (comic: Comic, quantity = 1) => {
    if (comic.stock <= 0) return;

    setItems((prev) => {
      const existing = prev.find((item) => item.comic.id === comic.id);
      if (existing) {
        const nextQty = Math.min(comic.stock, existing.quantity + quantity);
        return prev.map((item) =>
          item.comic.id === comic.id ? { ...item, comic, quantity: nextQty } : item
        );
      }
      return [...prev, { comic, quantity: Math.min(comic.stock, quantity) }];
    });
  };

  const updateQuantity = (comicId: number, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(comicId);
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.comic.id === comicId
          ? { ...item, quantity: Math.min(item.comic.stock, quantity) }
          : item
      )
    );
  };

  const removeFromCart = (comicId: number) => {
    setItems((prev) => prev.filter((item) => item.comic.id !== comicId));
  };

  const clearCart = () => setItems([]);

  // Tự động tính tổng số lượng, tạm tính, phí ship và tổng thanh toán mỗi khi giỏ hàng thay đổi
  const summary = useMemo(() => {
    const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotal = items.reduce((sum, i) => sum + i.comic.price * i.quantity, 0);
    const shippingFee =
      subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
    const grandTotal = subtotal + shippingFee;
    return { totalCount, subtotal, shippingFee, grandTotal };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        ...summary,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart phải được dùng bên trong CartProvider');
  }
  return ctx;
}
