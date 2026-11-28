export type NavSection = 'dashboard' | 'inventory' | 'activity';

export interface User {
  id: number;
  username: string;
  email: string | null;
  role: 'admin' | 'employee' | string;
  createdAt: string;
}

export interface Product {
  id: number;
  nameAr: string;
  nameEn: string;
  category: string;
  quantity: number;
  unit: string;
  description: string | null;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
  activeLoanQuantity?: number;
}

export interface Loan {
  id: number;
  productId: number | null;
  productName: string;
  quantity: number;
  recipientName: string;
  recipientPhone: string;
  usageDuration: string;
  notes: string | null;
  status: 'active' | 'returned' | string;
  issuedByUserId: number | null;
  issuedByUsername: string;
  issuedAt: string;
  returnedAt: string | null;
  returnedByUsername?: string | null;
  returnNotes?: string | null;
}

export type ActionType =
  | 'PRODUCT_ADDED'
  | 'PRODUCT_UPDATED'
  | 'QUANTITY_INCREASED'
  | 'QUANTITY_DECREASED'
  | 'PRODUCT_DELETED'
  | 'PRODUCT_ISSUED'
  | 'PRODUCT_RETURNED';

export interface ActivityLog {
  id: number;
  userId: number | null;
  username: string;
  productName: string;
  actionType: ActionType | string;
  quantityChange: number | null;
  details?: string | null;
  createdAt: string;
}

export interface DashboardSummary {
  totalProductTypes: number;
  totalItems: number;
  activeLoansCount: number;
  recentProducts: Product[];
  recentActivities: ActivityLog[];
}
