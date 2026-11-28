import {
  ArrowUpRight,
  CheckCircle2,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  formatArabicProductName,
  formatDateTime,
  t,
  translateCategory,
  translateUnit,
} from '../i18n/translations.ts';
import { Loan, Product } from '../types.ts';
import { ProductImage } from './ProductImage.tsx';

interface InventoryViewProps {
  activeTab: 'stock' | 'loans';
  onTabChange: (tab: 'stock' | 'loans') => void;
  products: Product[];
  categories: string[];
  loans: Loan[];
  loansFilter: 'active' | 'returned' | 'all';
  loansSearch: string;
  onLoansFilterChange: (filter: 'active' | 'returned' | 'all') => void;
  onLoansSearchChange: (value: string) => void;
  onViewProductLoans: (productName: string) => void;
  loansLoading: boolean;
  onOpenReturnModal: (loan: Loan) => void;
  loading: boolean;
  error: string;
  search: string;
  selectedCategory: string;
  adjustingId: number | null;
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onAddClick: () => void;
  onEditClick: (product: Product) => void;
  onDeleteClick: (product: Product) => void;
  onIssueClick: (product: Product) => void;
  onAdjustQuantity: (product: Product, delta: number) => void;
}

export function InventoryView({
  activeTab,
  onTabChange,
  products,
  categories,
  loans,
  loansFilter,
  loansSearch,
  onLoansFilterChange,
  onLoansSearchChange,
  onViewProductLoans,
  loansLoading,
  onOpenReturnModal,
  loading,
  error,
  search,
  selectedCategory,
  adjustingId,
  onSearchChange,
  onCategoryChange,
  onAddClick,
  onEditClick,
  onDeleteClick,
  onIssueClick,
  onAdjustQuantity,
}: InventoryViewProps) {
  const activeLoansCount = loans.filter((l) => l.status === 'active').length;

  return (
    <div className="space-y-5">
      {/* Header + Primary Add Button */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1F2937]">{t.inventoryTitle}</h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{t.inventorySubtitle}</p>
        </div>

        <button
          type="button"
          onClick={onAddClick}
          className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[46px] rounded-xl bg-[#166534] hover:bg-[#14532d] active:scale-[0.98] text-white text-sm font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-5 h-5" />
          <span>{t.addNewProduct}</span>
        </button>
      </div>

      {/* Sub-view Segmented Control */}
      <div className="grid grid-cols-2 sm:inline-flex p-1 bg-slate-200/70 rounded-xl gap-1">
        <button
          type="button"
          onClick={() => onTabChange('stock')}
          className={`min-h-[44px] px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'stock'
              ? 'bg-white text-[#166534] shadow-xs'
              : 'text-slate-600 hover:text-[#1F2937]'
          }`}
        >
          {t.tabAvailableStock}
        </button>

        <button
          type="button"
          onClick={() => onTabChange('loans')}
          className={`min-h-[44px] px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-1.5 ${
            activeTab === 'loans'
              ? 'bg-white text-[#166534] shadow-xs'
              : 'text-slate-600 hover:text-[#1F2937]'
          }`}
        >
          <span>{t.tabIssuedLoans}</span>
          {activeLoansCount > 0 && (
            <span className="font-mono-num text-xs opacity-80">({activeLoansCount})</span>
          )}
        </button>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {activeTab === 'stock' ? (
        <>
          {/* Search & Category Filter */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchPlaceholder}
                className="w-full min-h-[46px] ps-10 pe-4 py-2 rounded-xl border border-slate-200 bg-white text-[#1F2937] text-base focus:outline-none focus:ring-2 focus:ring-[#166534]/25 focus:border-[#166534]"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => onCategoryChange(e.target.value)}
              aria-label={t.categoryLabel}
              className="min-h-[46px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-[#1F2937] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#166534]/25 focus:border-[#166534] sm:w-52"
            >
              <option value="all">{t.allCategories}</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {translateCategory(cat)}
                </option>
              ))}
            </select>
          </div>

          {/* Product Grid */}
          {loading && products.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
              <p className="text-slate-600 text-sm">{t.noProductsFound}</p>
              {(search || selectedCategory !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    onCategoryChange('all');
                  }}
                  className="px-5 min-h-[46px] rounded-xl border border-slate-200 text-sm font-semibold text-[#166534] hover:bg-[#DCFCE7]/50 cursor-pointer"
                >
                  {t.clearFilters}
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map((product) => {
                const isAdjusting = adjustingId === product.id;

                return (
                  <article
                    key={product.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col gap-3.5"
                  >
                    {/* Top section: horizontal compact on phone, vertical photo on larger screens */}
                    <div className="flex sm:flex-col gap-3.5 items-center sm:items-stretch">
                      <ProductImage
                        src={product.imageUrl}
                        alt={product.nameAr}
                        className="w-24 h-24 sm:w-full sm:h-auto sm:aspect-[4/3] shrink-0"
                      />

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <span>{translateCategory(product.category)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{translateUnit(product.unit)}</span>
                        </div>

                        <h2 className="text-lg font-bold text-[#1F2937] leading-snug">
                          {product.nameAr}
                        </h2>

                        {product.description && (
                          <p className="text-xs sm:text-sm text-slate-600 line-clamp-2">
                            {product.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Quantity & Thumb Controls */}
                    <div className="mt-auto pt-3 border-t border-slate-100 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="block text-xs text-slate-500">{t.availableQty}</span>
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-2xl font-bold text-[#166534] font-mono-num">
                              {product.quantity}
                            </span>
                            <span className="text-sm font-medium text-slate-600">
                              {translateUnit(product.unit)}
                            </span>
                          </div>
                          {(product.activeLoanQuantity ?? 0) > 0 && (
                            <button
                              type="button"
                              onClick={() => onViewProductLoans(product.nameAr)}
                              className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-800 hover:underline cursor-pointer"
                            >
                              <span>
                                {t.outWithClientsLabel}:{' '}
                                <span className="font-mono-num">{product.activeLoanQuantity}</span>{' '}
                                {translateUnit(product.unit)}
                              </span>
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onIssueClick(product)}
                            disabled={product.quantity <= 0 || isAdjusting}
                            className="min-h-[48px] px-4 rounded-xl border border-[#166534]/30 bg-[#F8FAFC] hover:bg-[#DCFCE7]/60 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed text-[#166534] text-sm font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                          >
                            <ArrowUpRight className="w-4 h-4 shrink-0" />
                            <span>{t.issueToClient}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onAdjustQuantity(product, 1)}
                            disabled={isAdjusting}
                            aria-label={`${t.increaseQty} - ${product.nameAr}`}
                            title={t.increaseQty}
                            className="w-12 h-12 rounded-xl bg-[#DCFCE7] hover:bg-[#bbf7d0] active:scale-[0.96] disabled:opacity-40 text-[#166534] flex items-center justify-center transition-all cursor-pointer shrink-0"
                          >
                            <Plus className="w-5 h-5" />
                          </button>
                        </div>
                      </div>

                      {/* Edit & Delete */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => onEditClick(product)}
                          className="min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-[#1F2937] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Pencil className="w-4 h-4 text-slate-600" />
                          <span>{t.edit}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteClick(product)}
                          className="min-h-[44px] px-3 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-sm font-semibold text-red-700 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>{t.delete}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Issued to Clients View */
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="search"
              value={loansSearch}
              onChange={(e) => onLoansSearchChange(e.target.value)}
              placeholder={t.loansSearchPlaceholder}
              aria-label={t.loansSearchPlaceholder}
              className="w-full min-h-[46px] ps-10 pe-4 py-2 rounded-xl border border-slate-200 bg-white text-[#1F2937] text-base focus:outline-none focus:ring-2 focus:ring-[#166534]/25 focus:border-[#166534]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {(['active', 'returned', 'all'] as const).map((statusOpt) => {
              const label =
                statusOpt === 'active'
                  ? t.loansFilterActive
                  : statusOpt === 'returned'
                    ? t.loansFilterReturned
                    : t.loansFilterAll;
              return (
                <button
                  key={statusOpt}
                  type="button"
                  onClick={() => onLoansFilterChange(statusOpt)}
                  className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    loansFilter === statusOpt
                      ? 'bg-[#DCFCE7] border-[#166534]/40 text-[#166534]'
                      : 'bg-white border-slate-200 text-slate-600 hover:text-[#1F2937]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {loansLoading && loans.length === 0 ? (
            <div className="space-y-3">
              {[1, 2].map((n) => (
                <div key={n} className="h-32 rounded-2xl bg-white border border-slate-200 animate-pulse" />
              ))}
            </div>
          ) : loans.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
              <p className="text-sm text-slate-500">{t.noLoansFound}</p>
              {loansSearch && (
                <button
                  type="button"
                  onClick={() => onLoansSearchChange('')}
                  className="px-5 min-h-[46px] rounded-xl border border-slate-200 text-sm font-semibold text-[#166534] hover:bg-[#DCFCE7]/50 cursor-pointer"
                >
                  {t.clearFilters}
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {loans.map((loan) => {
                const isActive = loan.status === 'active';
                return (
                  <article
                    key={loan.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-[#1F2937]">
                          {formatArabicProductName(loan.productName)}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          <span className="font-mono-num font-bold text-[#166534]">
                            {loan.quantity}
                          </span>{' '}
                          ·{' '}
                          <span
                            className={
                              isActive
                                ? 'text-amber-700 font-semibold'
                                : 'text-[#166534] font-semibold'
                            }
                          >
                            {isActive ? t.statusActive : t.statusReturned}
                          </span>
                        </p>
                      </div>

                      {!isActive && <CheckCircle2 className="w-5 h-5 text-[#166534] shrink-0" />}
                    </div>

                    <div className="space-y-2 text-sm border-t border-slate-100 pt-3">
                      <p className="text-[#1F2937]">
                        <span className="text-slate-500">{t.clientLabel}: </span>
                        <span className="font-semibold">{loan.recipientName}</span>
                      </p>

                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[#1F2937]">
                          <span className="text-slate-500">{t.durationLabel}: </span>
                          <span className="font-semibold">{loan.usageDuration}</span>
                        </p>

                        <a
                          href={`tel:${loan.recipientPhone}`}
                          dir="ltr"
                          className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl bg-[#F8FAFC] border border-slate-200 font-mono-num text-sm font-semibold text-[#166534] hover:bg-[#DCFCE7]/50"
                        >
                          <Phone className="w-4 h-4" />
                          <span>{loan.recipientPhone}</span>
                        </a>
                      </div>

                      {loan.notes && <p className="text-xs text-slate-600">{loan.notes}</p>}
                      {!isActive && loan.returnNotes && (
                        <p className="text-xs text-[#166534]">{loan.returnNotes}</p>
                      )}
                    </div>

                    <div className="mt-auto pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="text-xs text-slate-500 space-y-0.5">
                        <p>
                          {t.issuedByLabel}: {loan.issuedByUsername} ·{' '}
                          <span className="font-mono-num">{formatDateTime(loan.issuedAt)}</span>
                        </p>
                        {!isActive && loan.returnedAt && (
                          <p className="text-[#166534]">
                            {loan.returnedByUsername
                              ? `${t.returnedByLabel}: ${loan.returnedByUsername} · `
                              : ''}
                            <span className="font-mono-num">{formatDateTime(loan.returnedAt)}</span>
                          </p>
                        )}
                      </div>

                      {isActive && (
                        <button
                          type="button"
                          onClick={() => onOpenReturnModal(loan)}
                          className="w-full sm:w-auto min-h-[46px] px-4 rounded-xl bg-[#DCFCE7] hover:bg-[#bbf7d0] active:scale-[0.98] text-[#166534] text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>{t.returnToStock}</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
