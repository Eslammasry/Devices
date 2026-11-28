import { ActivityLog, DashboardSummary, Loan, Product, User } from '../types.ts';

let memoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getAuthStatus: () =>
    apiFetch<{ needsInitialSetup: boolean; envAdminConfigured: boolean }>('/api/auth/status'),

  setupAdmin: (username: string, password: string) =>
    apiFetch<{ token: string; user: User }>('/api/auth/setup-admin', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  login: (username: string, password: string) =>
    apiFetch<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  verifyFirebaseLogin: (idToken: string) =>
    apiFetch<{ user: User }>('/api/auth/firebase', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    }),

  getMe: () => apiFetch<{ user: User }>('/api/auth/me'),

  getDashboard: () => apiFetch<DashboardSummary>('/api/dashboard'),

  getProducts: (search?: string, category?: string) => {
    const params = new URLSearchParams();
    if (search?.trim()) params.set('search', search.trim());
    if (category && category !== 'all') params.set('category', category);
    const qs = params.toString();
    return apiFetch<{ products: Product[]; categories: string[] }>(
      `/api/products${qs ? `?${qs}` : ''}`
    );
  },

  createProduct: (payload: {
    nameAr: string;
    nameEn: string;
    category: string;
    quantity: number;
    unit: string;
    description: string;
    imageUrl: string;
  }) =>
    apiFetch<{ product: Product }>('/api/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateProduct: (
    id: number,
    payload: {
      nameAr: string;
      nameEn: string;
      category: string;
      quantity: number;
      unit: string;
      description: string;
      imageUrl: string;
    }
  ) =>
    apiFetch<{ product: Product }>(`/api/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  adjustQuantity: (id: number, delta: number) =>
    apiFetch<{ product: Product }>(`/api/products/${id}/quantity`, {
      method: 'PATCH',
      body: JSON.stringify({ delta }),
    }),

  issueProduct: (
    id: number,
    payload: {
      quantity: number;
      recipientName: string;
      recipientPhone: string;
      usageDuration: string;
      notes: string;
    }
  ) =>
    apiFetch<{ product: Product; loan: Loan }>(`/api/products/${id}/issue`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getLoans: (status?: string, search?: string) => {
    const params = new URLSearchParams();
    if (status && status !== 'all') params.set('status', status);
    if (search?.trim()) params.set('search', search.trim());
    const qs = params.toString();
    return apiFetch<{ loans: Loan[] }>(`/api/loans${qs ? `?${qs}` : ''}`);
  },

  returnLoan: (loanId: number, payload?: { quantity?: number; returnNotes?: string }) =>
    apiFetch<{ loan: Loan }>(`/api/loans/${loanId}/return`, {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    }),

  deleteProduct: (id: number) =>
    apiFetch<{ ok: boolean }>(`/api/products/${id}`, {
      method: 'DELETE',
    }),

  getActivities: () => apiFetch<{ activities: ActivityLog[] }>('/api/activities'),

  getUsers: () => apiFetch<{ users: User[] }>('/api/users'),

  createUser: (payload: {
    username: string;
    password: string;
    email?: string;
    role: 'admin' | 'employee';
  }) =>
    apiFetch<{ user: User }>('/api/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteUser: (id: number) =>
    apiFetch<{ ok: boolean }>(`/api/users/${id}`, {
      method: 'DELETE',
    }),
};
