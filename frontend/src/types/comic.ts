/**
 * ĐỊNH NGHĨA CÁC KIỂU DỮ LIỆU (TYPESCRIPT INTERFACES).
 */

export interface Comic {
  id: number;
  title: string;
  author: string;
  publisher?: string;
  category: string;
  volume?: string;
  price: number;
  originalPrice?: number | null;
  stock: number;
  rating: number;
  badge?: string | null;
  featured: boolean;
  coverUrl: string;
  description?: string;
}

export interface ComicPayload {
  title: string;
  author: string;
  publisher: string;
  category: string;
  volume: string;
  price: number;
  originalPrice?: number | null;
  stock: number;
  badge?: string | null;
  featured?: boolean;
  coverUrl?: string;
  description: string;
}

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: 'CUSTOMER' | 'ADMIN' | string;
}

export interface AuthResponse extends User {
  token: string | null;
}

export interface CartItem {
  comic: Comic;
  quantity: number;
}

export interface OrderItem {
  id: number;
  comicId: number;
  comicTitle: string;
  coverUrl: string;
  unitPrice: number;
  quantity: number;
}

export interface Order {
  id: number;
  orderCode: string;
  customerName: string;
  phone: string;
  shippingAddress: string;
  paymentMethod: string;
  note?: string;
  totalAmount: number;
  status: string;
  createdAt: string;
  items: OrderItem[];
}

export interface AdminStats {
  totalRevenue: number;
  totalOrders: number;
  activeOrders: number;
  totalComics: number;
  totalStock: number;
  totalUsers: number;
  categoryStats: { category: string; count: number; stock: number }[];
  recentOrders: Order[];
}

export interface DbColumnMeta {
  name: string;
  type: string;
  nullable: boolean;
  primaryKey: boolean;
}

export interface DbTableOverview {
  name: string;
  rowCount: number;
  columns: DbColumnMeta[];
}

export interface DbOverview {
  engine: string;
  database: string;
  tables: DbTableOverview[];
  relations: { from: string; to: string; type: string }[];
}

export interface DbTableRowsResponse {
  tableName: string;
  columns: string[];
  rows: Record<string, unknown>[];
}
