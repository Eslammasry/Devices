import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  CATEGORY_OPTIONS,
  UNIT_OPTIONS,
  t,
  translateCategory,
  translateUnit,
} from '../i18n/translations.ts';
import { Product } from '../types.ts';

interface ProductModalProps {
  open: boolean;
  product: Product | null;
  saving: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (payload: {
    nameAr: string;
    nameEn: string;
    category: string;
    quantity: number;
    unit: string;
    description: string;
    imageUrl: string;
  }) => void;
}

export function ProductModal({
  open,
  product,
  saving,
  error,
  onClose,
  onSubmit,
}: ProductModalProps) {
  const isEditing = Boolean(product);

  const [nameAr, setNameAr] = useState('');
  const [category, setCategory] = useState<string>('Medical Equipment');
  const [quantity, setQuantity] = useState<string>('1');
  const [unit, setUnit] = useState<string>('Piece');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (open) {
      if (product) {
        setNameAr(product.nameAr);
        setCategory(product.category || 'Medical Equipment');
        setQuantity(String(product.quantity));
        setUnit(product.unit || 'Piece');
        setDescription(product.description || '');
        setImageUrl(product.imageUrl || '');
      } else {
        setNameAr('');
        setCategory('Medical Equipment');
        setQuantity('1');
        setUnit('Piece');
        setDescription('');
        setImageUrl('');
      }
      setLocalError('');
    }
  }, [open, product]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');

    const cleanName = nameAr.trim();
    if (!cleanName) {
      setLocalError(t.productNameRequired);
      return;
    }

    const parsedQty = Math.floor(Number(quantity));
    if (!Number.isFinite(parsedQty) || parsedQty < 0) {
      setLocalError(t.negativeQtyWarning);
      return;
    }

    onSubmit({
      nameAr: cleanName,
      nameEn: cleanName,
      category: category.trim() || 'General',
      quantity: parsedQty,
      unit: unit.trim() || 'Piece',
      description: description.trim(),
      imageUrl: imageUrl.trim(),
    });
  };

  const displayError = localError || error;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-lg max-h-[92vh] flex flex-col pb-safe">
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3 sm:hidden" />

        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <h2 id="product-modal-title" className="text-lg font-bold text-[#1F2937]">
            {isEditing ? t.editProductTitle : t.addProductTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancel}
            className="w-11 h-11 rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {displayError && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {displayError}
            </div>
          )}

          <div>
            <label htmlFor="prod-name-ar" className="block text-sm font-semibold text-[#1F2937] mb-1.5">
              {t.productNameLabel}
            </label>
            <input
              id="prod-name-ar"
              type="text"
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
              placeholder={t.productNamePlaceholder}
              required
              className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-300 text-base text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#166534]/25 focus:border-[#166534]"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="prod-qty" className="block text-sm font-semibold text-[#1F2937] mb-1.5">
                {t.quantityLabel}
              </label>
              <input
                id="prod-qty"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-300 text-base text-[#1F2937] font-mono-num focus:outline-none focus:ring-2 focus:ring-[#166534]/25 focus:border-[#166534]"
                required
              />
            </div>

            <div>
              <label htmlFor="prod-unit" className="block text-sm font-semibold text-[#1F2937] mb-1.5">
                {t.unitLabel}
              </label>
              <select
                id="prod-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full min-h-[48px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-base text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#166534]/25 focus:border-[#166534]"
              >
                {UNIT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {translateUnit(opt)}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label htmlFor="prod-category" className="block text-sm font-semibold text-[#1F2937] mb-1.5">
                {t.categoryLabel}
              </label>
              <select
                id="prod-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[48px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-base text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#166534]/25 focus:border-[#166534]"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {translateCategory(opt)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="prod-desc" className="block text-sm font-semibold text-[#1F2937] mb-1.5">
              {t.descriptionLabel}
            </label>
            <textarea
              id="prod-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.descriptionPlaceholder}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-base text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#166534]/25 focus:border-[#166534]"
            />
          </div>

          <div>
            <label htmlFor="prod-img" className="block text-sm font-semibold text-[#1F2937] mb-1.5">
              {t.imageUrlLabel}
            </label>
            <input
              id="prod-img"
              type="text"
              dir="ltr"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder={t.imageUrlPlaceholder}
              className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-300 text-base text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#166534]/25 focus:border-[#166534]"
            />
          </div>

          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="min-h-[48px] px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-[#1F2937] cursor-pointer whitespace-nowrap"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[48px] px-6 rounded-xl bg-[#166534] hover:bg-[#14532d] disabled:opacity-60 text-white text-base font-semibold cursor-pointer whitespace-nowrap"
            >
              {saving ? t.saving : isEditing ? t.saveChanges : t.saveProduct}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
