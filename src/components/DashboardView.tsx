import { ArrowLeft, Boxes, Layers, Plus, Users } from 'lucide-react';
import {
  formatArabicProductName,
  formatDateTime,
  t,
  translateAction,
  translateCategory,
  translateUnit,
} from '../i18n/translations.ts';
import { DashboardSummary, NavSection } from '../types.ts';
import { ProductImage } from './ProductImage.tsx';

interface DashboardViewProps {
  data: DashboardSummary | null;
  loading: boolean;
  error: string;
  onRetry: () => void;
  onNavigate: (section: NavSection) => void;
  onOpenLoans: () => void;
  onOpenAddProduct: () => void;
}

export function DashboardView({
  data,
  loading,
  error,
  onRetry,
  onNavigate,
  onOpenLoans,
  onOpenAddProduct,
}: DashboardViewProps) {
  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="h-28 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          <div className="h-28 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        </div>
        <div className="h-24 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        <div className="h-52 rounded-2xl bg-white border border-slate-200 animate-pulse" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-6 text-center space-y-3">
        <p className="text-red-700 font-medium">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="px-5 min-h-[48px] rounded-xl bg-[#166534] text-white text-sm font-semibold hover:bg-[#14532d] cursor-pointer"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const totalTypes = data?.totalProductTypes ?? 0;
  const totalItems = data?.totalItems ?? 0;
  const activeLoansCount = data?.activeLoansCount ?? 0;
  const recentProducts = data?.recentProducts ?? [];
  const recentActivities = data?.recentActivities ?? [];

  return (
    <div className="space-y-6">
      {/* Header + Quick Add */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1F2937]">{t.dashboardTitle}</h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{t.dashboardSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={onOpenAddProduct}
          className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[46px] rounded-xl bg-[#166534] hover:bg-[#14532d] active:scale-[0.98] text-white text-sm font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{t.addNewProduct}</span>
        </button>
      </div>

      {/* Mobile-first KPI Grid (2 compact top cards + full-width active loans card on phones, 3 cols on desktop) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs sm:text-sm font-semibold text-slate-600">{t.totalProductTypes}</p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#1F2937] font-mono-num">
              {totalTypes}
            </p>
          </div>
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#DCFCE7] text-[#166534] flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs sm:text-sm font-semibold text-slate-600">
              {t.totalItemsInWarehouse}
            </p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#166534] font-mono-num">
              {totalItems}
            </p>
          </div>
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#DCFCE7] text-[#166534] flex items-center justify-center shrink-0">
            <Boxes className="w-5 h-5" />
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenLoans}
          className="col-span-2 sm:col-span-1 text-start bg-white rounded-2xl border border-slate-200 active:scale-[0.99] hover:border-[#166534]/40 p-4 sm:p-5 flex items-center justify-between gap-3 transition-all cursor-pointer"
        >
          <div>
            <p className="text-xs sm:text-sm font-semibold text-slate-600">{t.activeIssuedItems}</p>
            <p className="mt-1 text-2xl sm:text-3xl font-bold text-amber-700 font-mono-num">
              {activeLoansCount}
            </p>
          </div>
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </button>
      </div>

      {/* Recently Added / Updated Products */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base sm:text-lg font-bold text-[#1F2937]">{t.recentProductsTitle}</h2>
          <button
            type="button"
            onClick={() => onNavigate('inventory')}
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#166534] min-h-[44px] cursor-pointer whitespace-nowrap"
          >
            <span>{t.viewAllInventory}</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        {recentProducts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-sm text-slate-500">
            {t.noRecentProducts}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {recentProducts.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate('inventory')}
                className="text-start bg-white rounded-2xl border border-slate-200 p-3.5 active:scale-[0.99] hover:border-[#166534]/40 transition-all flex sm:flex-col items-center sm:items-stretch gap-3.5 cursor-pointer"
              >
                <ProductImage
                  src={item.imageUrl}
                  alt={item.nameAr}
                  className="w-20 h-20 sm:w-full sm:h-auto sm:aspect-[4/3] shrink-0"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5">
                  <div>
                    <h3 className="font-bold text-[#1F2937] text-base truncate">{item.nameAr}</h3>
                    <p className="text-xs text-slate-500">{translateCategory(item.category)}</p>
                  </div>
                  <div className="flex items-baseline justify-between pt-1 sm:pt-2 sm:border-t sm:border-slate-100">
                    <span className="text-xs text-slate-500">{t.availableQty}</span>
                    <span className="text-base font-bold text-[#166534] font-mono-num">
                      {item.quantity} {translateUnit(item.unit)}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Latest Inventory Activities */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base sm:text-lg font-bold text-[#1F2937]">{t.recentActivitiesTitle}</h2>
          <button
            type="button"
            onClick={() => onNavigate('activity')}
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#166534] min-h-[44px] cursor-pointer whitespace-nowrap"
          >
            <span>{t.viewAllActivities}</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        {recentActivities.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-sm text-slate-500">
            {t.noRecentActivities}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {recentActivities.map((act) => (
              <div key={act.id} className="p-4 flex items-start justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-sm">
                    <span className="font-bold text-[#1F2937]">
                      {translateAction(act.actionType)}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="text-slate-700 font-medium">
                      {formatArabicProductName(act.productName)}
                    </span>
                  </div>
                  {act.details && (
                    <p className="text-xs text-[#166534] font-medium">{act.details}</p>
                  )}
                  <p className="text-xs text-slate-500">
                    {act.username === 'System' ? 'النظام' : act.username} ·{' '}
                    <span className="font-mono-num">{formatDateTime(act.createdAt)}</span>
                  </p>
                </div>

                {act.quantityChange !== null && act.quantityChange !== 0 && (
                  <span
                    className={`text-sm font-bold font-mono-num shrink-0 ${
                      act.quantityChange > 0 ? 'text-[#166534]' : 'text-amber-700'
                    }`}
                  >
                    {act.quantityChange > 0 ? `+${act.quantityChange}` : act.quantityChange}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
