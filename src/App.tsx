import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { Activity, Home, LogOut, Package, Users } from 'lucide-react';
import { ActivityLogView } from './components/ActivityLogView.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { DeleteConfirmModal } from './components/DeleteConfirmModal.tsx';
import { InventoryView } from './components/InventoryView.tsx';
import { IssueProductModal } from './components/IssueProductModal.tsx';
import { LoginView } from './components/LoginView.tsx';
import { ProductModal } from './components/ProductModal.tsx';
import { ReturnLoanModal } from './components/ReturnLoanModal.tsx';
import { StaffModal } from './components/StaffModal.tsx';
import { t } from './i18n/translations.ts';
import { api, setAuthToken } from './lib/api.ts';
import { auth } from './lib/firebase.ts';
import {
  ActivityLog,
  DashboardSummary,
  Loan,
  NavSection,
  Product,
  User,
} from './types.ts';

export default function App() {
  const [section, setSection] = useState<NavSection>('dashboard');
  const [inventoryTab, setInventoryTab] = useState<'stock' | 'loans'>('stock');

  const [authReady, setAuthReady] = useState(false);
  const [needsInitialSetup, setNeedsInitialSetup] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isFirebaseAuth, setIsFirebaseAuth] = useState(false);

  // Dashboard state
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState('');

  // Inventory & Loans state
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [inventoryError, setInventoryError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [adjustingId, setAdjustingId] = useState<number | null>(null);

  const [loans, setLoans] = useState<Loan[]>([]);
  const [loansFilter, setLoansFilter] = useState<'active' | 'returned' | 'all'>('active');
  const [loansSearch, setLoansSearch] = useState('');
  const [loansLoading, setLoansLoading] = useState(false);

  // Activity log state
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [activitiesError, setActivitiesError] = useState('');

  // Modals
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productModalError, setProductModalError] = useState('');

  const [issuingProduct, setIssuingProduct] = useState<Product | null>(null);
  const [issuingLoading, setIssuingLoading] = useState(false);
  const [issueError, setIssueError] = useState('');

  const [returningLoan, setReturningLoan] = useState<Loan | null>(null);
  const [returningSubmitting, setReturningSubmitting] = useState(false);
  const [returnModalError, setReturnModalError] = useState('');

  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [staffModalOpen, setStaffModalOpen] = useState(false);

  // Enforce Arabic RTL permanently
  useEffect(() => {
    document.documentElement.lang = 'ar';
    document.documentElement.dir = 'rtl';
    document.title = 'أمانة – إدارة مخزن الجمعية الشرعية';
  }, []);

  // Check initial auth setup & restore active Firebase session if present
  useEffect(() => {
    let active = true;

    async function initAuth() {
      try {
        const status = await api.getAuthStatus();
        if (active) {
          setNeedsInitialSetup(status.needsInitialSetup);
        }
      } catch {
        // Ignore transient status error; login page handles errors on submit
      }
    }

    initAuth();

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!active) return;
      if (fbUser) {
        try {
          const token = await fbUser.getIdToken();
          setAuthToken(token);
          const res = await api.verifyFirebaseLogin(token);
          if (active) {
            setUser(res.user);
            setIsFirebaseAuth(true);
            setNeedsInitialSetup(false);
          }
        } catch {
          setAuthToken(null);
          await signOut(auth).catch(() => {});
          if (active) {
            setUser(null);
            setIsFirebaseAuth(false);
          }
        }
      }
      if (active) {
        setAuthReady(true);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const refreshFirebaseTokenIfNeeded = useCallback(async () => {
    if (isFirebaseAuth && auth.currentUser) {
      const fresh = await auth.currentUser.getIdToken();
      setAuthToken(fresh);
    }
  }, [isFirebaseAuth]);

  const loadDashboard = useCallback(async () => {
    setDashboardLoading(true);
    setDashboardError('');
    try {
      await refreshFirebaseTokenIfNeeded();
      const data = await api.getDashboard();
      setDashboard(data);
    } catch (err: any) {
      setDashboardError(err?.message || t.errorGeneric);
    } finally {
      setDashboardLoading(false);
    }
  }, [refreshFirebaseTokenIfNeeded]);

  const loadProducts = useCallback(
    async (q: string, cat: string) => {
      setInventoryLoading(true);
      setInventoryError('');
      try {
        await refreshFirebaseTokenIfNeeded();
        const data = await api.getProducts(q, cat);
        setProducts(data.products);
        setCategories(data.categories);
      } catch (err: any) {
        setInventoryError(err?.message || t.errorGeneric);
      } finally {
        setInventoryLoading(false);
      }
    },
    [refreshFirebaseTokenIfNeeded]
  );

  const loadLoans = useCallback(
    async (statusFilter: 'active' | 'returned' | 'all', q = '') => {
      setLoansLoading(true);
      try {
        await refreshFirebaseTokenIfNeeded();
        const data = await api.getLoans(statusFilter, q);
        setLoans(data.loans);
      } catch (err: any) {
        setInventoryError(err?.message || t.errorGeneric);
      } finally {
        setLoansLoading(false);
      }
    },
    [refreshFirebaseTokenIfNeeded]
  );

  const loadActivities = useCallback(async () => {
    setActivitiesLoading(true);
    setActivitiesError('');
    try {
      await refreshFirebaseTokenIfNeeded();
      const data = await api.getActivities();
      setActivities(data.activities);
    } catch (err: any) {
      setActivitiesError(err?.message || t.errorGeneric);
    } finally {
      setActivitiesLoading(false);
    }
  }, [refreshFirebaseTokenIfNeeded]);

  // Initial load after sign-in
  useEffect(() => {
    if (!user) return;
    loadDashboard();
    loadProducts(search, selectedCategory);
    loadLoans(loansFilter, loansSearch);
    loadActivities();
  }, [user]);

  // Debounced search & category filter
  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(() => {
      loadProducts(search, selectedCategory);
    }, 180);
    return () => clearTimeout(timer);
  }, [search, selectedCategory, user, loadProducts]);

  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(() => {
      loadLoans(loansFilter, loansSearch);
    }, 180);
    return () => clearTimeout(timer);
  }, [loansFilter, loansSearch, user, loadLoans]);

  const handleAuthenticated = (authedUser: User, firebaseUsed: boolean) => {
    setUser(authedUser);
    setIsFirebaseAuth(firebaseUsed);
    setNeedsInitialSetup(false);
    setSection('dashboard');
  };

  const handleLogout = async () => {
    setAuthToken(null);
    if (isFirebaseAuth) {
      await signOut(auth).catch(() => {});
    }
    setUser(null);
    setIsFirebaseAuth(false);
    setDashboard(null);
    setProducts([]);
    setLoans([]);
    setLoansSearch('');
    setActivities([]);
    try {
      const status = await api.getAuthStatus();
      setNeedsInitialSetup(status.needsInitialSetup);
    } catch {
      setNeedsInitialSetup(false);
    }
  };

  const handleSaveProduct = async (payload: {
    nameAr: string;
    nameEn: string;
    category: string;
    quantity: number;
    unit: string;
    description: string;
    imageUrl: string;
  }) => {
    setSavingProduct(true);
    setProductModalError('');
    try {
      await refreshFirebaseTokenIfNeeded();
      if (editingProduct) {
        await api.updateProduct(editingProduct.id, payload);
      } else {
        await api.createProduct(payload);
      }
      setProductModalOpen(false);
      setEditingProduct(null);
      await Promise.all([
        loadProducts(search, selectedCategory),
        loadDashboard(),
        loadActivities(),
      ]);
    } catch (err: any) {
      setProductModalError(err?.message || t.errorGeneric);
    } finally {
      setSavingProduct(false);
    }
  };

  const handleAdjustQuantity = async (product: Product, delta: number) => {
    if (product.quantity + delta < 0) return;
    setAdjustingId(product.id);
    setInventoryError('');
    try {
      await refreshFirebaseTokenIfNeeded();
      const { product: updated } = await api.adjustQuantity(product.id, delta);
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      await Promise.all([loadDashboard(), loadActivities()]);
    } catch (err: any) {
      setInventoryError(err?.message || t.errorGeneric);
    } finally {
      setAdjustingId(null);
    }
  };

  const handleIssueSubmit = async (payload: {
    quantity: number;
    recipientName: string;
    recipientPhone: string;
    usageDuration: string;
    notes: string;
  }) => {
    if (!issuingProduct) return;
    setIssuingLoading(true);
    setIssueError('');
    try {
      await refreshFirebaseTokenIfNeeded();
      await api.issueProduct(issuingProduct.id, payload);
      setIssuingProduct(null);
      await Promise.all([
        loadProducts(search, selectedCategory),
        loadLoans(loansFilter, loansSearch),
        loadDashboard(),
        loadActivities(),
      ]);
    } catch (err: any) {
      setIssueError(err?.message || t.errorGeneric);
    } finally {
      setIssuingLoading(false);
    }
  };

  const handleConfirmReturn = async (payload: { quantity: number; returnNotes: string }) => {
    if (!returningLoan) return;
    setReturningSubmitting(true);
    setReturnModalError('');
    try {
      await refreshFirebaseTokenIfNeeded();
      await api.returnLoan(returningLoan.id, payload);
      setReturningLoan(null);
      await Promise.all([
        loadProducts(search, selectedCategory),
        loadLoans(loansFilter, loansSearch),
        loadDashboard(),
        loadActivities(),
      ]);
    } catch (err: any) {
      setReturnModalError(err?.message || t.errorGeneric);
    } finally {
      setReturningSubmitting(false);
    }
  };

  const handleViewProductLoans = (productName: string) => {
    setLoansFilter('active');
    setLoansSearch(productName);
    setInventoryTab('loans');
    setSection('inventory');
  };

  const handleConfirmDelete = async () => {
    if (!deletingProduct) return;
    setIsDeleting(true);
    setInventoryError('');
    try {
      await refreshFirebaseTokenIfNeeded();
      await api.deleteProduct(deletingProduct.id);
      setDeletingProduct(null);
      await Promise.all([
        loadProducts(search, selectedCategory),
        loadDashboard(),
        loadActivities(),
      ]);
    } catch (err: any) {
      setInventoryError(err?.message || t.errorGeneric);
      setDeletingProduct(null);
    } finally {
      setIsDeleting(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <p className="text-sm font-medium text-slate-500">{t.loading}</p>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginView
        needsInitialSetup={needsInitialSetup}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const navItems: { id: NavSection; label: string; icon: typeof Home }[] = [
    { id: 'dashboard', label: t.navDashboard, icon: Home },
    { id: 'inventory', label: t.navInventory, icon: Package },
    { id: 'activity', label: t.navActivity, icon: Activity },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1F2937] flex flex-col">
      {/* Desktop Top Navigation */}
      <header className="hidden md:block sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setSection('dashboard')}
            className="inline-flex items-center gap-2.5 text-xl font-bold text-[#166534] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="w-8 h-8 rounded-lg bg-[#166534] text-white flex items-center justify-center text-base font-bold">
              أ
            </span>
            <span>{t.brand}</span>
          </button>

          <nav className="flex items-center gap-7" aria-label="التنقل الرئيسي">
            {navItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`py-2 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#166534] text-[#166534]'
                      : 'border-transparent text-slate-600 hover:text-[#1F2937]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {user.role === 'admin' && (
              <button
                type="button"
                onClick={() => setStaffModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#1F2937] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Users className="w-4 h-4 text-[#166534]" />
                <span>{t.staffAccounts}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#1F2937] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.logoutFull}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact Top App Bar (48px) */}
      <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 h-12 px-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setSection('dashboard')}
          className="inline-flex items-center gap-2 text-base font-bold text-[#166534] whitespace-nowrap shrink-0"
        >
          <span className="w-7 h-7 rounded-lg bg-[#166534] text-white flex items-center justify-center text-sm font-bold">
            أ
          </span>
          <span>{t.brand}</span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => setStaffModalOpen(true)}
              aria-label={t.staffAccounts}
              className="inline-flex items-center gap-1 px-2.5 h-9 rounded-lg border border-slate-200 text-xs font-semibold text-[#166534]"
            >
              <Users className="w-4 h-4" />
              <span>{t.staffAccounts}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            aria-label={t.logoutFull}
            className="inline-flex items-center gap-1 px-2.5 h-9 rounded-lg bg-slate-100 text-xs font-semibold text-slate-700"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.logout}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-6 pb-24 md:pb-10">
        {section === 'dashboard' && (
          <DashboardView
            data={dashboard}
            loading={dashboardLoading}
            error={dashboardError}
            onRetry={loadDashboard}
            onNavigate={setSection}
            onOpenLoans={() => {
              setInventoryTab('loans');
              setSection('inventory');
            }}
            onOpenAddProduct={() => {
              setEditingProduct(null);
              setProductModalError('');
              setProductModalOpen(true);
            }}
          />
        )}

        {section === 'inventory' && (
          <InventoryView
            activeTab={inventoryTab}
            onTabChange={setInventoryTab}
            products={products}
            categories={categories}
            loans={loans}
            loansFilter={loansFilter}
            loansSearch={loansSearch}
            onLoansFilterChange={setLoansFilter}
            onLoansSearchChange={setLoansSearch}
            onViewProductLoans={handleViewProductLoans}
            loansLoading={loansLoading}
            onOpenReturnModal={(loan) => {
              setReturnModalError('');
              setReturningLoan(loan);
            }}
            loading={inventoryLoading}
            error={inventoryError}
            search={search}
            selectedCategory={selectedCategory}
            adjustingId={adjustingId}
            onSearchChange={setSearch}
            onCategoryChange={setSelectedCategory}
            onAddClick={() => {
              setEditingProduct(null);
              setProductModalError('');
              setProductModalOpen(true);
            }}
            onEditClick={(prod) => {
              setEditingProduct(prod);
              setProductModalError('');
              setProductModalOpen(true);
            }}
            onDeleteClick={(prod) => setDeletingProduct(prod)}
            onIssueClick={(prod) => {
              setIssueError('');
              setIssuingProduct(prod);
            }}
            onAdjustQuantity={handleAdjustQuantity}
          />
        )}

        {section === 'activity' && (
          <ActivityLogView
            activities={activities}
            loading={activitiesLoading}
            error={activitiesError}
            onRefresh={loadActivities}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="التنقل السفلي"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="h-14 grid grid-cols-3 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-[#166534]' : 'text-slate-500'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.8} />
                <span className="text-[11px] font-semibold whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      <ProductModal
        open={productModalOpen}
        product={editingProduct}
        saving={savingProduct}
        error={productModalError}
        onClose={() => {
          setProductModalOpen(false);
          setEditingProduct(null);
        }}
        onSubmit={handleSaveProduct}
      />

      <IssueProductModal
        product={issuingProduct}
        submitting={issuingLoading}
        error={issueError}
        onClose={() => {
          setIssuingProduct(null);
          setIssueError('');
        }}
        onSubmit={handleIssueSubmit}
      />

      <ReturnLoanModal
        loan={returningLoan}
        submitting={returningSubmitting}
        error={returnModalError}
        onClose={() => {
          setReturningLoan(null);
          setReturnModalError('');
        }}
        onConfirm={handleConfirmReturn}
      />

      <DeleteConfirmModal
        product={deletingProduct}
        deleting={isDeleting}
        onCancel={() => setDeletingProduct(null)}
        onConfirm={handleConfirmDelete}
      />

      {user.role === 'admin' && (
        <StaffModal
          open={staffModalOpen}
          currentUser={user}
          onClose={() => setStaffModalOpen(false)}
        />
      )}
    </div>
  );
}
